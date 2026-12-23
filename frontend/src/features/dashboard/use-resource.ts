import { useCallback, useEffect, useState } from 'react'

export type Resource<T> = {
  /** Kept when a refresh fails, so that the screen does not go blank. */
  data: T | undefined
  loadedAt: number | undefined
  failed: boolean
  pending: boolean
  reload: () => void
}

/** Loading, error and refresh for one request. `load` must be a stable function. */
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [state, setState] = useState<Omit<Resource<T>, 'reload'>>({
    data: undefined,
    loadedAt: undefined,
    failed: false,
    pending: true,
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return
        setState({ data, loadedAt: Date.now(), failed: false, pending: false })
      },
      () => {
        if (controller.signal.aborted) return
        setState((previous) => ({ ...previous, failed: true, pending: false }))
      },
    )
    return () => controller.abort()
  }, [load, attempt])

  const reload = useCallback(() => {
    setState((previous) => ({
      ...previous,
      // Without data there is nothing to keep, so show loading again.
      failed: previous.data === undefined ? false : previous.failed,
      pending: true,
    }))
    setAttempt((count) => count + 1)
  }, [])

  return { ...state, reload }
}
