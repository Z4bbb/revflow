// Runs the exact code stored in the exported workflows, without n8n.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const load = (file) => JSON.parse(readFileSync(new URL(`../../workflows/${file}`, import.meta.url), 'utf8'))
const code = (file, name) => load(file).nodes.find((node) => node.name === name).parameters.jsCode
const input = (rows) => ({ first: () => ({ json: rows[0] }), all: () => rows.map((json) => ({ json })) })

const HOUR = 3_600_000
const at = (ms) => new Date(Date.UTC(2026, 0, 10) + ms).toISOString()

const findOriginal = new Function('$input', '$', code('02-lead-processing.json', 'Look for the original'))
const original = (record, others) =>
  findOriginal(input([...others, record]), () => input([record]))[0].json
const row = (id, over = {}) => ({
  id, submissionId: `s-${id}`, emailNormalized: 'ana@example.com', status: 'validated',
  message: 'We need 25 desks and chairs.', submittedAt: at(id * 1000), ...over,
})

test('the first record is never a duplicate', () => {
  assert.deepEqual(original(row(1), []), { id: 1, isDuplicate: false, originalId: null, hasNewDetails: false })
})
test('same submissionId is a duplicate, at any age', () => {
  assert.equal(original(row(2, { submissionId: 's-1', submittedAt: at(90 * HOUR) }), [row(1)]).originalId, 1)
})
test('same message in other capitals, spacing and width is a duplicate', () => {
  assert.equal(original(row(2, { message: '  WE need\n２５   desks and chairs. ' }), [row(1)]).originalId, 1)
})
test('the 24 hour limit is inclusive', () => {
  const first = row(1, { submittedAt: at(0) })
  assert.equal(original(row(2, { submittedAt: at(24 * HOUR) }), [first]).isDuplicate, true)
  assert.equal(original(row(2, { submittedAt: at(24 * HOUR + 1) }), [first]).isDuplicate, false)
})
test('a known contact with a new message is not a duplicate', () => {
  assert.equal(original(row(2, { message: 'Now we also need a whiteboard.' }), [row(1)]).isDuplicate, false)
})
test('another person with the same message is not a duplicate', () => {
  assert.equal(original(row(2, { emailNormalized: 'ben@example.com' }), [row(1)]).isDuplicate, false)
})
test('simultaneous copies agree on the lowest row, whatever the order', () => {
  const rows = [row(3), row(1), row(2)]
  assert.deepEqual(rows.map((r) => original(r, rows.filter((o) => o !== r)).originalId), [1, null, 1])
})
test('a duplicate is never chosen as the original', () => {
  assert.equal(original(row(3), [row(1, { status: 'duplicate' }), row(2)]).originalId, 2)
})

test('a resend counts as a correction only if an answer changed since the copy before it', () => {
  const first = row(1, { phone: '555-010-0111' })
  const changed = row(2, { phone: '555-010-0222', status: 'duplicate' })
  assert.equal(original(row(2, { phone: '555-010-0111' }), [first]).hasNewDetails, false)
  assert.equal(original(row(2, { phone: null }), [first]).hasNewDetails, false, 'a blank is not a change')
  assert.equal(original(changed, [first]).hasNewDetails, true)
  assert.equal(original(row(3, { phone: '555-010-0111' }), [first, changed]).hasNewDetails, true, 'changed back')
})

const prepare = new Function('$input', '$', code('04-hubspot-sync.json', 'Prepare contact and deal'))
const prepared = (record, others = []) => prepare(input([record, ...others]), () => input([record]))[0].json
const person = { firstName: 'Ana', lastName: 'Reyes', companyName: 'Harbor Lane', duplicateOf: null }

test('HubSpot gets the newest answers, and blanks are never sent', () => {
  const record = row(1, { ...person, phone: '555-010-0111', budgetRange: 'under-1000', timeline: null })
  const resend = row(2, { ...person, status: 'duplicate', duplicateOf: 1, phone: null, budgetRange: '1000-4999' })
  const { contact, dealUpdate } = prepared(record, [resend])
  assert.equal(contact.properties.phone, '555-010-0111')
  assert.equal(dealUpdate.properties.revflow_budget_range, '1000-4999')
  assert.ok(!('revflow_timeline' in dealUpdate.properties))
})
test('a late retry of an old request does not bring back old contact details', () => {
  const old = row(1, { ...person, phone: '555-010-0111', budgetRange: 'under-1000' })
  const newer = row(5, { ...person, phone: '555-010-0999', budgetRange: '20000-plus', message: 'Something else entirely, please.' })
  const { contact, dealUpdate } = prepared(old, [newer])
  assert.equal(contact.properties.phone, '555-010-0999')
  assert.equal(dealUpdate.properties.revflow_budget_range, 'under-1000', 'answers of another inquiry stay out')
})
test('an email address cannot change the request path', () => {
  assert.equal(prepared(row(1, { ...person, emailNormalized: "a/b?c#d+e'@example.com" })).contactPath, "/crm/v3/objects/contacts/a%2Fb%3Fc%23d%2Be'%40example.com?idProperty=email")
})
test('updating a deal never touches its name, pipeline or stage', () => {
  assert.deepEqual(Object.keys(prepared(row(1, person)).dealUpdate.properties), ['description'])
})

