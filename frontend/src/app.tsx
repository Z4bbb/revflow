import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { LandingPage } from './features/landing/landing-page'
import { NotFoundPage } from './not-found-page'
import { RouteErrorBoundary } from './route-error-boundary'

// Loaded separately so that public visitors do not download it. This is not access control.
const DashboardRoutes = lazy(() => import('./features/dashboard/dashboard-routes'))

export function App() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<p className="p-8 text-app text-slate">Loading…</p>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard/*" element={<DashboardRoutes />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  )
}
