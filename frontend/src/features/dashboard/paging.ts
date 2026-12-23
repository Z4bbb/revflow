export const PAGE_SIZE = 25

/** A page number outside the range is moved to the nearest page that exists. */
export function paginate<T>(records: T[], page: number) {
  const pageCount = Math.max(1, Math.ceil(records.length / PAGE_SIZE))
  const current = Math.min(Math.max(1, page), pageCount)
  const start = (current - 1) * PAGE_SIZE
  return { rows: records.slice(start, start + PAGE_SIZE), page: current, pageCount }
}

export function parsePage(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}
