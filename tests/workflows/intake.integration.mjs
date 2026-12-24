// Lead intake, end to end, in a throwaway n8n with a fake HubSpot (n8n-harness.mjs).
// Run: node --test tests/workflows/intake.integration.mjs   (Docker must be running)
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { minutesAgo, startN8n } from './n8n-harness.mjs'

const { post, rows, rowsOf, edit, recover, claimsOf, until, settled, lead, waitReady, waitHooks, urlBase, kill, start } = startN8n({ name: 'revflow-intake-test', port: 5688 })

test('normal: every field is stored before the answer, then the lead is processed', async () => {
  const sent = lead({ email: 'Ana.Reyes@Example.com', phone: '555-010-0199', companySize: '11-50', budgetRange: '5000-19999', timeline: '1-3-months', customer_inquiry_category: 'office-setup', extra: 'ignored', ai_inquiry_category: 'support', classifiedRowId: 1 })
  const answer = await post('lead-intake', sent)
  assert.equal(answer.status, 200)
  assert.deepEqual(answer.body, { submissionId: sent.submissionId })
  const [stored] = await settled('ana.reyes@example.com')
  for (const key of ['submissionId', 'source', 'firstName', 'lastName', 'email', 'phone', 'companyName', 'companySize', 'message', 'budgetRange', 'timeline', 'customer_inquiry_category']) assert.equal(stored[key], sent[key], key)
  assert.equal(stored.status, 'completed'); assert.equal(stored.attempts, 1)
  // This is row 1, so a forged classification that got through would have been kept.
  assert.equal(stored.id, 1); assert.equal(stored.ai_inquiry_category, 'office-setup'); assert.ok(!('extra' in stored))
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
  assert.deepEqual([a.status, b.status, b.duplicateOf], ['completed', 'duplicate', a.id])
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
  assert.deepEqual((await settled(sent.email, 3)).map((r) => r.status), ['completed', 'completed', 'completed'])
})

test('concurrent: ten copies at once leave exactly one lead', async () => {
  const sent = lead()
  const answers = await Promise.all(Array.from({ length: 10 }, (_, i) => post('lead-intake', i % 2 ? sent : { ...sent, submissionId: randomUUID() })))
  assert.ok(answers.every((a) => a.status === 200))
  const found = await settled(sent.email, 10)
  assert.equal(found.filter((r) => r.status === 'completed').length, 1)
  assert.equal(found.filter((r) => r.status === 'duplicate' && r.duplicateOf === found[0].id).length, 9)
})

test('recovery: a record whose processing never started is processed once, even by five runs at once', async () => {
  const sent = lead(); await post('lead-intake', sent); const [stored] = await settled(sent.email)
  await edit(stored, { status: 'received', attempts: 0, submittedAt: minutesAgo(3), lastAttemptAt: null, companyName: 'SLOW' })
  const before = await claimsOf(stored)
  await Promise.all(Array.from({ length: 5 }, recover))
  const [again] = await settled(sent.email)
  assert.equal(again.status, 'completed')
  assert.equal(await claimsOf(stored) - before, 1, 'exactly one run may claim the record')
})

test('recovery: a record left behind by a run that died is picked up once its claim is old', async () => {
  const sent = lead(); await post('lead-intake', sent); const [stored] = await settled(sent.email)
  const dead = { status: 'received', attempts: 1, submittedAt: minutesAgo(10) }
  await edit(stored, { ...dead, lastAttemptAt: minutesAgo(4) }); await recover()
  assert.equal((await rowsOf(sent.email))[0].status, 'received', 'left alone while a run could still be busy')
  await edit(stored, { ...dead, lastAttemptAt: minutesAgo(6) }); await recover()
  const [again] = await settled(sent.email)
  assert.equal(again.status, 'completed')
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
  assert.equal((await settled(sent.email, 2))[0].status, 'completed')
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

test('setup: a table from an earlier version is not accepted without the new columns', async () => {
  await post('test-hide-table'); await post('test-old-table')
  const answer = await post('test-setup')
  await post('test-drop-table'); await post('test-show-table')
  assert.equal(answer.status, 500)
  assert.equal((await post('test-setup')).body.ready, true, 'the current table is accepted')
})

test('cors: only the local site may call from a browser', async () => {
  const preflight = (origin) => fetch(`${urlBase}/lead-intake`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } })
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
  kill()
  assert.ok(answers.every((a) => a.status === 200))
  start(); await waitReady(); await waitHooks()
  for (const s of sent) {
    const [stored] = await rowsOf(s.email)
    assert.equal(stored?.submissionId, s.submissionId)
    if (stored.status !== 'completed') await edit(stored, { submittedAt: minutesAgo(10), lastAttemptAt: stored.lastAttemptAt && minutesAgo(10) })
  }
  await recover()
  for (const s of sent) assert.equal((await settled(s.email))[0].status, 'completed')
}, { timeout: 120_000 })