test('only answers that can change are tried again, up to 8 times', () => {
  const explain = new Function('$input', '$', code('04-hubspot-sync.json', 'Can it be tried again?'))
  const retried = (statusCode, attempts = 1) => explain(input([{ what: 'deal', statusCode, body: { message: 'ana@example.com' } }]), () => input([{ attempts }]))[0].json
  assert.deepEqual([0, 404, 408, 409, 423, 429, 477, 500, 503].map((s) => retried(s).willRetry), Array(9).fill(true))
  assert.deepEqual([302, 400, 401, 403].map((s) => retried(s).willRetry), Array(4).fill(false))
  assert.deepEqual([retried(503, 7).willRetry, retried(503, 8).willRetry], [true, false])
  assert.ok(!retried(400).errorMessage.includes('@'), 'the answer can repeat personal data')
})

test('recovery waits longer after every failed HubSpot attempt', () => {
  const choose = new Function('$input', code('03-lead-recovery.json', 'Choose what is due'))
  const isDue = (attempts, minutes) => choose(input([{ id: 1, status: 'validated', attempts, lastAttemptAt: new Date(Date.now() - minutes * 60_000).toISOString() }])).length === 1
  for (const [attempts, wait] of [[1, 5], [2, 10], [3, 20], [7, 320], [8, 320]]) assert.deepEqual([isDue(attempts, wait - 1), isDue(attempts, wait + 1)], [false, true], `attempt ${attempts}`)
})

test('the HubSpot setup blames the right thing', () => {
  const check = (statusCode, body, created = [{ what: 'a', statusCode: 409 }]) => new Function('$input', '$', code('06-setup-hubspot.json', 'Check the result'))(input([{ statusCode, body }]), () => input(created))
  assert.equal(check(200, { results: [{ hasUniqueValue: true }] })[0].json.ready, true)
  assert.throws(() => check(429, {}), /answered 429/)
  assert.throws(() => check(200, { results: [{ hasUniqueValue: false }] }), /does not require unique/)
  assert.throws(() => check(200, {}, [{ what: 'a', statusCode: 401 }]), /401 for a/)
})

test('the HubSpot setup offers exactly the answers that the form accepts', () => {
  const properties = new Function(code('06-setup-hubspot.json', 'List properties'))()
  const rules = code('01-lead-intake.json', 'Validate and normalize')
  for (const { json: { property } } of properties.filter((p) => p.json.property.options)) for (const { value } of property.options) assert.ok(rules.includes(`'${value}'`), `${property.name}: ${value}`)
  assert.equal(properties.length, 5)
})

test('recovery waits before it picks up a record', () => {
  const choose = new Function('$input', code('03-lead-recovery.json', 'Choose what is due'))
  const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString()
  const due = choose(input([
    { id: 1, attempts: 0, submittedAt: ago(0.5), lastAttemptAt: null },
    { id: 2, attempts: 0, submittedAt: ago(2), lastAttemptAt: null },
    { id: 3, attempts: 1, submittedAt: ago(60), lastAttemptAt: ago(4) },
    { id: 4, attempts: 1, submittedAt: ago(60), lastAttemptAt: ago(6) },
  ]))
  assert.deepEqual(due.map((item) => item.json.id), [2, 4])
})

test('every step that can fail after a claim records the failure', () => {
  for (const [file, count, target] of [['02-lead-processing.json', 7, 'Record failed attempt'], ['04-hubspot-sync.json', 8, 'Note a local problem']]) {
    const { nodes, connections } = load(file)
    const failing = nodes.filter((node) => node.onError === 'continueErrorOutput').map((node) => node.name)
    assert.equal(failing.length, count, file)
    for (const name of failing) assert.equal(connections[name].main[1]?.[0]?.node, target, name)
  }
})

test('exports hold no pinned data, credentials, or outside connections except HubSpot', () => {
  const allowed = /^n8n-nodes-base\.(stickyNote|manualTrigger|scheduleTrigger|webhook|respondToWebhook|code|if|set|dataTable|executeWorkflow|executeWorkflowTrigger|stopAndError)$/
  for (const file of ['00-setup-storage.json', '01-lead-intake.json', '02-lead-processing.json', '03-lead-recovery.json', '04-hubspot-sync.json', '05-hubspot-request.json', '06-setup-hubspot.json']) {
    const workflow = load(file)
    assert.deepEqual(workflow.pinData, {})
    for (const node of workflow.nodes) {
      if (file.startsWith('05') && node.name === 'Ask HubSpot') assert.match(node.parameters.url, /^=https:\/\/api\.hubapi\.com\{\{/)
      else assert.match(node.type, allowed, `${file}: ${node.name}`)
      assert.equal(node.credentials, undefined)
    }
  }
})
