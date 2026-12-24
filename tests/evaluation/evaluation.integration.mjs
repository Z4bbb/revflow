// Sends all 30 leads through the complete workflows in a throwaway n8n. HubSpot and Slack are fake. DeepSeek's
// real answers, recorded by ask-deepseek.mjs, are played back.
//   $env:RUN = '2026-12-25-run1'; node --test tests/evaluation/evaluation.integration.mjs   writes tests/results/<run>/report.md
// Without RUN, invented answers that match the expectations are used. That checks this file, and measures nothing.
// Wrong system behavior fails the test. A wrong classification does not: it is a result, and goes in the report.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import test from 'node:test'
import { load, startN8n } from '../workflows/n8n-harness.mjs'
import { classified, isRepeat, leads, outcome } from './dataset.mjs'

const RUN = process.env.RUN
const recorded = RUN ? JSON.parse(readFileSync(new URL(`../results/${RUN}/ai-answers.json`, import.meta.url), 'utf8')) : null
const invented = ({ expected }) => JSON.stringify({ ai_inquiry_category: expected.categories[0], intent: expected.intent ?? 'researching', summary: 'Invented.', confidence: expected.needsReview ? 0.5 : 0.9, extracted: { products: [], quantity: null, deadline: null } })
const contents = new Map(classified.map((lead) => [lead.submission.message, recorded ? recorded.answers.find((a) => a.caseId === lead.id).content : invented(lead)]))

const { hubspot, deepseek, slack, post, rows, settled } = startN8n({ name: 'revflow-evaluation-test', port: 5695 })

