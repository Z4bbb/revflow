import { sectionHeading } from './layout'
import { Photo } from './photo'

const orders = [
  { term: 'One-off', text: 'A whiteboard, six chairs, or the printer that finally has to go.' },
  { term: 'Bulk', text: 'Twenty of something, or two hundred. Give quantities and we’ll quote for them.' },
  { term: 'Regular', text: 'The same list every month or every quarter. Say how often.' },
]

export function CompanySection() {
  return (
    <section id="company" className="on-dark bg-blue text-white lg:grid lg:grid-cols-2 lg:items-stretch">
      {/* Runs to the window's edge: the one photo that does. */}
      <Photo
        name="warehouse-racking"
        widths={[700, 1400]}
        height={566}
        alt="An aisle between orange and green pallet racking stacked with wrapped cartons."
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="h-auto w-full lg:h-full lg:object-cover"
      />
      {/* The same stripe that joins the first photo to its blocks. */}
      <div className="border-t-[12px] border-sky px-4 py-14 sm:px-8 lg:border-t-0 lg:border-l-[12px] lg:max-w-[40rem] lg:px-12 lg:py-24">
        <h2 tabIndex={-1} className={sectionHeading}>
          Who we supply
        </h2>
        <p className="mt-5 max-w-[30rem] text-group">
          Businesses, from an office of a few desks to a whole new floor.
        </p>
        <dl className="mt-8 border-t border-white/40">
          {orders.map(({ term, text }) => (
            <div key={term} className="border-b border-white/40 py-4 sm:items-baseline sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-4">
              <dt className="display text-page text-sun">{term}</dt>
              <dd className="text-body">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 max-w-[30rem] text-body">A person on our sales team reads each request before anyone replies.</p>
      </div>
    </section>
  )
}
