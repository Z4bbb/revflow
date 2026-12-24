import { describe, expect, it } from 'vitest'
import intakeWorkflow from '../../../../workflows/01-lead-intake.json?raw'
import { emptyLeadForm, leadFormSchema, toPayload, type LeadFormInput } from './form-schema'

// n8n must check every rule again, in its own code. These tests run that code, taken from the
// exported workflow, against the form's schema, so the two copies cannot drift apart unnoticed.
type Result = { json: { valid: boolean; errors?: { field: string; message: string }[]; lead?: object } }
const { nodes } = JSON.parse(intakeWorkflow) as { nodes: { name: string; parameters: { jsCode: string } }[] }
const code = nodes.find((node) => node.name === 'Validate and normalize')!.parameters.jsCode
const run = new Function('$input', code) as (input: unknown) => Result[]
const validate = (body: unknown, type = 'application/json') =>
  run({ first: () => ({ json: { body, headers: { 'content-type': type } } }) })[0]!.json

const submissionId = '3f0c2f8e-1b7a-4b0e-9a55-0c8a4c1d2e3f'
const valid: LeadFormInput = {
  ...emptyLeadForm,
  message: 'We need 25 desks and chairs for a new office.',
  firstName: 'Ana',
  lastName: 'Reyes',
  email: 'Ana.Reyes@example.com',
  companyName: 'Harbor Lane Studio',
}

const cases: [string, Partial<LeadFormInput>][] = [
  ['required fields only', {}],
  ['everything filled in', { phone: '+1 (555) 010-0199', companySize: '201+', budgetRange: '20000-plus', timeline: 'not-sure', customer_inquiry_category: 'support' }],
  ['all empty', emptyLeadForm],
  ['only spaces', { message: ' '.repeat(40), firstName: '  ', email: ' ' }],
  ['surrounding spaces', { firstName: ' Ana ', email: ' ana@example.com ', phone: ' 555-0199 ' }],
  ['message of 19', { message: 'x'.repeat(19) }],
  ['message of 20', { message: 'x'.repeat(20) }],
  ['message of 2,000', { message: 'x'.repeat(2000) }],
  ['message of 2,001', { message: 'x'.repeat(2001) }],
  ['names of 80', { firstName: 'x'.repeat(80), lastName: 'x'.repeat(80) }],
  ['names of 81', { firstName: 'x'.repeat(81), lastName: 'x'.repeat(81) }],
  ['company of 120', { companyName: 'x'.repeat(120) }],
  ['company of 121', { companyName: 'x'.repeat(121) }],
  ['email of 254', { email: `${'x'.repeat(242)}@example.com` }],
  ['email of 255', { email: `${'x'.repeat(243)}@example.com` }],
  ...['a@b', 'a..b@example.com', 'a b@example.com', "o'brien+x@example.co.uk", '@example.com', 'a@-example.com'].map(
    (email): [string, Partial<LeadFormInput>] => [`email ${email}`, { email }],
  ),
  ...['123456', '1234567', '1'.repeat(20), '1'.repeat(21), '555.010.0199', 'call me'].map(
    (phone): [string, Partial<LeadFormInput>] => [`phone ${phone}`, { phone }],
  ),
]

describe('the intake workflow and the form apply the same rules', () => {
  it.each(cases)('%s', (_, change) => {
    const input = { ...valid, ...change }
    const form = leadFormSchema.safeParse(input)
    const server = validate({ ...input, submissionId, source: 'website-form' })

    if (form.success) {
      expect(server.errors).toBeUndefined()
      expect(server.lead).toMatchObject({ submissionId, ...toPayload(form.data) })
      return
    }
    // The form shows the first message per field, so that is what has to match.
    const first = new Map<string, string>()
    for (const { path, message } of form.error.issues) if (!first.has(String(path[0]))) first.set(String(path[0]), message)
    expect(new Map(server.errors?.map(({ field, message }) => [field, message]))).toEqual(first)
  })
})

describe('the intake workflow does not trust the browser', () => {
  const body = { ...valid, submissionId }
  it.each([
    ['submissionId', { submissionId: 'abc' }],
    ['submissionId', { submissionId: undefined }],
    ['firstName', { firstName: 42 }],
    ['message', { message: { text: 'We need 25 desks and chairs.' } }],
    ['phone', { phone: 5550100199 }],
    ['budgetRange', { budgetRange: 'a-million' }],
    ['timeline', { timeline: ['not-sure'] }],
    ['customer_inquiry_category', { customer_inquiry_category: 'Support' }],
  ])('rejects a bad %s', (field, change) => {
    expect(validate({ ...body, ...change }).errors?.map((error) => error.field)).toEqual([field])
  })
  it.each([[null], ['text'], [[]], [undefined]])('rejects a body that is %j', (bad) => {
    expect(validate(bad).valid).toBe(false)
  })
  it('rejects anything but JSON, which another site could send without permission', () => {
    expect(validate(body, 'application/x-www-form-urlencoded').valid).toBe(false)
    expect(validate(body, 'application/json; charset=utf-8').valid).toBe(true)
  })
  it('stores only known fields, and no AI category', () => {
    const { lead } = validate({ ...body, score: 100, ai_inquiry_category: 'support' })
    expect(Object.keys(lead!).sort()).toEqual([
      'budgetRange', 'companyName', 'companySize', 'customer_inquiry_category', 'email', 'emailNormalized', 'firstName',
      'lastName', 'message', 'phone', 'source', 'submissionId', 'submittedAt', 'timeline',
    ])
  })
})
