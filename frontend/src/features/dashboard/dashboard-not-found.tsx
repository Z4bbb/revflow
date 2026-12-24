import { Link } from 'react-router'
import { textLink } from './page-parts'
import { useDashboardPath } from './use-dashboard-path'

export function DashboardNotFound() {
  const to = useDashboardPath()
  return (
    <>
      <title>Page not found · RevFlow</title>
      <h1 tabIndex={-1} className="display text-page-lg text-deep lg:text-section">
        Page not found
      </h1>
      <p className="text-slate">There is nothing at this address.</p>
      <Link to={to('')} className={`inline-block py-2 ${textLink}`}>
        Go to the Overview
      </Link>
    </>
  )
}
