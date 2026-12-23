import { z } from 'zod'
import { failedStepSchema, processingStatusSchema } from './enums'

/** One record per accepted submission, even if it never reached HubSpot. */
export const automationRunSchema = z.object({
  submissionId: z.uuid(),
  executionId: z.string().nullable(),
  status: processingStatusSchema,
  failedStep: failedStepSchema.nullable(),
  errorMessage: z.string().nullable(),
  attempts: z.number().int().positive().nullable(),
  submittedAt: z.iso.datetime(),
  processedAt: z.iso.datetime().nullable(),
})
export type AutomationRun = z.infer<typeof automationRunSchema>

export const runsResponseSchema = z.object({ runs: z.array(automationRunSchema) })
