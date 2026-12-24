import { createDashboardMock, readMockMode } from '../mocks/dashboard'
import { runsResponseSchema, type AutomationRun } from '../schemas/automation-run'
import { leadsResponseSchema, type Lead } from '../schemas/lead'
import { config, dashboardIsSample } from './config'
import { withSession } from './session'
import { fetchTransport, send, type Transport } from './transport'

// Read once, when the dashboard loads. A configured endpoint never falls back to sample data.
const transport: Transport = dashboardIsSample
  ? createDashboardMock({
      mode: readMockMode(typeof window === 'undefined' ? '' : window.location.search),
      loadedAt: Math.round(performance.timeOrigin),
    })
  : withSession(fetchTransport)

const baseUrl = config.dashboardApiUrl ?? 'sample:'

export async function requestList<T>(
  from: Transport,
  url: string,
  schema: { parse: (body: unknown) => T },
  signal?: AbortSignal,
): Promise<T> {
  const response = await send(from, { method: 'GET', url }, signal)
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  // One invalid record fails the whole list, so that a broken contract is visible.
  return schema.parse(response.body)
}

export async function getLeads(signal: AbortSignal): Promise<Lead[]> {
  return (await requestList(transport, `${baseUrl}/leads`, leadsResponseSchema, signal)).leads
}

export async function getRuns(signal: AbortSignal): Promise<AutomationRun[]> {
  return (await requestList(transport, `${baseUrl}/runs`, runsResponseSchema, signal)).runs
}
