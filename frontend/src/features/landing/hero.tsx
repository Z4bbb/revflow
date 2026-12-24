import { Link } from 'react-router'
import { buttonClasses } from '../../components/button-styles'
import { container } from './layout'
import { Photo } from './photo'

export function Hero() {
  return (
    <section
      id="top"
      className={`relative overflow-hidden bg-marigold text-navy lg:flex lg:min-h-[min(calc(90svh_-_5rem),52rem)] lg:items-center`}
    >
      <div className={`${container} relative z-10 pt-5 sm:pt-12 lg:pt-10 lg:pb-20`}>
        <h1 tabIndex={-1} className="display display-hero max-w-[5.8em]">
          Everything an office runs out of.
        </h1>
        <p className="mt-5 max-w-[27rem] text-body lg:mt-8 lg:text-group">
          And the desks, chairs and printers it runs on. Northstar supplies
          businesses of every size, from the stationery cupboard to a whole new floor.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2 lg:mt-8">
          <Link to="#request-a-quote" className={`${buttonClasses('navy', 'public')} px-7`}>
            Send us your list
          </Link>
          <Link to="#products" className="py-2.5 text-field font-semibold underline underline-offset-4">
            See what we supply
          </Link>
        </div>
      </div>
      {/* The photo's background is the page's marigold, so the objects appear to lie on it.
          Its right and bottom edges cut through them and so must stay at the section's edges. */}
      <Photo
        name="binder-clips-and-paper-clips"
        widths={[1000, 1800]}
        height={662}
        alt=""
        eager
        sizes="(min-width: 1024px) 58vw, 110vw"
        className="-mt-3 -ml-[9%] block h-auto w-[109%] max-w-none sm:-mt-14 md:-mt-24 lg:absolute lg:right-0 lg:bottom-0 lg:m-0 lg:w-[min(57vw,68rem)]"
      />
    </section>
  )
}
