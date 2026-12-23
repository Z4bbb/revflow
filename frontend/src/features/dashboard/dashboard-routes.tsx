import { Route, Routes } from 'react-router'
import { ActivityPage } from './activity-page'
import { DashboardLayout } from './dashboard-layout'
import { DashboardNotFound } from './dashboard-not-found'
import { LeadDetailPage } from './lead-detail-page'
import { LeadsPage } from './leads-page'
import { OverviewPage } from './overview-page'

export default function DashboardRoutes() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="leads/:submissionId" element={<LeadDetailPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="*" element={<DashboardNotFound />} />
      </Route>
    </Routes>
  )
}
