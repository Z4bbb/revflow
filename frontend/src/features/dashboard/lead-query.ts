import { inquiryCategorySchema, prioritySchema } from '../../schemas/enums'
import type { Lead } from '../../schemas/lead'
import { isQualified } from './business-rules'
import { isRecent } from './metrics'
import { parsePage } from './paging'
import { statusGroup } from './status'

export const priorityFilters = [...prioritySchema.options, 'not-scored'] as const
export const categoryFilters = [...inquiryCategorySchema.options, 'not-classified'] as const
export const statusFilters = ['processing', 'processed', 'failed'] as const
export const showFilters = ['review', 'qualified', 'recent'] as const
export const sortKeys = ['received', 'company', 'priority', 'score'] as const

export type SortKey = (typeof sortKeys)[number]
export type SortDirection = 'asc' | 'desc'

export type LeadQuery = {
  q: string
  priority: (typeof priorityFilters)[number] | null
  category: (typeof categoryFilters)[number] | null
  status: (typeof statusFilters)[number] | null
  show: (typeof showFilters)[number] | null
  sort: SortKey
  dir: SortDirection
  page: number
}

export const defaultDirection: Record<SortKey, SortDirection> = {
  received: 'desc',
  company: 'asc',
  priority: 'desc',
  score: 'desc',
}

export function oneOf<T extends string>(allowed: readonly T[], value: string | null): T | null {
  return allowed.find((item) => item === value) ?? null
}

/** Unknown values in the URL are ignored. */
export function parseLeadQuery(params: URLSearchParams): LeadQuery {
  const sort = oneOf(sortKeys, params.get('sort')) ?? 'received'
  return {
    q: params.get('q') ?? '',
    priority: oneOf(priorityFilters, params.get('priority')),
    category: oneOf(categoryFilters, params.get('category')),
    status: oneOf(statusFilters, params.get('status')),
    show: oneOf(showFilters, params.get('show')),
    sort,
    dir: oneOf(['asc', 'desc'], params.get('dir')) ?? defaultDirection[sort],
    page: parsePage(params.get('page')),
  }
}

export function countSelectFilters(query: LeadQuery): number {
  return [query.priority, query.category, query.status, query.show].filter(Boolean).length
}

export const hasFilters = (query: LeadQuery) =>
  query.q.trim() !== '' || countSelectFilters(query) > 0

function matchesSearch(lead: Lead, q: string): boolean {
  const needle = q.trim().toLowerCase()
  return [lead.companyName, `${lead.firstName} ${lead.lastName}`, lead.email].some((value) =>
    value.toLowerCase().includes(needle),
  )
}

export function filterLeads(leads: Lead[], query: LeadQuery, now: number): Lead[] {
  const { q, priority, category, status, show } = query
  return leads.filter(
    (lead) =>
      matchesSearch(lead, q) &&
      (!priority || (lead.priority ?? 'not-scored') === priority) &&
      (!category || (lead.ai_inquiry_category ?? 'not-classified') === category) &&
      (!status ||
        statusGroup(lead.status) === (status === 'processed' ? 'completed' : status)) &&
      (show !== 'review' || lead.needsReview) &&
      (show !== 'qualified' || isQualified(lead)) &&
      (show !== 'recent' || isRecent(lead, now)),
  )
}

const priorityRank = { low: 1, medium: 2, high: 3 }

function sortValue(lead: Lead, sort: SortKey): string | number | null {
  if (sort === 'company') return lead.companyName
  if (sort === 'score') return lead.score
  if (sort === 'priority') return lead.priority ? priorityRank[lead.priority] : null
  return Date.parse(lead.submittedAt)
}

/** Leads without a value come last in both directions. Ties go to the newest. */
export function sortLeads(leads: Lead[], sort: SortKey, dir: SortDirection): Lead[] {
  const sign = dir === 'asc' ? 1 : -1
  return [...leads].sort((a, b) => {
    const left = sortValue(a, sort)
    const right = sortValue(b, sort)
    let order = 0
    if (left === null || right === null) {
      order = Number(left === null) - Number(right === null)
    } else if (typeof left === 'string') {
      order = sign * left.localeCompare(String(right), 'en', { sensitivity: 'base' })
    } else {
      order = sign * (left - Number(right))
    }
    return order || Date.parse(b.submittedAt) - Date.parse(a.submittedAt)
  })
}

/**
 * New URL parameters after a change. Anything except a page change returns to
 * page 1. Other parameters, such as `mock`, are kept.
 */
export function updateParams(
  params: URLSearchParams,
  changes: Record<string, string | null>,
): URLSearchParams {
  const next = new URLSearchParams(params)
  if (!('page' in changes)) next.delete('page')
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === '') next.delete(key)
    else next.set(key, value)
  }
  return next
}

export function clearFilters(params: URLSearchParams): URLSearchParams {
  return updateParams(params, { q: null, priority: null, category: null, status: null, show: null })
}
