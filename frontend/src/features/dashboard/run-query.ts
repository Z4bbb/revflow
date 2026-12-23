import type { AutomationRun } from '../../schemas/automation-run'
import type { Lead } from '../../schemas/lead'
import { oneOf, statusFilters } from './lead-query'
import { newestFirst } from './metrics'
import { parsePage } from './paging'
import { statusGroup } from './status'
import type { Resource } from './use-resource'

export function parseRunQuery(params: URLSearchParams) {
  return { status: oneOf(statusFilters, params.get('status')), page: parsePage(params.get('page')) }
}

export function filterRuns(
  runs: AutomationRun[],
  status: (typeof statusFilters)[number] | null,
): AutomationRun[] {
  const wanted = status === 'processed' ? 'completed' : status
  return newestFirst(wanted ? runs.filter((run) => statusGroup(run.status) === wanted) : runs)
}

export type RunLead = { lead: Lead } | { lead: null; note: string | null }

/** A missing lead means "not in HubSpot" only when the lead list is complete and current. */
export function findRunLead(
  run: AutomationRun,
  leads: Pick<Resource<Lead[]>, 'data' | 'failed' | 'pending'>,
): RunLead {
  const lead = leads.data?.find((candidate) => candidate.submissionId === run.submissionId)
  if (lead) return { lead }
  if (leads.pending) return { lead: null, note: 'Loading lead details' }
  if (leads.failed || !leads.data) return { lead: null, note: 'Lead details unavailable' }
  if (statusGroup(run.status) === 'processing') return { lead: null, note: 'Not in HubSpot yet' }
  return {
    lead: null,
    note:
      run.status === 'failed'
        ? 'No complete HubSpot record. Find the execution in n8n to recover it.'
        : 'No complete HubSpot record',
  }
}
