// HubSpot sync, end to end, in a throwaway n8n with a fake HubSpot (n8n-harness.mjs).
// Run: node --test tests/workflows/hubspot.integration.mjs   (Docker must be running)
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test, { afterEach } from 'node:test'
import { minutesAgo, startN8n } from './n8n-harness.mjs'

const { hubspot, post, rowsOf, edit, recover, until, settled, lead, waitReady, waitHooks, kill, start } = startN8n({ name: 'revflow-hubspot-test', port: 5689 })
afterEach(() => { hubspot.fail = null; hubspot.key = 'fake-service-key' })

const contactsOf = (email) => [...hubspot.contacts.values()].filter((c) => c.properties.email === email)
const dealsOf = (...ids) => [...hubspot.deals.values()].filter((d) => ids.includes(d.properties.revflow_submission_id))
const linked = (deal, contact) => hubspot.links.has(`${deal.id}-${contact.id}`)
/** Waits until the sync has failed for the given time, then lets the waiting time pass. */
const failedSync = (email, attempts) => until(async () => { const [r] = await rowsOf(email); return r?.failedStep === 'crm-sync' && r.attempts === attempts && r }, `failed attempt ${attempts}`)
const later = async (row, minutes = 6) => { await edit(row, { lastAttemptAt: minutesAgo(minutes) }); await recover() }

test('setup: creates ten properties, the submission ID is unique, and running it again is fine', async () => {
  assert.equal(hubspot.properties.size, 10)
  assert.equal(hubspot.properties.get('revflow_submission_id').hasUniqueValue, true)
  assert.equal((await post('test-setup-hubspot')).body.ready, true)
})

test('normal: a request becomes one contact and one linked deal with every answer', async () => {
  const sent = lead({ email: 'Mara+Office@Example.com', phone: '555-010-0101', companySize: '201+', budgetRange: '20000-plus', timeline: 'within-30-days', customer_inquiry_category: 'office-setup' })
  await post('lead-intake', sent)
  const [row] = await settled('mara+office@example.com')
  const [contact] = contactsOf('mara+office@example.com'), [deal] = dealsOf(sent.submissionId)
  assert.deepEqual(contact.properties, { email: 'mara+office@example.com', firstname: 'Ana', lastname: 'Reyes', phone: '555-010-0101', company: 'Harbor Lane Studio' })
  const { dealname, ...rest } = deal.properties
  assert.match(dealname, /^Harbor Lane Studio: quote request, \d+ \w+ \d{4}$/)
  assert.deepEqual(rest, { description: sent.message, revflow_customer_inquiry_category: 'office-setup', revflow_budget_range: '20000-plus', revflow_timeline: 'within-30-days', revflow_company_size: '201+', revflow_submission_id: sent.submissionId, pipeline: 'default', dealstage: 'appointmentscheduled',
    revflow_ai_inquiry_category: 'office-setup', revflow_ai_intent: 'evaluating', revflow_ai_notes: "Wants desks and chairs for a new office.\nConfidence: 0.86 (the AI's own estimate)\nProducts: desks, chairs\nQuantity: 25\n\nScore: 90 of 100\nBudget: $20,000 or more (+30)\nIntent: Evaluating (+15)\nTimeline: Within 30 days (+20)\nCategory: Office setup (+15)\nCompany size: 201 or more (+10)",
    revflow_score: '90', hs_priority: 'high' })
  assert.ok(linked(deal, contact))
  assert.deepEqual([row.status, row.hubspotContactId, row.hubspotDealId, row.errorMessage], ['completed', contact.id, deal.id, null])
  assert.ok(row.processedAt)
})

test('duplicate: five copies at once leave one contact and one deal', async () => {
  const sent = lead(); await Promise.all(Array.from({ length: 5 }, () => post('lead-intake', sent)))
  await settled(sent.email, 5)
  assert.deepEqual([contactsOf(sent.email).length, dealsOf(sent.submissionId).length], [1, 1])
})

test('known customer: a new request updates the contact and adds a deal; blanks erase nothing', async () => {
  const first = lead({ phone: '555-010-0111' }); await post('lead-intake', first); await settled(first.email)
  const second = { ...first, submissionId: randomUUID(), message: 'Now we also need two whiteboards.', lastName: 'Santos', phone: null }
  await post('lead-intake', second); await settled(first.email, 2)
  const found = contactsOf(first.email), deals = dealsOf(first.submissionId, second.submissionId)
  assert.deepEqual([found.length, deals.length], [1, 2])
  assert.deepEqual([found[0].properties.lastname, found[0].properties.phone], ['Santos', '555-010-0111'])
  assert.ok(deals.every((d) => linked(d, found[0])))
})

test('correction: a resend updates the contact and deal but keeps the sales stage', async () => {
  const sent = lead({ phone: '555-010-0111', budgetRange: 'under-1000' }); await post('lead-intake', sent); await settled(sent.email)
  const [deal] = dealsOf(sent.submissionId)
  Object.assign(deal.properties, { dealstage: 'closedwon', dealname: 'Renamed by sales' })
  await post('lead-intake', { ...sent, submissionId: randomUUID(), phone: '555-010-0222', budgetRange: '1000-4999' })
  await until(() => deal.properties.revflow_budget_range === '1000-4999', 'the corrected budget')
  await settled(sent.email, 2)
  assert.equal(contactsOf(sent.email)[0].properties.phone, '555-010-0222')
  assert.deepEqual([deal.properties.dealstage, deal.properties.dealname], ['closedwon', 'Renamed by sales'])
  assert.equal([...hubspot.deals.values()].filter((d) => linked(d, contactsOf(sent.email)[0])).length, 1)
})

