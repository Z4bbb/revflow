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
    // Subgrid lines up the controls of two side-by-side fields when only one has help text.
    // Spacing is padding, not gap, so that an unused row takes no height.
    <div className="grid content-start sm:row-span-4 sm:grid-rows-subgrid">
      <label htmlFor={id} className="pb-1.5 text-meta font-semibold">
        {label}
        {!required && <span className="font-normal text-slate"> (optional)</span>}
      </label>
      {help ? (
        <p id={`${id}-help`} className="pb-1.5 text-meta text-slate">
          {help}
        </p>
      ) : (
        <div className="hidden sm:block" />
      )}
      {children({
        id,
        // The ring thickens the error border to 2px without moving anything.
        className: `w-full min-w-0 rounded-control border bg-white px-3 text-field text-ink placeholder:text-slate ${
          error ? 'border-danger ring-1 ring-danger ring-inset' : 'border-control'
        }`,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : undefined,
        'aria-required': required || undefined,
      })}
      <div>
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
