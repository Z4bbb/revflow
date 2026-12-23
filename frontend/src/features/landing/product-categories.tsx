import { Armchair, FileText, type LucideIcon, Printer } from 'lucide-react'
import { Link } from 'react-router'
import { container, sectionHeading, sectionSpacing } from './layout'

// Descriptions of products. These are not the inquiry categories in the form.
const groups: { name: string; Icon: LucideIcon; items: string[] }[] = [
  {
    name: 'Furniture',
    Icon: Armchair,
    items: ['Desks', 'Task chairs', 'Meeting tables', 'Storage and shelving'],
  },
  {
    name: 'Everyday supplies',
    Icon: FileText,
    items: ['Paper', 'Writing tools', 'Filing', 'Desk accessories'],
  },
  {
    name: 'Equipment',
    Icon: Printer,
    items: ['Printers', 'Shredders', 'Labelers', 'Whiteboards'],
  },
]

function ProductGroup({ name, Icon, items }: (typeof groups)[number]) {
  return (
    <li className="flex items-start gap-4 md:block">
      <div className="grid size-24 shrink-0 place-items-center rounded-control bg-navy text-marigold md:h-44 md:w-full">
        <Icon aria-hidden="true" strokeWidth={1.25} className="size-11 md:size-18" />
      </div>
      <div className="grow md:mt-5">
        <h3 className="border-b-2 border-navy pb-2 font-heading text-group font-semibold text-navy">
          {name}
        </h3>
        <ul className="mt-3 space-y-1 text-body">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </li>
  )
}

export function ProductCategories() {
  return (
    <section id="products" className={`bg-paper ${sectionSpacing}`}>
      <div className={container}>
        <h2 tabIndex={-1} className={sectionHeading}>
          What we supply
        </h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-3 lg:mt-12">
          {groups.map((group) => (
            <ProductGroup key={group.name} {...group} />
          ))}
        </ul>
        <p className="mt-10 max-w-prose text-body">
          Not sure what to list? Describe the space or the team, and we'll work from that.{' '}
          <Link to="#request-a-quote" className="text-link underline">
            Go to the quote form
          </Link>
        </p>
      </div>
    </section>
  )
}
