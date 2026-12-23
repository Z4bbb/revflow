import type { SortKey } from './lead-query'

/** Shared by the table and its loading placeholder. */
export const leadColumns: { title: string; sort?: SortKey; className?: string }[] = [
  { title: 'Company', sort: 'company' },
  { title: 'Category (AI)', className: 'hidden xl:table-cell' },
  { title: 'Priority', sort: 'priority' },
  { title: 'Score', sort: 'score', className: 'text-right' },
  { title: 'Review' },
  { title: 'Order value', className: 'hidden xl:table-cell' },
  { title: 'Status', className: 'hidden lg:table-cell' },
  { title: 'Received', sort: 'received' },
]
