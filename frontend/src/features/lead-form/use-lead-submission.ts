import { useEffect, useRef, useState } from 'react'
import { submitLead } from '../../api/lead-intake'
import type { IntakeFieldError, LeadIntakePayload } from '../../schemas/lead-intake'
import { toPayload, type LeadFormValues } from './form-schema'
import { nextSubmissionId, type FailedAttempt } from './submission-id'

const SLOW_AFTER_MS = 5_000

export type SubmissionState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'accepted'; sent: LeadIntakePayload }
  | { status: 'invalid'; errors: IntakeFieldError[] }
  | { status: 'unconfirmed' }

export function useLeadSubmission() {
  const [state, setState] = useState<SubmissionState>({ status: 'idle' })
  const [slow, setSlow] = useState(false)
  // A ref, because two presses in one tick would both still read the old state.
  const pending = useRef(false)
  const previous = useRef<FailedAttempt | null>(null)

  useEffect(() => {
    if (state.status !== 'sending') return
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [state.status])

  async function submit(values: LeadFormValues) {
    if (pending.current) return
    const payload = toPayload(values)
    const submissionId = nextSubmissionId(previous.current, payload, () => crypto.randomUUID())
    pending.current = true
    setState({ status: 'sending' })

    const sent = { submissionId, ...payload }
    const outcome = await submitLead(sent)
    pending.current = false

    if (outcome.kind === 'accepted') {
      previous.current = null
      setState({ status: 'accepted', sent })
      return
    }
    previous.current = { submissionId, sent: JSON.stringify(payload), outcome: outcome.kind }
    setState(
      outcome.kind === 'invalid'
        ? { status: 'invalid', errors: outcome.errors }
        : { status: 'unconfirmed' },
    )
  }

  function reset() {
    previous.current = null
    setState({ status: 'idle' })
  }

  return { state, slow, submit, reset }
}
