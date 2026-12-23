import { describe, expect, it } from 'vitest'
import { emptyLeadForm, leadFormSchema, toPayload, type LeadFormInput } from './form-schema'

const valid: LeadFormInput = {
  ...emptyLeadForm,
  message: 'We need 25 desks and chairs.',
  firstName: 'Ana',
  lastName: 'Cruz',
  email: 'ana@example.com',
  companyName: 'Example Co',
}

/** The first message for a field, which is the one the form shows. */
function errorFor(field: keyof LeadFormInput, value: string): string | undefined {
  const result = leadFormSchema.safeParse({ ...valid, [field]: value })
  return result.error?.issues.find((issue) => issue.path[0] === field)?.message
}

const email = (length: number) => `${'a'.repeat(length - '@example.com'.length)}@example.com`

describe('leadFormSchema', () => {
  it('reports the five required fields, and only those, for an empty form', () => {
    const result = leadFormSchema.safeParse(emptyLeadForm)
    const fields = new Set(result.error?.issues.map((issue) => issue.path[0]))
    expect([...fields]).toEqual(['message', 'firstName', 'lastName', 'email', 'companyName'])
  })

  it.each([
    ['message', '', 'Tell us what you need.'],
    ['message', '    ', 'Tell us what you need.'],
    ['message', 'a'.repeat(19), 'Add a little more detail, at least 20 characters.'],
    ['message', `  ${'a'.repeat(19)}  `, 'Add a little more detail, at least 20 characters.'],
    ['message', 'a'.repeat(20), undefined],
    ['message', 'a'.repeat(2000), undefined],
    ['message', 'a'.repeat(2001), 'Shorten this to 2,000 characters or fewer.'],
    ['firstName', ' ', 'Enter your first name.'],
    ['firstName', 'a', undefined],
    ['firstName', 'a'.repeat(80), undefined],
    ['firstName', 'a'.repeat(81), 'Use 80 characters or fewer.'],
    ['lastName', '', 'Enter your last name.'],
    ['lastName', 'a'.repeat(80), undefined],
    ['lastName', 'a'.repeat(81), 'Use 80 characters or fewer.'],
    ['email', '', 'Enter your work email.'],
    ['email', 'ana@', 'Enter an email address like name@company.com.'],
    ['email', 'a'.repeat(300), 'Enter an email address like name@company.com.'],
    ['email', email(254), undefined],
    ['email', email(255), 'Use 254 characters or fewer.'],
    ['companyName', '', 'Enter your company name.'],
    ['companyName', 'a'.repeat(120), undefined],
    ['companyName', 'a'.repeat(121), 'Use 120 characters or fewer.'],
    ['phone', '', undefined],
    ['phone', '123456', 'Enter 7 to 20 characters, using only digits, spaces and + - ( ).'],
    ['phone', '1234567', undefined],
    ['phone', '+1 (555) 010-0142', undefined],
    ['phone', '1'.repeat(20), undefined],
    ['phone', '1'.repeat(21), 'Enter 7 to 20 characters, using only digits, spaces and + - ( ).'],
    ['phone', '555.010.0142', 'Enter 7 to 20 characters, using only digits, spaces and + - ( ).'],
  ] as const)('%s "%s"', (field, value, expected) => {
    expect(errorFor(field, value)).toBe(expected)
  })

  it('trims text and sends blank optional values as null', () => {
    const values = leadFormSchema.parse({ ...valid, firstName: '  Ana ', phone: '  ' })
    expect(toPayload(values)).toEqual({
      source: 'website-form',
      message: 'We need 25 desks and chairs.',
      firstName: 'Ana',
      lastName: 'Cruz',
      email: 'ana@example.com',
      companyName: 'Example Co',
      phone: null,
      companySize: null,
      budgetRange: null,
      timeline: null,
      customer_inquiry_category: null,
    })
  })

  it('keeps chosen options', () => {
    const chosen = {
      customer_inquiry_category: 'office-setup',
      budgetRange: '5000-19999',
      timeline: 'not-sure',
      companySize: '201+',
    } as const
    expect(leadFormSchema.parse({ ...valid, ...chosen })).toMatchObject(chosen)
  })
})
