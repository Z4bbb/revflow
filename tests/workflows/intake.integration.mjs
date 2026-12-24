// End to end: a throwaway n8n in Docker, the exported workflows, real HTTP requests.
// It creates and removes its own container and volume, and never touches the RevFlow instance.
// Run: node --test tests/workflows/intake.integration.mjs   (Docker must be running)
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after, before } from 'node:test'

const NAME = 'revflow-intake-test'
const PORT = 5688
const URL_BASE = `http://127.0.0.1:${PORT}/webhook`
const compose = readFileSync(new URL('../../docker-compose.yml', import.meta.url), 'utf8')
const IMAGE = compose.match(/image: (n8nio\/n8n:\S+)/)[1]
// A throwaway key, passed through the environment so that a failed command does not print it.
const env = { ...process.env, N8N_ENCRYPTION_KEY: randomBytes(24).toString('hex') }
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env })
const quiet = (...args) => { try { docker(...args) } catch { /* nothing to remove */ } }
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const load = (file) => JSON.parse(readFileSync(new URL(`../../workflows/${file}`, import.meta.url), 'utf8'))

/** Webhooks that let the tests see and prepare stored records. Exists only in the test container. */
function helperWorkflow() {
  const table = { __rl: true, mode: 'name', value: 'lead_submissions' }
  const nodes = [], connections = {}
  const add = (path, name, type, typeVersion, parameters) => {
    const y = nodes.length * 100
    const hook = `Hook ${path}`
    nodes.push(
      { id: randomUUID(), name: hook, type: 'n8n-nodes-base.webhook', typeVersion: 2.3, position: [0, y], webhookId: randomUUID(),
        parameters: { httpMethod: 'POST', path, responseMode: 'lastNode', responseData: 'allEntries', options: {} } },
      { id: randomUUID(), name, type, typeVersion, position: [240, y], parameters, alwaysOutputData: true },
    )
    connections[hook] = { main: [[{ node: name, type: 'main', index: 0 }]] }
  }
  const setup = load('00-setup-storage.json').nodes.find((n) => n.name.startsWith('Create')).parameters
  add('test-setup', 'Create table', 'n8n-nodes-base.dataTable', 1.1, setup)
  add('test-rows', 'Get rows', 'n8n-nodes-base.dataTable', 1.1, { resource: 'row', operation: 'get', dataTableId: table, returnAll: true })
  add('test-setup-claims', 'Create claims table', 'n8n-nodes-base.dataTable', 1.1, { resource: 'table', operation: 'create', tableName: 'claims', columns: { column: [{ name: 'rowId', type: 'number' }] }, options: { createIfNotExists: true } })
  add('test-claims', 'Get claims', 'n8n-nodes-base.dataTable', 1.1, { resource: 'row', operation: 'get', dataTableId: { __rl: true, mode: 'name', value: 'claims' }, returnAll: true })
  const types = { attempts: 'number' }
  const fields = ['status', 'attempts', 'submittedAt', 'lastAttemptAt', 'companyName']
  add('test-edit', 'Edit row', 'n8n-nodes-base.dataTable', 1.1, {
    resource: 'row', operation: 'update', dataTableId: table, matchType: 'allConditions', options: {},
    filters: { conditions: [{ keyName: 'id', condition: 'eq', keyValue: '={{ $json.body.id }}' }] },
    columns: { mappingMode: 'defineBelow', matchingColumns: [], attemptToConvertTypes: false, convertFieldsToString: false,
      value: Object.fromEntries(fields.map((f) => [f, `={{ $json.body.${f} }}`])),
      schema: fields.map((id) => ({ id, displayName: id, type: types[id] ?? 'string', display: true, canBeUsedToMatch: true, required: false, defaultMatch: false })) },
  })
  for (const [path, from, to] of [['test-hide-table', 'lead_submissions', 'hidden'], ['test-show-table', 'hidden', 'lead_submissions']]) {
    add(path, path, 'n8n-nodes-base.dataTable', 1.1, { resource: 'table', operation: 'update', dataTableId: { __rl: true, mode: 'name', value: from }, newName: to })
  }
  return { id: 'revflowTestHelp0', name: 'Test helper', nodes, connections, settings: { executionOrder: 'v1' }, active: false }
}

