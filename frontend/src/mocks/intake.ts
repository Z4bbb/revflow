import type { Transport } from '../api/transport'
import type { LeadIntakePayload } from '../schemas/lead-intake'
import { delay } from './delay'

/**
 * Simulated intake webhook for sample mode. The email address picks the outcome;
 * see "Simulating outcomes" in docs/FRONTEND_ARCHITECTURE.md.
 */
export function createMockIntake(replyMs = 800): Transport {
  let flakyHasFailed = false

  return async ({ body, signal }) => {
    // Only submitLead calls this, so the body is always a payload.
    const { email, submissionId } = body as LeadIntakePayload
    const address = email.toLowerCase()

    if (address === 'timeout@example.com') {
      // Far beyond the request timeout, so the caller's abort is what ends it.
      await delay(10 * 60_000, signal)
    }
    await delay(replyMs, signal)

    if (address === 'invalid@example.com') {
      return {
        status: 400,
        body: {
          errors: [
            { field: 'email', message: 'Use a different email address.' },
            { field: 'referralCode', message: 'The server rejected part of this request.' },
          ],
        },
      }
    }
    if (address === 'server-error@example.com') return { status: 500, body: null }
    if (address === 'flaky@example.com' && !flakyHasFailed) {
      flakyHasFailed = true
      return { status: 500, body: null }
    }
    return { status: 200, body: { submissionId } }
  }
}

export const mockIntake = createMockIntake()
