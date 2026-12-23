import { describe, expect, it } from 'vitest'
import { mapServerErrors, UNCONFIRMED_MESSAGE } from './server-errors'

describe('mapServerErrors', () => {
  it('returns known fields in form order', () => {
    const result = mapServerErrors([
      { field: 'email', message: 'Bad email.' },
      { field: 'message', message: 'Bad message.' },
    ])
    expect(result.fieldErrors.map((error) => error.field)).toEqual(['message', 'email'])
    expect(result.formMessage).toBeNull()
  })

  it('puts an unknown field in the form message', () => {
    const result = mapServerErrors([{ field: 'toString', message: 'Something else is wrong.' }])
    expect(result).toEqual({ fieldErrors: [], formMessage: 'Something else is wrong.' })
  })

  it('still explains an empty list', () => {
    expect(mapServerErrors([])).toEqual({ fieldErrors: [], formMessage: UNCONFIRMED_MESSAGE })
  })
})
