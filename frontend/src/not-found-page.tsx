import { Link } from 'react-router'
import { buttonClasses } from './components/button-styles'
import { container } from './features/landing/layout'
import { Wordmark } from './features/landing/wordmark'

export function NotFoundPage() {
  return (
    <main className="public-site min-h-svh bg-mist pb-16 text-deep">
      <title>Page not found</title>
      <div className={container}>
        <div className="flex min-h-16 items-center lg:min-h-20">
          <Wordmark />
        </div>
        <h1 className="display display-hero mt-16 lg:mt-28">Page not found</h1>
        <p className="mt-6 text-group">There is nothing at this address.</p>
        <Link to="/" className={`${buttonClasses('sun', 'public')} mt-8`}>
          Go to the Northstar home page
        </Link>
      </div>
    </main>
  )
}
