import { useEffect, useState, type Ref } from 'react'
import { categoryLabels, priorityLabels } from '../../lib/labels'
import { categoryFilters, priorityFilters, statusFilters, type LeadQuery } from './lead-query'

const fieldClasses =
  'min-h-11 w-full rounded-soft border border-control bg-white text-field disabled:text-slate lg:min-h-10'

export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: (readonly [string, string])[]
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-meta font-semibold">{label}</span>
      <select
        className={`${fieldClasses} select-chevron pr-9 pl-3`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  )
}

/**
 * The text is held here while the user types and written to the URL after 250 ms.
 * It follows the URL when something else changes it, such as Back or Clear filters.
 */
export function SearchField({
  value,
  onSearch,
  clearCount,
  disabled,
  inputRef,
}: {
  value: string
  onSearch: (value: string) => void
  /** Goes up on each Clear filters, which must also drop text not yet written to the URL. */
  clearCount: number
  disabled: boolean
  inputRef: Ref<HTMLInputElement>
}) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  const [sent, setSent] = useState(value)
  const [seenClears, setSeenClears] = useState(clearCount)

  if (clearCount !== seenClears) {
    setSeenClears(clearCount)
    setText('')
    setSent('')
  }

  if (value !== seen) {
    setSeen(value)
    // Our own write coming back must not overwrite what was typed since.
    if (value !== sent) {
      setText(value)
      setSent(value)
    }
  }

  useEffect(() => {
    if (text === sent) return
    const timer = setTimeout(() => {
      setSent(text)
      onSearch(text)
    }, 250)
    return () => clearTimeout(timer)
  }, [text, sent, onSearch])

  return (
    <div>
      <label htmlFor="lead-search" className="mb-1 block text-meta font-semibold">
        Search leads
      </label>
      <input
        id="lead-search"
        ref={inputRef}
        type="search"
        className={`${fieldClasses} px-3`}
        value={text}
        disabled={disabled}
        aria-describedby="lead-search-help"
        onChange={(event) => setText(event.target.value)}
      />
      <p id="lead-search-help" className="mt-1 text-meta text-slate">
        Company, name or email
      </p>
    </div>
  )
}

const statusText = { processing: 'Processing', processed: 'Processed', failed: 'Failed' }

export function FilterSelects({
  query,
  onChange,
}: {
  query: LeadQuery
  onChange: (changes: Record<string, string | null>) => void
}) {
  return (
    <>
      <Select
        label="Priority"
        value={query.priority ?? ''}
        onChange={(priority) => onChange({ priority })}
        options={[
          ['', 'All'],
          ...priorityFilters.map(
            (value) =>
              [value, value === 'not-scored' ? 'Not scored' : priorityLabels[value]] as const,
          ),
        ]}
      />
      <Select
        label="Category (AI)"
        value={query.category ?? ''}
        onChange={(category) => onChange({ category })}
        options={[
          ['', 'All'],
          ...categoryFilters.map(
            (value) =>
              [
                value,
                value === 'not-classified' ? 'Not classified' : categoryLabels[value],
              ] as const,
          ),
        ]}
      />
      <Select
        label="Status"
        value={query.status ?? ''}
        onChange={(status) => onChange({ status })}
        options={[
          ['', 'All'],
          ...statusFilters.map((value) => [value, statusText[value]] as const),
        ]}
      />
      <Select
        label="Show"
        value={query.show ?? ''}
        onChange={(show) => onChange({ show })}
        options={[
          ['', 'All leads'],
          ['review', 'Needs review'],
          ['qualified', 'Qualified'],
          ['recent', 'Last 7 days'],
        ]}
      />
    </>
  )
}
