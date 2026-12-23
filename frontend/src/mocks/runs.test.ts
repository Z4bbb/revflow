import { describe, expect, it } from 'vitest'
import { automationRunSchema } from '../schemas/automation-run'
import { buildSampleLeads } from './leads'
import { buildSampleRuns } from './runs'

const NOW = Date.parse('2026-12-23T04:00:00Z')
const leads = buildSampleLeads(NOW)
const runs = buildSampleRuns(NOW)

describe('sample runs', () => {
  it('has 14 runs that all match the schema', () => {
    expect(runs).toHaveLength(14)
    for (const run of runs) expect(automationRunSchema.parse(run)).toEqual(run)
  })

  it('has one run per lead that matches it, then two without a lead', () => {
    leads.forEach((lead, index) => {
      expect(runs[index]).toMatchObject({
        submissionId: lead.submissionId,
        status: lead.status,
        failedStep: lead.failedStep,
        submittedAt: lead.submittedAt,
      })
    })
    const ids = new Set(leads.map((lead) => lead.submissionId))
    expect(runs.filter((run) => !ids.has(run.submissionId))).toMatchObject([
      { status: 'failed', failedStep: 'crm-sync', attempts: 3 },
      { status: 'classified', failedStep: null },
    ])
  })

  it('gives every failed run a message and three attempts, and no other run either', () => {
    for (const run of runs) {
      expect(run.errorMessage !== null).toBe(run.status === 'failed')
      expect(run.attempts).toBe(run.status === 'failed' ? 3 : null)
    }
  })
})
