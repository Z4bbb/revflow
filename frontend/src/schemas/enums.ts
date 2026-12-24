import { z } from 'zod'

// Values come from docs/BUSINESS_RULES.md and docs/DATA_MODEL.md.
export const inquiryCategorySchema = z.enum([
  'bulk-order',
  'office-setup',
  'recurring-supply',
  'product-question',
  'support',
  'other',
])
export type InquiryCategory = z.infer<typeof inquiryCategorySchema>

export const intentSchema = z.enum(['ready-to-buy', 'evaluating', 'researching', 'not-a-buyer'])
export type Intent = z.infer<typeof intentSchema>

export const companySizeSchema = z.enum(['1-10', '11-50', '51-200', '201+'])
export type CompanySize = z.infer<typeof companySizeSchema>

export const budgetRangeSchema = z.enum(['under-1000', '1000-4999', '5000-19999', '20000-plus'])
export type BudgetRange = z.infer<typeof budgetRangeSchema>

export const timelineSchema = z.enum(['within-30-days', '1-3-months', 'over-3-months', 'not-sure'])
export type Timeline = z.infer<typeof timelineSchema>

export const prioritySchema = z.enum(['high', 'medium', 'low'])
export type Priority = z.infer<typeof prioritySchema>

// `rejected` is left out: rejected submissions are never stored.
export const processingStatusSchema = z.enum([
  'received',
  'validated',
  'classified',
  'scored',
  'synced',
  'completed',
  'failed',
])
export type ProcessingStatus = z.infer<typeof processingStatusSchema>

export const reviewReasonSchema = z.enum(['low-confidence', 'invalid-ai-output', 'ai-unavailable'])
export type ReviewReason = z.infer<typeof reviewReasonSchema>

export const failedStepSchema = z.enum([
  'duplicate-check',
  'scoring',
  'crm-sync',
  'slack-notification',
  'reply-draft',
])
export type FailedStep = z.infer<typeof failedStepSchema>
