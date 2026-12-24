import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { container, sectionHeading, sectionSpacing } from './layout'
import { Photo } from './photo'
import { productGroups } from './product-groups'

const [paper, deskFiling, furniture, equipment] = productGroups

/** A numbered catalogue entry: a running head across the page, then whatever layout suits it. */
function Entry({ group, number, children }: { group: (typeof productGroups)[number]; number: number; children: ReactNode }) {
  return (
    <article id={group.id} aria-labelledby={`${group.id}-heading`} className="mt-14 border-t-2 border-deep pt-4 lg:mt-20">
      <h3 id={`${group.id}-heading`} tabIndex={-1} className="display display-entry flex items-center gap-3 pb-6 lg:pb-8">
        <span aria-hidden="true" className="flex size-[1.5em] shrink-0 items-center justify-center rounded-soft bg-sun text-[0.7em]">
          {number}
        </span>
        {group.title}
      </h3>
      {children}
    </article>
  )
}

/** Items set as ruled lines. */
function Lines({ items, className = '' }: { items: readonly string[]; className?: string }) {
  return (
    <ul className={`border-t border-deep/20 ${className}`}>
      {items.map((item) => (
        <li key={item} className="border-b border-deep/20 py-2.5 text-group font-semibold">
          {item}
        </li>
      ))}
    </ul>
  )
}

/** What a salesperson would ask next, so the buyer can say it the first time. */
function ForAQuote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 max-w-[32rem] rounded-soft bg-mist px-5 py-4 text-body">
      <strong className="block font-semibold">In your request, tell us</strong>
      {children}
    </p>
  )
}

export function ProductCategories() {
  return (
    <section id="products" className={`bg-white text-deep ${sectionSpacing}`}>
      <div className={container}>
        <h2 tabIndex={-1} className={sectionHeading}>
          What we supply
        </h2>
        <p className="mt-4 text-group">Four ranges. If something isn’t listed, ask anyway.</p>

        <Entry group={paper} number={1}>
          <div className="grid gap-6 md:grid-cols-12 md:gap-x-8">
            <Photo
              name="colored-paper-shelves"
              widths={[640, 1280]}
              height={770}
              alt="Shelves of envelopes and paper sorted by color, from pink and orange through blue to white."
              sizes="(min-width: 1280px) 483px, (min-width: 768px) 40vw, 100vw"
              className="h-auto w-full rounded-panel md:col-span-5"
            />
            <div className="md:col-span-7 lg:col-span-6 lg:col-start-6 lg:ml-8">
              <p className="max-w-[30rem] text-group">
                Copy paper by the ream, colored stock for notices that need noticing, and the pens that
                keep walking off.
              </p>
              <Lines items={paper.items} className="mt-6" />
              <ForAQuote>the paper size, weight and color, and roughly how many reams you use a month.</ForAQuote>
            </div>
          </div>
        </Entry>

        {/* The small entry. */}
        <Entry group={deskFiling} number={2}>
          <div className="grid gap-6 md:grid-cols-12 md:gap-x-8">
            <div className="md:col-span-7">
              <p className="max-w-[30rem] text-group">The small things nobody orders until the last one has gone.</p>
              <Lines items={deskFiling.items} className="mt-6 sm:grid sm:grid-cols-2 sm:gap-x-6" />
              <ForAQuote>
                binder and folder sizes and colors, how many people you’re stocking, and whether it’s once or a
                regular order.
              </ForAQuote>
            </div>
            <Photo
              name="binders-on-shelf"
              widths={[560, 1044]}
              height={560}
              alt="A white shelf unit holding a row of colored lever-arch binders, with a pack of paper below."
              sizes="(min-width: 1280px) 384px, (min-width: 768px) 32vw, (min-width: 640px) 24rem, 100vw"
              className="h-auto w-full max-w-[24rem] rounded-panel md:col-span-4 md:col-start-9 md:max-w-none"
            />
          </div>
        </Entry>

        <Entry group={furniture} number={3}>
          <div className="grid gap-6 md:grid-cols-12 md:gap-x-8">
            <Photo
              name="desk-and-task-chair"
              widths={[800, 1600]}
              height={817}
              alt="A white desk with a monitor, a drawer unit and a black task chair in an ordinary office."
              sizes="(min-width: 1280px) 576px, (min-width: 768px) 48vw, 100vw"
              className="h-auto w-full rounded-panel md:col-span-6"
            />
            <div className="md:col-span-6 lg:col-span-5 lg:col-start-7 lg:ml-8">
              <p className="max-w-[30rem] text-group">
                Desks, seats and somewhere to put it all, for one new hire or a whole floor.
              </p>
              <Lines items={furniture.items} className="mt-6" />
              <ForAQuote>
                how many people it’s for, how big the room is, and whether there’s an elevator or only stairs.
              </ForAQuote>
            </div>
          </div>
        </Entry>

        <Entry group={equipment} number={4}>
          {/* The copier photo is a wide strip, so it takes the whole column. */}
          <Photo
            name="office-copier"
            widths={[800, 1600]}
            height={275}
            alt="The top half of an office copier, with its document feeder, touch screen and output trays."
            sizes="(min-width: 1280px) 1184px, 100vw"
            className="h-auto w-full rounded-panel"
          />
          <div className="mt-6 grid gap-x-8 md:grid-cols-12">
            <p className="text-group md:col-span-4">The machines everyone needs and nobody admits to jamming.</p>
            <Lines items={equipment.items} className="mt-6 md:col-span-3 md:col-start-5 md:mt-0" />
            <div className="md:col-span-4 md:col-start-9 md:-mt-6">
              <ForAQuote>
                how many people will share it, what it has to do (print, copy, scan) and how much in a week.
              </ForAQuote>
            </div>
          </div>
        </Entry>

        <div className="mt-16 flex flex-col gap-4 border-t border-mist pt-6 lg:mt-20 lg:flex-row lg:items-baseline lg:justify-between lg:gap-8">
          <p className="text-field">
            Not sure what it’s called?{' '}
            <Link to="#request-a-quote" className="inline-block py-2.5 font-semibold text-deep-link underline underline-offset-4">
              Describe it and we’ll work it out
            </Link>
          </p>
          <p className="text-meta text-slate">Photos show the kind of thing we supply, not specific models.</p>
        </div>
      </div>
    </section>
  )
}
