import { LeadForm } from '../lead-form/lead-form'
import { container, sectionHeading, sectionSpacing } from './layout'
import { goToSection } from './section-navigation'

export function QuoteSection() {
  return (
    <section id="request-a-quote" className={sectionSpacing}>
      <div className={`${container} lg:grid lg:grid-cols-12 lg:items-start lg:gap-8`}>
        <div className="mb-8 lg:col-span-4 lg:mb-0">
          <h2 tabIndex={-1} className={sectionHeading}>
            Request a quote
          </h2>
          <p className="mt-4 max-w-prose text-body text-slate">
            The more you tell us about quantities and timing, the easier it is to prepare a useful
            quote.
          </p>
        </div>
        <div className="lg:col-span-8">
          <LeadForm onRestart={() => goToSection('request-a-quote')} />
        </div>
      </div>
    </section>
  )
}
