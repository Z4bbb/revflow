import { describe, expect, it } from 'vitest'
import { buildSampleLeads } from '../../mocks/leads'
import {
  clearFilters,
  filterLeads,
  hasFilters,
  parseLeadQuery,
  sortLeads,
  updateParams,
} from './lead-query'
import { leadMetrics } from './metrics'
import { PAGE_SIZE, paginate } from './paging'

const NOW = Date.parse('2026-12-23T04:00:00Z')
const leads = buildSampleLeads(NOW)

const query = (search: string) => parseLeadQuery(new URLSearchParams(search))
const number = (id: string) => leads.findIndex((lead) => lead.submissionId === id) + 1
const found = (search: string) =>
  filterLeads(leads, query(search), NOW).map((lead) => number(lead.submissionId))

describe('parseLeadQuery', () => {
  it('ignores unknown values', () => {
    expect(
      query('priority=urgent&category=x&status=done&show=all&sort=email&dir=up&page=-2'),
    ).toEqual({
      q: '',
      priority: null,
      category: null,
      status: null,
      show: null,
      sort: 'received',
      dir: 'desc',
      page: 1,
    })
  })

  it('defaults the direction to suit the column', () => {
    expect(query('sort=company').dir).toBe('asc')
    expect(query('sort=score').dir).toBe('desc')
  })
})

describe('filterLeads', () => {
  it('searches company, name and email in any case, but not the message', () => {
    expect(found('q=harbor')).toEqual([3, 11])
    expect(found('q=ANDREA+SAL')).toEqual([1])
    expect(found('q=kristine.uy@')).toEqual([6])
    expect(found('q=armrests')).toEqual([])
    expect(found('q=+++')).toHaveLength(12)
  })

  it('combines filters with AND', () => {
    expect(found('priority=high&show=review')).toEqual([6])
    expect(found('priority=high&category=bulk-order&status=failed')).toEqual([9])
    expect(found('priority=low&category=office-setup')).toEqual([])
  })

  it('has filters for unscored, unclassified and each status', () => {
    expect(found('priority=not-scored')).toEqual([8])
    expect(found('category=not-classified')).toEqual([8])
    expect(found('status=processing')).toEqual([11])
    expect(found('status=failed')).toEqual([9, 10])
    expect(found('status=processed')).toHaveLength(9)
  })

  it('returns the same counts as the Overview for each of its links', () => {
    const metrics = leadMetrics(leads, NOW)
    expect(found('')).toHaveLength(metrics.total)
    expect(found('show=recent')).toHaveLength(metrics.recent)
    expect(found('show=qualified')).toHaveLength(metrics.qualified)
    expect(found('priority=high')).toHaveLength(metrics.high)
    expect(found('priority=high&show=review')).toHaveLength(metrics.highNeedsReview)
    expect(found('show=review')).toHaveLength(metrics.needsReview)
    for (const [priority, count] of Object.entries(metrics.byPriority)) {
      expect(found(`priority=${priority}`)).toHaveLength(count)
    }
  })
})

describe('sortLeads', () => {
  const order = (search: string) => {
    const { sort, dir } = query(search)
    return sortLeads(leads, sort, dir).map((lead) => number(lead.submissionId))
  }

  it('is newest first by default', () => {
    expect(order('')).toEqual([11, 1, 8, 6, 9, 2, 7, 4, 5, 10, 12, 3])
  })

  it('puts unscored leads last in both directions', () => {
    expect(order('sort=score&dir=desc')).toEqual([1, 6, 11, 9, 2, 7, 10, 3, 4, 5, 12, 8])
    expect(order('sort=score&dir=asc')).toEqual([12, 5, 4, 3, 10, 7, 2, 9, 11, 6, 1, 8])
  })

  it('sorts priority high to low, with ties going to the newest', () => {
    expect(order('sort=priority')).toEqual([11, 1, 6, 9, 2, 7, 10, 3, 4, 5, 12, 8])
    expect(order('sort=priority&dir=asc')).toEqual([4, 5, 12, 7, 10, 3, 11, 1, 6, 9, 2, 8])
  })

  it('sorts by company name', () => {
    const names = sortLeads(leads, 'company', 'asc').map((lead) => lead.companyName)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })
})

describe('paginate', () => {
  const records = Array.from({ length: 60 }, (_, index) => index)

  it('returns 25 rows per page', () => {
    expect(paginate(records, 3)).toMatchObject({ page: 3, pageCount: 3 })
    expect(paginate(records, 3).rows).toHaveLength(60 - 2 * PAGE_SIZE)
  })

  it('moves a page out of range to one that exists', () => {
    expect(paginate(records, 99).page).toBe(3)
    expect(paginate(records, 0).page).toBe(1)
    expect(paginate([], 4)).toEqual({ rows: [], page: 1, pageCount: 1 })
  })
})

describe('updating the URL', () => {
  const start = new URLSearchParams('mock=many&priority=high&page=2&sort=score')

  it('returns to page 1 on a change of filter or sort, and keeps mock', () => {
    expect(updateParams(start, { status: 'failed' }).toString()).toBe(
      'mock=many&priority=high&sort=score&status=failed',
    )
    expect(updateParams(start, { page: '3' }).get('page')).toBe('3')
  })

  it('clears filters but keeps sort and mock', () => {
    const cleared = clearFilters(start)
    expect(cleared.toString()).toBe('mock=many&sort=score')
    expect(hasFilters(parseLeadQuery(cleared))).toBe(false)
  })
})
