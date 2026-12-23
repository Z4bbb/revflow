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
import { mapServerErrors, UNCONFIRMED_MESSAGE } from './server-errors'
import { SubmitResult } from './submit-result'
import { useLeadSubmission } from './use-lead-submission'

const input = 'h-12'
const select = 'h-12 disabled:text-ink disabled:opacity-100'
const pair = 'grid gap-y-5 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-0'
const legend = 'mb-4 font-heading text-group font-semibold text-navy'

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
        <p className="mb-6 rounded-control border border-control bg-paper px-4 py-3 text-meta">
          Demo: this form is not connected yet. Nothing you enter is sent.
        </p>
      )}
      {state.status === 'accepted' ? (
        <SubmitResult sent={state.sent} isSample={intakeIsSample} onRestart={restart} />
      ) : (
        <form
          noValidate
          onSubmit={handleSubmit(submit)}
          className="grid gap-8 md:rounded-control md:border md:border-line md:p-8"
        >
          <fieldset className="min-w-0">
            <legend className={legend}>What do you need?</legend>
            <div className="space-y-5">
              <FormField
                name="message"
                label="Inquiry details"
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
                label="Type of inquiry"
                error={errors.customer_inquiry_category?.message}
              >
                {(field) => (
                  <select
                    {...field}
                    {...register('customer_inquiry_category')}
                    disabled={sending}
                    className={`${field.className} ${select}`}
                  >
                    {options(customerCategoryLabels, 'Select a type')}
                  </select>
                )}
              </FormField>
              <div className={pair}>
                <FormField
                  name="budgetRange"
                  label="Estimated order value"
                  help="In US dollars. A rough range is fine."
                  error={errors.budgetRange?.message}
                >
                  {(field) => (
                    <select
                      {...field}
                      {...register('budgetRange')}
                      disabled={sending}
                      className={`${field.className} ${select}`}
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
                      className={`${field.className} ${select}`}
                    >
                      {options(timelineLabels, 'Select a timeframe')}
                    </select>
                  )}
                </FormField>
              </div>
            </div>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className={legend}>Who should we contact?</legend>
            <div className="space-y-5">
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
                      className={`${field.className} ${input}`}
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
                      className={`${field.className} ${input}`}
                    />
                  )}
                </FormField>
              </div>
              <div className={pair}>
                <FormField
                  name="email"
                  label="Work email"
                  required
                  help="We'll use this to reply."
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
                      className={`${field.className} ${input}`}
                    />
                  )}
                </FormField>
                <FormField name="phone" label="Phone" error={errors.phone?.message}>
                  {(field) => (
                    <input
                      {...field}
                      {...register('phone')}
                      type="tel"
                      autoComplete="tel"
                      readOnly={sending}
                      className={`${field.className} ${input}`}
                    />
                  )}
                </FormField>
              </div>
              <div className={pair}>
                <FormField
                  name="companyName"
                  label="Company name"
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
                      className={`${field.className} ${input}`}
                    />
                  )}
                </FormField>
                <FormField name="companySize" label="Company size" error={errors.companySize?.message}>
                  {(field) => (
                    <select
                      {...field}
                      {...register('companySize')}
                      disabled={sending}
                      className={`${field.className} ${select}`}
                    >
                      {options(companySizeLabels, 'Select a size')}
                    </select>
                  )}
                </FormField>
              </div>
            </div>
          </fieldset>

          <div>
            <p className="max-w-prose text-meta text-slate">
              We use these details to respond to your request. Software helps us sort requests, and a
              person reviews them before we reply.
            </p>
            {/* Always in the page, so that screen readers notice text arriving in it. */}
            <div role="alert">
              {formMessage && (
                <p className="mt-4 rounded-control border border-danger bg-danger-tint px-4 py-3 text-field text-danger">
                  {formMessage}
                </p>
              )}
            </div>
            {/* aria-disabled, not disabled: the button keeps keyboard focus while sending. */}
            <Button
              type="submit"
              variant="navy"
              size="public"
              aria-disabled={sending || undefined}
              className="mt-5 w-full sm:w-auto sm:min-w-60"
            >
              {sending && <LoaderCircle aria-hidden="true" size={20} className="animate-spin" />}
              {sending ? 'Sending request...' : state.status === 'unconfirmed' ? 'Try again' : 'Send request'}
            </Button>
            <output className="mt-3 block text-meta text-slate">
              {sending && slow && 'Still sending. Please keep this page open.'}
            </output>
          </div>
        </form>
      )}
    </>
  )
}
