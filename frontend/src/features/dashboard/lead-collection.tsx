import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { budgetLabels, categoryLabels } from '../../lib/labels'
import type { Lead } from '../../schemas/lead'
import { PriorityBadge, ReviewBadge, StatusBadge } from './badges'
import { formatDateTime } from './format'
import { leadColumns } from './lead-columns'
import type { SortDirection, SortKey } from './lead-query'
import { textLink } from './page-parts'
import { useDashboardPath } from './use-dashboard-path'

type Props = {
  leads: Lead[]
  sort: SortKey
  dir: SortDirection
  onSort: (sort: SortKey) => void
}

const category = (lead: Lead) =>
  lead.ai_inquiry_category ? categoryLabels[lead.ai_inquiry_category] : 'Not classified'

const fullName = (lead: Lead) => `${lead.firstName} ${lead.lastName}`

function Score({ score }: { score: number | null }) {
  if (score !== null) return score
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">Not scored</span>
    </>
  )
}

/** A link to one lead that remembers the current filters for "Back to leads". */
function useLeadLink() {
  const to = useDashboardPath()
  const { search } = useLocation()
  return (lead: Lead) => ({
    to: to(`/leads/${lead.submissionId}`),
    state: { leadsSearch: search },
  })
}

export function LeadTable({ leads, sort, dir, onSort }: Props) {
  const leadLink = useLeadLink()

  return (
    <div className="overflow-x-auto rounded-panel border border-line bg-white">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Leads</caption>
        <thead>
          <tr className="bg-mist text-meta text-deep">
            {leadColumns.map((column) => {
              const active = column.sort === sort
              const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown
              return (
                <th
                  key={column.title}
                  scope="col"
                  className={`px-3 py-1.5 font-semibold first:pl-5 last:pr-5 ${column.className ?? ''}`}
                  aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {column.sort ? (
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center gap-1 rounded-control font-semibold hover:text-deep-link"
                      onClick={() => column.sort && onSort(column.sort)}
                    >
                      {column.title}
                      <Icon
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className={active ? '' : 'text-deep-link'}
                      />
                    </button>
                  ) : (
                    column.title
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.submissionId} className="h-12 border-b border-line last:border-0 hover:bg-row-hover">
              <th scope="row" className="pr-3 pl-5 py-2 font-normal break-words">
                <Link {...leadLink(lead)} className={`font-semibold ${textLink}`}>
                  {lead.companyName}
                </Link>
                <span className="block text-meta text-slate">{fullName(lead)}</span>
                {lead.status === 'failed' && (
                  <span className="mt-1 block lg:hidden">
                    <StatusBadge status={lead.status} />
                  </span>
                )}
              </th>
              <td className="hidden px-3 py-2 min-[87.5rem]:whitespace-nowrap xl:table-cell">{category(lead)}</td>
              <td className="px-3 py-2">
                <PriorityBadge priority={lead.priority} />
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                <Score score={lead.score} />
              </td>
              <td className="px-3 py-2">{lead.needsReview && <ReviewBadge />}</td>
              <td className="hidden px-3 py-2 min-[87.5rem]:whitespace-nowrap xl:table-cell">
                {lead.budgetRange ? budgetLabels[lead.budgetRange] : 'Not given'}
              </td>
              <td className="hidden px-3 py-2 lg:table-cell">
                <StatusBadge status={lead.status} />
              </td>
              <td className="py-2 pr-5 pl-3 tabular-nums xl:whitespace-nowrap">{formatDateTime(lead.submittedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function LeadList({ leads }: { leads: Lead[] }) {
  const leadLink = useLeadLink()

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-white">
      {leads.map((lead) => (
        <li key={lead.submissionId}>
          <Link {...leadLink(lead)} className="block px-4 py-3 hover:bg-row-hover focus-visible:-outline-offset-3">
            <span className="flex flex-wrap items-start justify-between gap-x-3">
              <span className="min-w-0 flex-1 basis-32 font-semibold break-words text-deep-link">{lead.companyName}</span>
              <PriorityBadge priority={lead.priority} />
            </span>
            <span className="block text-meta break-words text-slate">
              {fullName(lead)} · {category(lead)}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta">
              {lead.needsReview && <ReviewBadge />}
              {lead.status === 'failed' && <StatusBadge status={lead.status} />}
              <span className="tabular-nums">
                {lead.score === null ? 'Not scored' : `Score ${lead.score}`}
              </span>
              <span className="text-slate tabular-nums">{formatDateTime(lead.submittedAt)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
