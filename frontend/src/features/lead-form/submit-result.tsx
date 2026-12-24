import { useEffect, useRef } from 'react'
import { Button } from '../../components/button'
import { budgetLabels, timelineLabels } from '../../lib/labels'
import type { LeadIntakePayload } from '../../schemas/lead-intake'
import { OrderSheet } from './order-sheet'

type SubmitResultProps = { sent: LeadIntakePayload; isSample: boolean; onRestart: () => void }

/** Replaces the form after a success. It shows no score, category or reference number. */
export function SubmitResult({ sent, isSample, onRestart }: SubmitResultProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  // What the customer told us, in their words. Nothing the system decided about it.
  const asked = [
    ['What you need', sent.message],
    ['When', sent.timeline && timelineLabels[sent.timeline]],
    ['Rough budget', sent.budgetRange && budgetLabels[sent.budgetRange]],
    ['Company', sent.companyName],
    ['Phone', sent.phone],
  ].filter((row): row is [string, string] => Boolean(row[1]))

  return (
    <OrderSheet>
      <div className="px-5 py-12 sm:px-8 lg:py-16">
        {/* The one moment of motion: the stamp lands. */}
        <h3
          ref={heading}
          tabIndex={-1}
          className="display display-entry inline-block max-w-full -rotate-2 rounded-soft border-4 border-deep px-4 py-3 text-deep focus:outline-none motion-safe:animate-stamp"
        >
          {isSample ? 'Demo complete.' : `Got it, ${sent.firstName}.`}
        </h3>
        <p className="mt-6 mb-8 max-w-prose text-group break-words">
          {isSample
            ? 'Your request passed validation, but nothing was sent.'
            : `Your request is saved. Our sales team will read it and reply to ${sent.email}. If anything is unclear, they’ll ask.`}
        </p>
        {!isSample && (
          <div className="mb-8 max-w-prose">
            <h4 className="border-b-2 border-deep pb-2 text-group font-semibold text-deep">What you asked for</h4>
            <dl>
              {asked.map(([term, value]) => (
                <div key={term} className="border-b border-line py-3 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-4">
                  <dt className="text-meta font-semibold text-slate sm:pt-0.5">{term}</dt>
                  {/* Keeps the line breaks as typed, and breaks a long unbroken string. */}
                  <dd className="text-field whitespace-pre-line wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <Button variant="secondary" size="public" onClick={onRestart}>
          Send another request
        </Button>
      </div>
    </OrderSheet>
  )
}
