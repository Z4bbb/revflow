import type { AutomationRun } from '../../schemas/automation-run'
import type { Priority } from '../../schemas/enums'
import type { Lead } from '../../schemas/lead'
import { isQualified } from './business-rules'

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000

export function isRecent(lead: Lead, now: number): boolean {
  return now - Date.parse(lead.submittedAt) <= SEVEN_DAYS
}

export function leadMetrics(leads: Lead[], now: number) {
  const byPriority: Record<Priority | 'not-scored', number> = {
    high: 0,
    medium: 0,
    low: 0,
    'not-scored': 0,
  }
  for (const lead of leads) byPriority[lead.priority ?? 'not-scored'] += 1

  return {
    total: leads.length,
    recent: leads.filter((lead) => isRecent(lead, now)).length,
    qualified: leads.filter(isQualified).length,
    high: byPriority.high,
    highNeedsReview: leads.filter((lead) => lead.priority === 'high' && lead.needsReview).length,
    needsReview: leads.filter((lead) => lead.needsReview).length,
    byPriority,
  }
}

export const countFailedRuns = (runs: AutomationRun[]) =>
  runs.filter((run) => run.status === 'failed').length

export function newestFirst<T extends { submittedAt: string }>(records: T[]): T[] {
  return [...records].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))
}