async function waitReady() {
  for (let i = 0; i < 90; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/healthz/readiness`)).ok) return } catch { /* starting */ }
    await sleep(1000)
  }
  throw new Error('n8n did not become ready')
}
/** n8n registers webhooks one by one after it reports ready. An unknown one answers 404. */
async function waitHooks() {
  for (const path of ['lead-intake', 'test-rows', 'test-edit', 'test-recover', 'test-setup', 'test-setup-claims', 'test-claims', 'test-hide-table', 'test-show-table']) {
    let status = 0
    for (let i = 0; i < 40 && (status === 0 || status === 404); i++) {
      if (i > 0) await sleep(500)
      // A GET never starts these POST webhooks, but n8n names the allowed method once one exists.
      const response = await fetch(`${URL_BASE}/${path}`).catch(() => null)
      status = response ? (/POST/.test(await response.text()) ? 200 : 404) : 0
    }
    if (status !== 200) throw new Error(`webhook ${path} did not register`)
  }
}

const post = async (path, body, headers = {}) => {
  const response = await fetch(`${URL_BASE}/${path}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body ?? {}),
  })
  const text = await response.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* not JSON */ }
  return { status: response.status, body: json, headers: response.headers }
}
const rows = async () => (await post('test-rows')).body.filter((r) => r.id)
const rowsOf = async (email) => (await rows()).filter((r) => r.emailNormalized === email).sort((a, b) => a.id - b.id)
const edit = (row, change) => {
  const { id, status, attempts, submittedAt, lastAttemptAt, companyName } = row
  return post('test-edit', { id, status, attempts, submittedAt, lastAttemptAt, companyName, ...change })
}
const recover = () => post('test-recover')
const claimsOf = async (row) => (await post('test-claims')).body.filter((c) => c.rowId === row.id).length
const minutesAgo = (n) => new Date(Date.now() - n * 60_000).toISOString()
async function until(check, what) {
  for (let i = 0; i < 40; i++) { const value = await check(); if (value) return value; await sleep(250) }
  throw new Error(`timed out waiting for: ${what}`)
}
const settled = (email, count = 1) => until(async () => {
  const found = await rowsOf(email)
  return found.length === count && found.every((r) => r.status !== 'received') && found
}, `${count} finished records for ${email}`)

let n = 0
const lead = (over = {}) => ({
  submissionId: randomUUID(), source: 'website-form', firstName: 'Ana', lastName: 'Reyes', email: `lead${++n}@example.com`,
  companyName: 'Harbor Lane Studio', message: 'We need 25 desks and chairs for a new office.', phone: null,
  companySize: null, budgetRange: null, timeline: null, customer_inquiry_category: null, ...over,
})

