export type FailedAttempt = {
  submissionId: string
  /** The payload that was sent, without its ID. */
  sent: string
  outcome: 'invalid' | 'unconfirmed'
}

/**
 * The submissionId table in docs/FRONTEND_ARCHITECTURE.md. `previous` is null for a
 * first send and after a success. `payload` is built by one function, so its key
 * order is stable and the JSON text can be compared.
 */
export function nextSubmissionId(
  previous: FailedAttempt | null,
  payload: object,
  createId: () => string,
): string {
  if (previous === null) return createId()
  // A 400 means nothing was stored, so the ID is still unused, edited or not.
  if (previous.outcome === 'invalid') return previous.submissionId
  // The first attempt may have arrived. Reusing its ID for edited data would drop the edit.
  return previous.sent === JSON.stringify(payload) ? previous.submissionId : createId()
}
