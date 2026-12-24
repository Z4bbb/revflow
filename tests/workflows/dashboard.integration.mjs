// What the dashboard may read, and who may read it, in a throwaway n8n with fake services (n8n-harness.mjs).
// Run: node --test tests/workflows/dashboard.integration.mjs   (Docker must be running)
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test, { afterEach } from 'node:test'
import { GOOD } from './fake-deepseek.mjs'
import { DASHBOARD_LOGIN, startN8n } from './n8n-harness.mjs'

const { hubspot, deepseek, slack, post, rowsOf, until, settled, lead, urlBase } = startN8n({ name: 'revflow-dashboard-test', port: 5693 })
afterEach(() => { hubspot.fail = null; deepseek.reply = null; slack.reply = null })

const basic = (user, password) => `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`
const login = basic(DASHBOARD_LOGIN.user, DASHBOARD_LOGIN.password)
const ask = async (list, authorization = login, headers = {}) => {
  const response = await fetch(`${urlBase}/dashboard/${list}`, { headers: { ...(authorization && { Authorization: authorization }), ...headers } })
  const text = await response.text()
  let body = null
  try { body = JSON.parse(text) } catch { /* n8n refuses in plain text */ }
  return { status: response.status, body, text, headers: response.headers }
}
const leadOf = async (sent) => (await ask('leads')).body.leads.find((l) => l.submissionId === sent.submissionId)
const dealOf = (sent) => [...hubspot.deals.values()].find((d) => d.properties.revflow_submission_id === sent.submissionId)
const strong = { budgetRange: '20000-plus', timeline: 'within-30-days', companySize: '11-50' }

test('empty: no leads is an empty list, not an error', async () => {
  await until(async () => (await ask('leads', null)).status !== 404, 'the dashboard webhook')
  assert.deepEqual((await ask('leads')).body, { leads: [] })
  assert.deepEqual((await ask('runs')).body, { runs: [] })
})

test('normal: a lead and its run, with the link to HubSpot', async () => {
  const sent = lead({ ...strong, phone: '555-010-0101' }); await post('lead-intake', sent); await settled(sent.email)
  const answer = await ask('leads')
  assert.equal(answer.status, 200)
  assert.equal(answer.headers.get('cache-control'), 'no-store')
  const found = await leadOf(sent)
  assert.deepEqual([found.status, found.score, found.priority, found.needsReview, found.ai_inquiry_category, found.phone], ['completed', 85, 'high', false, 'office-setup', '555-010-0101'])
  assert.equal(found.hubspotUrl, `https://app.hubspot.com/contacts/12345/record/0-3/${dealOf(sent).id}`)
  assert.equal(found.scoreReasons.length, 5)
  const run = (await ask('runs')).body.runs.find((r) => r.submissionId === sent.submissionId)
  assert.deepEqual([run.status, run.failedStep, run.attempts], ['completed', null, null])
  assert.ok(!(await ask('runs')).text.includes('example.com'), 'runs hold no personal data')
})

test('access: no login, a wrong one or half of one gets no data', async () => {
  const sent = lead(); await post('lead-intake', sent); await settled(sent.email)
  for (const list of ['leads', 'runs']) {
    for (const bad of [null, basic('sales', 'wrong'), basic('wrong', DASHBOARD_LOGIN.password), basic('sales', ''), 'Basic !', 'Bearer x']) {
      const { status, text } = await ask(list, bad)
      assert.ok([401, 403].includes(status), `${list} with ${bad}: ${status}`)
      assert.ok(!text.includes(sent.submissionId) && !text.includes('example.com'))
    }
  }
})

test('browser: the local site can send a login and can read a refusal; another site cannot read anything', async () => {
  const origin = 'http://localhost:5173'
  const preflight = await fetch(`${urlBase}/dashboard/leads`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } })
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
  assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/i)
  const refused = await ask('leads', basic('sales', 'wrong'), { Origin: origin })
  assert.deepEqual([refused.status, refused.headers.get('access-control-allow-origin')], [401, origin])
  assert.notEqual((await ask('leads', login, { Origin: 'https://evil.example.com' })).headers.get('access-control-allow-origin'), 'https://evil.example.com')
})

test('corrections in HubSpot are shown: a finished review, another category and priority', async () => {
  const sent = lead(strong); deepseek.reply = () => ({ ...GOOD, confidence: 0.5 })
  await post('lead-intake', sent); await settled(sent.email)
  assert.deepEqual([(await leadOf(sent)).needsReview, (await leadOf(sent)).reviewReason], [true, 'low-confidence'])
  Object.assign(dealOf(sent).properties, { revflow_review_reason: '', revflow_ai_inquiry_category: 'bulk-order', hs_priority: 'low' })
  const after = await leadOf(sent)
  assert.deepEqual([after.needsReview, after.reviewReason, after.ai_inquiry_category, after.priority, after.score], [false, null, 'bulk-order', 'low', 85])
})

test('duplicate: a resend is not a second lead, and its newer phone number is shown', async () => {
  const sent = lead(); await post('lead-intake', sent); await settled(sent.email)
  await post('lead-intake', { ...sent, submissionId: randomUUID(), phone: '555-010-0222' })
  await settled(sent.email, 2)
  const mine = (await ask('leads')).body.leads.filter((l) => l.email === sent.email)
  assert.deepEqual(mine.map((l) => [l.submissionId, l.phone]), [[sent.submissionId, '555-010-0222']])
  assert.equal((await ask('runs')).body.runs.filter((r) => r.submissionId === sent.submissionId).length, 1)
})

test('deleted in HubSpot: no longer a lead, but the run stays visible', async () => {
  const sent = lead(); await post('lead-intake', sent); await settled(sent.email)
  hubspot.deals.delete(dealOf(sent).id)
  assert.equal(await leadOf(sent), undefined)
  assert.ok((await ask('leads')).body.leads.length > 0, 'the others are still there')
  assert.ok((await ask('runs')).body.runs.some((r) => r.submissionId === sent.submissionId))
})

test('failed: shown with its step and reason, and "sending" is not a message ID', async () => {
  const sent = lead(strong); slack.reply = () => 'lose-answer'
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.equal(row.slackMessageId, 'sending')
  const found = await leadOf(sent)
  assert.deepEqual([found.status, found.failedStep, found.slackMessageId], ['failed', 'slack-notification', null])
  const run = (await ask('runs')).body.runs.find((r) => r.submissionId === sent.submissionId)
  assert.match(run.errorMessage, /Check the channel/); assert.equal(run.attempts, 1)
})

test('HubSpot is down: leads answer with an error, runs still work', async () => {
  for (const failure of [503, 401, 'drop']) {
    hubspot.fail = () => failure
    const answer = await ask('leads')
    assert.deepEqual([answer.status, answer.body], [503, { error: 'crm-unavailable' }])
    assert.equal((await ask('runs')).status, 200)
  }
  hubspot.fail = (_, path) => (path.startsWith('/account-info') ? 403 : undefined)
  const { body } = await ask('leads')
  assert.ok(body.leads.length > 0 && body.leads.every((l) => l.hubspotUrl === null), 'only the link is missing')
})

// Last, because it takes the table away.
test('storage is unavailable: an error, not an empty list', async () => {
  await post('test-hide-table')
  for (const list of ['leads', 'runs']) assert.equal((await ask(list)).status, 503)
  await post('test-show-table')
  assert.equal((await ask('runs')).status, 200)
})
