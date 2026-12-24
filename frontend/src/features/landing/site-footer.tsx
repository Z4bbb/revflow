import { Link } from 'react-router'
import { dashboardIsSample } from '../../api/config'
import { container } from './layout'
import { PhotoCredits } from './photo-credits'
import { sectionLinks } from './section-navigation'
import { Wordmark } from './wordmark'

export function SiteFooter() {
  return (
    <footer id="contact" className="on-dark bg-deep pt-14 pb-8 text-white">
      <div className={container}>
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <h2 tabIndex={-1} className="display display-entry">
              Contact
            </h2>
            {/* Plain text: the reserved example address and number reach nobody. */}
            <ul className="mt-4 space-y-1 text-group">
              <li className="wrap-anywhere">
                <span className="sr-only">Email: </span>sales@northstar.example.com
              </li>
              <li>
                <span className="sr-only">Phone: </span>(555) 010-0142
              </li>
            </ul>
          </div>
          <nav aria-label="Footer" className="md:col-span-3">
            <ul className="text-field">
              {[...sectionLinks.slice(0, -1), { id: 'request-a-quote', label: 'Request a quote' }].map(({ id, label }) => (
                <li key={id}>
                  <Link to={`#${id}`} className="inline-block py-2.5 underline-offset-4 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="md:col-span-4">
            <Wordmark />
            <p className="mt-4 max-w-[24rem] text-field">
              Northstar Office Supply is a fictional business, created for a portfolio project.
              Please do not enter real personal information.
            </p>
            <p className="mt-3 max-w-[24rem] text-meta">
              The photos are by other photographers and do not show Northstar’s premises or staff.
            </p>
            {dashboardIsSample && (
              <Link to="/dashboard" className="mt-2 inline-block py-3 text-meta underline underline-offset-4">
                View the RevFlow dashboard demo
              </Link>
            )}
          </div>
        </div>
        <PhotoCredits />
      </div>
    </footer>
  )
}
