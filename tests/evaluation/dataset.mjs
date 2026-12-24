// The 30 leads, and the rules of docs/BUSINESS_RULES.md written a second time, so that a mistake in the
// workflows cannot hide in the measurement.
import { readFileSync } from 'node:fs'

export const { leads } = JSON.parse(readFileSync(new URL('../fixtures/leads.json', import.meta.url), 'utf8'))
export const isRepeat = (lead) => Boolean(lead.expected.duplicateOf)
/** Accepted and not a repeat: these are classified, and each becomes one deal. */
export const classified = leads.filter((lead) => lead.expected.accepted && !isRepeat(lead))

const POINTS = {
  budgetRange: { '20000-plus': 30, '5000-19999': 22, '1000-4999': 12, 'under-1000': 4 },
  intent: { 'ready-to-buy': 25, evaluating: 15, researching: 5, 'not-a-buyer': 0 },
  timeline: { 'within-30-days': 20, '1-3-months': 12, 'over-3-months': 4, 'not-sure': 0 },
  ai_inquiry_category: { 'office-setup': 15, 'bulk-order': 15, 'recurring-supply': 15, 'product-question': 5, support: 0, other: 0 },
  companySize: { '201+': 10, '51-200': 8, '11-50': 5, '1-10': 2 },
}
/** What the rules demand for these answers and this classification (null if there is no usable one). */
export function outcome(submission, ai) {
  if (!ai) return { score: null, priority: null, needsReview: true, slack: true, draft: false }
  const answers = { ...submission, ...ai }
  const score = Object.entries(POINTS).reduce((sum, [field, points]) => sum + (points[answers[field]] ?? 0), 0)
  const priority = score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low'
  const needsReview = ai.confidence < 0.7
  return { score, priority, needsReview, slack: needsReview || priority !== 'low', draft: !needsReview && priority !== 'low' && !['support', 'other'].includes(ai.ai_inquiry_category) }
}
