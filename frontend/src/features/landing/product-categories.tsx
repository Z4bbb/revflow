import { Link } from 'react-router'
import { container, sectionHeading, sectionSpacing } from './layout'
import { Photo } from './photo'

// Descriptions of products. These are not the inquiry categories in the form.

/** Items set as ruled lines in a catalogue. */
function Lines({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <ul className={`border-t-[3px] border-navy ${className}`}>
      {items.map((item) => (
        <li
          key={item}
          className="border-b border-navy/30 py-2.5 font-heading text-group font-semibold font-stretch-[85%] lg:text-page"
        >
          {item}
        </li>
      ))}
    </ul>
  )
}

function EntryHeading({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h3 className="display display-entry text-navy">{title}</h3>
      <p className="mt-3 max-w-[24rem] text-group">{text}</p>
    </>
  )
}

export function ProductCategories() {
  return (
    <section id="products" className={`bg-white ${sectionSpacing}`}>
      <div className={container}>
        <h2 tabIndex={-1} className={`${sectionHeading} max-w-[13.5em] text-navy`}>
          If it sits on a desk, under a desk or next to the printer, ask us.
        </h2>

        <div className="mt-12 grid gap-16 lg:mt-20 lg:grid-cols-12 lg:gap-x-8">
          {/* Paper: a tall photo with its list underneath. */}
          <article className="md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:items-end md:max-lg:gap-8 lg:col-span-5">
            <Photo
              name="pencils-and-postal-tube"
              widths={[640, 1280]}
              height={768}
              alt="Black pencils laid beside a cardboard tube, an eraser and a sharpener on a navy surface."
              sizes="(min-width: 1280px) 480px, (min-width: 1024px) 40vw, 100vw"
              className="h-auto w-full"
            />
            <div className="mt-6">
              <EntryHeading
                title="Paper and writing"
                text="The things people borrow and never bring back."
              />
              <Lines items={['Paper', 'Notebooks', 'Pens and pencils', 'Envelopes']} className="mt-6" />
            </div>
          </article>

          {/* Desk: the other way round. The photo takes whatever height is left beside the paper entry. */}
          <article className="lg:col-span-7 lg:flex lg:flex-col">
            <div className="md:grid md:grid-cols-2 md:items-start md:gap-8">
              {/* Ruled to match the list beside it. */}
              <div className="md:border-t-[3px] md:border-navy md:pt-4">
                <EntryHeading
                  title="Desk and filing"
                  text="For the desk that has everything except a stapler."
                />
              </div>
              <Lines
                items={['Staplers and tape', 'Clips and pins', 'Files and folders', 'Desk organizers']}
                className="mt-6 md:mt-0"
              />
            </div>
            <Photo
              name="desk-organizers-and-pens"
              widths={[640, 1280]}
              height={564}
              alt="White pots of red and blue pens, scissors, staples and a box of colored push pins on a desk."
              sizes="(min-width: 1280px) 680px, (min-width: 1024px) 56vw, 100vw"
              className="mt-8 h-auto w-full lg:mt-12 lg:h-0 lg:min-h-0 lg:flex-1 lg:object-cover"
            />
          </article>
        </div>
      </div>

      {/* Furniture is the largest entry: two photographs, edge to edge. */}
      <article className="mt-20 lg:mt-32">
        {/* Each photo grows in proportion to its shape, so the two end up the same height. */}
        <div className="flex flex-col md:flex-row">
          <div className="md:flex-[123_1_0%]">
            <Photo
              name="desk-with-drawers-and-chair"
              widths={[640, 1280]}
              height={520}
              alt="A wide desk with drawers on both sides, a dark chair and a wall shelf above."
              sizes="(min-width: 768px) 47vw, 100vw"
              className="h-auto w-full md:h-full md:object-cover"
            />
          </div>
          <div className="md:flex-[139_1_0%]">
            <Photo
              name="meeting-table-with-whiteboard"
              widths={[640, 1280]}
              height={460}
              alt="A white meeting table with six chairs in front of a wall-mounted whiteboard."
              sizes="(min-width: 768px) 53vw, 100vw"
              className="h-auto w-full md:h-full md:object-cover"
            />
          </div>
        </div>
        <div className={`${container} mt-8 lg:mt-10 lg:grid lg:grid-cols-12 lg:gap-x-8`}>
          <div className="lg:col-span-5">
            <h3 className="display display-hero text-navy">Furniture</h3>
            <p className="mt-3 max-w-[24rem] text-group">
              Somewhere to sit, somewhere to work, somewhere to put it all.
            </p>
          </div>
          <Lines
            items={['Desks', 'Task chairs', 'Meeting tables', 'Storage and shelving']}
            className="mt-6 sm:grid sm:grid-cols-2 sm:gap-x-8 lg:col-span-7 lg:mt-2 lg:self-start"
          />
        </div>
      </article>

      {/* Equipment: words on the left, the photo running off the right edge. */}
      <article className="mt-20 lg:mt-32 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        {/* This padding puts the text on the same left edge as the container. */}
        <div className="px-4 sm:px-8 lg:pr-12 lg:pl-[max(3rem,calc((100vw_-_80rem)/2_+_3rem))]">
          <EntryHeading title="Equipment" text="The machines everyone needs and nobody admits to jamming." />
          <Lines items={['Printers', 'Shredders', 'Labelers', 'Whiteboards']} className="mt-6" />
        </div>
        <Photo
          name="hand-using-office-printer"
          widths={[640, 1280]}
          height={426}
          alt="One hand presses a button on a printer while the other holds printed pages."
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="mt-8 h-auto w-full lg:mt-0"
        />
      </article>

      <div className={`${container} mt-16 lg:mt-24 lg:grid lg:grid-cols-12 lg:gap-x-8`}>
        <p className="text-meta text-slate lg:col-span-5">
          Photos show the kind of thing we supply, not specific models.
        </p>
        <div className="mt-8 border-t-[3px] border-navy pt-5 lg:col-span-7 lg:mt-0">
          <p className="display text-page-lg text-navy sm:text-section-lg">
            Not sure what it’s called? Describe it and we’ll work it out.
          </p>
          <Link
            to="#request-a-quote"
            className="mt-2 inline-block py-2.5 text-field font-semibold text-navy underline underline-offset-4"
          >
            Describe what you need
          </Link>
        </div>
      </div>
    </section>
  )
}
