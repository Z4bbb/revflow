import { beforeEach, describe, expect, it } from 'vitest'
import { basicAuthorization, getSessionStatus, signIn, signOut, subscribeToSession, withSession } from './session'
import type { Transport, TransportRequest } from './transport'

const reply =
  (status: number, seen: TransportRequest[] = []): Transport =>
  async (request) => {
    seen.push(request)
    return { status, body: { runs: [] } }
  }
const request = { method: 'GET' as const, url: 'x/leads', signal: new AbortController().signal }

describe('session', () => {
  beforeEach(signOut)

  it('encodes the login in UTF-8', () => {
    expect(basicAuthorization('sales', 'pässword')).toBe(
      'Basic c2FsZXM6cMOkc3N3b3Jk',
    )
  })

  it('signs in and sends the login with each request', async () => {
    const seen: TransportRequest[] = []
    expect(await signIn('sales', 'right', reply(200, seen))).toBe('signed-in')
    await withSession(reply(200, seen))(request)
    expect(getSessionStatus()).toBe('signed-in')
    const login = basicAuthorization('sales', 'right')
    expect(seen.map((sent) => sent.authorization)).toEqual([login, login])
  })

  it.each([
    [401, 'refused'],
    [403, 'refused'],
    [404, 'unreachable'],
    [500, 'unreachable'],
    [503, 'unreachable'],
  ])('stays signed out after status %i', async (status, outcome) => {
    expect(await signIn('sales', 'x', reply(status))).toBe(outcome)
    expect(getSessionStatus()).toBe('signed-out')
  })

  it('tells an unreachable n8n from a wrong password', async () => {
    const offline: Transport = () => Promise.reject(new TypeError('Failed to fetch'))
    expect(await signIn('sales', 'right', offline)).toBe('unreachable')
  })

  it('forgets the login when the user signs out', async () => {
    await signIn('sales', 'right', reply(200))
    signOut()
    const seen: TransportRequest[] = []
    await withSession(reply(200, seen))(request)
    expect(seen[0]?.authorization).toBeUndefined()
  })

  it('ends the session when n8n refuses the login, but not for other errors', async () => {
    await signIn('sales', 'right', reply(200))
    await withSession(reply(503))(request)
    expect(getSessionStatus()).toBe('signed-in')
    let calls = 0
    const stop = subscribeToSession(() => (calls += 1))
    await withSession(reply(401))(request)
    stop()
    expect([getSessionStatus(), calls]).toEqual(['expired', 1])
  })

  it('ignores a late refusal of an earlier login', async () => {
    await signIn('sales', 'old', reply(200))
    let answer = (_status: number) => {}
    const slow: Transport = () =>
      new Promise((resolve) => (answer = (status) => resolve({ status, body: null })))
    const pending = withSession(slow)(request)
    await signIn('sales', 'new', reply(200))
    answer(401)
    await pending
    expect(getSessionStatus()).toBe('signed-in')
  })
})
