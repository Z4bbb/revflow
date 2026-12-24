// Separate from button.tsx because links that look like buttons use them too.
const base =
  'inline-flex items-center justify-center gap-2 font-semibold transition-colors'

const variants = {
  /** The public site's action colour. */
  sun: 'bg-sun text-deep hover:bg-sun-dark',
  /** The dashboard's main action. */
  primary: 'bg-blue text-white hover:bg-deep-link',
  secondary: 'border border-control bg-white text-ink hover:bg-row-hover',
}

const sizes = {
  public: 'min-h-12 rounded-full px-6 text-field',
  // Taller below lg, where the layout is likely used by touch.
  dashboard: 'min-h-11 rounded-full px-4 text-app lg:min-h-10',
}

export type ButtonVariant = keyof typeof variants
export type ButtonSize = keyof typeof sizes

export function buttonClasses(variant: ButtonVariant, size: ButtonSize): string {
  return `${base} ${variants[variant]} ${sizes[size]}`
}
