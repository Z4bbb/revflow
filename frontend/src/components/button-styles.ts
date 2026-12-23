// Separate from button.tsx because links that look like buttons use them too.
const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors'

const variants = {
  navy: 'bg-navy text-white hover:bg-navy-dark',
  marigold: 'bg-marigold text-navy hover:bg-marigold-dark',
  accent: 'bg-accent text-white hover:bg-accent-dark',
  secondary: 'border border-control bg-white text-ink hover:bg-row-hover',
}

const sizes = {
  public: 'min-h-12 px-5 text-field',
  // Taller below lg, where the layout is likely used by touch.
  dashboard: 'min-h-11 px-3.5 text-app lg:min-h-10',
}

export type ButtonVariant = keyof typeof variants
export type ButtonSize = keyof typeof sizes

export function buttonClasses(variant: ButtonVariant, size: ButtonSize): string {
  return `${base} ${variants[variant]} ${sizes[size]}`
}
