import { container, sectionHeading, sectionSpacing } from './layout'

const steps = [
  { title: 'It reaches our sales team.', text: 'Your request is saved as you wrote it.' },
  { title: 'A person reads it.', text: 'They go through it line by line, and ask if something isn’t clear.' },
  { title: 'We get back to you.', text: 'By email, or by phone if you leave a number.' },
]

// Read in order, the first column is the request as written.
const example = [
  { line: '25 desks and 25 task chairs, 2 whiteboards,', note: 'What, and how many' },
  { line: 'and printer paper every month.', note: 'What, and how often' },
  { line: "We’re opening a new office in March.", note: 'When' },
  { line: 'Budget is around $15,000.', note: 'Budget' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className={`bg-white text-deep ${sectionSpacing}`}>
      <div className={container}>
        <h2 tabIndex={-1} className={`${sectionHeading} max-w-[20em]`}>
          What happens after you send it
        </h2>
        <p className="mt-4 max-w-[32rem] text-group">
          Rough is fine. Quantities, timing and a budget all help.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-12 lg:grid-cols-12 lg:items-start lg:gap-x-8">
          <ol className="border-t-2 border-deep lg:col-span-5">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="flex gap-3 border-b border-deep/20 py-5 break-words">
                <span aria-hidden="true" className="display w-6 shrink-0 text-section">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="display text-section">{title}</h3>
                  <p className="mt-2 max-w-[27rem] text-body text-pretty">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="rounded-panel bg-mist px-5 py-7 break-words sm:px-8 lg:col-span-7 lg:col-start-6 lg:px-10 lg:py-10">
            <h3 className="display border-b-2 border-deep pb-3 text-page-lg">An example request</h3>
            <ul>
              {example.map(({ line, note }) => (
                <li
                  key={line}
                  className="border-b border-deep/20 py-4 sm:grid sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-center sm:gap-x-6 lg:grid-cols-[minmax(0,1fr)_8rem] lg:gap-x-4 xl:grid-cols-[minmax(0,1fr)_11rem] xl:gap-x-6"
                >
                  <p className="font-typed text-body font-bold text-pretty text-ink xl:text-group">{line}</p>
                  <p className="mt-1.5 border-l-[3px] border-blue pl-3 text-meta font-semibold italic sm:mt-0">
                    <span className="sr-only">Note: </span>
                    {note}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
