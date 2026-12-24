// Shared by the integration suites: a throwaway n8n in Docker with the exported workflows, plus a fake
// HubSpot, a fake DeepSeek and a fake Slack. Creates and removes its own container and volume, and never touches the RevFlow instance.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before } from 'node:test'
import { fakeDeepSeek } from './fake-deepseek.mjs'
import { fakeHubSpot } from './fake-hubspot.mjs'
import { fakeSlack } from './fake-slack.mjs'

const compose = readFileSync(new URL('../../docker-compose.yml', import.meta.url), 'utf8')
const IMAGE = compose.match(/image: (n8nio\/n8n:\S+)/)[1]
// A throwaway key, passed through the environment so that a failed command does not print it.
const env = { ...process.env, N8N_ENCRYPTION_KEY: randomBytes(24).toString('hex') }
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env })
const quiet = (...args) => { try { docker(...args) } catch { /* nothing to remove */ } }
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const load = (file) => JSON.parse(readFileSync(new URL(`../../workflows/${file}`, import.meta.url), 'utf8'))

export const DASHBOARD_LOGIN = { user: 'sales', password: 'fake-pässword' }

export const minutesAgo = (n) => new Date(Date.now() - n * 60_000).toISOString()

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
  // The table as Phase 3 created it, without the HubSpot columns.
  add('test-old-table', 'Create old table', 'n8n-nodes-base.dataTable', 1.1, { ...setup, columns: { column: setup.columns.column.filter((c) => !c.name.startsWith('hubspot')) } })
  add('test-drop-table', 'Drop table', 'n8n-nodes-base.dataTable', 1.1, { resource: 'table', operation: 'delete', dataTableId: table })
  add('test-rows', 'Get rows', 'n8n-nodes-base.dataTable', 1.1, { resource: 'row', operation: 'get', dataTableId: table, returnAll: true })
  add('test-setup-claims', 'Create claims table', 'n8n-nodes-base.dataTable', 1.1, { resource: 'table', operation: 'create', tableName: 'claims', columns: { column: [{ name: 'rowId', type: 'number' }] }, options: { createIfNotExists: true } })
  add('test-claims', 'Get claims', 'n8n-nodes-base.dataTable', 1.1, { resource: 'row', operation: 'get', dataTableId: { __rl: true, mode: 'name', value: 'claims' }, returnAll: true })
  const types = { attempts: 'number' }
  const fields = ['status', 'attempts', 'submittedAt', 'lastAttemptAt', 'companyName', 'errorMessage']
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

