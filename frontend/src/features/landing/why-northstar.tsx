import { container, sectionHeading, sectionSpacing } from './layout'

const reasons = [
  {
    title: 'One supplier for the whole office.',
    text: 'Furniture, supplies and equipment in a single request.',
  },
  {
    title: 'Built for business orders.',
    text: "From one team's chairs to a complete office, or a regular supply arrangement.",
  },
  {
    title: 'A person prepares your quote.',
    text: 'The sales team reviews the details before replying.',
  },
]

export function WhyNorthstar() {
  return (
    <section id="why-northstar" className={sectionSpacing}>
      <div className={`${container} lg:grid lg:grid-cols-12 lg:gap-8`}>
        <h2 tabIndex={-1} className={`${sectionHeading} lg:col-span-4`}>
          Why Northstar
        </h2>
        <ul className="mt-6 divide-y divide-line lg:col-span-8 lg:mt-0">
          {reasons.map(({ title, text }) => (
            <li key={title} className="py-6 first:pt-0 last:pb-0">
              <h3 className="font-heading text-group font-semibold text-navy">{title}</h3>
              <p className="mt-2 max-w-prose text-body text-slate">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
