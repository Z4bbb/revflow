import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { CompanySection } from './company-section'
import { Hero } from './hero'
import { HowItWorks } from './how-it-works'
import { ProductCategories } from './product-categories'
import { QuoteSection } from './quote-section'
import { goToSection } from './section-navigation'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

export function LandingPage() {
  const { hash, key } = useLocation()

  // One path for link clicks, Back and Forward, and opening /#request-a-quote directly.
  useEffect(() => {
    // The first history entry has the key "default": arrive there without animating.
    if (hash) goToSection(hash.slice(1), key === 'default' ? 'instant' : 'auto')
  }, [hash, key])

  return (
    <div className="public-site text-body">
      <title>Northstar Office Supply | Office furniture, supplies and equipment for businesses</title>
      <Link
        to="#main"
        className="sr-only z-30 rounded-control bg-white text-deep-link focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-3"
      >
        Skip to main content
      </Link>
      <SiteHeader />
      <main id="main">
        <Hero />
        <ProductCategories />
        <CompanySection />
        <HowItWorks />
        <QuoteSection />
      </main>
      <SiteFooter />
    </div>
  )
}
