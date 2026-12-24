import { describe, expect, it } from 'vitest'
import { buildSampleLeads } from '../../mocks/leads'
import { buildSampleRuns } from '../../mocks/runs'
import type { Lead } from '../../schemas/lead'
import { deriveSteps, finishedAt } from './timeline'

const NOW = Date.parse('2026-12-23T04:00:00Z')
const leads = buildSampleLeads(NOW)
const runs = buildSampleRuns(NOW)
const lead = (number: number) => leads[number - 1]!

const states = (target: Lead) =>
  Object.fromEntries(deriveSteps(target).map((step) => [step.key, step.state]))
const find = (target: Lead, key: string) =>
  deriveSteps(target, runs.find((run) => run.submissionId === target.submissionId)).find(
    (step) => step.key === key,
  )

describe('deriveSteps', () => {
  it('has seven steps in order, with a time only on the first', () => {
    for (const target of leads) {
      const steps = deriveSteps(target)
      expect(steps.map((step) => step.key)).toEqual([
        'received',
        'validated',
        'classified',
        'scored',
        'hubspot',
        'slack',
        'draft',
      ])
      expect(steps.filter((step) => step.time)).toEqual([steps[0]])
    }
  })

  it('marks every step done for a fully processed lead', () => {
    expect(new Set(Object.values(states(lead(1))))).toEqual(new Set(['done']))
    expect(find(lead(1), 'draft')?.text).toBe('Draft added as a note in HubSpot. Review it and send it yourself.')
    expect(finishedAt(lead(1))).toBe(lead(1).processedAt)
  })

  it('shows HubSpot done and Slack failed, with the run details', () => {
    expect(states(lead(9))).toMatchObject({ hubspot: 'done', slack: 'failed', draft: 'done' })
    expect(find(lead(9), 'slack')?.error).toEqual({
      errorMessage: 'Slack did not accept the notification.',
      attempts: 3,
      executionId: 'sample-1009',
    })
  })

  it('works without a run record', () => {
    const slack = deriveSteps(lead(9)).find((step) => step.key === 'slack')
    expect(slack).toMatchObject({ state: 'failed' })
    expect(slack?.error).toBeUndefined()
  })

  it('shows a failed HubSpot update even when a contact was written', () => {
    const partial: Lead = {
      ...lead(1),
      status: 'failed',
      failedStep: 'crm-sync',
      slackMessageId: null,
      replyDraftId: null,
    }
    expect(find(partial, 'hubspot')).toMatchObject({
      state: 'failed',
      note: 'The record may be incomplete.',
    })
    expect(states(partial)).toMatchObject({ slack: 'unknown', draft: 'unknown' })
  })

  it('gives a reason for each step that is not needed', () => {
    expect(find(lead(5), 'slack')).toMatchObject({ text: 'Not needed' })
    expect(find(lead(5), 'slack')?.note).toContain('Low priority')
    expect(find(lead(5), 'draft')?.note).toContain('Low priority')
    expect(find(lead(6), 'draft')?.note).toContain('need review')
    const support: Lead = { ...lead(1), ai_inquiry_category: 'support', replyDraftId: null }
    expect(find(support, 'draft')?.note).toContain('Support and other')
  })

  it('shows unusable AI output as sent to review and not scored', () => {
    expect(find(lead(8), 'classified')?.text).toBe('No usable result, sent to review')
    expect(find(lead(8), 'scored')?.text).toBe('Not scored')
  })

  it('waits while processing, and has no finishing time', () => {
    expect(states(lead(11))).toMatchObject({ slack: 'waiting', draft: 'waiting' })
    expect(finishedAt(lead(11))).toBeNull()
  })

  it('says not recorded when a step was called for and left no trace', () => {
    const missing: Lead = { ...lead(1), slackMessageId: null, hubspotContactId: null }
    expect(find(missing, 'slack')?.text).toBe('Not recorded')
    expect(find(missing, 'hubspot')?.text).toBe('Not recorded')
  })
})
