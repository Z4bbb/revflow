import { container, sectionHeading, sectionSpacing } from './layout'

const steps = [
  {
    title: 'Send your request.',
    text: 'Tell us what you need, and add budget and timing if you know them.',
  },
  { title: 'We review it.', text: 'The request goes to our sales team with the details you gave.' },
  { title: 'We follow up.', text: 'Someone from sales contacts you by email or phone.' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className={`bg-paper ${sectionSpacing}`}>
      <div className={container}>
        <h2 tabIndex={-1} className={sectionHeading}>
          How it works
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 lg:mt-12">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="group relative flex gap-4 md:block">
              {/* Joins this number to the next: downwards on small screens, across from md. */}
              <span
                aria-hidden="true"
                className="absolute top-10 -bottom-8 left-5 w-px bg-control group-last:hidden md:top-5 md:-right-8 md:bottom-auto md:left-10 md:h-px md:w-auto"
              />
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-control bg-navy font-heading text-group font-bold text-white"
              >
                {index + 1}
              </span>
              <div className="md:mt-5">
                <h3 className="font-heading text-group font-semibold text-navy">{title}</h3>
                <p className="mt-2 max-w-[36ch] text-body text-slate">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
