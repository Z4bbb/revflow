import { useWatch, type Control } from 'react-hook-form'
import {
  MESSAGE_COUNTER_FROM,
  MESSAGE_MAX,
  type LeadFormInput,
  type LeadFormValues,
} from './form-schema'

const format = new Intl.NumberFormat('en-US')

/** Watches the message here so that typing does not re-render the whole form. */
export function MessageCounter({ control }: { control: Control<LeadFormInput, unknown, LeadFormValues> }) {
  // Trimmed, to count exactly what the validation counts.
  const length = useWatch({ control, name: 'message' }).trim().length

  return (
    <p
      aria-live="polite"
      className={`text-right text-meta tabular-nums ${length > MESSAGE_MAX ? 'text-danger' : 'text-slate'}`}
    >
      {length >= MESSAGE_COUNTER_FROM && `${format.format(length)} of ${format.format(MESSAGE_MAX)}`}
    </p>
  )
}
