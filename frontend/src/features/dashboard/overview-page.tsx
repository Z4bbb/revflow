import { CircleAlert, Flag } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router'
import { categoryLabels, failedStepLabels } from '../../lib/labels'
import type { Lead } from '../../schemas/lead'
import { PriorityBadge, ReviewBadge, StatusBadge } from './badges'
import type { DashboardData } from './dashboard-data'
import { formatDateTime, plural, shortId } from './format'
import { countFailedRuns, leadMetrics, newestFirst } from './metrics'
import {
  ErrorPanel,
  leadsErrorMessage,
  PageHeader,
  Panel,
  PanelHeading,
  Placeholder,
  RefreshNotice,
  runsErrorMessage,
  textLink,
} from './page-parts'
import { PriorityBars } from './priority-bars'
import { findRunLead } from './run-query'
import { useDashboardPath } from './use-dashboard-path'

function Metric({
  label,
  value,
  to,
  children,
}: {
  label: string
  value: number
  to: string
  children?: ReactNode
}) {
  return (
    <li className="bg-white p-4 lg:p-5">
      <Link to={to} className="group block rounded-control">
        <span className="block text-meta font-semibold text-link group-hover:underline">
          {label}
        </span>
        <span className="block text-metric font-semibold tabular-nums lg:text-metric-lg">
          {value}
        </span>
      </Link>
      {children && <div className="mt-1 text-meta text-slate">{children}</div>}
    </li>
  )
}

function Metrics({ leads, now }: { leads: Lead[]; now: number }) {
  const to = useDashboardPath()
  const metrics = leadMetrics(leads, now)

  return (
    <>
      {/* One bordered panel; the 1 px gaps show the line color as dividers. */}
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-control border border-line bg-line md:grid-cols-4">
        <Metric label="Total leads" value={metrics.total} to={to('/leads')} />
        <Metric
          label="New leads (last 7 days)"
          value={metrics.recent}
          to={to('/leads', { show: 'recent' })}
        />
        <Metric
          label="Qualified leads"
          value={metrics.qualified}
          to={to('/leads', { show: 'qualified' })}
        >
          High or medium priority, no review needed. Excludes support and other.
        </Metric>
        <Metric
          label="High-priority leads"
          value={metrics.high}
          to={to('/leads', { priority: 'high' })}
        >
          {metrics.highNeedsReview > 0 && (
            <Link to={to('/leads', { priority: 'high', show: 'review' })} className={textLink}>
              {metrics.highNeedsReview} {metrics.highNeedsReview === 1 ? 'needs' : 'need'} review
            </Link>
          )}
        </Metric>
      </ul>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        <Panel className="lg:col-span-8">
          <PanelHeading>Recent submissions</PanelHeading>
          <RecentLeads leads={newestFirst(leads).slice(0, 5)} />
        </Panel>
        <Panel className="lg:col-span-4">
          <PanelHeading>Leads by priority</PanelHeading>
          <PriorityBars counts={metrics.byPriority} />
        </Panel>
      </div>
    </>
  )
}

