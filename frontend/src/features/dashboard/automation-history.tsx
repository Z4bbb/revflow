import { Check, CircleAlert, CircleDashed, Clock, Minus } from 'lucide-react'
import type { AutomationRun } from '../../schemas/automation-run'
import type { Lead } from '../../schemas/lead'
import { formatAttempts, formatDateTime } from './format'
import { deriveSteps, finishedAt, type StepState } from './timeline'

const icons: Record<StepState, { Icon: typeof Check; className: string }> = {
  done: { Icon: Check, className: 'text-success' },
  failed: { Icon: CircleAlert, className: 'text-danger' },
  waiting: { Icon: Clock, className: 'text-slate' },
  skipped: { Icon: Minus, className: 'text-slate' },
  unknown: { Icon: CircleDashed, className: 'text-slate' },
}

export function AutomationHistory({
  lead,
  run,
  runsUnavailable,
}: {
  lead: Lead
  run: AutomationRun | undefined
  runsUnavailable: boolean
}) {
  const finished = finishedAt(lead)

  return (
    <>
      {runsUnavailable && <p className="mb-3 text-slate">Error details could not be loaded.</p>}
      <ol className="space-y-3">
        {deriveSteps(lead, run).map((step) => {
          const { Icon, className } = icons[step.state]
          return (
            <li key={step.key} className="flex gap-2">
              <Icon
                size={16}
                strokeWidth={1.75}
                aria-hidden="true"
                className={`mt-1 shrink-0 ${className}`}
              />
              <div className="min-w-0 break-words">
                <p className="font-semibold">{step.title}</p>
                <p className={step.state === 'failed' ? 'text-danger' : 'text-slate'}>
                  {step.text}
                  {step.time && ` · ${formatDateTime(step.time)}`}
                </p>
                {step.note && <p className="text-meta text-slate">{step.note}</p>}
                {step.error && (
                  <dl className="mt-1 text-meta">
                    {step.error.errorMessage && (
                      <div>
                        <dt className="sr-only">Error</dt>
                        <dd>{step.error.errorMessage}</dd>
                      </div>
                    )}
                    {step.error.attempts && (
                      <div>
                        <dt className="sr-only">Tries</dt>
                        <dd>{formatAttempts(step.error.attempts)}</dd>
                      </div>
                    )}
                    {step.error.executionId && (
                      <div>
                        <dt className="inline text-slate">Execution </dt>
                        <dd className="inline">{step.error.executionId}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {finished && (
        <p className="mt-3 border-t border-line pt-3">
          Processing finished · {formatDateTime(finished)}
        </p>
      )}
    </>
  )
}
