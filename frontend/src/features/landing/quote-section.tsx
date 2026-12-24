import { LeadForm } from '../lead-form/lead-form'
import { container, sectionHeading, sectionSpacing } from './layout'
import { Photo } from './photo'
import { goToSection } from './section-navigation'

export function QuoteSection() {
  return (
    <section id="request-a-quote" className={`bg-paper ${sectionSpacing}`}>
      <div className={`${container} lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8`}>
        {/* Stays beside the long form, but only on screens tall enough to hold all of it. */}
        <div className="mb-10 md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:items-end md:max-lg:gap-x-8 lg:col-span-4 lg:mb-0 lg:[@media(min-height:52rem)]:sticky lg:[@media(min-height:52rem)]:top-28">
          <div>
            <h2 tabIndex={-1} className={`${sectionHeading} text-navy`}>
              Tell us what you need.
            </h2>
            <p className="mt-5 max-w-[26rem] text-group">
              Five answers are required. The rest is optional, but it helps us get the quote right.
            </p>
          </div>
          <Photo
            name="legal-pad-on-clipboard"
            widths={[640, 1280]}
            height={475}
            alt="A yellow legal pad on a clipboard, with a black pen lying across it."
            sizes="(min-width: 1280px) 380px, (min-width: 1024px) 30vw, (min-width: 640px) 28rem, 100vw"
            // Multiply lets the photo's white surface take the colour of the paper around it.
            className="mt-8 h-auto w-full max-w-[28rem] mix-blend-multiply md:max-lg:mt-0"
          />
        </div>
        <div className="lg:col-span-8">
          <LeadForm onRestart={() => goToSection('request-a-quote')} />
        </div>
      </div>
    </section>
  )
}
