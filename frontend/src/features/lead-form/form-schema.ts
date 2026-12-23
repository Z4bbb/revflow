import { z } from 'zod'
import {
  budgetRangeSchema,
  companySizeSchema,
  inquiryCategorySchema,
  timelineSchema,
} from '../../schemas/enums'
import type { LeadIntakePayload } from '../../schemas/lead-intake'

// Limits come from docs/BUSINESS_RULES.md. n8n checks them again.
export const MESSAGE_MAX = 2000
export const MESSAGE_COUNTER_FROM = 1800

// Checks run in the order written and the form shows the first message only,
// so "empty" always wins over "too short" or "wrong format".
const requiredText = (empty: string, max: number) =>
  z.string().trim().min(1, empty).max(max, `Use ${max} characters or fewer.`)

/** A select left on its first option holds ''. That is sent as null. */
const optionalChoice = <T extends z.ZodType>(choice: T) =>
  z.union([z.literal(''), choice]).transform((value) => (value === '' ? null : (value as z.output<T>)))

export const leadFormSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Tell us what you need.')
    .min(20, 'Add a little more detail, at least 20 characters.')
    .max(MESSAGE_MAX, 'Shorten this to 2,000 characters or fewer.'),
  customer_inquiry_category: optionalChoice(inquiryCategorySchema),
  budgetRange: optionalChoice(budgetRangeSchema),
  timeline: optionalChoice(timelineSchema),
  firstName: requiredText('Enter your first name.', 80),
  lastName: requiredText('Enter your last name.', 80),
  email: z
    .string()
    .trim()
    .min(1, 'Enter your work email.')
    .regex(z.regexes.email, 'Enter an email address like name@company.com.')
    .max(254, 'Use 254 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || /^[0-9 +\-()]{7,20}$/.test(value),
      'Enter 7 to 20 characters, using only digits, spaces and + - ( ).',
    )
    .transform((value) => value || null),
  companyName: requiredText('Enter your company name.', 120),
  companySize: optionalChoice(companySizeSchema),
})

export type LeadFormInput = z.input<typeof leadFormSchema>
export type LeadFormValues = z.output<typeof leadFormSchema>

// Fails the type check if the form and the webhook payload drift apart.
export function toPayload(values: LeadFormValues): Omit<LeadIntakePayload, 'submissionId'> {
  return { source: 'website-form', ...values }
}

export const emptyLeadForm: LeadFormInput = {
  message: '',
  customer_inquiry_category: '',
  budgetRange: '',
  timeline: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  companyName: '',
  companySize: '',
}
