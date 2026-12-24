import { SlidersHorizontal } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { Button } from '../../components/button'
import type { DashboardData } from './dashboard-data'
import { plural } from './format'
import { LeadList, LeadTable } from './lead-collection'
import { leadColumns } from './lead-columns'
import { FilterSelects, SearchField, Select } from './lead-filters'
import {
  clearFilters,
  countSelectFilters,
  defaultDirection,
  filterLeads,
  hasFilters,
  parseLeadQuery,
  sortLeads,
  updateParams,
  type SortKey,
} from './lead-query'
import {
  ErrorPanel,
  leadsErrorMessage,
  PageHeader,
  Pagination,
  Panel,
  Placeholder,
  RefreshNotice,
} from './page-parts'
import { paginate } from './paging'
import { useMediaQuery } from './use-media-query'

const sortOptions = [
  ['received:desc', 'Newest first'],
  ['received:asc', 'Oldest first'],
  ['priority:desc', 'Priority, highest first'],
  ['priority:asc', 'Priority, lowest first'],
  ['score:desc', 'Score, highest first'],
  ['score:asc', 'Score, lowest first'],
  ['company:asc', 'Company, A to Z'],
  ['company:desc', 'Company, Z to A'],
] as const

export function LeadsPage() {
  const { leads } = useOutletContext<DashboardData>()
  const [params, setParams] = useSearchParams()
  const [clearCount, setClearCount] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  // In rem, so that a large browser font size gets the list instead of a table that does not fit.
  const isWide = useMediaQuery('(min-width: 48rem)')
  const searchRef = useRef<HTMLInputElement>(null)
  const query = parseLeadQuery(params)

  const change = (changes: Record<string, string | null>) =>
    setParams(updateParams(params, changes))

  const search = useCallback(
    // Replaces the history entry, so that Back does not step through keystrokes.
    (q: string) => setParams((current) => updateParams(current, { q }), { replace: true }),
    [setParams],
  )

  const sortBy = (sort: SortKey) => {
    const flipped = query.dir === 'asc' ? 'desc' : 'asc'
    change({ sort, dir: query.sort === sort ? flipped : defaultDirection[sort] })
  }

  // `loadedAt` is the same "now" the Overview counts with, so the two agree.
  const matches = leads.data
    ? sortLeads(
        filterLeads(leads.data, query, leads.loadedAt ?? 0),
        query.sort,
        query.dir,
      )
    : []
  const { rows, page, pageCount } = paginate(matches, query.page)
  const activeCount = countSelectFilters(query)

  return (
    <>
      <PageHeader title="Leads" updatedAt={leads.loadedAt} />
      <RefreshNotice resource={leads} what="leads" />

      <Panel>
        <fieldset
          disabled={!leads.data}
          className="grid min-w-0 gap-3 md:grid-cols-4 xl:grid-cols-6"
        >
          <legend className="sr-only">Search and filter leads</legend>
          <div className="md:col-span-4 xl:col-span-2">
            <SearchField
              value={query.q}
              onSearch={search}
              clearCount={clearCount}
              disabled={!leads.data}
              inputRef={searchRef}
            />
          </div>
          {isWide ? (
            <FilterSelects query={query} onChange={change} />
          ) : (
            <>
              <Button
                variant="secondary"
                size="dashboard"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
                Filters{activeCount > 0 && ` (${activeCount} active)`}
              </Button>
              {filtersOpen && <FilterSelects query={query} onChange={change} />}
              <Select
                label="Sort by"
                value={`${query.sort}:${query.dir}`}
                options={[...sortOptions]}
                onChange={(value) => {
                  const [sort = null, dir = null] = value.split(':')
                  change({ sort, dir })
                }}
              />
            </>
          )}
        </fieldset>
      </Panel>

      <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
        <output>
          {leads.data && `Showing ${matches.length} of ${plural(leads.data.length, 'lead')}`}
        </output>
        {leads.data && hasFilters(query) && (
          <Button
            variant="secondary"
            size="dashboard"
            onClick={() => {
              searchRef.current?.focus()
              setClearCount((count) => count + 1)
              setParams(clearFilters(params))
            }}
          >
            Clear filters
          </Button>
        )}
      </div>

      {!leads.data ? (
        leads.failed ? (
          <ErrorPanel message={leadsErrorMessage} onRetry={leads.reload} />
        ) : (
          <Panel>
            <div
              aria-hidden="true"
              className="mb-3 hidden justify-between border-b border-line pb-2 text-meta font-semibold md:flex"
            >
              {leadColumns.map((column) => (
                <span key={column.title} className={column.className}>
                  {column.title}
                </span>
              ))}
            </div>
            <Placeholder rows={8} />
          </Panel>
        )
      ) : leads.data.length === 0 ? (
        <Panel>
          <p>No leads yet. New inquiries appear here after they are processed.</p>
        </Panel>
      ) : matches.length === 0 ? (
        <Panel>
          <p>No leads match these filters.</p>
        </Panel>
      ) : (
        <>
          {isWide ? (
            <LeadTable leads={rows} sort={query.sort} dir={query.dir} onSort={sortBy} />
          ) : (
            <LeadList leads={rows} />
          )}
          <Pagination
            page={page}
            pageCount={pageCount}
            onChange={(next) => change({ page: String(next) })}
          />
        </>
      )}
    </>
  )
}