test('correction: a resend without changes does not contact HubSpot again', async () => {
  const sent = lead(); await post('lead-intake', sent); await settled(sent.email)
  const count = hubspot.requests.length
  await post('lead-intake', sent); await settled(sent.email, 2); await new Promise((r) => setTimeout(r, 1500))
  assert.equal(hubspot.requests.length, count)
})

test('correction: newer details that arrive during a sync are not lost', async () => {
  const sent = lead({ phone: '555-010-0111' })
  let resent = null
  // HubSpot answers only after the resend has been stored and linked, so the two really overlap.
  hubspot.fail = async (method, path) => {
    if (method !== 'POST' || !path.endsWith('/deals') || resent) return
    resent = post('lead-intake', { ...sent, phone: '555-010-0333' })
    await until(async () => (await rowsOf(sent.email))[1]?.status === 'duplicate', 'the duplicate')
  }
  await post('lead-intake', sent)
  await until(async () => (await rowsOf(sent.email))[1]?.status === 'duplicate', 'the duplicate')
  await until(async () => { const [r] = await rowsOf(sent.email); if (['validated', 'classified'].includes(r.status)) await later(r); return r.status === 'completed' && contactsOf(sent.email)[0].properties.phone === '555-010-0333' }, 'the new phone')
  assert.equal(dealsOf(sent.submissionId).length, 1)
})

test('outage: 503, 429 and a dropped connection are retried later, with nothing duplicated', async () => {
  const sent = lead(); let attempts = 0
  for (const failure of [503, 429, 'drop']) {
    hubspot.fail = (_, path) => (path.includes('/deals') ? failure : undefined)
    if (attempts === 0) await post('lead-intake', sent)
    else await later((await rowsOf(sent.email))[0], 25)
    const row = await failedSync(sent.email, ++attempts)
    assert.equal(row.status, 'classified')
    assert.ok(!row.errorMessage.includes('@'), 'no personal data in the message')
  }
  const [row] = await rowsOf(sent.email)
  hubspot.fail = null
  await later(row, 6); assert.equal((await rowsOf(sent.email))[0].status, 'classified', 'the third wait is 20 minutes')
  await later(row, 21); await settled(sent.email)
  assert.deepEqual([contactsOf(sent.email).length, dealsOf(sent.submissionId).length], [1, 1])
})

test('lost answer: HubSpot created the record but the answer never arrived', async () => {
  for (const type of ['contacts', 'deals']) {
    const sent = lead()
    hubspot.fail = (method, path) => (method === 'POST' && path.endsWith(`/${type}`) ? 'lose-answer' : undefined)
    await post('lead-intake', sent)
    const row = await failedSync(sent.email, 1)
    hubspot.fail = null
    await later(row); await settled(sent.email)
    assert.deepEqual([contactsOf(sent.email).length, dealsOf(sent.submissionId).length], [1, 1], type)
  }
})

test('refused: a rejected key, a missing permission or bad data is not retried', async () => {
  for (const [status, expected] of [[401, /rejected the service key/], [403, /lacks a permission/], [400, /answered 400 for the contact\. HubSpot error ID: fake-correlation-id/]]) {
    const sent = lead()
    if (status === 401) hubspot.key = 'rotated'; else hubspot.fail = () => status
    await post('lead-intake', sent)
    const [row] = await settled(sent.email)
    assert.deepEqual([row.status, row.failedStep, row.attempts], ['failed', 'crm-sync', 1])
    assert.match(row.errorMessage, expected)
    // After the cause is fixed, setting the row back is enough.
    hubspot.fail = null; hubspot.key = 'fake-service-key'
    await later({ ...row, status: 'classified', attempts: 0 })
    assert.equal((await settled(sent.email))[0].status, 'completed')
  }
})

test('gives up after 8 attempts, and a resend starts it again', async () => {
  const sent = lead(); hubspot.fail = () => 503
  await post('lead-intake', sent)
  await later({ ...(await failedSync(sent.email, 1)), attempts: 7 }, 321)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.attempts], ['failed', 8])
  hubspot.fail = null
  await post('lead-intake', sent)
  await until(async () => (await rowsOf(sent.email))[1]?.status === 'duplicate', 'the resend')
  await later((await rowsOf(sent.email))[0])
  assert.equal((await settled(sent.email, 2))[0].status, 'completed')
})

test('upgrade: a record that Phase 4 left as validated, whatever its attempts, is synced by recovery', async () => {
  const sent = lead(); hubspot.fail = () => 503
  await post('lead-intake', sent)
  const row = await failedSync(sent.email, 1)
  hubspot.fail = null
  await edit(row, { status: 'validated', attempts: 7, errorMessage: null, submittedAt: minutesAgo(600), lastAttemptAt: minutesAgo(600) }); await recover()
  assert.equal((await settled(sent.email))[0].status, 'completed')
})

// Last, because it stops n8n.
test('crash: killing n8n after the deal exists but before it is recorded duplicates nothing', async () => {
  const sent = lead(); let created = false
  hubspot.fail = (method) => { if (method === 'PUT') { created = true; return new Promise(() => {}) } } // never answers
  const killed = until(() => created, 'the deal').then(kill)
  await post('lead-intake', sent); await killed
  hubspot.fail = null
  assert.equal(dealsOf(sent.submissionId).length, 1)
  start(); await waitReady(); await waitHooks()
  const [row] = await rowsOf(sent.email)
  assert.deepEqual([row.status, row.errorMessage], ['classified', null], 'cut off before anything was recorded')
  await later(row); await settled(sent.email)
  assert.deepEqual([contactsOf(sent.email).length, dealsOf(sent.submissionId).length], [1, 1])
  assert.ok(linked(dealsOf(sent.submissionId)[0], contactsOf(sent.email)[0]))
}, { timeout: 120_000 })
