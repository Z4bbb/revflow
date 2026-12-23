import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { Hero } from './hero'
import { HowItWorks } from './how-it-works'
import { anchorOffset } from './layout'
import { ProductCategories } from './product-categories'
import { QuoteSection } from './quote-section'
import { goToSection } from './section-navigation'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { WhyNorthstar } from './why-northstar'

export function LandingPage() {
  const { hash, key } = useLocation()

  // One path for link clicks, Back and Forward, and opening /#request-a-quote directly.
  useEffect(() => {
    // The first history entry has the key "default": arrive there without animating.
    if (hash) goToSection(hash.slice(1), key === 'default' ? 'instant' : 'auto')
  }, [hash, key])

  return (
    <div className="text-body">
      <title>Northstar Office Supply | Furniture, supplies and equipment for business</title>
      <Link
        to="#main"
        className="sr-only z-20 rounded-control bg-white text-link focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-3"
      >
        Skip to main content
      </Link>
      <SiteHeader />
      <main id="main" className={anchorOffset}>
        <Hero />
        <ProductCategories />
        <WhyNorthstar />
        <HowItWorks />
        <QuoteSection />
      </main>
      <SiteFooter />
    </div>
  )
}
