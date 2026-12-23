import { describe, expect, it } from 'vitest'
import type { LeadIntakePayload } from '../schemas/lead-intake'
import { submitLead } from './lead-intake'
import type { Transport, TransportResponse } from './transport'

const payload: LeadIntakePayload = {
  submissionId: '00000000-0000-4000-8000-000000000001',
  source: 'website-form',
  firstName: 'Ana',
  lastName: 'Cruz',
  email: 'ana@example.com',
  companyName: 'Example Co',
  message: 'We need 25 desks and chairs.',
  phone: null,
  companySize: null,
  budgetRange: null,
  timeline: null,
  customer_inquiry_category: null,
}

const replies =
  (response: TransportResponse): Transport =>
  async () =>
    response
const outcome = (status: number, body: unknown) => submitLead(payload, replies({ status, body }))

describe('submitLead', () => {
  it('accepts any 2xx with a submissionId, even an earlier one', async () => {
    expect(await outcome(200, { submissionId: 'earlier' })).toEqual({ kind: 'accepted' })
    expect(await outcome(202, { submissionId: 'earlier' })).toEqual({ kind: 'accepted' })
  })

  it('returns field errors for a well-formed 400', async () => {
    const errors = [{ field: 'email', message: 'Bad email.' }]
    expect(await outcome(400, { errors })).toEqual({ kind: 'invalid', errors })
  })

  it.each([
    [200, null],
    [200, { ok: true }],
    [400, null],
    [400, { message: 'no' }],
    [404, { submissionId: 'x' }],
    [500, null],
  ])('cannot confirm status %i with body %j', async (status, body) => {
    expect(await outcome(status, body)).toEqual({ kind: 'unconfirmed' })
  })

  it('cannot confirm after a network failure', async () => {
    const offline: Transport = () => Promise.reject(new TypeError('Failed to fetch'))
    expect(await submitLead(payload, offline)).toEqual({ kind: 'unconfirmed' })
  })

  it('cannot confirm when no reply arrives in time', async () => {
    const silent: Transport = ({ signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
    expect(await submitLead(payload, silent, 10)).toEqual({ kind: 'unconfirmed' })
  })
})
