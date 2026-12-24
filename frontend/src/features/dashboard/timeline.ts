import type { AutomationRun } from '../../schemas/automation-run'
import type { FailedStep } from '../../schemas/enums'
import type { Lead } from '../../schemas/lead'
import { draftNotNeededReason, slackNotNeededReason } from './business-rules'
import { statusGroup } from './status'

export type StepState = 'done' | 'failed' | 'waiting' | 'skipped' | 'unknown'

export type Step = {
  key: 'received' | 'validated' | 'classified' | 'scored' | 'hubspot' | 'slack' | 'draft'
  title: string
  state: StepState
  text: string
  note?: string
  /** Only the first step has a time. No other step time is stored. */
  time?: string
  error?: Pick<AutomationRun, 'errorMessage' | 'attempts' | 'executionId'>
}

const failedAt: Record<FailedStep, Step['key']> = {
  'duplicate-check': 'validated',
  scoring: 'scored',
  'crm-sync': 'hubspot',
  'slack-notification': 'slack',
  'reply-draft': 'draft',
}

/** The seven steps of the automation history, from what the lead records. */
export function deriveSteps(lead: Lead, run?: AutomationRun): Step[] {
  const processing = statusGroup(lead.status) === 'processing'
  // Whether a Slack message or a draft is called for is only known once the lead has been decided.
  const decided = lead.score !== null || lead.needsReview

  function step(key: Step['key'], title: string, state: StepState, text: string, note?: string): Step {
    if (lead.failedStep && failedAt[lead.failedStep] === key) {
      const error = run?.failedStep
        ? {
            errorMessage: run.errorMessage,
            attempts: run.attempts,
            executionId: run.executionId,
          }
        : undefined
      const failedNote = key === 'hubspot' ? 'The record may be incomplete.' : undefined
      return { key, title, state: 'failed', text: 'Failed', note: failedNote, error }
    }
    return { key, title, state, text, note }
  }

  function delivery(
    key: 'slack' | 'draft',
    title: string,
    id: string | null,
    doneText: string,
    notNeeded: string | null,
  ): Step {
    if (id) return step(key, title, 'done', doneText)
    if (processing && !decided) return step(key, title, 'waiting', 'Waiting')
    if (decided && notNeeded) return step(key, title, 'skipped', 'Not needed', notNeeded)
    if (processing) return step(key, title, 'waiting', 'Waiting')
    return step(key, title, 'unknown', 'Not recorded')
  }

  return [
    { ...step('received', 'Form received', 'done', 'Done'), time: lead.submittedAt },
    step('validated', 'Validated and checked for duplicates', 'done', 'Done'),
    lead.ai_inquiry_category
      ? step('classified', 'AI classification', 'done', 'Done')
      : lead.status === 'received' || lead.status === 'validated'
        ? step('classified', 'AI classification', 'waiting', 'Waiting')
        : step('classified', 'AI classification', 'unknown', 'No usable result, sent to review'),
    lead.score !== null
      ? step('scored', 'Score calculated', 'done', 'Done')
      : processing && !lead.needsReview
        ? step('scored', 'Score calculated', 'waiting', 'Waiting')
        : step('scored', 'Score calculated', 'skipped', 'Not scored'),
    lead.hubspotContactId
      ? step('hubspot', 'Saved to HubSpot', 'done', 'Done')
      : step('hubspot', 'Saved to HubSpot', 'unknown', 'Not recorded'),
    delivery('slack', 'Slack notification', lead.slackMessageId, 'Sent', slackNotNeededReason(lead)),
    delivery(
      'draft',
      'Reply draft',
      lead.replyDraftId,
      'Draft added as a note in HubSpot. Review it and send it yourself.',
      draftNotNeededReason(lead),
    ),
  ]
}

/** When processing ended, or null while it is still running. */
export function finishedAt(lead: Lead): string | null {
  return statusGroup(lead.status) === 'processing' ? null : lead.processedAt
}
