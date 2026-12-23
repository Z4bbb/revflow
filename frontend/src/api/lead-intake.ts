import { mockIntake } from '../mocks/intake'
import {
  intakeErrorSchema,
  intakeSuccessSchema,
  type IntakeFieldError,
  type LeadIntakePayload,
} from '../schemas/lead-intake'
import { config, intakeIsSample } from './config'
import { fetchTransport, send, type Transport } from './transport'

export type IntakeOutcome =
  | { kind: 'accepted' }
  | { kind: 'invalid'; errors: IntakeFieldError[] }
  /** The request may or may not have arrived, so this must not be reported as "failed". */
  | { kind: 'unconfirmed' }

export async function submitLead(
  payload: LeadIntakePayload,
  transport: Transport = intakeIsSample ? mockIntake : fetchTransport,
  timeoutMs?: number,
): Promise<IntakeOutcome> {
  try {
    const { status, body } = await send(
      transport,
      { method: 'POST', url: config.leadIntakeUrl ?? 'sample:lead-intake', body: payload },
      undefined,
      timeoutMs,
    )
    if (status >= 200 && status < 300 && intakeSuccessSchema.safeParse(body).success) {
      return { kind: 'accepted' }
    }
    if (status === 400) {
      const parsed = intakeErrorSchema.safeParse(body)
      if (parsed.success) return { kind: 'invalid', errors: parsed.data.errors }
    }
    return { kind: 'unconfirmed' }
  } catch {
    // Network or CORS failure, or no reply before the timeout.
    return { kind: 'unconfirmed' }
  }
}
