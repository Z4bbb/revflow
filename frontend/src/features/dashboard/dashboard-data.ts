import type { AutomationRun } from '../../schemas/automation-run'
import type { Lead } from '../../schemas/lead'
import type { Resource } from './use-resource'

/** What the layout loads and hands to each page through the router's outlet. */
export type DashboardData = { leads: Resource<Lead[]>; runs: Resource<AutomationRun[]> }
