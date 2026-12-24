import { Component, type ReactNode } from 'react'
import { Button } from './components/button'

type Props = { children: ReactNode }
type State = { failed: boolean }

/** Catches a page that fails to download or to render. React offers this only as a class. */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto max-w-xl px-4 py-24" role="alert">
        <title>Something went wrong</title>
        <h1 className="display text-section text-deep">This page could not be shown</h1>
        <p className="mt-3 mb-6 text-body text-slate">Reloading usually fixes this.</p>
        <Button variant="secondary" size="public" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </main>
    )
  }
}
