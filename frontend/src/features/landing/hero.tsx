import { Link } from 'react-router'
import { buttonClasses } from '../../components/button-styles'
import { CataloguePanel } from './catalogue-panel'
import { anchorOffset } from './layout'

export function Hero() {
  return (
    <section id="top" className={`lg:grid lg:grid-cols-2 ${anchorOffset}`}>
      {/* The left padding lines the text up with the content column; the panel bleeds right. */}
      <div className="self-center px-4 pt-8 pb-10 sm:px-6 sm:pt-14 lg:py-22 lg:pr-12 lg:pl-[max(2rem,calc((200%_-_70rem)/2))]">
        <h1
          tabIndex={-1}
          className="max-w-[18ch] font-heading text-hero font-bold text-balance text-navy lg:text-hero-lg"
        >
          Office furniture, supplies and equipment for growing businesses
        </h1>
        <p className="mt-5 max-w-[46ch] text-body text-slate">
          Tell us what your workplace needs. Our sales team will review your request and follow up
          about a quote.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to="#request-a-quote" className={buttonClasses('marigold', 'public')}>
            Request a quote
          </Link>
          <Link to="#products" className="py-2.5 text-body text-link hover:underline">
            See what we supply
          </Link>
        </div>
      </div>
      <CataloguePanel />
    </section>
  )
}
