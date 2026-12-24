// Scoring, the Slack message and the reply draft, end to end, in a throwaway n8n with fake services (n8n-harness.mjs).
// Run: node --test tests/workflows/notifications.integration.mjs   (Docker must be running)
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test, { afterEach } from 'node:test'
import { GOOD } from './fake-deepseek.mjs'
import { minutesAgo, startN8n } from './n8n-harness.mjs'

const { hubspot, deepseek, slack, post, rowsOf, edit, recover, until, settled, lead, waitReady, waitHooks, kill, start } = startN8n({ name: 'revflow-notifications-test', port: 5692 })
afterEach(() => { hubspot.fail = null; deepseek.reply = null; slack.reply = null; slack.token = 'xoxb-fake' })

let n = 0
/** A high priority lead: 30 + 15 + 20 + 15 + 5 = 85. The company name is unique, so that its messages can be counted. */
const hot = (over = {}) => lead({ companyName: `Company ${++n}.`, budgetRange: '20000-plus', timeline: 'within-30-days', companySize: '11-50', ...over })
const dealOf = (sent) => [...hubspot.deals.values()].find((d) => d.properties.revflow_submission_id === sent.submissionId)
const draftsOf = (sent) => [...hubspot.notes.values()].filter((note) => note.deals.includes(dealOf(sent).id))
const failedTry = (email, attempts) => until(async () => { const [r] = await rowsOf(email); return r?.status === 'synced' && r.errorMessage && r.attempts === attempts && r }, `failed try ${attempts}`)
const later = async (row, minutes = 6) => { await edit(row, { lastAttemptAt: minutesAgo(minutes) }); await recover() }
const counts = (sent) => [slack.about(sent.companyName).length, draftsOf(sent).length]

test('normal: a strong lead is scored, posted once, and gets one reply draft', async () => {
  const sent = hot({ firstName: 'Mara', phone: '555-010-0101', companyName: 'Harbor & Lane' })
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.score, row.priority, row.failedStep, row.errorMessage], ['completed', 85, 'high', null, null])
  assert.deepEqual(JSON.parse(row.scoreReasons), ['Budget: $20,000 or more (+30)', 'Intent: Evaluating (+15)', 'Timeline: Within 30 days (+20)', 'Category: Office setup (+15)', 'Company size: 11 to 50 (+5)'])
  const { properties } = dealOf(sent)
  assert.deepEqual([properties.revflow_score, properties.hs_priority], ['85', 'high'])
  assert.match(properties.revflow_ai_notes, /Score: 85 of 100\nBudget: \$20,000 or more \(\+30\)/)

  const [message] = slack.about('Harbor &amp; Lane')
  assert.equal(row.slackMessageId, '1766500000.000001')
  const text = JSON.stringify(message)
  assert.ok(text.includes(`<https://app.hubspot.com/contacts/12345/record/0-3/${row.hubspotDealId}|`))
  assert.ok(text.includes('High (85 of 100)'))
  for (const secret of [sent.email, '555-010-0101', 'Mara', sent.message]) assert.ok(!text.includes(secret), `Slack got ${secret}`)

  const [draft] = draftsOf(sent)
  assert.equal(row.replyDraftId, draft.id)
  assert.deepEqual(draft.contacts, [row.hubspotContactId])
  assert.match(draft.body, /RevFlow reply draft: not sent/)
  assert.ok(draft.body.includes('Hi Mara,') && draft.body.includes(sent.email))
  assert.ok(!/\$|discount|in stock|deliver(y|ed) (by|on|within)/i.test(draft.body), 'promises nothing')
})

test('low priority: scored, but neither posted nor drafted', async () => {
  const sent = lead({ companyName: 'Quiet Corner' }); await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.score, row.priority, row.slackMessageId, row.replyDraftId], ['completed', 30, 'low', null, null])
  assert.deepEqual(counts(sent), [0, 0])
})

test('review: posted to Slack, but no draft', async () => {
  const sent = hot(); deepseek.reply = () => ({ ...GOOD, confidence: 0.5 })
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.score, ...counts(sent)], ['completed', 85, 1, 0])
  assert.match(JSON.stringify(slack.about(sent.companyName)), /Needs review:\* the AI was not confident/)
})

test('no usable AI answer: not scored, posted for review, no draft', async () => {
  const sent = hot(); deepseek.reply = () => 'nonsense'
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.score, row.priority, row.scoreReasons, ...counts(sent)], ['completed', null, null, '[]', 1, 0])
  assert.ok(!('revflow_score' in dealOf(sent).properties) && !('hs_priority' in dealOf(sent).properties))
  assert.match(JSON.stringify(slack.about(sent.companyName)), /not scored/)
})

test('support: a strong score still gets no reply draft', async () => {
  const sent = hot({ companySize: '201+' }); deepseek.reply = () => ({ ...GOOD, ai_inquiry_category: 'support' })
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.priority, ...counts(sent)], ['high', 1, 0])
})

test('duplicate: five copies at once cause one message and one draft', async () => {
  const sent = hot(); await Promise.all(Array.from({ length: 5 }, () => post('lead-intake', sent)))
  await settled(sent.email, 5)
  assert.deepEqual(counts(sent), [1, 1])
})

test('correction: a new budget changes the score, but nothing is posted or drafted again', async () => {
  const sent = hot(); await post('lead-intake', sent); await settled(sent.email)
  await post('lead-intake', { ...sent, submissionId: randomUUID(), budgetRange: '1000-4999' })
  await until(async () => (await rowsOf(sent.email))[0].score === 67, 'the new score')
  const [row] = await settled(sent.email, 2)
  assert.deepEqual([row.status, row.priority, dealOf(sent).properties.revflow_score, dealOf(sent).properties.hs_priority, ...counts(sent)], ['completed', 'medium', '67', 'medium', 1, 1])
})