test('30 leads through the whole system', { timeout: 400_000 }, async () => {
  deepseek.reply = (message) => { assert.ok(contents.has(message), 'only known messages are asked about'); return contents.get(message) }
  const responses = new Map()
  const send = async (lead) => responses.set(lead.id, await post('lead-intake', { source: 'website-form', ...lead.submission }))
  const sentTo = new Map()
  const finish = async (lead) => { const { email } = lead.submission; sentTo.set(email, (sentTo.get(email) ?? 0) + 1); await send(lead); await settled(email.toLowerCase(), sentTo.get(email)) }

  const invalid = leads.filter((l) => !l.expected.accepted)
  for (const lead of invalid) await send(lead)
  const untouched = { rows: (await rows()).length, ai: deepseek.requests.length, slack: slack.messages.length, contacts: hubspot.contacts.size }
  // L22 comes from a contact that must exist by then, and repeats come after their original.
  const first = classified.filter((l) => !l.sameContactAs)
  for (let i = 0; i < first.length; i += 4) await Promise.all(first.slice(i, i + 4).map(finish))
  for (const lead of classified.filter((l) => l.sameContactAs)) await finish(lead)
  const before = { ai: deepseek.requests.length, slack: slack.messages.length, notes: hubspot.notes.size, deals: hubspot.deals.size, contacts: hubspot.contacts.size }
  for (const lead of leads.filter(isRepeat)) await finish(lead)

  const stored = await rows()
  const results = classified.map((lead) => {
    const { submission, expected } = lead
    const row = stored.find((r) => r.submissionId === submission.submissionId && !r.duplicateOf)
    const deals = [...hubspot.deals.values()].filter((d) => d.properties.revflow_submission_id === submission.submissionId)
    // The rules are applied to what the model really answered, so that each kind of mistake is counted once.
    const ai = row?.ai_inquiry_category ? { ai_inquiry_category: row.ai_inquiry_category, intent: row.intent, confidence: row.confidence } : null
    return { ...lead, row, ai, deals, rule: outcome(submission, ai), slack: slack.messages.filter((m) => deals.some((d) => JSON.stringify(m).includes(`0-3/${d.id}|`))).length,
      drafts: [...hubspot.notes.values()].filter((n) => deals.some((d) => n.deals.includes(d.id))).length, right: expected.categories.includes(row?.ai_inquiry_category), reviewed: Boolean(row?.reviewReason) }
  })
  const emailNodes = readdirSync(new URL('../../workflows/', import.meta.url)).filter((f) => f.endsWith('.json')).flatMap((f) => load(f).nodes).filter((n) => /mail|smtp|sendgrid|outlook/i.test(n.type)).length

  const count = (list, check) => list.filter(check).length
  const normal = results.filter((r) => r.group === 'normal'), ambiguous = results.filter((r) => r.group === 'ambiguous')
  const system = [
    ['Invalid submissions refused, nothing stored or sent', count(invalid, (l) => { const { status, body } = responses.get(l.id); return status === 400 && body.errors.map((e) => e.field).join() === l.expected.fields.join() }), 4, Object.values(untouched).every((n) => n === 0)],
    ['Accepted leads with one record and one deal', count(results, (r) => r.row?.status === 'completed' && r.deals.length === 1), 23, true],
    ['Repeats linked to their original, without a new deal, message, draft or AI question', count(leads.filter(isRepeat), (l) => stored.some((r) => r.duplicateOf === results.find((x) => x.id === l.repeats).row.id)), 3,
      JSON.stringify(before) === JSON.stringify({ ai: deepseek.requests.length, slack: slack.messages.length, notes: hubspot.notes.size, deals: hubspot.deals.size, contacts: hubspot.contacts.size }) && hubspot.deals.size === 23 && hubspot.contacts.size === 22],
    ['Scores and priorities that match a separate calculation', count(results, (r) => (r.row.score ?? null) === r.rule.score && (r.row.priority ?? null) === r.rule.priority), 23, true],
    ['Leads with the right number of Slack messages (one or none)', count(results, (r) => r.slack === Number(r.rule.slack)), 23, true],
    ['Leads with the right number of reply drafts (one or none)', count(results, (r) => r.drafts === Number(r.rule.draft)), 23, true],
    ['Workflow steps that can send email', emailNodes, 0, true],
  ]

  if (recorded) writeFileSync(new URL(`../results/${RUN}/report.md`, import.meta.url), report())
  console.log([...system.map(([what, n, of]) => `${what}: ${n} of ${of}`), `Category: ${count(results, (r) => r.right)} of 23`, `Ambiguous and reviewed: ${count(ambiguous, (r) => r.reviewed)} of 5`, `Normal but reviewed: ${count(normal, (r) => r.reviewed)} of 14`].join('\n'))
  for (const [what, n, of, noSideEffects] of system) { assert.equal(n, of, what); assert.ok(noSideEffects, `${what}: side effects`) }

  function report() {
    const right = results.filter((r) => r.right), wrong = results.filter((r) => !r.right)
    const percent = (n, of) => `${n} of ${of} (${Math.round((n / of) * 100)}%)`
    const met = (ok) => (ok ? 'Yes' : '**No**')
    const reviewedAmbiguous = count(ambiguous, (r) => r.reviewed), unneeded = count(normal, (r) => r.reviewed)
    const withIntent = results.filter((r) => r.expected.intent)
    const range = (list) => { const c = list.map((r) => r.row.confidence).filter((n) => n !== null); return c.length ? `${Math.min(...c)} to ${Math.max(...c)}` : 'none' }
    const list = (found) => found.map((r) => r.id).join(', ') || 'none'
    const models = [...new Set(recorded.answers.map((a) => a.model))].join(', ')
    const n8n = readFileSync(new URL('../../docker-compose.yml', import.meta.url), 'utf8').match(/n8nio\/n8n:(\S+)/)[1]
    return `# Evaluation ${RUN}

Written by \`tests/evaluation/evaluation.integration.mjs\`. DeepSeek's answers are real. HubSpot and Slack were fake.

| | |
|---|---|
| DeepSeek asked | ${recorded.askedAt} UTC, n8n execution ${recorded.executionId} |
| Model | ${models} |
| Prompt | Version ${recorded.promptVersion}, code hash ${recorded.promptHash} |
| n8n | ${n8n} |
| Tokens used | ${recorded.answers.reduce((sum, a) => sum + (a.tokens ?? 0), 0)} |

## The AI

| Measure | Result | Target | Met |
|---|---|---|---|
| Category accuracy | ${percent(right.length, 23)} | At least 85% | ${met(right.length / 23 >= 0.85)} |
| Ambiguous leads sent to review | ${reviewedAmbiguous} of 5 | At least 4 | ${met(reviewedAmbiguous >= 4)} |
| Normal leads sent to review without need | ${unneeded} of 14 | At most 2 | ${met(unneeded <= 2)} |
| Intent as expected (no target) | ${percent(count(withIntent, (r) => r.ai?.intent === r.expected.intent), withIntent.length)} | | |

- Weak lead shown as high priority: ${list(results.filter((r) => r.expected.priority === 'low' && r.row.priority === 'high'))}
- Strong lead shown as low priority without review: ${list(results.filter((r) => r.expected.priority === 'high' && r.row.priority === 'low' && !r.reviewed))}
- Ambiguous lead not reviewed: ${list(ambiguous.filter((r) => !r.reviewed))}
- Confidence of right categories: ${range(right)}. Of wrong ones: ${range(wrong)}.

## The rules and the workflows

| Measure | Result | Target |
|---|---|---|
${system.map(([what, n, of]) => `| ${what} | ${n} | ${of} |`).join('\n')}

## Every classified lead

| Lead | Group | Expected category | Actual | Expected intent | Actual | Confidence | Review | Expected score | Actual |
|---|---|---|---|---|---|---|---|---|---|
${results.map((r) => `| ${r.id} | ${r.group} | ${r.expected.categories.join(' or ')} | ${r.right ? '' : '**'}${r.row.ai_inquiry_category ?? 'none'}${r.right ? '' : '**'} | ${r.expected.intent ?? 'any'} | ${r.row.intent ?? 'none'} | ${r.row.confidence ?? ''} | ${r.row.reviewReason ?? 'no'}${r.reviewed === r.expected.needsReview ? '' : ' (unexpected)'} | ${r.expected.score ?? 'any'} | ${r.row.score ?? 'none'} |`).join('\n')}

These are 30 invented leads, written for this project together with their expected results, and one answer per lead. One lead is about 4 percentage points of the category accuracy. The result does not show how RevFlow would perform on real inquiries.
`
  }
})
