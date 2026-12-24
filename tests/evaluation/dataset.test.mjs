// Is the dataset itself right? Run: node --test tests/evaluation/dataset.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from '../workflows/n8n-harness.mjs'
import { classified, isRepeat, leads, outcome } from './dataset.mjs'

const byId = new Map(leads.map((lead) => [lead.id, lead]))

test('30 leads in the planned mix, 23 of them classified', () => {
  const groups = Object.fromEntries(Object.entries(Object.groupBy(leads, (l) => l.group)).map(([name, list]) => [name, list.length]))
  assert.deepEqual(groups, { normal: 14, invalid: 4, duplicate: 4, ambiguous: 5, boundary: 3 })
  assert.equal(byId.size, 30); assert.equal(classified.length, 23)
  assert.equal(new Set(classified.flatMap((l) => l.expected.categories)).size, 6, 'every category occurs')
})

test('invented people only: every address is at example.com', () => {
  for (const { id, submission } of leads) assert.match(submission.email, id === 'L16' ? /^p8-l16\.example\.com$/ : /^p8-l\d\d@example\.com$/, id)
})

test('the form rules accept and refuse exactly what is expected', () => {
  const check = new Function('$input', load('01-lead-intake.json').nodes.find((n) => n.name === 'Validate and normalize').parameters.jsCode)
  for (const { id, submission, expected } of leads) {
    const [{ json }] = check({ first: () => ({ json: { headers: { 'content-type': 'application/json' }, body: submission } }) })
    assert.deepEqual(json.errors?.map((e) => e.field) ?? [], expected.fields ?? [], id)
  }
})

test('expected scores, priorities, messages and drafts follow the rules', () => {
  for (const { id, submission, expected } of classified.filter((l) => !l.expected.needsReview)) {
    const { score, priority, slack, draft } = expected
    assert.deepEqual({ score, priority, needsReview: false, slack, draft }, outcome(submission, { ai_inquiry_category: expected.categories[0], intent: expected.intent, confidence: 0.9 }), id)
  }
  assert.deepEqual(['L10', 'L28', 'L29', 'L30'].map((id) => byId.get(id).expected.score), [39, 70, 69, 40])
})

test('repeats differ from their original only where they should', () => {
  const normalize = (text) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
  for (const lead of leads.filter(isRepeat)) {
    const original = byId.get(lead.repeats).submission
    assert.equal(lead.submission.email, original.email); assert.equal(normalize(lead.submission.message), normalize(original.message))
    assert.equal(lead.submission.submissionId === original.submissionId, lead.expected.kind === 'same-id', lead.id)
  }
  assert.equal(new Set(classified.map((l) => l.submission.submissionId)).size, 23)
})