test('correction: a priority that sales changed in HubSpot stays if the score did not change', async () => {
  const sent = hot({ phone: '555-010-0111' }); await post('lead-intake', sent); await settled(sent.email)
  dealOf(sent).properties.hs_priority = 'low'
  await post('lead-intake', { ...sent, submissionId: randomUUID(), phone: '555-010-0222' })
  await until(() => [...hubspot.contacts.values()].some((c) => c.properties.email === sent.email && c.properties.phone === '555-010-0222'), 'the new phone')
  await settled(sent.email, 2)
  assert.deepEqual([dealOf(sent).properties.hs_priority, ...counts(sent)], ['low', 1, 1])
})

test('hostile company name: it cannot mention anyone or fake a link in Slack', async () => {
  const sent = hot({ companyName: '<!channel> <https://evil.example.com|HubSpot>' }); await post('lead-intake', sent)
  await settled(sent.email)
  const [message] = slack.about('evil.example.com')
  assert.ok(!/<!|<https:\/\/evil/.test(JSON.stringify(message)))
  assert.equal(message.blocks[0].text.type, 'plain_text')
})

test('Slack limits requests: tried again later, and the draft does not wait for it', async () => {
  const sent = hot(); slack.reply = () => 429
  await post('lead-intake', sent)
  const row = await failedTry(sent.email, 1)
  assert.deepEqual([row.failedStep, row.slackMessageId, ...counts(sent)], ['slack-notification', null, 0, 1])
  slack.reply = null; await later(row)
  assert.equal((await settled(sent.email))[0].status, 'completed')
  assert.deepEqual(counts(sent), [1, 1])
})

test('Slack refuses: failed and visible, the lead is safe, and it can be sent after the repair', async () => {
  for (const code of ['not_in_channel', 'invalid_auth']) {
    const sent = hot(); if (code === 'invalid_auth') slack.token = 'rotated'; else slack.reply = () => code
    await post('lead-intake', sent)
    const [row] = await settled(sent.email)
    assert.deepEqual([row.status, row.failedStep, row.slackMessageId, ...counts(sent)], ['failed', 'slack-notification', null, 0, 1])
    assert.ok(row.errorMessage.includes(code) && row.hubspotDealId)
    slack.reply = null; slack.token = 'xoxb-fake'
    await later({ ...row, status: 'synced', attempts: 0 })
    assert.equal((await settled(sent.email))[0].status, 'completed')
    assert.deepEqual(counts(sent), [1, 1])
  }
})

test('Slack does not confirm: marked failed and never posted twice, even if the customer resends', async () => {
  const sent = hot(); slack.reply = () => 'lose-answer'
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.failedStep, row.slackMessageId, ...counts(sent)], ['failed', 'slack-notification', 'sending', 1, 1])
  assert.match(row.errorMessage, /Check the channel/)
  slack.reply = null
  await post('lead-intake', sent)
  await until(async () => (await rowsOf(sent.email))[1]?.status === 'duplicate', 'the resend')
  await later((await rowsOf(sent.email))[0])
  await settled(sent.email, 2)
  assert.deepEqual(counts(sent), [1, 1])
})

test('draft: a HubSpot failure is tried again, and a lost answer does not add a second one', async () => {
  for (const failure of [503, 'lose-answer']) {
    const sent = hot(); hubspot.fail = (_, path) => (path.endsWith('/objects/notes') ? failure : undefined)
    await post('lead-intake', sent)
    const row = await failedTry(sent.email, 1)
    assert.deepEqual([row.failedStep, row.replyDraftId, slack.about(sent.companyName).length], ['reply-draft', null, 1])
    hubspot.fail = null; await later(row)
    const [done] = await settled(sent.email)
    assert.equal(done.status, 'completed'); assert.equal(done.replyDraftId, draftsOf(sent)[0].id)
    assert.deepEqual(counts(sent), [1, 1])
  }
})

test('draft: a missing HubSpot permission is not retried', async () => {
  const sent = hot(); hubspot.fail = (_, path) => (path.includes('/notes') ? 403 : undefined)
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.deepEqual([row.status, row.failedStep, ...counts(sent)], ['failed', 'reply-draft', 1, 0])
  assert.match(row.errorMessage, /permission for notes/)
})

test('no HubSpot link: the message goes out without it', async () => {
  const sent = hot(); hubspot.fail = (_, path) => (path.startsWith('/account-info') ? 403 : undefined)
  await post('lead-intake', sent)
  const [row] = await settled(sent.email)
  assert.equal(row.status, 'completed')
  assert.ok(JSON.stringify(slack.about(sent.companyName)).includes(`HubSpot deal ${row.hubspotDealId}`))
})

// Last, because it stops n8n.
test('crash: killing n8n while Slack is asked never posts twice, and the draft is still written', async () => {
  const sent = hot(); let asked = false
  slack.reply = () => { asked = true; return new Promise(() => {}) } // never answers
  const killed = until(() => asked, 'the message').then(kill)
  await post('lead-intake', sent); await killed
  slack.reply = null
  start(); await waitReady(); await waitHooks()
  const [row] = await rowsOf(sent.email)
  assert.deepEqual([row.status, row.slackMessageId], ['synced', 'sending'])
  await later(row)
  const [done] = await settled(sent.email)
  assert.deepEqual([done.status, done.failedStep, ...counts(sent)], ['failed', 'slack-notification', 0, 1])
}, { timeout: 120_000 })
