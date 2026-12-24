/**
 * Scrolls to a section and moves keyboard focus to its heading, so that the next
 * Tab continues from there. scroll-padding in index.css keeps it clear of the sticky header.
 */
export function goToSection(id: string, behavior: ScrollBehavior = 'auto') {
  const section = document.getElementById(id)
  if (!section) return
  // 'auto' follows the CSS scroll-behavior, which is instant under reduced motion.
  section.scrollIntoView({ behavior })
  section.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true })
}

export const sectionLinks = [
  { id: 'products', label: 'What we supply' },
  { id: 'why-northstar', label: 'Why Northstar' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'contact', label: 'Contact' },
]
