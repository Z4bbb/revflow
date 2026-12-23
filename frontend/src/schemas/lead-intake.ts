import { z } from 'zod'
import type { BudgetRange, CompanySize, InquiryCategory, Timeline } from './enums'

/** What the browser sends. Contains only what the customer entered. */
export type LeadIntakePayload = {
  submissionId: string
  source: 'website-form'
  firstName: string
  lastName: string
  email: string
  companyName: string
  message: string
  phone: string | null
  companySize: CompanySize | null
  budgetRange: BudgetRange | null
  timeline: Timeline | null
  customer_inquiry_category: InquiryCategory | null
}

export const intakeSuccessSchema = z.object({ submissionId: z.string() })

export const intakeErrorSchema = z.object({
  errors: z.array(z.object({ field: z.string(), message: z.string() })),
})
export type IntakeFieldError = z.infer<typeof intakeErrorSchema>['errors'][number]
