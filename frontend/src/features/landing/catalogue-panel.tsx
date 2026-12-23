import { Archive, Armchair, LampDesk, Paperclip, Presentation, Printer } from 'lucide-react'

const products = [LampDesk, Armchair, Archive, Paperclip, Printer, Presentation]

/** Decorative: a flat catalogue page of what Northstar sells. Stands in for a photo. */
export function CataloguePanel() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-3 gap-px bg-white/15 max-lg:h-48 sm:max-lg:h-64 lg:min-h-[34rem] lg:grid-cols-2"
    >
      {products.map((Icon, index) => (
        <div
          key={index}
          // Two marigold tiles give the grid a focal diagonal.
          className={`grid place-items-center ${
            index === 1 || index === 4 ? 'bg-marigold text-navy' : 'bg-navy text-white'
          }`}
        >
          <Icon strokeWidth={1.25} className="size-9 sm:size-14 lg:size-20" />
        </div>
      ))}
    </div>
  )
}
