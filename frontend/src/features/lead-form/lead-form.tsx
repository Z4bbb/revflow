import { zodResolver } from '@hookform/resolvers/zod'
import { LoaderCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { intakeIsSample } from '../../api/config'
import { Button } from '../../components/button'
import {
  budgetLabels,
  companySizeLabels,
  customerCategoryLabels,
  timelineLabels,
} from '../../lib/labels'
import { FormField } from './form-field'
import { emptyLeadForm, leadFormSchema, type LeadFormInput, type LeadFormValues } from './form-schema'
import { MessageCounter } from './message-counter'
import { OrderSheet } from './order-sheet'
import { mapServerErrors, UNCONFIRMED_MESSAGE } from './server-errors'
import { SubmitResult } from './submit-result'
import { useLeadSubmission } from './use-lead-submission'

const input = 'h-12'
const select = 'select-chevron h-12 disabled:text-ink disabled:opacity-100'
// From lg each answer has its own row, so a control is only as wide as its answer needs.
const short = 'lg:max-w-[20rem]'
const long = 'lg:max-w-[28rem]'
// Two short fields share a row between sm and lg. Elsewhere each has its own ruled row.
const pair = 'max-sm:divide-y max-sm:divide-line sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:gap-x-4 lg:divide-y lg:divide-line'
const legend = 'display w-full border-b-2 border-deep pt-10 pb-2 text-page-lg text-deep'
const rows = 'divide-y divide-line'

function options(labels: Record<string, string>, placeholder: string) {
  return (
    <>
      <option value="">{placeholder}</option>
      {Object.entries(labels).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </>
  )
}

export function LeadForm({ onRestart }: { onRestart: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    control,
    formState: { errors },
  } = useForm<LeadFormInput, unknown, LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: emptyLeadForm,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const { state, slow, submit, reset: resetSubmission } = useLeadSubmission()
  const sending = state.status === 'sending'
  const server = state.status === 'invalid' ? mapServerErrors(state.errors) : null
  const formMessage = state.status === 'unconfirmed' ? UNCONFIRMED_MESSAGE : server?.formMessage
  const errorCount = Object.keys(errors).length

  // After the render that re-enables the selects, because a disabled control cannot take focus.
  useEffect(() => {
    if (state.status !== 'invalid') return
    const { fieldErrors } = mapServerErrors(state.errors)
    for (const { field, message } of fieldErrors) setError(field, { type: 'server', message })
    if (fieldErrors[0]) setFocus(fieldErrors[0].field)
  }, [state, setError, setFocus])

  function restart() {
    reset(emptyLeadForm)
    resetSubmission()
    onRestart()
  }

  return (
    <>
      {intakeIsSample && (
        <p className="mb-4 rounded-soft border-l-[6px] border-blue bg-white px-4 py-3 text-field font-semibold text-deep">
          Demo: this form is not connected yet. Nothing you enter is sent.
        </p>
      )}
      {state.status === 'accepted' ? (
        <SubmitResult sent={state.sent} isSample={intakeIsSample} onRestart={restart} />
      ) : (
        <OrderSheet>
        <form noValidate onSubmit={handleSubmit(submit)} className="px-5 pb-8 sm:px-8">
          <fieldset className="min-w-0">
            <legend className={legend}>Your order</legend>
            <div className={rows}>
              <FormField
                name="message"
                label="What should we quote for?"
                required
                help="List items and quantities if you have them. For example: 25 desks and chairs for a new office."
                error={errors.message?.message}
                footer={<MessageCounter control={control} />}
              >
                {(field) => (
                  <textarea
                    {...field}
                    {...register('message')}
                    rows={6}
                    readOnly={sending}
                    className={`${field.className} field-sizing-content min-h-44 resize-y py-3`}
                  />
                )}
              </FormField>
              <FormField
                name="customer_inquiry_category"
                label="What kind of request is it?"
                error={errors.customer_inquiry_category?.message}
              >
                {(field) => (
                  <select
                    {...field}
                    {...register('customer_inquiry_category')}
                    disabled={sending}
                    className={`${field.className} ${select} ${short}`}
                  >
                    {options(customerCategoryLabels, 'Select a type')}
                  </select>
                )}
              </FormField>
              <div className={pair}>
                <FormField
                  name="budgetRange"
                  label="Rough budget"
                  help="In US dollars. A guess is fine."
                  error={errors.budgetRange?.message}
                >
                  {(field) => (
                    <select
                      {...field}
                      {...register('budgetRange')}
                      disabled={sending}
                      className={`${field.className} ${select} ${short}`}
                    >
                      {options(budgetLabels, 'Select a range')}
                    </select>
                  )}
                </FormField>
                <FormField name="timeline" label="When do you need it?" error={errors.timeline?.message}>
                  {(field) => (
                    <select
                      {...field}
                      {...register('timeline')}
                      disabled={sending}
                      className={`${field.className} ${select} ${short}`}
                    >
                      {options(timelineLabels, 'Select a timeframe')}
                    </select>
                  )}
                </FormField>
              </div>
            </div>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className={legend}>Your details</legend>
            <div className={rows}>
              <div className={pair}>
                <FormField name="firstName" label="First name" required error={errors.firstName?.message}>
                  {(field) => (
                    <input
                      {...field}
                      {...register('firstName')}
                      type="text"
                      // Valid HTML that this lint rule does not recognise.
                      // oxlint-disable-next-line jsx-a11y/autocomplete-valid
                      autoComplete="given-name"
                      readOnly={sending}
                      className={`${field.className} ${input} ${short}`}
                    />
                  )}
                </FormField>
                <FormField name="lastName" label="Last name" required error={errors.lastName?.message}>
                  {(field) => (
                    <input
                      {...field}
                      {...register('lastName')}
                      type="text"
                      // Valid HTML that this lint rule does not recognise.
                      // oxlint-disable-next-line jsx-a11y/autocomplete-valid
                      autoComplete="family-name"
                      readOnly={sending}
                      className={`${field.className} ${input} ${short}`}
                    />
                  )}
                </FormField>
              </div>
              <div className={pair}>
                <FormField
                  name="email"
                  label="Work email"
                  required
                  help="We’ll reply here."
                  error={errors.email?.message}
                >
                  {(field) => (
                    <input
                      {...field}
                      {...register('email')}
                      type="email"
                      autoComplete="email"
                      placeholder="name@company.com"
                      readOnly={sending}
                      className={`${field.className} ${input} ${long}`}
                    />
                  )}
                </FormField>
                <FormField
                  name="phone"
                  label="Phone"
                  help="Only if you’d rather we call."
                  error={errors.phone?.message}
                >
                  {(field) => (
                    <input
                      {...field}
                      {...register('phone')}
                      type="tel"
                      autoComplete="tel"
                      readOnly={sending}
                      className={`${field.className} ${input} ${short}`}
                    />
                  )}
                </FormField>
              </div>
              <div className={pair}>
                <FormField
                  name="companyName"
                  label="Company or organization"
                  required
                  error={errors.companyName?.message}
                >
                  {(field) => (
                    <input
                      {...field}
                      {...register('companyName')}
                      type="text"
                      autoComplete="organization"
                      readOnly={sending}
                      className={`${field.className} ${input} ${long}`}
                    />
                  )}
                </FormField>
                <FormField name="companySize" label="How many people work there?" error={errors.companySize?.message}>
                  {(field) => (
                    <select
                      {...field}
                      {...register('companySize')}
                      disabled={sending}
                      className={`${field.className} ${select} ${short}`}
                    >
                      {options(companySizeLabels, 'Select a size')}
                    </select>
                  )}
                </FormField>
              </div>
            </div>
          </fieldset>

          <div className="border-t-2 border-deep pt-6">
            <p className="max-w-prose text-meta text-slate">
              We use these details to respond to your request. Software helps us sort requests, and a
              person reviews them before we reply.
            </p>
            {/* Always in the page, so that screen readers notice text arriving in it. */}
            <div role="alert">
              {formMessage && (
                <p className="mt-4 rounded-soft border border-danger bg-danger-tint px-4 py-3 text-field text-danger">
                  {formMessage}
                </p>
              )}
            </div>
            {/* aria-disabled, not disabled: the button keeps keyboard focus while sending. */}
            <Button
              type="submit"
              variant="sun"
              size="public"
              aria-disabled={sending || undefined}
              className="mt-5 min-h-14 w-full text-group sm:w-auto sm:min-w-72"
            >
              {sending && <LoaderCircle aria-hidden="true" size={20} className="animate-spin" />}
              {sending ? 'Sending request...' : state.status === 'unconfirmed' ? 'Try again' : 'Send request'}
            </Button>
            {/* Focus moves to the first of these fields. This says that there are others. */}
            <output className="mt-3 block text-field font-semibold text-danger empty:hidden">
              {errorCount > 1 && `${errorCount} answers need another look.`}
            </output>
            <output className="mt-3 block text-meta text-slate">
              {sending && slow && 'Still sending. Please keep this page open.'}
            </output>
          </div>
        </form>
        </OrderSheet>
      )}
    </>
  )
}
