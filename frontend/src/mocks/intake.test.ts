import { describe, expect, it } from 'vitest'
import { send } from '../api/transport'
import { createMockIntake } from './intake'

const mock = createMockIntake(0)
const post = (email: string, timeoutMs?: number) =>
  send(mock, { method: 'POST', url: 'x', body: { email, submissionId: 'id-1' } }, undefined, timeoutMs)

describe('mock intake', () => {
  it('accepts an ordinary address', async () => {
    expect(await post('ana@example.com')).toEqual({ status: 200, body: { submissionId: 'id-1' } })
  })

  it('returns a 400 for invalid@ and a 500 for server-error@', async () => {
    expect((await post('invalid@example.com')).status).toBe(400)
    expect((await post('Server-Error@example.com')).status).toBe(500)
  })

  it('fails flaky@ once, then succeeds', async () => {
    expect((await post('flaky@example.com')).status).toBe(500)
    expect((await post('flaky@example.com')).status).toBe(200)
  })

  it('never answers timeout@', async () => {
    await expect(post('timeout@example.com', 10)).rejects.toThrow()
  })
})
