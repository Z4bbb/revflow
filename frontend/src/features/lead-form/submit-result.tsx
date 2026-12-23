import { useEffect, useRef } from 'react'
import { Button } from '../../components/button'
import type { LeadIntakePayload } from '../../schemas/lead-intake'

type SubmitResultProps = { sent: LeadIntakePayload; isSample: boolean; onRestart: () => void }

/** Replaces the form after a success. It shows no score, category or reference number. */
export function SubmitResult({ sent, isSample, onRestart }: SubmitResultProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])

  return (
    <div className="rounded-control border border-line bg-paper p-6 md:p-8">
      <h3
        ref={heading}
        tabIndex={-1}
        className="scroll-mt-24 font-heading text-section font-semibold text-navy focus:outline-none"
      >
        {isSample ? 'Demo complete.' : "We've received your request"}
      </h3>
      <p className="mt-3 mb-6 max-w-prose text-body break-words">
        {isSample
          ? 'Your request passed validation, but nothing was sent.'
          : `Thanks, ${sent.firstName}. Our sales team will review it and contact you at ${sent.email}.`}
      </p>
      <Button variant="secondary" size="public" onClick={onRestart}>
        Send another request
      </Button>
    </div>
  )
}
