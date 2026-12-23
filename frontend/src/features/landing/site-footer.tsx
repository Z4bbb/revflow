import { Mail, Phone } from 'lucide-react'
import { Link } from 'react-router'
import { dashboardIsSample } from '../../api/config'
import { anchorOffset, container } from './layout'
import { sectionLinks } from './section-navigation'
import { Wordmark } from './wordmark'

export function SiteFooter() {
  return (
    <footer id="contact" className={`on-dark bg-navy-dark py-14 text-white ${anchorOffset}`}>
      <div className={container}>
        <div className="grid gap-10 md:grid-cols-3 md:gap-8">
          <div>
            <Wordmark reversed />
          </div>
          <div>
            <h2 tabIndex={-1} className="font-heading text-group font-semibold">
              Contact
            </h2>
            {/* Plain text: the reserved example address and number reach nobody. */}
            <ul className="mt-3 space-y-2 text-body">
              <li className="flex items-center gap-2">
                <Mail aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                <span className="break-all">
                  <span className="sr-only">Email: </span>sales@northstar.example.com
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Phone aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0" />
                <span>
                  <span className="sr-only">Phone: </span>(555) 010-0142
                </span>
              </li>
            </ul>
          </div>
          <nav aria-label="Footer">
            <ul className="text-body">
              {sectionLinks.map(({ id, label }) => (
                <li key={id}>
                  <Link to={`#${id}`} className="inline-block py-2.5 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-10 border-t border-white/20 pt-6 text-meta">
          <p className="max-w-prose">
            Northstar Office Supply is a fictional business, created for a portfolio project. Please
            do not enter real personal information.
          </p>
          {dashboardIsSample && (
            <Link to="/dashboard" className="mt-2 inline-block py-3.5 underline">
              View the RevFlow dashboard demo
            </Link>
          )}
        </div>
      </div>
    </footer>
  )
}
