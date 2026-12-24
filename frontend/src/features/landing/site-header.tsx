import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { buttonClasses } from '../../components/button-styles'
import { container } from './layout'
import { sectionLinks } from './section-navigation'
import { Wordmark } from './wordmark'

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const width = window.innerWidth
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuButton.current?.focus()
    }
    // Width only: phones fire resize when the address bar hides during a scroll.
    const onResize = () => {
      if (window.innerWidth !== width) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  return (
    // No border: at the top of the page the header and the hero are one sheet of marigold.
    <header className="relative top-0 z-20 bg-marigold text-navy [@media(min-height:30rem)]:sticky">
      <div className={`${container} flex min-h-16 flex-wrap items-center gap-2 py-2 lg:min-h-20`}>
        <Link to="#top" onClick={close} className="mr-auto flex min-h-11 items-center">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="mr-8 hidden lg:block">
          <ul className="flex gap-8">
            {sectionLinks.map(({ id, label }) => (
              <li key={id}>
                <Link
                  to={`#${id}`}
                  className="block py-3 text-field font-semibold underline-offset-4 hover:underline"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          to="#request-a-quote"
          onClick={close}
          className={`${buttonClasses('navy', 'public')} whitespace-nowrap max-sm:min-h-11 max-sm:px-3 max-sm:text-meta`}
        >
          Get a quote
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen(!open)}
          className="inline-flex min-h-11 items-center gap-1 rounded-control border border-navy px-2 text-meta font-semibold lg:hidden"
        >
          {open ? (
            <X aria-hidden="true" size={16} strokeWidth={2} />
          ) : (
            <Menu aria-hidden="true" size={16} strokeWidth={2} />
          )}
          Menu
        </button>
      </div>
      {/* A disclosure, not a modal, so focus is not trapped. */}
      <nav
        id="site-menu"
        aria-label="Menu"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b-4 border-navy bg-marigold transition-opacity duration-[160ms] lg:hidden starting:opacity-0"
      >
        <ul className="px-4 pb-3 sm:px-8">
          {sectionLinks.map(({ id, label }) => (
            <li key={id} className="border-t border-navy/40">
              <Link to={`#${id}`} onClick={close} className="display block py-3 text-page-lg">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
