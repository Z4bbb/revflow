// The only file that reads environment variables. An unset value means sample data.
const leadIntakeUrl: string | undefined = import.meta.env.VITE_LEAD_INTAKE_URL || undefined
const dashboardApiUrl: string | undefined =
  import.meta.env.VITE_DASHBOARD_API_URL?.replace(/\/+$/, '') || undefined

export const config = { leadIntakeUrl, dashboardApiUrl }
export const intakeIsSample = leadIntakeUrl === undefined
export const dashboardIsSample = dashboardApiUrl === undefined
