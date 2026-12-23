import type { Transport } from '../api/transport'
import type { AutomationRun } from '../schemas/automation-run'
import type { Lead } from '../schemas/lead'
import { delay } from './delay'
import { buildSampleLeads } from './leads'
import { buildSampleRuns } from './runs'

const mockModes = ['empty', 'leads-error', 'runs-error', 'refresh-error', 'slow', 'many'] as const
export type MockMode = (typeof mockModes)[number]

/** Reads the `mock` URL parameter. Unknown values are ignored. */
export function readMockMode(search: string): MockMode | null {
  const value = new URLSearchParams(search).get('mock')
  return mockModes.find((mode) => mode === value) ?? null
}

const COPIES = 5

// Changes the last two characters of the first group, so that short IDs stay distinct too.
const copyId = (id: string, copy: number) =>
  copy === 0 ? id : `${id.slice(0, 6)}${copy}${copy}${id.slice(8)}`

function repeat<T extends Lead | AutomationRun>(records: T[]): T[] {
  return Array.from({ length: COPIES }, (_, copy) =>
    records.map((record) => ({ ...record, submissionId: copyId(record.submissionId, copy) })),
  ).flat()
}

type Options = { mode: MockMode | null; loadedAt: number; latencyMs?: number }

export function createDashboardMock({ mode, loadedAt, latencyMs = 300 }: Options): Transport {
  const answered = { leads: 0, runs: 0 }

  return async ({ url, signal }) => {
    await delay(mode === 'slow' ? 5_000 : latencyMs, signal)
    const list = url.endsWith('/leads') ? 'leads' : 'runs'
    // Counted after the delay, so an aborted request does not count as the first load.
    answered[list] += 1

    if (mode === `${list}-error` || (mode === 'refresh-error' && answered[list] > 1)) {
      return { status: 500, body: null }
    }

    let records: (Lead | AutomationRun)[] =
      list === 'leads' ? buildSampleLeads(loadedAt) : buildSampleRuns(loadedAt)
    if (mode === 'empty') records = []
    if (mode === 'many') records = repeat(records)

    return { status: 200, body: { [list]: records } }
  }
}