before(async () => {
  quiet('rm', '-f', NAME); quiet('volume', 'rm', NAME)
  docker('run', '-d', '--name', NAME, '-p', `127.0.0.1:${PORT}:5678`, '-v', `${NAME}:/home/node/.n8n`,
    '-e', 'N8N_ENCRYPTION_KEY', '-e', 'N8N_DIAGNOSTICS_ENABLED=false', IMAGE)
  await waitReady()

  const intake = load('01-lead-intake.json')
  const processing = load('02-lead-processing.json')
  const recovery = load('03-lead-recovery.json')
  // Changes for testing: a company called FAIL makes the duplicate check fail, one called SLOW waits
  // before and after claiming so that runs overlap, every successful claim is also written to a
  // table, and recovery starts from a webhook instead of its timer.
  const check = processing.nodes.find((node) => node.name === 'Look for the original')
  check.parameters.jsCode = "if ($('Confirm claim').first().json.companyName === 'FAIL') throw new Error('test')\n" + check.parameters.jsCode
  processing.nodes.push({ id: randomUUID(), name: 'Count claim', type: 'n8n-nodes-base.dataTable', typeVersion: 1.1, position: [1100, 400],
    parameters: { resource: 'row', operation: 'insert', dataTableId: { __rl: true, mode: 'name', value: 'claims' }, options: {},
      columns: { mappingMode: 'defineBelow', value: { rowId: '={{ $json.id }}' }, matchingColumns: [], attemptToConvertTypes: false, convertFieldsToString: false,
        schema: [{ id: 'rowId', displayName: 'rowId', type: 'number', display: true, canBeUsedToMatch: true, required: false, defaultMatch: false }] } } })
  processing.connections['Confirm claim'].main[0].push({ node: 'Count claim', type: 'main', index: 0 })
  const pause = (name, from, to, seconds) => {
    processing.nodes.push({ id: randomUUID(), name, type: 'n8n-nodes-base.wait', typeVersion: 1.1, position: [560, 400], webhookId: randomUUID(),
      parameters: { resume: 'timeInterval', unit: 'seconds', amount: `={{ $json.companyName === 'SLOW' ? ${seconds} : 0 }}` } })
    const first = processing.connections[from].main[0]
    first[first.findIndex((link) => link.node === to)] = { node: name, type: 'main', index: 0 }
    processing.connections[name] = { main: [[{ node: to, type: 'main', index: 0 }]] }
  }
  pause('Pause before claim', 'Is it waiting?', 'Claim record', 'Math.random()')
  pause('Pause after claim', 'Confirm claim', 'Find records with same email or ID', '3')
  const timer = recovery.nodes.find((node) => node.name === 'Every 5 minutes')
  Object.assign(timer, { type: 'n8n-nodes-base.webhook', typeVersion: 2.3, webhookId: randomUUID(),
    parameters: { httpMethod: 'POST', path: 'test-recover', responseMode: 'lastNode', options: {} } })

  const folder = mkdtempSync(join(tmpdir(), 'revflow-'))
  try {
    docker('exec', NAME, 'mkdir', '/tmp/workflows')
    for (const workflow of [processing, intake, recovery, helperWorkflow()]) {
      const file = join(folder, `${workflow.id}.json`)
      writeFileSync(file, JSON.stringify(workflow))
      docker('cp', file, `${NAME}:/tmp/workflows/`)
    }
    docker('exec', NAME, 'n8n', 'import:workflow', '--separate', '--input=/tmp/workflows')
    // Processing first: n8n refuses to publish a workflow that calls an unpublished one.
    for (const id of [processing.id, intake.id, recovery.id, 'revflowTestHelp0']) docker('exec', NAME, 'n8n', 'publish:workflow', `--id=${id}`)
  } finally { rmSync(folder, { recursive: true, force: true }) }
  docker('restart', NAME)
  await waitReady(); await waitHooks()
  assert.equal((await post('test-setup')).status, 200)
  assert.equal((await post('test-setup')).status, 200, 'setup can run twice')
  assert.equal((await post('test-setup-claims')).status, 200)
}, { timeout: 240_000 })
after(() => {
  if (process.env.KEEP_TEST_N8N) return // to look at a failure: http://127.0.0.1:5688
  quiet('rm', '-f', NAME); quiet('volume', 'rm', NAME)
})

test('normal: every field is stored before the answer, then the lead is validated', async () => {
  const sent = lead({ email: 'Ana.Reyes@Example.com', phone: '555-010-0199', companySize: '11-50', budgetRange: '5000-19999', timeline: '1-3-months', customer_inquiry_category: 'office-setup', extra: 'ignored', ai_inquiry_category: 'support' })
  const answer = await post('lead-intake', sent)
  assert.equal(answer.status, 200)
  assert.deepEqual(answer.body, { submissionId: sent.submissionId })
  const [stored] = await settled('ana.reyes@example.com')
  for (const key of ['submissionId', 'source', 'firstName', 'lastName', 'email', 'phone', 'companyName', 'companySize', 'message', 'budgetRange', 'timeline', 'customer_inquiry_category']) assert.equal(stored[key], sent[key], key)
  assert.equal(stored.status, 'validated'); assert.equal(stored.attempts, 1)
  assert.ok(!('ai_inquiry_category' in stored) && !('extra' in stored))
  assert.match(stored.submittedAt, /Z$/)
})

test('normal: required fields alone are enough, and blanks are stored as null', async () => {
  const sent = lead(); assert.equal((await post('lead-intake', sent)).status, 200)
  const [stored] = await settled(sent.email)
  for (const key of ['phone', 'companySize', 'budgetRange', 'timeline', 'customer_inquiry_category', 'failedStep', 'errorMessage', 'duplicateOf']) assert.equal(stored[key], null, key)
})

test('invalid: 400 names every failing field and nothing is stored', async () => {
  const count = (await rows()).length
  const answer = await post('lead-intake', lead({ message: 'Too short', email: 'nope', firstName: ' ', phone: 'call me', budgetRange: 'lots', submissionId: 'x' }))
  assert.equal(answer.status, 400)
  assert.deepEqual(answer.body.errors.map((e) => e.field).sort(), ['budgetRange', 'email', 'firstName', 'message', 'phone', 'submissionId'])
  for (const body of [{}, [], 'null', '"text"']) assert.equal((await post('lead-intake', body)).status, 400, JSON.stringify(body))
  const broken = await post('lead-intake', '{"a":')
  assert.ok(broken.status >= 400, `broken JSON answered ${broken.status}`)
  assert.equal((await rows()).length, count)
})

