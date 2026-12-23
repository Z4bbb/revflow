import { describe, expect, it } from 'vitest'
import { buildSampleLeads } from '../../mocks/leads'
import { buildSampleRuns } from '../../mocks/runs'
import { filterRuns, findRunLead, parseRunQuery } from './run-query'

const NOW = Date.parse('2026-12-23T04:00:00Z')
const leads = buildSampleLeads(NOW)
const loaded = { data: leads, failed: false, pending: false }
const runs = buildSampleRuns(NOW)
const [unlinkedFailed, unlinkedProcessing] = [runs[12]!, runs[13]!]

describe('run query', () => {
  it('filters by status, newest first, and ignores unknown values', () => {
    expect(filterRuns(runs, 'failed')).toHaveLength(3)
    expect(filterRuns(runs, 'processing')).toHaveLength(2)
    expect(filterRuns(runs, 'processed')).toHaveLength(9)
    expect(filterRuns(runs, null)[0]).toBe(unlinkedProcessing)
    expect(parseRunQuery(new URLSearchParams('status=odd&page=x'))).toEqual({
      status: null,
      page: 1,
    })
  })

  it('names the lead, or says why there is none', () => {
    expect(findRunLead(runs[0]!, loaded)).toEqual({ lead: leads[0] })
    expect(findRunLead(unlinkedFailed, loaded)).toEqual({
      lead: null,
      note: 'No complete HubSpot record. Find the execution in n8n to recover it.',
    })
    expect(findRunLead(unlinkedProcessing, loaded)).toEqual({
      lead: null,
      note: 'Not in HubSpot yet',
    })
  })

  it('claims nothing about HubSpot when leads are unavailable', () => {
    const unavailable = { lead: null, note: 'Lead details unavailable' }
    const loading = { lead: null, note: 'Loading lead details' }
    const none = { data: undefined, failed: false, pending: false }
    expect(findRunLead(unlinkedFailed, { ...none, failed: true })).toEqual(unavailable)
    expect(findRunLead(unlinkedFailed, { ...none, pending: true })).toEqual(loading)
  })

  it('claims nothing about HubSpot from an old lead list, but still names known leads', () => {
    const stale = { ...loaded, failed: true }
    expect(findRunLead(unlinkedFailed, stale)).toEqual({
      lead: null,
      note: 'Lead details unavailable',
    })
    expect(findRunLead(unlinkedProcessing, { ...loaded, pending: true })).toEqual({
      lead: null,
      note: 'Loading lead details',
    })
    expect(findRunLead(runs[0]!, stale)).toEqual({ lead: leads[0] })
  })
})
