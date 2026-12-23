export type TransportRequest = {
  method: 'GET' | 'POST'
  url: string
  body?: unknown
  signal: AbortSignal
}
export type TransportResponse = { status: number; body: unknown }

/** Real requests and sample data share this shape, so both go through the same parsing. */
export type Transport = (request: TransportRequest) => Promise<TransportResponse>

export const REQUEST_TIMEOUT_MS = 15_000

export const fetchTransport: Transport = async ({ method, url, body, signal }) => {
  const response = await fetch(url, {
    method,
    signal,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  let parsed: unknown = null
  try {
    parsed = JSON.parse(text)
  } catch {
    // Left as null: the caller's schema rejects it.
  }
  return { status: response.status, body: parsed }
}

/** Rejects on network failure, on timeout, or when `signal` is aborted. */
export function send(
  transport: Transport,
  request: Omit<TransportRequest, 'signal'>,
  signal?: AbortSignal,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<TransportResponse> {
  const timeout = AbortSignal.timeout(timeoutMs)
  return transport({ ...request, signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
}
