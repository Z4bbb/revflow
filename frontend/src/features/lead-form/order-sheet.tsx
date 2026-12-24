import type { ReactNode } from 'react'

/** The white sheet with its title strip, shared by the form and its success state. */
export function OrderSheet({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-panel bg-white">
      <p className="on-dark display bg-blue px-5 py-4 text-section text-white sm:px-8">Quote request</p>
      {children}
    </div>
  )
}
