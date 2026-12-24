/**
 * Scrolls to a section or product group and moves keyboard focus to its heading, so that the next
 * Tab continues from there. scroll-padding in index.css keeps it clear of the sticky header.
 */
export function goToSection(id: string, behavior: ScrollBehavior = 'auto') {
  const section = document.getElementById(id)
  if (!section) return
  // 'auto' follows the CSS scroll-behavior, which is instant under reduced motion.
  section.scrollIntoView({ behavior })
  section.querySelector<HTMLElement>('h1, h2, h3')?.focus({ preventScroll: true })
}

export const sectionLinks = [
  { id: 'products', label: 'What we supply' },
  { id: 'company', label: 'Who we supply' },
  { id: 'how-it-works', label: 'Ordering' },
  { id: 'contact', label: 'Contact' },
]
