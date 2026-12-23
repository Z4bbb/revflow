import { describe, expect, it } from 'vitest'
import { runsResponseSchema } from '../schemas/automation-run'
import { leadsResponseSchema } from '../schemas/lead'
import { createDashboardMock, readMockMode, type MockMode } from './dashboard'

const call = (mock: ReturnType<typeof createDashboardMock>, list: 'leads' | 'runs') =>
  mock({ method: 'GET', url: `sample:/${list}`, signal: new AbortController().signal })

const create = (mode: MockMode | null) =>
  createDashboardMock({ mode, loadedAt: Date.now(), latencyMs: 0 })

describe('readMockMode', () => {
  it('reads known values and ignores others', () => {
    expect(readMockMode('?mock=many')).toBe('many')
    expect(readMockMode('?mock=nonsense')).toBeNull()
    expect(readMockMode('')).toBeNull()
  })
})

describe('dashboard mock', () => {
  it('returns empty lists', async () => {
    const mock = create('empty')
    expect((await call(mock, 'leads')).body).toEqual({ leads: [] })
    expect((await call(mock, 'runs')).body).toEqual({ runs: [] })
  })

  it('fails only the named request', async () => {
    for (const [mode, broken, working] of [
      ['leads-error', 'leads', 'runs'],
      ['runs-error', 'runs', 'leads'],
    ] as const) {
      const mock = create(mode)
      expect((await call(mock, broken)).status).toBe(500)
      expect((await call(mock, working)).status).toBe(200)
    }
  })

  it('works once and then fails every refresh', async () => {
    const mock = create('refresh-error')
    const statuses = []
    for (let i = 0; i < 3; i += 1) statuses.push((await call(mock, 'leads')).status)
    expect(statuses).toEqual([200, 500, 500])
    expect((await call(mock, 'runs')).status).toBe(200)
  })

  it('does not count an aborted request as the first load', async () => {
    const mock = createDashboardMock({ mode: 'refresh-error', loadedAt: Date.now(), latencyMs: 5 })
    const controller = new AbortController()
    const aborted = mock({ method: 'GET', url: 'sample:/leads', signal: controller.signal })
    controller.abort()
    await expect(aborted).rejects.toThrow()
    expect((await call(mock, 'leads')).status).toBe(200)
  })

  it('repeats the sample with new IDs', async () => {
    const mock = create('many')
    const { leads } = leadsResponseSchema.parse((await call(mock, 'leads')).body)
    const { runs } = runsResponseSchema.parse((await call(mock, 'runs')).body)
    expect(leads).toHaveLength(60)
    expect(runs).toHaveLength(70)
    expect(new Set(leads.map((lead) => lead.submissionId)).size).toBe(60)
    expect(new Set(runs.map((run) => run.submissionId.slice(0, 8))).size).toBe(70)
  })
})
