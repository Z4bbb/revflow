import type { Lead } from '../../schemas/lead'

/**
 * The only business rules the frontend repeats. n8n applies them; these copies
 * must change when docs/BUSINESS_RULES.md changes. Nothing here scores a lead.
 */

const isHighOrMedium = (lead: Lead) => lead.priority === 'high' || lead.priority === 'medium'

const isSupportOrOther = (lead: Lead) =>
  lead.ai_inquiry_category === 'support' || lead.ai_inquiry_category === 'other'

/** BUSINESS_RULES.md, "Dashboard definitions": Qualified. */
export function isQualified(lead: Lead): boolean {
  return isHighOrMedium(lead) && !lead.needsReview && !isSupportOrOther(lead)
}

/** BUSINESS_RULES.md, "Slack notifications". Returns null when a message is called for. */
export function slackNotNeededReason(lead: Lead): string | null {
  if (isHighOrMedium(lead) || lead.needsReview) return null
  return lead.priority === 'low'
    ? 'Low priority leads without a review flag are not posted to Slack.'
    : 'Leads without a score or a review flag are not posted to Slack.'
}

/** BUSINESS_RULES.md, "Reply drafts". Returns null when a draft is called for. */
export function draftNotNeededReason(lead: Lead): string | null {
  if (lead.needsReview) return 'Leads that need review get no draft.'
  if (lead.priority === 'low') return 'Low priority leads get no draft.'
  if (lead.priority === null) return 'Leads without a score get no draft.'
  if (isSupportOrOther(lead)) return 'Support and other inquiries get no draft.'
  return null
}
