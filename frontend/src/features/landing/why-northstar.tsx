import { container, sectionHeading, sectionSpacing } from './layout'

// Each statement steps further right from large screens up.
const reasons = [
  {
    title: 'Put it all on one list.',
    text: "Chairs, printer paper, sticky notes, a whiteboard for the meeting room. Send it together and we’ll quote it together.",
    place: 'lg:col-start-1',
  },
  {
    title: 'Buy for the whole team.',
    text: "Ask for twenty of something, or the same order every month. Tell us the quantities and we’ll quote for them.",
    place: 'lg:col-start-3',
  },
  {
    title: 'Talk to a person.',
    text: "Our sales team reads what you wrote before they reply. If something isn’t clear, they’ll ask.",
    place: 'lg:col-start-5',
  },
]

export function WhyNorthstar() {
  return (
    <section id="why-northstar" className={`on-dark bg-navy text-white ${sectionSpacing}`}>
      <div className={container}>
        <h2 tabIndex={-1} className={`${sectionHeading} max-w-[10em]`}>
          Ordering for an office shouldn’t take five websites.
        </h2>
        <ul className="mt-12 lg:mt-20">
          {reasons.map(({ title, text, place }) => (
            <li key={title} className="border-t border-white/30 py-8 lg:grid lg:grid-cols-12 lg:gap-x-8 lg:py-12">
              <div className={`lg:col-span-8 ${place}`}>
                <h3 className="display display-entry text-marigold">{title}</h3>
                <p className="mt-4 max-w-[32rem] text-group">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
