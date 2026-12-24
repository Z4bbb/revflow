import { Link } from 'react-router'
import { buttonClasses } from '../../components/button-styles'
import { container } from './layout'
import { Photo } from './photo'
import { productGroups } from './product-groups'

/**
 * The first page of the catalogue: what is sold, then one joined panel with what to do,
 * where to find each thing, and goods moving. On a wide screen the blocks sit beside the photo.
 */
export function Hero() {
  return (
    <section id="top" className="bg-white pt-6 pb-4 text-deep sm:pt-10 lg:pb-6">
      <div className={container}>
        <h1 tabIndex={-1} className="display display-hero max-w-[19em]">
          Office furniture, supplies and equipment for businesses.
        </h1>
        <div className="mt-6 overflow-hidden rounded-panel lg:mt-8 lg:grid lg:grid-cols-[minmax(0,4fr)_0.75rem_minmax(0,8fr)]">
          <div className="flex flex-col">
            <div className="on-dark bg-blue p-5 text-white sm:p-6">
              <p className="max-w-[27rem] text-group font-semibold">
                For small offices and whole new floors, as a single order or a regular one.
              </p>
              <Link to="#request-a-quote" className={`${buttonClasses('sun', 'public')} mt-4`}>
                Request a quote
              </Link>
            </div>
            <nav aria-labelledby="contents-heading" className="flex-1 bg-sun px-5 pt-4 pb-2 sm:px-6">
              <p id="contents-heading" className="border-b-2 border-deep pb-2 text-field font-semibold">
                What we supply
              </p>
              <ol className="sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:gap-x-6">
                {productGroups.map(({ id, title, items }, index) => (
                  <li key={id} className="border-b border-deep/40 last:border-b-0 sm:max-lg:[&:nth-child(3)]:border-b-0">
                    <Link to={`#${id}`} className="group flex gap-3 py-2.5">
                      <span aria-hidden="true" className="display w-4 shrink-0 text-page">
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="display block text-page underline-offset-4 group-hover:underline">
                          {title}
                        </span>
                        {/* Left out where the panel would outgrow the photo beside it, and on phones, where it would push the photo down. */}
                        <span className="mt-0.5 block text-meta lg:max-xl:hidden max-sm:hidden">{items.join(', ')}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <div className="h-3 bg-sky lg:h-auto" />
          {/* Beside the blocks the photo fills their height. It is anchored at the right, so only
              empty floor at the left is ever trimmed and the forklift stays whole. */}
          <div className="relative lg:min-h-[26rem]">
            <Photo
              name="pallet-on-forklift"
              widths={[960, 1920]}
              height={638}
              alt="A forklift carrying a wrapped pallet of cartons across a concrete warehouse floor."
              eager
              sizes="(min-width: 1280px) 779px, (min-width: 1024px) 64vw, 100vw"
              className="block h-auto w-full lg:absolute lg:inset-0 lg:h-full lg:object-cover lg:object-[100%_60%]"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
