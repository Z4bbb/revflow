import { describe, expect, it } from 'vitest'
import { buildSampleLeads } from '../../mocks/leads'
import { buildSampleRuns } from '../../mocks/runs'
import { isQualified } from './business-rules'
import { countFailedRuns, isRecent, leadMetrics } from './metrics'

const NOW = Date.parse('2026-12-23T04:00:00Z')
const leads = buildSampleLeads(NOW)
const DAY = 24 * 60 * 60 * 1000

const numbers = (predicate: (lead: (typeof leads)[number]) => boolean) =>
  leads.flatMap((lead, index) => (predicate(lead) ? [index + 1] : []))

describe('leadMetrics', () => {
  it('matches the expected results for the sample data', () => {
    expect(leadMetrics(leads, NOW)).toEqual({
      total: 12,
      recent: 9,
      qualified: 7,
      high: 5,
      highNeedsReview: 1,
      needsReview: 3,
      byPriority: { high: 5, medium: 3, low: 3, 'not-scored': 1 },
    })
    expect(countFailedRuns(buildSampleRuns(NOW))).toBe(3)
  })

  it('counts the leads the architecture names', () => {
    expect(numbers(isQualified)).toEqual([1, 2, 3, 7, 9, 10, 11])
    expect(numbers((lead) => !isRecent(lead, NOW))).toEqual([3, 10, 12])
    expect(numbers((lead) => lead.needsReview)).toEqual([6, 8, 12])
  })

  it('includes a lead submitted exactly 7 days ago, and not one a minute older', () => {
    const at = (age: number) => ({ ...leads[0]!, submittedAt: new Date(NOW - age).toISOString() })
    expect(isRecent(at(7 * DAY), NOW)).toBe(true)
    expect(isRecent(at(7 * DAY + 60_000), NOW)).toBe(false)
  })

  it('returns zeros for an empty list', () => {
    expect(leadMetrics([], NOW)).toMatchObject({ total: 0, recent: 0, qualified: 0, high: 0 })
  })
})
