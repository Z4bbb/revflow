import { useEffect, useRef } from 'react'
import { Button } from '../../components/button'
import type { LeadIntakePayload } from '../../schemas/lead-intake'
import { OrderSheet } from './order-sheet'

type SubmitResultProps = { sent: LeadIntakePayload; isSample: boolean; onRestart: () => void }

/** Replaces the form after a success. It shows no score, category or reference number. */
export function SubmitResult({ sent, isSample, onRestart }: SubmitResultProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <OrderSheet>
      <div className="px-5 py-12 sm:px-8 lg:py-16">
        {/* The one moment of motion: the stamp lands. */}
        <h3
          ref={heading}
          tabIndex={-1}
          className="display display-entry inline-block max-w-full -rotate-2 border-4 border-navy px-4 py-3 text-navy focus:outline-none motion-safe:animate-stamp"
        >
          {isSample ? 'Demo complete.' : `Got it, ${sent.firstName}.`}
        </h3>
        <p className="mt-6 mb-8 max-w-prose text-group break-words">
          {isSample
            ? 'Your request passed validation, but nothing was sent.'
            : `Your request is saved. Our sales team will read it and reply to ${sent.email}.`}
        </p>
        <Button variant="secondary" size="public" onClick={onRestart}>
          Send another request
        </Button>
      </div>
    </OrderSheet>
  )
}
