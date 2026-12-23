import { describe, expect, it } from 'vitest'
import { nextSubmissionId, type FailedAttempt } from './submission-id'

const payload = { email: 'ana@example.com' }
const edited = { email: 'ben@example.com' }
const create = () => 'new-id'
const after = (outcome: FailedAttempt['outcome']): FailedAttempt => ({
  submissionId: 'old-id',
  sent: JSON.stringify(payload),
  outcome,
})

describe('nextSubmissionId', () => {
  it('creates an ID for a first send, and for a new inquiry after success', () => {
    expect(nextSubmissionId(null, payload, create)).toBe('new-id')
  })

  it('keeps the ID for an unchanged retry', () => {
    expect(nextSubmissionId(after('unconfirmed'), { ...payload }, create)).toBe('old-id')
  })

  it('keeps the ID after a 400, edited or not', () => {
    expect(nextSubmissionId(after('invalid'), payload, create)).toBe('old-id')
    expect(nextSubmissionId(after('invalid'), edited, create)).toBe('old-id')
  })

  it('creates an ID when the payload changed after a server error', () => {
    expect(nextSubmissionId(after('unconfirmed'), edited, create)).toBe('new-id')
  })
})
