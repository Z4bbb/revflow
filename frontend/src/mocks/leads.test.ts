import { describe, expect, it } from 'vitest'
import { leadSchema, type Lead } from '../schemas/lead'
import { buildSampleLeads, sampleId } from './leads'

const NOW = Date.parse('2026-12-23T04:00:00Z')
const leads = buildSampleLeads(NOW)

// The scoring table from docs/BUSINESS_RULES.md, written out again so that the
// literal sample values are checked against something independent. Test code only.
const points = {
  budget: { '20000-plus': 30, '5000-19999': 22, '1000-4999': 12, 'under-1000': 4 },
  intent: { 'ready-to-buy': 25, evaluating: 15, researching: 5, 'not-a-buyer': 0 },
  timeline: { 'within-30-days': 20, '1-3-months': 12, 'over-3-months': 4, 'not-sure': 0 },
  category: {
    'office-setup': 15,
    'bulk-order': 15,
    'recurring-supply': 15,
    'product-question': 5,
    support: 0,
    other: 0,
  },
  size: { '201+': 10, '51-200': 8, '11-50': 5, '1-10': 2 },
}

function expectedPoints(lead: Lead): number[] {
  return [
    lead.budgetRange ? points.budget[lead.budgetRange] : 0,
    lead.intent ? points.intent[lead.intent] : 0,
    lead.timeline ? points.timeline[lead.timeline] : 0,
    lead.ai_inquiry_category ? points.category[lead.ai_inquiry_category] : 0,
    lead.companySize ? points.size[lead.companySize] : 0,
  ]
}

describe('sample leads', () => {
  it('has 12 leads that all match the schema, with unique IDs', () => {
    expect(leads).toHaveLength(12)
    for (const lead of leads) expect(leadSchema.parse(lead)).toEqual(lead)
    expect(new Set(leads.map((lead) => lead.submissionId)).size).toBe(12)
  })

  it('lists points that add up to the score, and follows the rule table', () => {
    for (const lead of leads) {
      if (lead.score === null) {
        expect(lead.scoreReasons).toEqual([])
        expect(lead.priority).toBeNull()
        continue
      }
      const listed = lead.scoreReasons.map((reason) => {
        const match = /^(Budget|Intent|Timeline|Category|Company size): .+ \(\+(\d+)\)$/.exec(reason)
        expect(match, reason).not.toBeNull()
        return Number(match?.[2])
      })
      expect(listed).toEqual(expectedPoints(lead))
      expect(lead.score).toBe(listed.reduce((sum, value) => sum + value, 0))
      expect(lead.priority).toBe(lead.score >= 70 ? 'high' : lead.score >= 40 ? 'medium' : 'low')
    }
  })

  it('has the scores from the architecture table', () => {
    expect(leads.map((lead) => lead.score)).toEqual([
      100, 70, 59, 10, 5, 98, 69, null, 77, 66, 87, 0,
    ])
  })

  it('flags exactly the leads below 0.70 or without usable output', () => {
    for (const lead of leads) {
      expect(lead.needsReview).toBe(lead.confidence === null || lead.confidence < 0.7)
    }
  })

  it('has the customer categories the table describes', () => {
    const [l01, l02, l03, l04, l05, l06, l07, l08, l09, l10, l11, l12] = leads
    for (const lead of [l01, l03, l05, l07, l09, l11]) {
      expect(lead?.customer_inquiry_category).toBe(lead?.ai_inquiry_category)
    }
    expect(l06?.customer_inquiry_category).toBe('product-question')
    expect(l10?.customer_inquiry_category).toBe('bulk-order')
    expect(l08?.customer_inquiry_category).toBe('office-setup')
    for (const lead of [l02, l04, l12]) expect(lead?.customer_inquiry_category).toBeNull()
  })

  it('has the Slack and reply draft IDs the table lists', () => {
    const numbers = (has: (lead: Lead) => boolean) =>
      leads.flatMap((lead, index) => (has(lead) ? [index + 1] : []))
    expect(numbers((lead) => lead.slackMessageId !== null)).toEqual([1, 2, 3, 6, 7, 8, 10, 12])
    expect(numbers((lead) => lead.replyDraftId !== null)).toEqual([1, 2, 3, 7, 9])
  })

  it('uses only obviously fictional contact details and no links', () => {
    for (const lead of leads) {
      expect(lead.email).toMatch(/@example\.com$/)
      if (lead.phone) expect(lead.phone).toMatch(/^555-01\d\d$/)
      expect(lead.message.length).toBeGreaterThanOrEqual(20)
      expect(lead.message.length).toBeLessThanOrEqual(2000)
      expect(lead.hubspotUrl).toBeNull()
    }
  })

  it('includes a 2,000-character message and a repeat contact', () => {
    expect(leads[1]?.message).toHaveLength(2000)
    const repeat = leads.filter((lead) => lead.hubspotContactId === 'sample-contact-0003')
    expect(repeat.map((lead) => lead.submissionId)).toEqual([sampleId.L03, sampleId.L11])
  })
})
