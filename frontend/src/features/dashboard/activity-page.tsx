import { Link, useOutletContext, useSearchParams } from 'react-router'
import { Button } from '../../components/button'
import { failedStepLabels } from '../../lib/labels'
import type { AutomationRun } from '../../schemas/automation-run'
import { StatusBadge } from './badges'
import type { DashboardData } from './dashboard-data'
import { focusPageHeading } from './focus-heading'
import { formatAttempts, formatDateTime, plural, shortId } from './format'
import { Select } from './lead-filters'
import { updateParams } from './lead-query'
import {
  ErrorPanel,
  PageHeader,
  Pagination,
  Panel,
  Placeholder,
  RefreshNotice,
  runsErrorMessage,
  textLink,
} from './page-parts'
import { paginate } from './paging'
import { filterRuns, findRunLead, parseRunQuery } from './run-query'
import { useDashboardPath } from './use-dashboard-path'
import { useMediaQuery } from './use-media-query'

function LeadCell({ run, leads }: { run: AutomationRun; leads: DashboardData['leads'] }) {
  const to = useDashboardPath()
  const found = findRunLead(run, leads)
  if (found.lead) {
    return (
      <Link to={to(`/leads/${run.submissionId}`)} className={`font-semibold ${textLink}`}>
        {found.lead.companyName}
      </Link>
    )
  }
  return (
    <>
      <span className="font-semibold tabular-nums">{shortId(run.submissionId)}</span>
      {found.note && <span className="block text-meta text-slate">{found.note}</span>}
    </>
  )
}

function Details({ run }: { run: AutomationRun }) {
  return (
    <>
      {run.errorMessage && <span className="block">{run.errorMessage}</span>}
      {run.attempts && (
        <span className="block text-meta text-slate">{formatAttempts(run.attempts)}</span>
      )}
    </>
  )
}

const headings = ['Received', 'Lead', 'Status', 'Failed step', 'Details', 'Execution']

type ViewProps = { runs: AutomationRun[]; leads: DashboardData['leads'] }

function RunTable({ runs, leads }: ViewProps) {
  return (
    <div className="overflow-x-auto rounded-panel border border-line bg-white">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Automation runs, newest first</caption>
        <thead>
          <tr className="bg-mist text-meta text-deep">
            {headings.map((heading) => (
              <th key={heading} scope="col" className="px-3 py-3 font-semibold first:pl-5 last:pr-5">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr
              key={run.submissionId}
              className="h-12 border-b border-line align-top last:border-0 hover:bg-row-hover"
            >
              <td className="py-3 pr-3 pl-5 whitespace-nowrap tabular-nums">{formatDateTime(run.submittedAt)}</td>
              <th scope="row" className="px-3 py-3 font-normal break-words">
                <LeadCell run={run} leads={leads} />
              </th>
              <td className="px-3 py-3">
                <StatusBadge status={run.status} />
              </td>
              <td className="px-3 py-3">{run.failedStep && failedStepLabels[run.failedStep]}</td>
              <td className="px-3 py-3 break-words">
                <Details run={run} />
              </td>
              <td className="py-3 pr-5 pl-3 text-meta break-words xl:whitespace-nowrap">{run.executionId ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RunList({ runs, leads }: ViewProps) {
  return (
    <ul className="divide-y divide-line rounded-panel border border-line bg-white">
      {runs.map((run) => (
        <li key={run.submissionId} className="space-y-1 px-4 py-3 break-words">
          <p className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={run.status} />
            <span className="text-meta text-slate tabular-nums">
              {formatDateTime(run.submittedAt)}
            </span>
          </p>
          <div>
            <LeadCell run={run} leads={leads} />
          </div>
          {run.failedStep && <p>Failed step: {failedStepLabels[run.failedStep]}</p>}
          <div>
            <Details run={run} />
          </div>
          <p className="text-meta text-slate">Execution: {run.executionId ?? '–'}</p>
        </li>
      ))}
    </ul>
  )
}

export function ActivityPage() {
  const { leads, runs } = useOutletContext<DashboardData>()
  const [params, setParams] = useSearchParams()
  // In rem, so that a large browser font size gets the list instead of a table that does not fit.
  const isWide = useMediaQuery('(min-width: 48rem)')
  const query = parseRunQuery(params)
  const matches = runs.data ? filterRuns(runs.data, query.status) : []
  const { rows, page, pageCount } = paginate(matches, query.page)

  return (
    <>
      <PageHeader title="Automation activity" updatedAt={runs.loadedAt} />
      <RefreshNotice resource={runs} what="activity" />
      <RefreshNotice resource={leads} what="leads" />

      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <fieldset disabled={!runs.data} className="w-full sm:w-56">
          <Select
            label="Status"
            value={query.status ?? ''}
            onChange={(status) => setParams(updateParams(params, { status }))}
            options={[
              ['', 'All'],
              ['failed', 'Failed'],
              ['processing', 'Processing'],
              ['processed', 'Processed'],
            ]}
          />
        </fieldset>
        <output className="py-2">
          {runs.data && `Showing ${matches.length} of ${plural(runs.data.length, 'run')}`}
        </output>
      </div>

      {!runs.data ? (
        runs.failed ? (
          <ErrorPanel message={runsErrorMessage} onRetry={runs.reload} />
        ) : (
          <Panel>
            <Placeholder rows={8} />
          </Panel>
        )
      ) : runs.data.length === 0 ? (
        <Panel>
          <p>No automation runs yet.</p>
        </Panel>
      ) : matches.length === 0 ? (
        <Panel>
          <p className="mb-3">
            {query.status === 'failed' ? 'No failed runs.' : 'No runs match this filter.'}
          </p>
          <Button
            variant="secondary"
            size="dashboard"
            onClick={() => {
              focusPageHeading()
              setParams(updateParams(params, { status: null }))
            }}
          >
            Show all runs
          </Button>
        </Panel>
      ) : (
        <>
          {isWide ? (
            <RunTable runs={rows} leads={leads} />
          ) : (
            <RunList runs={rows} leads={leads} />
          )}
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={(next) => setParams(updateParams(params, { page: String(next) }))}
          />
        </>
      )}
    </>
  )
}
