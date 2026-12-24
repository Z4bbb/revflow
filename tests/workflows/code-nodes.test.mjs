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
  assert.deepEqual(original(row(1), []), { id: 1, isDuplicate: false, originalId: null })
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
  const { nodes, connections } = load('02-lead-processing.json')
  const failing = nodes.filter((node) => node.onError === 'continueErrorOutput').map((node) => node.name)
  assert.equal(failing.length, 5)
  for (const name of failing) assert.equal(connections[name].main[1]?.[0]?.node, 'Record failed attempt', name)
})

test('exports hold no pinned data, credentials or outside connections', () => {
  const allowed = /^n8n-nodes-base\.(stickyNote|manualTrigger|scheduleTrigger|webhook|respondToWebhook|code|if|dataTable|executeWorkflow|executeWorkflowTrigger|stopAndError)$/
  for (const file of ['00-setup-storage.json', '01-lead-intake.json', '02-lead-processing.json', '03-lead-recovery.json']) {
    const workflow = load(file)
    assert.deepEqual(workflow.pinData, {})
    for (const node of workflow.nodes) {
      assert.match(node.type, allowed, `${file}: ${node.name}`)
      assert.equal(node.credentials, undefined)
    }
  }
})
