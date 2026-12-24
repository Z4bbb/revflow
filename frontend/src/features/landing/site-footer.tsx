import { Link } from 'react-router'
import { dashboardIsSample } from '../../api/config'
import { container } from './layout'
import { sectionLinks } from './section-navigation'

export function SiteFooter() {
  return (
    <footer id="contact" className={`on-dark bg-navy-dark pt-16 pb-8 text-white lg:pt-24`}>
      <div className={container}>
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <h2 tabIndex={-1} className="display display-entry">
              Contact
            </h2>
            {/* Plain text: the reserved example address and number reach nobody. */}
            <ul className="mt-4 space-y-1 text-group">
              <li className="break-all">
                <span className="sr-only">Email: </span>sales@northstar.example.com
              </li>
              <li>
                <span className="sr-only">Phone: </span>(555) 010-0142
              </li>
            </ul>
          </div>
          <nav aria-label="Footer" className="md:col-span-3">
            <ul className="text-field">
              {sectionLinks.map(({ id, label }) => (
                <li key={id}>
                  <Link to={`#${id}`} className="inline-block py-2.5 underline-offset-4 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="text-meta md:col-span-3">
            <p className="max-w-[24rem]">
              Northstar Office Supply is a fictional business, created for a portfolio project.
              Please do not enter real personal information.
            </p>
            {dashboardIsSample && (
              <Link to="/dashboard" className="mt-2 inline-block py-3.5 underline underline-offset-4">
                View the RevFlow dashboard demo
              </Link>
            )}
          </div>
        </div>
        {/* The closing wordmark. Drawn as SVG so that it spans the column exactly at any width. */}
        <svg viewBox="0 0 1000 164" aria-hidden="true" focusable="false" className="mt-14 block w-full overflow-visible lg:mt-20">
          <text
            // Past the left edge by the width of the N's side bearing, so its stem sits on the grid.
            x="-13"
            y="160"
            textLength="1013"
            lengthAdjust="spacingAndGlyphs"
            fontSize="214"
            className="fill-marigold font-heading font-extrabold font-stretch-[125%]"
          >
            Northstar
          </text>
        </svg>
      </div>
    </footer>
  )
}
