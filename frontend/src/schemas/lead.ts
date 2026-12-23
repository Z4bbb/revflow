import { z } from 'zod'
import {
  budgetRangeSchema,
  companySizeSchema,
  failedStepSchema,
  inquiryCategorySchema,
  intentSchema,
  prioritySchema,
  processingStatusSchema,
  reviewReasonSchema,
  timelineSchema,
} from './enums'

/** One accepted submission. A returning customer has several. */
export const leadSchema = z.object({
  submissionId: z.uuid(),
  source: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  emailNormalized: z.string(),
  phone: z.string().nullable(),
  companyName: z.string(),
  companySize: companySizeSchema.nullable(),
  message: z.string(),
  budgetRange: budgetRangeSchema.nullable(),
  timeline: timelineSchema.nullable(),
  /** Chosen by the customer. The AI never overwrites it. */
  customer_inquiry_category: inquiryCategorySchema.nullable(),

  // AI estimates. Null when the model's output was unusable.
  ai_inquiry_category: inquiryCategorySchema.nullable(),
  intent: intentSchema.nullable(),
  summary: z.string().nullable(),
  confidence: z.number().min(0).max(1).nullable(),
  extracted: z
    .object({
      products: z.array(z.string()),
      quantity: z.number().nullable(),
      deadline: z.string().nullable(),
    })
    .nullable(),

  // Fixed rules.
  score: z.number().int().min(0).max(100).nullable(),
  scoreReasons: z.array(z.string()),
  priority: prioritySchema.nullable(),
  needsReview: z.boolean(),
  reviewReason: reviewReasonSchema.nullable(),

  hubspotContactId: z.string().nullable(),
  hubspotCompanyId: z.string().nullable(),
  hubspotDealId: z.string().nullable(),
  // Restricted to https so that a bad value cannot become a script link.
  hubspotUrl: z.url({ protocol: /^https$/ }).nullable(),
  slackMessageId: z.string().nullable(),
  gmailDraftId: z.string().nullable(),

  status: processingStatusSchema,
  failedStep: failedStepSchema.nullable(),
  submittedAt: z.iso.datetime(),
  processedAt: z.iso.datetime().nullable(),
})
export type Lead = z.infer<typeof leadSchema>

export const leadsResponseSchema = z.object({ leads: z.array(leadSchema) })
