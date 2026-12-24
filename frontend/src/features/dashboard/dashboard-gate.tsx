import { useSyncExternalStore } from 'react'
import { dashboardIsSample } from '../../api/config'
import { getSessionStatus, subscribeToSession } from '../../api/session'
import { DashboardLayout } from './dashboard-layout'
import { SignInPage } from './sign-in-page'

/** Decides what to show. The protection itself is in n8n, which gives no data without the login. */
export function DashboardGate() {
  const status = useSyncExternalStore(subscribeToSession, getSessionStatus)
  if (!dashboardIsSample && status !== 'signed-in') {
    return <SignInPage expired={status === 'expired'} />
  }
  return <DashboardLayout />
}
