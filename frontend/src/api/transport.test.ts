import { describe, expect, it } from 'vitest'
import { delay } from '../mocks/delay'
import { send, type Transport } from './transport'

const never: Transport = async ({ signal }) => {
  await delay(60_000, signal)
  return { status: 200, body: null }
}

describe('send', () => {
  it('rejects when no reply arrives before the timeout', async () => {
    await expect(send(never, { method: 'GET', url: 'x' }, undefined, 10)).rejects.toThrow()
  })

  it('rejects when the caller aborts', async () => {
    const controller = new AbortController()
    const pending = send(never, { method: 'GET', url: 'x' }, controller.signal)
    controller.abort()
    await expect(pending).rejects.toThrow()
  })
})
