import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24">
      <title>Page not found</title>
      <h1 className="text-page-lg font-semibold">Page not found</h1>
      <p className="mt-3 text-body text-slate">There is nothing at this address.</p>
      <Link to="/" className="mt-6 inline-block py-2 text-body text-link underline">
        Go to the Northstar home page
      </Link>
    </main>
  )
}
