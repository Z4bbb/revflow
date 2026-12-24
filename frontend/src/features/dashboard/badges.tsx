import { Check, CircleAlert, Clock, Flag } from 'lucide-react'
import { priorityLabels } from '../../lib/labels'
import type { Priority, ProcessingStatus } from '../../schemas/enums'
import { statusGroup, statusGroupLabels, type StatusGroup } from './status'

// Several very small components that share one shape.
const badge =
  'inline-flex min-h-6 items-center gap-1 rounded-full text-meta font-semibold whitespace-nowrap'

const priorityStyles: Record<Priority, string> = {
  high: 'bg-deep text-white',
  medium: 'bg-mist text-deep',
  low: 'bg-grey-tint text-slate',
}

export function PriorityBadge({ priority }: { priority: Priority | null }) {
  return (
    <span
      className={`${badge} px-2.5 ${
        priority ? priorityStyles[priority] : 'border border-dashed border-control bg-white text-slate'
      }`}
    >
      <span className="sr-only">Priority: </span>
      {priority ? priorityLabels[priority] : 'Not scored'}
    </span>
  )
}

export function ReviewBadge() {
  return (
    <span className={`${badge} bg-review-tint px-2.5 text-review`}>
      <Flag size={16} strokeWidth={1.75} aria-hidden="true" />
      Needs review
    </span>
  )
}

const statusStyles: Record<StatusGroup, { className: string; Icon: typeof Check }> = {
  failed: { className: 'bg-danger-tint px-2.5 text-danger', Icon: CircleAlert },
  completed: { className: 'text-success', Icon: Check },
  processing: { className: 'text-slate', Icon: Clock },
}

export function StatusBadge({ status }: { status: ProcessingStatus }) {
  const group = statusGroup(status)
  const { className, Icon } = statusStyles[group]
  return (
    <span className={`${badge} ${className}`}>
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      {statusGroupLabels[group]}
    </span>
  )
}

const sources = {
  ai: { label: 'AI estimate', className: 'border border-dashed border-control px-2' },
  rules: { label: 'Fixed rules', className: 'border border-control px-2' },
  customer: { label: 'Customer wrote', className: '' },
}

/** Square, unlike the round badges: it says who produced a value, not what state it is in. */
export function SourceTag({ source }: { source: keyof typeof sources }) {
  const { label, className } = sources[source]
  return (
    <span
      className={`inline-flex min-h-6 items-center rounded-control text-meta whitespace-nowrap text-slate ${className}`}
    >
      {label}
    </span>
  )
}
