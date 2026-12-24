import { describe, expect, it } from 'vitest'
import dashboardWorkflow from '../../../workflows/09-dashboard-api.json?raw'
import { runsResponseSchema } from '../schemas/automation-run'
import { leadsResponseSchema, type Lead } from '../schemas/lead'

// Runs the code of the exported workflow against the schemas that the dashboard uses. One field that
// does not fit would hide the whole list, so the two must not drift apart.
type Item = { json: Record<string, unknown> }
const { nodes } = JSON.parse(dashboardWorkflow) as { nodes: { name: string; parameters: { jsCode: string } }[] }
const run = (name: string, inputs: Record<string, unknown[] | undefined>, rows: unknown[]) => {
  const items = (list: unknown[] = []) => ({
    isExecuted: list.length > 0,
    all: () => list.map((json) => ({ json })),
    first: () => ({ json: list[0] }),
  })
  const code = nodes.find((node) => node.name === name)!.parameters.jsCode
  const build = new Function('$input', '$', code) as (input: unknown, node: unknown) => Item[]
  return build(items(rows), (node: string) => items(node === 'Read all requests' ? rows : inputs[node]))[0]!.json
}

const at = '2026-12-24T01:00:00.000Z'
const empty = {
  phone: null, companySize: null, budgetRange: null, timeline: null, customer_inquiry_category: null,
  ai_inquiry_category: null, intent: null, summary: null, confidence: null, extracted: null, reviewReason: null,
  score: null, scoreReasons: null, priority: null, hubspotContactId: null, hubspotDealId: null, slackMessageId: null,
  replyDraftId: null, failedStep: null, errorMessage: null, executionId: null, processedAt: null, duplicateOf: null, attempts: 0,
}
const row = (id: number, over: Record<string, unknown> = {}) => ({
  ...empty, id, submissionId: `00000000-0000-4000-8000-${String(id).padStart(12, '0')}`, source: 'website-form', firstName: 'Ana',
  lastName: 'Reyes', email: 'Ana@example.com', emailNormalized: 'ana@example.com', companyName: 'Harbor Lane Studio',
  message: 'We need 25 desks and chairs.', submittedAt: at, status: 'received', ...over,
})
const done = {
  status: 'completed', processedAt: at, hubspotContactId: '7', hubspotDealId: '9', ai_inquiry_category: 'office-setup', intent: 'evaluating',
  summary: 'Wants desks.', confidence: 0.86, extracted: '{"products":["desks"],"quantity":25,"deadline":null}', score: 85,
  scoreReasons: '["Budget: not given (+0)"]', priority: 'high', slackMessageId: '1.2', replyDraftId: '5', executionId: '40', attempts: 1,
}
const account = [{ statusCode: 200, body: { portalId: 12345, uiDomain: 'app.hubspot.com' } }]
const deals = (properties: object = {}) => [{ statusCode: 200, body: { results: [{ id: '9', properties: {
  revflow_ai_inquiry_category: 'office-setup', revflow_ai_intent: 'evaluating', revflow_review_reason: null, hs_priority: 'high', ...properties } }] } }]
const leadsOf = (rows: unknown[], read?: unknown[]): Lead[] =>
  leadsResponseSchema.parse(run('Build the leads', { 'Read the deals': read, 'Read the HubSpot account': account }, rows).body).leads

describe('the dashboard workflow fits the schemas', () => {
  it('at every stage of a lead', () => {
    const rows = [
      row(1), row(2, { status: 'validated' }), row(3, { status: 'classified', reviewReason: 'ai-unavailable' }), row(4, done),
      row(5, { status: 'failed', failedStep: 'crm-sync', errorMessage: 'HubSpot rejected the service key.', attempts: 8, executionId: '41' }),
      row(6, { status: 'received', failedStep: 'slack-notification', errorMessage: 'x', attempts: 0 }),
    ]
    const leads = leadsOf(rows, deals())
    expect(leads.map((lead) => lead.failedStep)).toEqual([null, null, null, null, 'crm-sync', null])
    expect(leads[3]).toMatchObject({ score: 85, hubspotUrl: 'https://app.hubspot.com/contacts/12345/record/0-3/9' })
    const { runs } = runsResponseSchema.parse(run('Build the runs', {}, rows))
    expect(runs.map((item) => item.attempts)).toEqual([null, null, null, null, 8, null])
  })

  it('shows a lead from before Phase 6 as finished, but not one that still waits for Slack', () => {
    const old = { ...done, status: 'synced', score: null, scoreReasons: null, priority: null, slackMessageId: null, replyDraftId: null }
    const rows = [row(1, old), row(2, { ...old, scoreReasons: '[]' })]
    expect(leadsOf(rows, deals()).map((lead) => lead.status)).toEqual(['completed', 'synced'])
    expect(runsResponseSchema.parse(run('Build the runs', {}, rows)).runs.map((item) => item.status)).toEqual(['completed', 'synced'])
  })

  it('shows a lead with a mistyped status as failed, instead of rejecting the whole list', () => {
    const rows = [row(1, { ...done, status: ' failed' }), row(2, done)]
    expect(leadsOf(rows, deals()).map((lead) => lead.status)).toEqual(['failed', 'completed'])
    const [mistyped] = runsResponseSchema.parse(run('Build the runs', {}, rows)).runs
    expect(mistyped).toMatchObject({ status: 'failed', errorMessage: 'The status in n8n is not a valid one.' })
  })

  it('with no rows, which n8n hands over as one empty item', () => {
    expect(leadsOf([{}])).toEqual([])
    expect(run('Build the runs', {}, [{}])).toEqual({ runs: [] })
    expect(run('List their deals', {}, [{}])).toEqual({ hasDeals: false })
  })

  it('when HubSpot offers a priority that RevFlow does not know', () => {
    expect(leadsOf([row(1, done)], deals({ hs_priority: 'urgent' }))[0]!.priority).toBe('high')
  })

  it('shows the new classification while it is on its way to HubSpot', () => {
    const waiting = { ...done, status: 'classified', processedAt: null, ai_inquiry_category: 'support' }
    expect(leadsOf([row(1, waiting)], deals())[0]!.ai_inquiry_category).toBe('support')
  })

  it('asks HubSpot for at most 100 deals at a time', () => {
    const rows = Array.from({ length: 101 }, (_, index) => row(index + 1, { ...done, hubspotDealId: String(index) }))
    const code = nodes.find((node) => node.name === 'List their deals')!.parameters.jsCode
    const batches = new Function('$input', code)({ all: () => rows.map((json) => ({ json })) }) as { json: { request: { inputs: unknown[] } } }[]
    expect(batches.map(({ json }) => json.request.inputs.length)).toEqual([100, 1])
  })
})
