import type { AutomationRun } from '../schemas/automation-run'
import { buildSampleLeads, sampleId } from './leads'

/** 14 sample runs: one per sample lead, then two that have no lead. */

const errorMessages: Partial<Record<string, string>> = {
  [sampleId.L09]: 'Slack did not accept the notification.',
  [sampleId.L10]: 'The Gmail draft could not be created.',
}

export const unlinkedRunId = {
  R13: 'f07a2b5c-9e31-4d68-8c13-000000000013',
  R14: '1d8e4c70-a2b9-4f03-9e14-000000000014',
} as const

export function buildSampleRuns(loadedAt: number): AutomationRun[] {
  const linked: AutomationRun[] = buildSampleLeads(loadedAt).map((lead, index) => ({
    submissionId: lead.submissionId,
    executionId: `sample-${1001 + index}`,
    status: lead.status,
    failedStep: lead.failedStep,
    errorMessage: errorMessages[lead.submissionId] ?? null,
    attempts: lead.failedStep ? 3 : null,
    submittedAt: lead.submittedAt,
    processedAt: lead.processedAt,
  }))

  const failedAt = loadedAt - 60 * 60_000
  return [
    ...linked,
    {
      submissionId: unlinkedRunId.R13,
      executionId: 'sample-1013',
      status: 'failed',
      failedStep: 'crm-sync',
      errorMessage: 'HubSpot did not respond in time.',
      attempts: 3,
      submittedAt: new Date(failedAt).toISOString(),
      processedAt: new Date(failedAt + 90_000).toISOString(),
    },
    {
      submissionId: unlinkedRunId.R14,
      executionId: 'sample-1014',
      status: 'classified',
      failedStep: null,
      errorMessage: null,
      attempts: null,
      submittedAt: new Date(loadedAt - 60_000).toISOString(),
      processedAt: null,
    },
  ]
}
