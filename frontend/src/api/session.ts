import { config } from './config'
import { fetchTransport, send, type Transport } from './transport'

export type SessionStatus = 'signed-out' | 'expired' | 'signed-in'
export type SignInOutcome = 'signed-in' | 'refused' | 'unreachable'

// In memory only: never in the bundle, in the address or in browser storage. A page reload signs out.
let authorization: string | null = null
let status: SessionStatus = 'signed-out'
const listeners = new Set<() => void>()

function set(nextStatus: SessionStatus, nextAuthorization: string | null) {
  status = nextStatus
  authorization = nextAuthorization
  for (const listener of listeners) listener()
}

export const getSessionStatus = () => status
export function subscribeToSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const signOut = () => set('signed-out', null)

/** Basic authentication, in UTF-8. `btoa` alone fails on characters such as "ñ". */
export function basicAuthorization(username: string, password: string): string {
  return `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(`${username}:${password}`)))}`
}

/** Asks n8n for the run list, which holds no personal data, to find out whether the login is right. */
export async function signIn(
  username: string,
  password: string,
  transport: Transport = fetchTransport,
): Promise<SignInOutcome> {
  const attempt = basicAuthorization(username, password)
  try {
    const response = await send(transport, {
      method: 'GET',
      url: `${config.dashboardApiUrl}/runs`,
      authorization: attempt,
    })
    if (response.status === 401 || response.status === 403) return 'refused'
    if (response.status < 200 || response.status >= 300) return 'unreachable'
  } catch {
    return 'unreachable'
  }
  set('signed-in', attempt)
  return 'signed-in'
}

/** Adds the login to each request. If n8n stops accepting it, the sign-in form comes back. */
export const withSession =
  (transport: Transport): Transport =>
  async (request) => {
    const used = authorization
    const response = await transport({ ...request, authorization: used ?? undefined })
    // A late answer to an old login must not end a newer one.
    if (response.status === 401 && used !== null && used === authorization) set('expired', null)
    return response
  }
