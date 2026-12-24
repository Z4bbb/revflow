import { Link } from 'react-router'
import { priorityLabels } from '../../lib/labels'
import type { Priority } from '../../schemas/enums'
import { useDashboardPath } from './use-dashboard-path'

/** The only chart. Each row is a link whose visible text states what the bar shows. */
export function PriorityBars({ counts }: { counts: Record<Priority | 'not-scored', number> }) {
  const to = useDashboardPath()
  const keys = (['high', 'medium', 'low', 'not-scored'] as const).filter(
    (key) => key !== 'not-scored' || counts[key] > 0,
  )
  const largest = Math.max(1, ...keys.map((key) => counts[key]))

  return (
    <ul className="space-y-1">
      {keys.map((key) => (
        <li key={key}>
          <Link
            to={to('/leads', { priority: key })}
            className="grid min-h-11 grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 rounded-soft px-2 hover:bg-row-hover"
          >
            <span className="text-deep-link">
              {key === 'not-scored' ? 'Not scored' : priorityLabels[key]}
            </span>
            <span aria-hidden="true" className="h-3.5">
              <span
                className={`block h-full rounded-r-full ${key === 'not-scored' ? 'bg-control' : 'bg-blue'}`}
                style={{ width: `${(counts[key] / largest) * 100}%` }}
              />
            </span>
            <span className="text-right tabular-nums">
              {counts[key]}
              <span className="sr-only">{counts[key] === 1 ? ' lead' : ' leads'}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
