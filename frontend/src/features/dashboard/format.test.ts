import { describe, expect, it } from 'vitest'
import { processingStatusSchema } from '../../schemas/enums'
import { formatAttempts, formatConfidence, formatDateTime, formatTime } from './format'
import { statusGroup, statusGroupLabels } from './status'

describe('dates', () => {
  it('converts UTC to Asia/Manila across midnight', () => {
    expect(formatDateTime('2026-12-22T06:05:00Z')).toBe('22 Dec 2026, 14:05')
    expect(formatDateTime('2026-12-31T16:00:00Z')).toBe('1 Jan 2027, 00:00')
    expect(formatDateTime('2026-09-01T00:30:00Z')).toBe('1 Sep 2026, 08:30')
    expect(formatTime('2026-12-22T02:42:00Z')).toBe('10:42')
  })
})

describe('formatConfidence', () => {
  it('rounds down without float error', () => {
    expect(formatConfidence(0.699)).toBe('69%')
    expect(formatConfidence(0.7)).toBe('70%')
    expect(formatConfidence(0.57)).toBe('57%')
    expect(formatConfidence(0)).toBe('0%')
    expect(formatConfidence(1)).toBe('100%')
  })
})

describe('labels', () => {
  it('labels every status', () => {
    expect(processingStatusSchema.options.map((status) => statusGroupLabels[statusGroup(status)])).toEqual([
      'Processing',
      'Processing',
      'Processing',
      'Processing',
      'Processing',
      'Processed',
      'Failed',
    ])
  })

  it('counts attempts', () => {
    expect(formatAttempts(1)).toBe('1 attempt')
    expect(formatAttempts(3)).toBe('3 attempts')
  })
})
