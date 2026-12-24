import { LeadForm } from '../lead-form/lead-form'
import { container, sectionHeading, sectionSpacing } from './layout'
import { goToSection } from './section-navigation'

export function QuoteSection() {
  return (
    <section id="request-a-quote" className={`bg-mist ${sectionSpacing}`}>
      <div className={`${container} lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8`}>
        {/* Stays beside the long form, but only on screens tall enough to hold all of it. */}
        <div className="mb-8 text-deep lg:col-span-4 lg:mb-0 lg:[@media(min-height:40rem)]:sticky lg:[@media(min-height:40rem)]:top-28">
          <h2 tabIndex={-1} className={sectionHeading}>
            Request a quote
          </h2>
          <p className="mt-5 text-group font-semibold">Five answers are required:</p>
          <ul className="mt-3 max-w-[24rem] border-t-2 border-deep text-field sm:max-lg:grid sm:max-lg:max-w-[32rem] sm:max-lg:grid-cols-2 sm:max-lg:gap-x-6">
            {['What you need quoted', 'Your first name', 'Your last name', 'Your work email', 'Your company'].map(
              (answer) => (
                <li key={answer} className="border-b border-deep/20 py-2">
                  {answer}
                </li>
              ),
            )}
          </ul>
          <p className="mt-4 max-w-[24rem] text-field">
            The rest is marked optional. A budget and a date help us quote the right thing.
          </p>
        </div>
        <div className="lg:col-span-8">
          <LeadForm onRestart={() => goToSection('request-a-quote')} />
        </div>
      </div>
    </section>
  )
}