function RecentLeads({ leads }: { leads: Lead[] }) {
  const to = useDashboardPath()
  if (leads.length === 0) {
    return <p>No leads yet. New inquiries appear here after they are processed.</p>
  }
  return (
    <>
      <ul className="divide-y divide-line">
        {leads.map((lead) => (
          <li
            key={lead.submissionId}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2"
          >
            <div className="min-w-0 flex-1 basis-48 break-words">
              <Link to={to(`/leads/${lead.submissionId}`)} className={`font-semibold ${textLink}`}>
                {lead.companyName}
              </Link>
              <p className="text-meta text-slate">
                {lead.ai_inquiry_category
                  ? categoryLabels[lead.ai_inquiry_category]
                  : 'Not classified'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={lead.priority} />
              {lead.needsReview && <ReviewBadge />}
              <span className="text-meta text-slate tabular-nums">
                {formatDateTime(lead.submittedAt)}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <Link to={to('/leads')} className={`mt-2 inline-block py-2 ${textLink}`}>
        View all leads
      </Link>
    </>
  )
}

function RecentActivity({ leads, runs }: DashboardData) {
  const to = useDashboardPath()

  if (!runs.data) {
    return runs.failed ? (
      <ErrorPanel message={runsErrorMessage} onRetry={runs.reload} />
    ) : (
      <Placeholder rows={5} />
    )
  }
  if (runs.data.length === 0) return <p>No automation runs yet.</p>

  return (
    <>
      <ul className="divide-y divide-line">
        {newestFirst(runs.data)
          .slice(0, 5)
          .map((run) => {
            const found = findRunLead(run, leads)
            return (
              <li
                key={run.submissionId}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2"
              >
                <StatusBadge status={run.status} />
                <span className="min-w-0 flex-1 basis-48 break-words">
                  {found.lead ? (
                    <Link to={to(`/leads/${run.submissionId}`)} className={textLink}>
                      {found.lead.companyName}
                    </Link>
                  ) : (
                    <>
                      {shortId(run.submissionId)}
                      {found.note && (
                        <span className="block text-meta text-slate">{found.note}</span>
                      )}
                    </>
                  )}
                </span>
                {run.failedStep && <span>{failedStepLabels[run.failedStep]}</span>}
                <span className="text-meta text-slate tabular-nums">
                  {formatDateTime(run.submittedAt)}
                </span>
              </li>
            )
          })}
      </ul>
      <Link to={to('/activity')} className={`mt-2 inline-block py-2 ${textLink}`}>
        View all activity
      </Link>
    </>
  )
}

const attentionLink =
  'inline-flex min-h-11 items-center gap-2 rounded-control px-3 font-semibold hover:underline lg:min-h-10'

export function OverviewPage() {
  const { leads, runs } = useOutletContext<DashboardData>()
  const to = useDashboardPath()
  const now = leads.loadedAt ?? 0
  const needsReview = leads.data ? leadMetrics(leads.data, now).needsReview : 0
  const failed = runs.data ? countFailedRuns(runs.data) : 0
  const runsUnknown = runs.failed && !runs.data
  const loadedTimes = [leads.loadedAt, runs.loadedAt].filter((time) => time !== undefined)

  return (
    <>
      <PageHeader
        title="Overview"
        updatedAt={loadedTimes.length ? Math.min(...loadedTimes) : undefined}
      />
      <RefreshNotice resource={leads} what="leads" />
      <RefreshNotice resource={runs} what="activity" />

      {(needsReview > 0 || failed > 0 || runsUnknown) && (
        <section aria-label="Needs attention" className="flex flex-wrap gap-2">
          {needsReview > 0 && (
            <Link
              to={to('/leads', { show: 'review' })}
              className={`${attentionLink} bg-review-tint text-review`}
            >
              <Flag size={16} strokeWidth={1.75} aria-hidden="true" />
              {plural(needsReview, 'lead needs', 'leads need')} review
            </Link>
          )}
          {failed > 0 && (
            <Link
              to={to('/activity', { status: 'failed' })}
              className={`${attentionLink} bg-danger-tint text-danger`}
            >
              <CircleAlert size={16} strokeWidth={1.75} aria-hidden="true" />
              {plural(failed, 'automation run')} failed
            </Link>
          )}
          {runsUnknown && (
            <p className={`${attentionLink} border border-control bg-white hover:no-underline`}>
              Failed automation runs could not be counted
            </p>
          )}
        </section>
      )}

      {leads.data ? (
        <Metrics leads={leads.data} now={now} />
      ) : leads.failed ? (
        <ErrorPanel message={leadsErrorMessage} onRetry={leads.reload} />
      ) : (
        <>
          <Panel>
            <Placeholder rows={3} />
          </Panel>
          <Panel>
            <Placeholder rows={5} />
          </Panel>
        </>
      )}

      <Panel>
        <PanelHeading>Recent automation activity</PanelHeading>
        <RecentActivity leads={leads} runs={runs} />
      </Panel>
    </>
  )
}
