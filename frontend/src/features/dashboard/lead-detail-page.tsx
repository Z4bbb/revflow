import { ArrowLeft, ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useLocation, useOutletContext, useParams } from 'react-router'
import { dashboardIsSample } from '../../api/config'
import { buttonClasses } from '../../components/button-styles'
import {
  budgetLabels,
  categoryLabels,
  companySizeLabels,
  customerCategoryLabels,
  intentLabels,
  reviewReasonLabels,
  timelineLabels,
} from '../../lib/labels'
import type { Lead } from '../../schemas/lead'
import { AutomationHistory } from './automation-history'
import { PriorityBadge, ReviewBadge, SourceTag } from './badges'
import type { DashboardData } from './dashboard-data'
import { formatConfidence, formatDateTime } from './format'
import {
  ErrorPanel,
  leadsErrorMessage,
  PageHeader,
  Panel,
  PanelHeading,
  Placeholder,
  RefreshNotice,
  textLink,
} from './page-parts'
import { statusGroup } from './status'
import { useDashboardPath } from './use-dashboard-path'

const notGiven = 'Not given'

function Fields({ className = '', children }: { className?: string; children: ReactNode }) {
  return <dl className={`grid gap-x-6 gap-y-3 ${className}`}>{children}</dl>
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 ${wide ? 'col-span-full' : ''}`}>
      <dt className="text-meta text-slate">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  )
}

function Contact({ lead }: { lead: Lead }) {
  return (
    <Fields>
      <Field label="Name">
        {lead.firstName} {lead.lastName}
      </Field>
      <Field label="Email">
        {/* Sample addresses reach nobody, so they are not links. */}
        {dashboardIsSample ? (
          lead.email
        ) : (
          <a href={`mailto:${lead.email}`} className={textLink}>
            {lead.email}
          </a>
        )}
      </Field>
      <Field label="Company">{lead.companyName}</Field>
      <Field label="Phone">
        {!lead.phone ? (
          notGiven
        ) : dashboardIsSample ? (
          lead.phone
        ) : (
          <a href={`tel:${lead.phone}`} className={textLink}>
            {lead.phone}
          </a>
        )}
      </Field>
      <Field label="Company size">
        {lead.companySize ? companySizeLabels[lead.companySize] : notGiven}
      </Field>
    </Fields>
  )
}

function OriginalInquiry({ lead }: { lead: Lead }) {
  return (
    <>
      <p className="mb-4 max-w-[68ch] break-words whitespace-pre-wrap">{lead.message}</p>
      <Fields className="sm:grid-cols-3">
        <Field label="Estimated order value">
          {lead.budgetRange ? budgetLabels[lead.budgetRange] : notGiven}
        </Field>
        <Field label="Timeline">
          {lead.timeline ? timelineLabels[lead.timeline] : notGiven}
        </Field>
        <Field label="Type of inquiry">
          {lead.customer_inquiry_category
            ? customerCategoryLabels[lead.customer_inquiry_category]
            : notGiven}
        </Field>
      </Fields>
    </>
  )
}

function AiAnalysis({ lead }: { lead: Lead }) {
  if (!lead.ai_inquiry_category) {
    const waiting = statusGroup(lead.status) === 'processing' && !lead.needsReview
    return (
      <p>
        {waiting
          ? 'Waiting for classification.'
          : 'No usable AI result. Read the original inquiry to classify it.'}
      </p>
    )
  }

  const { products = [], quantity = null, deadline = null } = lead.extracted ?? {}
  return (
    <Fields className="sm:grid-cols-3">
      <Field label="Summary" wide>
        <span className="block max-w-[68ch]">{lead.summary ?? 'No summary'}</span>
      </Field>
      <Field label="Category">{categoryLabels[lead.ai_inquiry_category]}</Field>
      <Field label="Intent">{lead.intent ? intentLabels[lead.intent] : 'Not classified'}</Field>
      {lead.confidence !== null && (
        <Field label="Confidence">
          {formatConfidence(lead.confidence)}
          <span className="block text-meta text-slate">
            The model's own estimate, not a measured accuracy. Below 70% goes to manual review.
          </span>
        </Field>
      )}
      {products.length > 0 && <Field label="Products mentioned">{products.join(', ')}</Field>}
      {quantity !== null && <Field label="Quantity mentioned">{quantity}</Field>}
      {deadline && <Field label="Deadline mentioned">{deadline}</Field>}
    </Fields>
  )
}

function Assessment({ lead }: { lead: Lead }) {
  if (lead.score === null) {
    return (
      <p>
        {lead.ai_inquiry_category
          ? 'Not scored.'
          : 'Not scored, because there is no usable classification.'}
      </p>
    )
  }
  return (
    <>
      <p className="flex flex-wrap items-center gap-3">
        <span className="display text-metric text-deep tabular-nums">{lead.score} of 100</span>
        <PriorityBadge priority={lead.priority} />
      </p>
      {/* The strings are shown as provided. The browser never calculates a score. */}
      <ul className="mt-3 divide-y divide-line border-y border-line tabular-nums">
        {lead.scoreReasons.map((reason) => (
          <li key={reason} className="py-2">
            {reason}
          </li>
        ))}
      </ul>
      <p className="py-2 font-semibold tabular-nums">Total: {lead.score}</p>
      <p className="max-w-[68ch] text-meta text-slate">
        High is 70 and above, medium is 40 to 69. The AI's category and intent are inputs to this
        score, but the AI does not set it.
      </p>
    </>
  )
}

function readLeadsSearch(state: unknown): string | null {
  if (typeof state !== 'object' || state === null || !('leadsSearch' in state)) return null
  return typeof state.leadsSearch === 'string' ? state.leadsSearch : null
}

export function LeadDetailPage() {
  const { leads, runs } = useOutletContext<DashboardData>()
  const { submissionId } = useParams()
  const { state } = useLocation()
  const to = useDashboardPath()
  const lead = leads.data?.find((candidate) => candidate.submissionId === submissionId)

  const filtered = readLeadsSearch(state)
  const backTo = filtered === null ? to('/leads') : { pathname: '/dashboard/leads', search: filtered }
  const back = (
    <Link to={backTo} className={`inline-flex min-h-11 items-center gap-1 lg:min-h-8 ${textLink}`}>
      <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
      Back to leads
    </Link>
  )

  if (!lead) {
    const missing = leads.data !== undefined
    return (
      <>
        {back}
        <PageHeader title={missing ? 'Lead not found' : 'Lead details'} updatedAt={leads.loadedAt} />
        <RefreshNotice resource={leads} what="leads" />
        {missing ? (
          <Panel>
            <p className="mb-3">Lead not found. It may have failed before reaching HubSpot.</p>
            <p className="flex flex-wrap gap-4">
              <Link to={to('/leads')} className={textLink}>
                Go to Leads
              </Link>
              <Link to={to('/activity')} className={textLink}>
                Go to Automation activity
              </Link>
            </p>
          </Panel>
        ) : leads.failed ? (
          <ErrorPanel message={leadsErrorMessage} onRetry={leads.reload} />
        ) : (
          <Panel>
            <Placeholder rows={8} />
          </Panel>
        )}
      </>
    )
  }

  const run = runs.data?.find((candidate) => candidate.submissionId === lead.submissionId)

  return (
    <>
      {back}
      <Panel>
        <PageHeader title={lead.companyName} updatedAt={leads.loadedAt}>
          <p className="mt-1 text-field break-words">
            {lead.firstName} {lead.lastName}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <PriorityBadge priority={lead.priority} />
            {lead.needsReview && <ReviewBadge />}
            <span className="text-meta text-slate">
              Received {formatDateTime(lead.submittedAt)}
            </span>
            {!lead.hubspotUrl && (
              <span className="text-meta text-slate">HubSpot link not available</span>
            )}
          </div>
          {lead.hubspotUrl && (
            <a
              href={lead.hubspotUrl}
              target="_blank"
              rel="noreferrer"
              className={`mt-4 ${buttonClasses('primary', 'dashboard')}`}
            >
              Open in HubSpot
              <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </PageHeader>
      </Panel>
      <RefreshNotice resource={leads} what="leads" />
      <RefreshNotice resource={runs} what="activity" />

      {lead.needsReview && (
        <div className="rounded-panel bg-review-tint px-4 py-4 lg:px-5 text-review">
          {lead.reviewReason && (
            <p className="font-semibold">{reviewReasonLabels[lead.reviewReason]}.</p>
          )}
          <p>
            Read the original inquiry and check the category and intent. Record your decision in
            HubSpot.
          </p>
        </div>
      )}

      {/* Source order is the small-screen order; large screens place Contact and history aside. */}
      <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:items-start">
        <Panel className="lg:col-span-4 lg:col-start-9 lg:row-start-1">
          <PanelHeading>Contact</PanelHeading>
          <Contact lead={lead} />
        </Panel>
        <div className="min-w-0 space-y-4 lg:col-span-8 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Panel>
            <PanelHeading tag={<SourceTag source="customer" />}>Original inquiry</PanelHeading>
            <OriginalInquiry lead={lead} />
          </Panel>
          <Panel>
            <PanelHeading tag={<SourceTag source="ai" />}>AI analysis</PanelHeading>
            <AiAnalysis lead={lead} />
          </Panel>
          <Panel>
            <PanelHeading tag={<SourceTag source="rules" />}>Lead assessment</PanelHeading>
            <Assessment lead={lead} />
          </Panel>
        </div>
        <Panel className="lg:col-span-4 lg:col-start-9 lg:row-start-2">
          <PanelHeading>Automation history</PanelHeading>
          <AutomationHistory lead={lead} run={run} runsUnavailable={runs.failed && !runs.data} />
        </Panel>
      </div>
    </>
  )
}
