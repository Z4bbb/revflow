import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

/** Attributes that tie a control to its label, help and error. */
export type ControlProps = {
  id: string
  className: string
  'aria-describedby': string | undefined
  'aria-invalid': boolean | undefined
  'aria-required': boolean | undefined
}

type FormFieldProps = {
  name: string
  label: string
  required?: boolean
  help?: string
  error?: string
  /** Text under the control that is also read with it, such as a character count. */
  footer?: ReactNode
  children: (control: ControlProps) => ReactNode
}

export function FormField({ name, label, required, help, error, footer, children }: FormFieldProps) {
  const id = `lead-${name}`
  const describedBy = [help && `${id}-help`, footer && `${id}-footer`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ')

  return (
    // A ruled row of the order form. From lg the question is on the left and the answer on the
    // right. Below that, subgrid lines up the controls of two side-by-side fields.
    <div className="grid content-start py-5 sm:max-lg:row-span-2 sm:max-lg:grid-rows-subgrid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-6 xl:grid-cols-[15.5rem_minmax(0,1fr)]">
      <div className="pb-2 lg:pb-0">
        <label htmlFor={id} className="block text-field leading-snug font-semibold text-navy lg:pt-3">
          {label}
          {!required && <span className="font-normal text-slate"> (optional)</span>}
        </label>
        {help && (
          <p id={`${id}-help`} className="pt-1 text-meta text-slate">
            {help}
          </p>
        )}
      </div>
      <div className="min-w-0">
        {children({
          id,
          // The ring thickens the error border to 2px without moving anything.
          className: `block w-full min-w-0 rounded-control border bg-white px-3 text-field text-ink placeholder:text-slate ${
            error ? 'border-danger ring-1 ring-danger ring-inset' : 'border-control'
          }`,
          'aria-describedby': describedBy || undefined,
          'aria-invalid': error ? true : undefined,
          'aria-required': required || undefined,
        })}
        {footer && <div id={`${id}-footer`}>{footer}</div>}
        {error && (
          <p id={`${id}-error`} className="flex items-start gap-1.5 pt-1.5 text-meta text-danger">
            <CircleAlert aria-hidden="true" size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
