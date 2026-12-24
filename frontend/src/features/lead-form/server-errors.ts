import type { IntakeFieldError } from '../../schemas/lead-intake'
import { emptyLeadForm, type LeadFormInput } from './form-schema'

export const UNCONFIRMED_MESSAGE =
  "We couldn’t confirm that your request was sent. Your details are still here. Please try again."

type FieldName = keyof LeadFormInput
const fieldNames = Object.keys(emptyLeadForm) as FieldName[]

/** Splits a 400 response into errors for fields on screen and a message for the rest. */
export function mapServerErrors(errors: IntakeFieldError[]) {
  // In form order, so that the first entry is the first field on screen.
  const fieldErrors = fieldNames.flatMap((field) => {
    const match = errors.find((error) => error.field === field)
    return match ? [{ field, message: match.message }] : []
  })
  const others = errors
    .filter((error) => !(fieldNames as string[]).includes(error.field))
    .map((error) => error.message)

  // A 400 that names nothing would otherwise leave the visitor with no explanation.
  if (errors.length === 0) return { fieldErrors, formMessage: UNCONFIRMED_MESSAGE }
  return { fieldErrors, formMessage: others.length > 0 ? others.join(' ') : null }
}