test('duplicate: the same ID again gets the same answer and is linked to the original', async () => {
  const sent = lead()
  const first = await post('lead-intake', sent); await settled(sent.email)
  const second = await post('lead-intake', sent)
  assert.deepEqual([second.status, second.body], [first.status, first.body])
  const [a, b] = await settled(sent.email, 2)
  assert.deepEqual([a.status, b.status, b.duplicateOf], ['validated', 'duplicate', a.id])
})

test('duplicate: same person and message with a corrected phone keeps the correction', async () => {
  const sent = lead(); await post('lead-intake', sent); await settled(sent.email)
  await post('lead-intake', { ...sent, submissionId: randomUUID(), email: sent.email.toUpperCase(), message: `  ${sent.message.toUpperCase()} `, phone: '555-010-0123' })
  const [a, b] = await settled(sent.email, 2)
  assert.deepEqual([b.status, b.duplicateOf, b.phone, a.phone], ['duplicate', a.id, '555-010-0123', null])
})

test('not a duplicate: a new message, or the same one after 24 hours', async () => {
  const sent = lead(); await post('lead-intake', sent); const [old] = await settled(sent.email)
  await edit(old, { submittedAt: minutesAgo(25 * 60) })
  await post('lead-intake', { ...sent, submissionId: randomUUID() })
  await post('lead-intake', { ...sent, submissionId: randomUUID(), message: 'Two whiteboards for the meeting room, please.' })
  assert.deepEqual((await settled(sent.email, 3)).map((r) => r.status), ['validated', 'validated', 'validated'])
})

test('concurrent: ten copies at once leave exactly one lead', async () => {
  const sent = lead()
  const answers = await Promise.all(Array.from({ length: 10 }, (_, i) => post('lead-intake', i % 2 ? sent : { ...sent, submissionId: randomUUID() })))
  assert.ok(answers.every((a) => a.status === 200))
  const found = await settled(sent.email, 10)
  assert.equal(found.filter((r) => r.status === 'validated').length, 1)
  assert.equal(found.filter((r) => r.status === 'duplicate' && r.duplicateOf === found[0].id).length, 9)
})

test('recovery: a record whose processing never started is processed once, even by five runs at once', async () => {
  const sent = lead(); await post('lead-intake', sent); const [stored] = await settled(sent.email)
  await edit(stored, { status: 'received', attempts: 0, submittedAt: minutesAgo(3), lastAttemptAt: null, companyName: 'SLOW' })
  const before = await claimsOf(stored)
  await Promise.all(Array.from({ length: 5 }, recover))
  const [again] = await settled(sent.email)
  assert.equal(again.status, 'validated')
  assert.equal(await claimsOf(stored) - before, 1, 'exactly one run may claim the record')
})

test('recovery: a record left behind by a run that died is picked up once its claim is old', async () => {
  const sent = lead(); await post('lead-intake', sent); const [stored] = await settled(sent.email)
  const dead = { status: 'received', attempts: 1, submittedAt: minutesAgo(10) }
  await edit(stored, { ...dead, lastAttemptAt: minutesAgo(4) }); await recover()
  assert.equal((await rowsOf(sent.email))[0].status, 'received', 'left alone while a run could still be busy')
  await edit(stored, { ...dead, lastAttemptAt: minutesAgo(6) }); await recover()
  const [again] = await settled(sent.email)
  assert.deepEqual([again.status, again.attempts], ['validated', 2])
})

test('failure: retried up to 3 times, then marked failed, then reopened when the customer resends', async () => {
  const sent = lead({ companyName: 'FAIL' })
  assert.equal((await post('lead-intake', sent)).status, 200, 'the lead is safe even though processing fails')
  for (const attempt of [1, 2, 3]) {
    const [stored] = await until(async () => { const r = await rowsOf(sent.email); return r[0]?.attempts === attempt && r[0].errorMessage && r }, `attempt ${attempt}`)
    assert.equal(stored.status, attempt < 3 ? 'received' : 'failed')
    assert.equal(stored.failedStep, 'duplicate-check')
    assert.ok(!stored.errorMessage.includes('@'))
    if (attempt < 3) {
      await recover(); assert.equal((await rowsOf(sent.email))[0].attempts, attempt, 'not retried before 5 minutes')
      await edit(stored, { lastAttemptAt: minutesAgo(6) }); await recover()
    }
  }
  const [failed] = await rowsOf(sent.email)
  await edit(failed, { companyName: 'Fixed' })
  assert.equal((await post('lead-intake', { ...sent, companyName: 'Fixed' })).status, 200)
  const [reopened] = await until(async () => { const r = await rowsOf(sent.email); return r[1]?.status === 'duplicate' && r }, 'the resend')
  assert.deepEqual([reopened.status, reopened.attempts], ['received', 0])
  await edit(reopened, { lastAttemptAt: minutesAgo(6) }); await recover()
  assert.equal((await settled(sent.email, 2))[0].status, 'validated')
})

