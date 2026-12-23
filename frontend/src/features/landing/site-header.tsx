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
    <header className="sticky top-0 z-10 border-b border-line bg-white">
      <div className={`${container} flex h-15 items-center justify-between gap-2 md:h-18`}>
        <Link to="#top" onClick={close} className="flex min-h-11 min-w-11 items-center">
          <Wordmark compact />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex gap-4 lg:gap-8">
            {sectionLinks.map(({ id, label }) => (
              <li key={id}>
                <Link to={`#${id}`} className="block py-3 text-field hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="#request-a-quote"
            onClick={close}
            className={`${buttonClasses('marigold', 'public')} whitespace-nowrap max-md:min-h-11 max-md:px-3 max-md:text-meta`}
          >
            Request a quote
          </Link>
          <button
            ref={menuButton}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen(!open)}
            className="inline-flex min-h-11 items-center gap-1 rounded-control border border-control px-2 text-meta font-semibold md:hidden"
          >
            {open ? (
              <X aria-hidden="true" size={16} strokeWidth={1.75} />
            ) : (
              <Menu aria-hidden="true" size={16} strokeWidth={1.75} />
            )}
            Menu
          </button>
        </div>
      </div>
      {/* A disclosure, not a modal, so focus is not trapped. */}
      <nav
        id="site-menu"
        aria-label="Menu"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-line bg-white shadow-float transition-opacity duration-[160ms] md:hidden starting:opacity-0"
      >
        <ul className="px-4 py-2 sm:px-6">
          {sectionLinks.map(({ id, label }) => (
            <li key={id}>
              <Link to={`#${id}`} onClick={close} className="block py-3 text-body">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
