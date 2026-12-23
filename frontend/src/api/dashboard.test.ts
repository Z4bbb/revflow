import { describe, expect, it } from 'vitest'
import { buildSampleLeads } from '../mocks/leads'
import { leadsResponseSchema } from '../schemas/lead'
import { requestList } from './dashboard'
import type { Transport } from './transport'

const reply =
  (status: number, body: unknown): Transport =>
  async () => ({ status, body })

const request = (transport: Transport) => requestList(transport, 'x/leads', leadsResponseSchema)

describe('requestList', () => {
  const leads = buildSampleLeads(Date.now())

  it('returns a parsed list', async () => {
    await expect(request(reply(200, { leads }))).resolves.toEqual({ leads })
  })

  it('rejects a non-2xx status', async () => {
    await expect(request(reply(500, { leads }))).rejects.toThrow('500')
  })

  it('rejects the whole list when one record is invalid', async () => {
    const broken = [...leads, { ...leads[0], score: '72' }]
    await expect(request(reply(200, { leads: broken }))).rejects.toThrow()
  })

  it('rejects an unparseable body and an unknown failed step', async () => {
    await expect(request(reply(200, null))).rejects.toThrow()
    const unknown = { leads: [{ ...leads[0], failedStep: 'classification' }] }
    await expect(request(reply(200, unknown))).rejects.toThrow()
  })
})