/** Call once per test file. Each suite needs its own name and port, so that suites can run together. */
export function startN8n({ name: NAME, port: PORT }) {
  const URL_BASE = `http://127.0.0.1:${PORT}/webhook`
  const hubspot = fakeHubSpot()
  const deepseek = fakeDeepSeek(), slack = fakeSlack()
  const server = createServer(hubspot.handle), aiServer = createServer(deepseek.handle), slackServer = createServer(slack.handle)

  async function waitReady() {
    for (let i = 0; i < 90; i++) {
      try { if ((await fetch(`http://127.0.0.1:${PORT}/healthz/readiness`)).ok) return } catch { /* starting */ }
      await sleep(1000)
    }
    throw new Error('n8n did not become ready')
  }
  /** n8n registers webhooks one by one after it reports ready. An unknown one answers 404. */
  async function waitHooks() {
    for (const path of ['lead-intake', 'test-rows', 'test-edit', 'test-recover', 'test-setup', 'test-setup-claims', 'test-claims', 'test-hide-table', 'test-show-table', 'test-setup-hubspot', 'test-old-table', 'test-drop-table', 'test-alerts', 'test-cleanup']) {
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
    const { id, status, attempts, submittedAt, lastAttemptAt, companyName, errorMessage } = row
    return post('test-edit', { id, status, attempts, submittedAt, lastAttemptAt, companyName, errorMessage, ...change })
  }
  /** The real timer repeats every 5 minutes; here a run that fails must be noticed. n8n also answers
   * 500 when nothing was due ("No item to return"), which is fine. */
  const recover = async () => assert.notEqual((await post('test-recover')).body?.message, 'Error in workflow', 'recovery ran')
  const alert = () => post('test-alerts'), cleanUp = () => post('test-cleanup')
  const claimsOf = async (row) => (await post('test-claims')).body.filter((c) => c.rowId === row.id).length
  async function until(check, what) {
    for (let i = 0; i < 80; i++) { const value = await check(); if (value) return value; await sleep(250) }
    throw new Error(`timed out waiting for: ${what}`)
  }
  /** Waits until the given number of records from this address are finished. A timeout shows their state. */
  const settled = async (email, count = 1) => {
    let found = []
    try {
      return await until(async () => {
        found = await rowsOf(email)
        return found.length === count && found.every((r) => !['received', 'validated', 'classified', 'synced'].includes(r.status)) && found
      }, `${count} finished records for ${email}`)
    } catch (error) {
      throw new Error(`${error.message}; found ${JSON.stringify(found.map(({ id, status, attempts, lastAttemptAt, failedStep, errorMessage }) => ({ id, status, attempts, lastAttemptAt, failedStep, errorMessage })))}`)
    }
  }

  let n = 0
  const lead = (over = {}) => ({
    submissionId: randomUUID(), source: 'website-form', firstName: 'Ana', lastName: 'Reyes', email: `lead${++n}@example.com`,
    companyName: 'Harbor Lane Studio', message: 'We need 25 desks and chairs for a new office.', phone: null,
    companySize: null, budgetRange: null, timeline: null, customer_inquiry_category: null, ...over,
  })

  before(async () => {
    quiet('rm', '-f', NAME); quiet('volume', 'rm', NAME)
    for (const s of [server, aiServer, slackServer]) await new Promise((resolve) => s.listen(0, '127.0.0.1', resolve))

    const intake = load('01-lead-intake.json')
    const processing = load('02-lead-processing.json')
    const recovery = load('03-lead-recovery.json')
    const sync = load('04-hubspot-sync.json')
    const request = load('05-hubspot-request.json')
    const setup = load('06-setup-hubspot.json')
    const storage = load('00-setup-storage.json')
    const classification = load('07-ai-classification.json')
    const notifications = load('08-notifications.json')
    const dashboard = load('09-dashboard-api.json')
    for (const node of dashboard.nodes.filter((node) => node.type.endsWith('.webhook'))) node.credentials = { httpBasicAuth: { id: 'testDashboard000', name: 'Fake dashboard login' } }
    // Changes for testing: a company called FAIL makes the duplicate check fail, one called SLOW waits
    // before and after claiming so that runs overlap, every successful claim is also written to a
    // table, HubSpot, DeepSeek and Slack are the fake ones, and recovery and the HubSpot setup start from webhooks.
    for (const ask of request.nodes.filter((node) => node.type === 'n8n-nodes-base.httpRequest')) {
      assert.ok(ask.parameters.url.includes('https://api.hubapi.com'))
      ask.parameters.url = ask.parameters.url.replace('https://api.hubapi.com', `http://host.docker.internal:${server.address().port}`)
      ask.credentials = { hubspotAppToken: { id: 'testHubSpotKey00', name: 'Fake key' } }
    }
    const askAi = classification.nodes.find((node) => node.name === 'Ask DeepSeek')
    assert.ok(askAi.parameters.url.startsWith('https://api.deepseek.com/'))
    askAi.parameters.url = askAi.parameters.url.replace('https://api.deepseek.com', `http://host.docker.internal:${aiServer.address().port}`)
    askAi.credentials = { deepSeekApi: { id: 'testDeepSeekKey0', name: 'Fake AI key' } }
    const alerts = load('10-alerts.json'), cleanup = load('11-data-cleanup.json')
    for (const askSlack of [notifications, alerts].map(({ nodes }) => nodes.find((node) => node.name === 'Post to Slack'))) {
      assert.ok(askSlack.parameters.url.startsWith('https://slack.com/'))
      askSlack.parameters.url = askSlack.parameters.url.replace('https://slack.com', `http://host.docker.internal:${slackServer.address().port}`)
      askSlack.credentials = { slackApi: { id: 'testSlackToken00', name: 'Fake Slack token' } }
    }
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
    const startByWebhook = (workflow, name, path) => Object.assign(workflow.nodes.find((node) => node.name === name), { type: 'n8n-nodes-base.webhook', typeVersion: 2.3, webhookId: randomUUID(),
      parameters: { httpMethod: 'POST', path, responseMode: 'lastNode', options: {} } })
    startByWebhook(recovery, 'Every 5 minutes', 'test-recover')
    startByWebhook(alerts, 'Every 5 minutes', 'test-alerts')
    startByWebhook(cleanup, 'Every hour', 'test-cleanup')
    startByWebhook(setup, 'Run once by hand', 'test-setup-hubspot')
    startByWebhook(storage, 'Run once by hand', 'test-setup')

    // The first start creates the database. n8n is then stopped while the command line imports and
    // publishes, because a running n8n can hold the database lock.
    docker('run', '-d', '--name', NAME, '-p', `127.0.0.1:${PORT}:5678`, '-v', `${NAME}:/home/node/.n8n`,
      '--add-host', 'host.docker.internal:host-gateway', '-e', 'N8N_ENCRYPTION_KEY', '-e', 'N8N_DIAGNOSTICS_ENABLED=false', IMAGE)
    await waitReady()
    docker('stop', NAME)
    const folder = mkdtempSync(join(tmpdir(), 'revflow-'))
    const prepare = `${NAME}-prepare`
    // Called workflows first: n8n refuses to publish a workflow that calls an unpublished one.
    const workflows = [alerts, cleanup, request, dashboard, notifications, sync, classification, processing, intake, recovery, setup, storage, helperWorkflow()]
    try {
      quiet('rm', '-f', prepare)
      docker('run', '-d', '--name', prepare, '-v', `${NAME}:/home/node/.n8n`, '-e', 'N8N_ENCRYPTION_KEY', '-e', 'N8N_DIAGNOSTICS_ENABLED=false', '--entrypoint', 'sleep', IMAGE, '600')
      docker('exec', prepare, 'mkdir', '/tmp/workflows')
      for (const workflow of workflows) {
        const file = join(folder, `${workflow.id}.json`)
        writeFileSync(file, JSON.stringify(workflow))
        docker('cp', file, `${prepare}:/tmp/workflows/`)
      }
      const credential = join(folder, 'credential.json')
      writeFileSync(credential, JSON.stringify([{ id: 'testHubSpotKey00', name: 'Fake key', type: 'hubspotAppToken', data: { appToken: hubspot.key } },
        { id: 'testDeepSeekKey0', name: 'Fake AI key', type: 'deepSeekApi', data: { apiKey: deepseek.key } },
        { id: 'testSlackToken00', name: 'Fake Slack token', type: 'slackApi', data: { accessToken: slack.token, signatureSecret: 'fake' } },
        { id: 'testDashboard000', name: 'Fake dashboard login', type: 'httpBasicAuth', data: DASHBOARD_LOGIN }]))
      docker('cp', credential, `${prepare}:/tmp/credential.json`)
      docker('exec', prepare, 'sh', '-ec', ['n8n import:credentials --input=/tmp/credential.json', 'n8n import:workflow --separate --input=/tmp/workflows',
        ...workflows.map(({ id }) => `n8n publish:workflow --id=${id}`)].join('\n'))
    } finally { quiet('rm', '-f', prepare); rmSync(folder, { recursive: true, force: true }) }
    docker('start', NAME)
    await waitReady(); await waitHooks()
    assert.equal((await post('test-setup')).status, 200)
    assert.equal((await post('test-setup')).status, 200, 'setup can run twice')
    assert.equal((await post('test-setup-claims')).status, 200)
    const ready = await post('test-setup-hubspot')
    assert.equal(ready.body?.ready, true, 'HubSpot setup')
  }, { timeout: 240_000 })
  after(() => {
    for (const s of [server, aiServer, slackServer]) { s.close(); s.closeAllConnections() }
    if (process.env.KEEP_TEST_N8N) return // to look at a failure, open the suite's port on 127.0.0.1
    quiet('rm', '-f', NAME); quiet('volume', 'rm', NAME)
  })

  return { hubspot, deepseek, slack, post, rows, rowsOf, edit, recover, alert, cleanUp, claimsOf, until, settled, lead, waitReady, waitHooks, urlBase: URL_BASE, encryptionKey: env.N8N_ENCRYPTION_KEY,
    kill: () => docker('kill', NAME), start: () => docker('start', NAME) }
}
