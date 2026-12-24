import { RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { useOutletContext } from 'react-router'
import { Button } from '../../components/button'
import type { DashboardData } from './dashboard-data'
import { focusPageHeading } from './focus-heading'
import { formatTime } from './format'
import type { Resource } from './use-resource'

// Small pieces that every dashboard page uses.

// The padding makes a bigger touch target without moving inline text.
export const textLink = 'py-1 text-deep-link underline-offset-2 hover:underline'

export function PageHeader({
  title,
  updatedAt,
  children,
}: {
  title: string
  updatedAt: number | undefined
  children?: ReactNode
}) {
  const { leads, runs } = useOutletContext<DashboardData>()
  const refreshing = (leads.pending && !!leads.data) || (runs.pending && !!runs.data)

  return (
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <title>{`${title} · RevFlow`}</title>
      <div className="min-w-0">
        <h1
          tabIndex={-1}
          className="display text-page-lg text-deep lg:text-section"
        >
          {title}
        </h1>
        {children}
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 sm:w-auto">
        <p className="flex-1 basis-40 text-meta text-slate sm:flex-none sm:basis-auto">
          {updatedAt ? `Updated ${formatTime(updatedAt)} · ` : ''}Times in Asia/Manila
        </p>
        <Button
          variant="secondary"
          size="dashboard"
          className="min-w-36"
          // Not `disabled`, which would drop keyboard focus.
          aria-disabled={refreshing}
          onClick={() => {
            if (refreshing) return
            leads.reload()
            runs.reload()
          }}
        >
          <RefreshCw size={16} strokeWidth={1.75} aria-hidden="true" />
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>
    </header>
  )
}

export function Panel({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={`min-w-0 rounded-panel border border-line bg-white p-4 lg:p-5 ${className}`}
    >
      {children}
    </section>
  )
}

export function PanelHeading({ children, tag }: { children: ReactNode; tag?: ReactNode }) {
  return (
    <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-2">
      <h2 className="display text-group text-deep">{children}</h2>
      {tag}
    </div>
  )
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-panel border border-line bg-white p-4 lg:p-5">
      <p className="mb-3 text-danger">{message}</p>
      <Button
        variant="secondary"
        size="dashboard"
        onClick={() => {
          focusPageHeading()
          onRetry()
        }}
      >
        Try again
      </Button>
    </div>
  )
}

export const leadsErrorMessage =
  'Leads could not be loaded. Check that n8n is running and can reach HubSpot, then try again.'
export const runsErrorMessage =
  'Automation activity could not be loaded. Check that n8n is running, then try again.'

/** Shown above old data when a refresh did not work. */
export function RefreshNotice({ resource, what }: { resource: Resource<unknown>; what: string }) {
  return (
    <output className="block empty:mb-0!">
      {resource.failed && resource.loadedAt && (
        <p className="rounded-soft border border-control bg-white px-4 py-3">
          Could not refresh. Showing {what} from {formatTime(resource.loadedAt)}.
        </p>
      )}
    </output>
  )
}

export function Placeholder({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-6 rounded-control bg-grey-tint" />
      ))}
    </div>
  )
}

export function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number
  pageCount: number
  onChange: (page: number) => void
}) {
  if (pageCount < 2) return null

  const button = (label: string, target: number) => {
    const off = target < 1 || target > pageCount
    return (
      <Button
        variant="secondary"
        size="dashboard"
        aria-disabled={off}
        className={off ? 'text-slate' : ''}
        onClick={() => !off && onChange(target)}
      >
        {label}
      </Button>
    )
  }

  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      {button('Previous', page - 1)}
      <output>
        Page {page} of {pageCount}
      </output>
      {button('Next', page + 1)}
    </nav>
  )
}
