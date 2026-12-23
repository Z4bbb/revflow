import { useSearchParams } from 'react-router'

/** Builds internal links that keep the `mock` parameter, so a reload shows the same sample. */
export function useDashboardPath() {
  const [current] = useSearchParams()
  const mock = current.get('mock')

  return (path: string, params: Record<string, string> = {}) => {
    const search = new URLSearchParams(mock ? { mock, ...params } : params).toString()
    return `/dashboard${path}${search ? `?${search}` : ''}`
  }
}