test('failure: resending while the first request is still being retried gives it three new attempts', async () => {
  const sent = lead({ companyName: 'FAIL' }); await post('lead-intake', sent)
  const failedOnce = async (attempts) => (await until(async () => { const r = await rowsOf(sent.email); return r[0]?.attempts === attempts && r[0].errorMessage && r }, `attempt ${attempts}`))[0]
  await edit(await failedOnce(1), { lastAttemptAt: minutesAgo(6) }); await recover()
  await failedOnce(2)
  await post('lead-intake', { ...sent, companyName: 'Fixed' })
  const [original] = await until(async () => { const r = await rowsOf(sent.email); return r[1]?.status === 'duplicate' && r }, 'the resend')
  assert.deepEqual([original.status, original.attempts], ['received', 0])
  assert.ok(original.lastAttemptAt, 'a run that may still be busy keeps its claim')
})

test('failure: a record that stopped three times without a word is marked failed, not left waiting', async () => {
  const sent = lead(); await post('lead-intake', sent); const [stored] = await settled(sent.email)
  await edit(stored, { status: 'received', attempts: 3, lastAttemptAt: minutesAgo(6) }); await recover()
  const [after3] = await settled(sent.email)
  assert.equal(after3.status, 'failed'); assert.match(after3.errorMessage, /stopped/)
})

test('failure: if storage is unavailable the visitor is not told that it was saved', async () => {
  await post('test-hide-table')
  const sent = lead(); const answer = await post('lead-intake', sent)
  await post('test-show-table')
  assert.equal(answer.status, 503); assert.deepEqual(answer.body, { error: 'not-saved' })
  assert.equal((await post('lead-intake', sent)).status, 200, 'the retry works')
  assert.equal((await settled(sent.email)).length, 1)
})

test('cors: only the local site may call from a browser', async () => {
  const preflight = (origin) => fetch(`${URL_BASE}/lead-intake`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } })
  for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
    const response = await preflight(origin)
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
    assert.match(response.headers.get('access-control-allow-headers') ?? '', /content-type/i)
  }
  assert.notEqual((await preflight('http://evil.example.com')).headers.get('access-control-allow-origin'), 'http://evil.example.com')
})

test('cors: another site cannot get around the check with a plain form', async () => {
  const fields = lead(); const count = (await rows()).length
  for (const type of ['application/x-www-form-urlencoded', 'text/plain', 'multipart/form-data; boundary=x']) {
    const body = type.includes('urlencoded') ? new URLSearchParams(Object.entries(fields).filter(([, v]) => v !== null)).toString() : JSON.stringify(fields)
    const answer = await post('lead-intake', body, { 'Content-Type': type, Origin: 'http://evil.example.com' })
    assert.ok(answer.status >= 400, `${type} answered ${answer.status}`)
  }
  assert.equal((await rows()).length, count)
})

// Last, because it stops n8n.
test('crash: killing n8n right after the answer loses nothing', async () => {
  const sent = Array.from({ length: 5 }, () => lead())
  const answers = await Promise.all(sent.map((s) => post('lead-intake', s)))
  docker('kill', NAME)
  assert.ok(answers.every((a) => a.status === 200))
  docker('start', NAME); await waitReady(); await waitHooks()
  for (const s of sent) {
    const [stored] = await rowsOf(s.email)
    assert.equal(stored?.submissionId, s.submissionId)
    if (stored.status === 'received') await edit(stored, { submittedAt: minutesAgo(10), lastAttemptAt: stored.lastAttemptAt && minutesAgo(10) })
  }
  await recover()
  for (const s of sent) assert.equal((await settled(s.email))[0].status, 'validated')
}, { timeout: 120_000 })
