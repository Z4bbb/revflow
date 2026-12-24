import { Activity, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { dashboardIsSample } from '../../api/config'
import { getLeads, getRuns } from '../../api/dashboard'
import { signOut } from '../../api/session'
import type { DashboardData } from './dashboard-data'
import { focusPageHeading } from './focus-heading'
import { useDashboardPath } from './use-dashboard-path'
import { useResource } from './use-resource'

const links = [
  { path: '', label: 'Overview', short: 'Overview', Icon: LayoutDashboard },
  { path: '/leads', label: 'Leads', short: 'Leads', Icon: Users },
  { path: '/activity', label: 'Automation activity', short: 'Activity', Icon: Activity },
]

/** Shown once beside the title and once under the links, depending on the width. */
function SignOutButton({ className }: { className: string }) {
  if (dashboardIsSample) return null
  return (
    <button
      type="button"
      onClick={signOut}
      className={`min-h-11 cursor-pointer items-center gap-2 rounded-soft px-3 text-white hover:bg-white/10 lg:min-h-10 ${className}`}
    >
      <LogOut size={20} strokeWidth={1.75} aria-hidden="true" className="hidden lg:block" />
      Sign out
    </button>
  )
}

export function DashboardLayout() {
  const to = useDashboardPath()
  const { pathname } = useLocation()
  // Arriving through a link counts as navigation. A first load or a reload does not.
  const previousPath = useRef(useNavigationType() === 'PUSH' ? null : pathname)
  const announcement = useRef<HTMLOutputElement>(null)
  const context: DashboardData = { leads: useResource(getLeads), runs: useResource(getRuns) }
  const loading =
    (context.leads.pending && !context.leads.data) || (context.runs.pending && !context.runs.data)

  // Set after the first render: screen readers announce changes, not text already there.
  useEffect(() => {
    if (announcement.current) announcement.current.textContent = loading ? 'Loading' : ''
  }, [loading])

  // Path only: a change to search parameters must leave focus where the user is typing.
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' })
    focusPageHeading()
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col bg-surface text-app">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:block focus:bg-white focus:px-4 focus:py-3 focus:text-deep-link"
      >
        Skip to content
      </a>
      {dashboardIsSample && (
        <section
          aria-label="Sample data notice"
          className="bg-mist px-4 py-2 text-center text-meta text-deep"
        >
          <p>Sample data. These people, companies and results are fictional.</p>
        </section>
      )}
      <div className="grow lg:flex">
        <header className="on-dark bg-deep text-white lg:w-55 lg:shrink-0">
          <div className="lg:sticky lg:top-0 lg:py-6">
            <div className="flex items-center justify-between px-5 pt-3 lg:pt-0 lg:pb-6">
              <p>
                <span className="display text-page">RevFlow</span>{' '}
                <span className="text-meta text-mist">for Northstar</span>
              </p>
              <SignOutButton className="lg:hidden" />
            </div>
            <nav aria-label="Dashboard">
              <ul className="flex gap-1 px-2 py-2 lg:flex-col lg:px-3 lg:py-0">
                {links.map(({ path, label, short, Icon }) => (
                  <li key={label}>
                    <NavLink
                      to={to(path)}
                      end={path === ''}
                      className={({ isActive }) =>
                        `flex min-h-11 items-center gap-2 rounded-soft px-3 lg:min-h-11 ${
                          isActive
                            ? 'bg-sun font-semibold text-deep'
                            : 'text-white hover:bg-white/10'
                        }`
                      }
                    >
                      <Icon
                        size={20}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="hidden lg:block"
                      />
                      <span className="lg:hidden">{short}</span>
                      <span className="hidden lg:inline">{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <SignOutButton className="mx-3 mt-2 hidden lg:flex" />
          </div>
        </header>
        <main id="content" tabIndex={-1} className="min-w-0 flex-1">
          <div className="mx-auto max-w-340 space-y-4 px-4 py-5 md:px-6 lg:px-8 lg:py-6">
            <output ref={announcement} className="sr-only" />
            <Outlet context={context} />
          </div>
        </main>
      </div>
    </div>
  )
}
