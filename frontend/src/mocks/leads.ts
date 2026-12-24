import type { Lead } from '../schemas/lead'

/**
 * Sample leads from the table in docs/FRONTEND_ARCHITECTURE.md. Every person,
 * company and message is fictional. Scores are literal values: the app never
 * calculates one.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

type SampleLead = Omit<
  Lead,
  | 'source'
  | 'emailNormalized'
  | 'hubspotContactId'
  | 'hubspotCompanyId'
  | 'hubspotDealId'
  | 'hubspotUrl'
  | 'slackMessageId'
  | 'replyDraftId'
  | 'failedStep'
  | 'submittedAt'
  | 'processedAt'
  | 'status'
  | 'needsReview'
  | 'reviewReason'
> & {
  age: number
  /** The number in the lead's own sample HubSpot IDs; repeat contacts share one. */
  contact: string
  slack?: true
  draft?: true
  status?: Lead['status']
  failedStep?: Lead['failedStep']
  reviewReason?: Lead['reviewReason']
}

export const sampleId = {
  L01: '3f9a1c20-6b1e-4c5a-9d11-000000000001',
  L02: '8c47d0e5-2a9f-4e13-8b02-000000000002',
  L03: 'b1d2f6a8-93c4-4f70-a503-000000000003',
  L04: '5e08b7c1-4d26-4a9b-b604-000000000004',
  L05: 'a4c93e17-7f52-4d88-9105-000000000005',
  L06: 'd26f0b94-1c3a-4b67-8a06-000000000006',
  L07: '71be5a39-0e84-4c21-a707-000000000007',
  L08: 'e93c21d6-5b79-4f04-b808-000000000008',
  L09: '2ad84f6b-c150-4e9d-9909-000000000009',
  L10: '96f1a0c3-8d47-4b35-8a10-000000000010',
  L11: 'c5207e8d-36ab-4a52-b111-000000000011',
  L12: '4b6d93a2-e0f8-4716-a212-000000000012',
} as const

const bulkFitOutMessage = `Good afternoon. Our cooperative is consolidating purchasing for all of our depots and we are ready to place an order this quarter with whichever supplier can cover the full list.

What we need:
- 140 task chairs with adjustable arms and lumbar support, for dispatch and accounts staff who sit for a full shift.
- 90 desks, 140 cm wide, with cable trays. A mix of straight and corner units is acceptable.
- 60 lockable mobile pedestals, three drawers each.
- 45 steel shelving bays, at least 200 cm high, rated for archive boxes.
- 1,200 archive boxes and 400 lever arch files to start the records move.
- 12 large whiteboards and 8 rolling flip chart stands for the training rooms.

The budget for this order is approved and is above twenty thousand US dollars. Our finance committee has already signed off, so no second approval is needed. We do need a written quotation listing each item separately, with the model, the dimensions and the warranty period, because our auditors compare the delivered goods against the quotation line by line.

Delivery would then be split across three sites. The main depot can receive a truck on weekdays between eight and four. The two smaller sites have narrow access and can only take a small van, so please tell us whether that changes how the furniture is packed or assembled. We would like assembly to be included for the chairs, desks and pedestals. Our own crew can assemble the shelving.

We have not fixed a delivery date yet because one site is still being repainted, but we intend to confirm the order as soon as the quotation is checked. If any item on the list is not something you carry, please say so plainly and suggest the closest alternative instead of leaving it off. We would also like to know whether replacement parts for the chairs, such as casters and gas lifts, can be ordered separately in later years.

Please send the quotation to me. I will pass it to our purchasing officer, and we can arrange a call or a visit after that. Thank you.`

const sampleLeads: SampleLead[] = [
  {
    submissionId: sampleId.L01,
    contact: '0001',
    firstName: 'Andrea',
    lastName: 'Salonga',
    email: 'andrea.salonga@example.com',
    phone: '555-0101',
    companyName: 'Meridian Claims Services',
    companySize: '201+',
    message:
      'We are moving 220 staff to two new floors and need desks, chairs and storage for all of them. The budget is approved, above $20,000, and everything has to be installed within 30 days. Please send a quotation so we can issue the purchase order.',
    budgetRange: '20000-plus',
    timeline: 'within-30-days',
    customer_inquiry_category: 'office-setup',
    ai_inquiry_category: 'office-setup',
    intent: 'ready-to-buy',
    summary: 'Needs desks, chairs and storage for 220 staff on two new floors within 30 days.',
    confidence: 0.94,
    extracted: { products: ['desks', 'chairs', 'storage'], quantity: 220, deadline: 'within 30 days' },
    score: 100,
    scoreReasons: [
      'Budget: $20,000 or more (+30)',
      'Intent: Ready to buy (+25)',
      'Timeline: Within 30 days (+20)',
      'Category: Office setup (+15)',
      'Company size: 201 or more (+10)',
    ],
    priority: 'high',
    age: 2 * HOUR,
    slack: true,
    draft: true,
  },
  {
    submissionId: sampleId.L02,
    contact: '0002',
    firstName: 'Maria Consolacion Bernadette',
    lastName: 'Villanueva-Macaraeg de los Santos',
    email: 'mc.villanueva-macaraeg@example.com',
    phone: '555-0102',
    companyName: 'Visayas Integrated Cold Chain and Provincial Distribution Services Cooperative',
    companySize: null,
    message: bulkFitOutMessage,
    budgetRange: '20000-plus',
    timeline: null,
    customer_inquiry_category: null,
    ai_inquiry_category: 'bulk-order',
    intent: 'ready-to-buy',
    summary:
      'Approved order for chairs, desks, pedestals, shelving and records supplies across three sites. Asks for an itemized quotation.',
    confidence: 0.88,
    extracted: {
      products: ['task chairs', 'desks', 'pedestals', 'shelving', 'archive boxes', 'whiteboards'],
      quantity: null,
      deadline: null,
    },
    score: 70,
    scoreReasons: [
      'Budget: $20,000 or more (+30)',
      'Intent: Ready to buy (+25)',
      'Timeline: not given (+0)',
      'Category: Bulk order (+15)',
      'Company size: not given (+0)',
    ],
    priority: 'high',
    age: DAY,
    slack: true,
    draft: true,
  },
  {
    submissionId: sampleId.L03,
    contact: '0003',
    firstName: 'Paolo',
    lastName: 'Reyes',
    email: 'paolo.reyes@example.com',
    phone: '555-0103',
    companyName: 'Harbor Point Dental Group',
    companySize: '11-50',
    message:
      'We are comparing suppliers for a monthly delivery of printer paper, toner and breakroom supplies for our three clinics. We would like to start in the next few months. Can you tell us how a standing order works?',
    budgetRange: '1000-4999',
    timeline: '1-3-months',
    customer_inquiry_category: 'recurring-supply',
    ai_inquiry_category: 'recurring-supply',
    intent: 'evaluating',
    summary: 'Comparing suppliers for monthly paper, toner and breakroom supplies for three clinics.',
    confidence: 0.82,
    extracted: { products: ['printer paper', 'toner', 'breakroom supplies'], quantity: null, deadline: null },
    score: 59,
    scoreReasons: [
      'Budget: $1,000 to $4,999 (+12)',
      'Intent: Evaluating (+15)',
      'Timeline: 1 to 3 months (+12)',
      'Category: Recurring supply (+15)',
      'Company size: 11 to 50 (+5)',
    ],
    priority: 'medium',
    age: 12 * DAY,
    slack: true,
    draft: true,
  },
  {
    submissionId: sampleId.L04,
    contact: '0004',
    firstName: 'Liza',
    lastName: 'Ocampo',
    email: 'liza.ocampo@example.com',
    phone: null,
    companyName: 'Ocampo Design Studio',
    companySize: null,
    message:
      'Do your height-adjustable desks come in a 120 cm width? I am only looking into options for now.',
    budgetRange: null,
    timeline: null,
    customer_inquiry_category: null,
    ai_inquiry_category: 'product-question',
    intent: 'researching',
    summary: 'Asks whether height-adjustable desks come in a 120 cm width.',
    confidence: 0.91,
    extracted: { products: ['height-adjustable desks'], quantity: null, deadline: null },
    score: 10,
    scoreReasons: [
      'Budget: not given (+0)',
      'Intent: Researching (+5)',
      'Timeline: not given (+0)',
      'Category: Product question (+5)',
      'Company size: not given (+0)',
    ],
    priority: 'low',
    age: 3 * DAY,
  },
  {
    submissionId: sampleId.L05,
    contact: '0005',
    firstName: 'Ramon',
    lastName: 'Bautista',
    email: 'ramon.bautista@example.com',
    phone: '555-0105',
    companyName: 'Bayside Learning Center',
    companySize: '11-50',
    message:
      'Two of the chairs from our last delivery arrived with broken armrests.\nCan someone arrange a replacement? The boxes are still here.',
    budgetRange: null,
    timeline: 'not-sure',
    customer_inquiry_category: 'support',
    ai_inquiry_category: 'support',
    intent: 'not-a-buyer',
    summary: 'Reports two chairs delivered with broken armrests and asks for replacements.',
    confidence: 0.96,
    extracted: { products: ['chairs'], quantity: 2, deadline: null },
    score: 5,
    scoreReasons: [
      'Budget: not given (+0)',
      'Intent: Not a buyer (+0)',
      'Timeline: Not sure yet (+0)',
      'Category: Support (+0)',
      'Company size: 11 to 50 (+5)',
    ],
    priority: 'low',
    age: 5 * DAY,
  },
  {
    submissionId: sampleId.L06,
    contact: '0006',
    firstName: 'Kristine',
    lastName: 'Uy',
    email: 'kristine.uy@example.com',
    phone: '555-0106',
    companyName: 'Northgate Software Labs',
    companySize: '51-200',
    message:
      'Quick question about your acoustic panels, and also we might just take the whole lot: we fit out a new floor for 80 people next month. Or is it only the panels first? Budget is there. Let me know what you can do.',
    budgetRange: '20000-plus',
    timeline: 'within-30-days',
    customer_inquiry_category: 'product-question',
    ai_inquiry_category: 'office-setup',
    intent: 'ready-to-buy',
    summary: 'May fit out a new floor for 80 people next month; also asks about acoustic panels.',
    confidence: 0.55,
    extracted: { products: ['acoustic panels'], quantity: 80, deadline: 'next month' },
    score: 98,
    scoreReasons: [
      'Budget: $20,000 or more (+30)',
      'Intent: Ready to buy (+25)',
      'Timeline: Within 30 days (+20)',
      'Category: Office setup (+15)',
      'Company size: 51 to 200 (+8)',
    ],
    priority: 'high',
    reviewReason: 'low-confidence',
    age: 5 * HOUR,
    slack: true,
  },
  {
    submissionId: sampleId.L07,
    contact: '0007',
    firstName: 'Jerome',
    lastName: 'Lim',
    email: 'jerome.lim@example.com',
    phone: '555-0107',
    companyName: 'Southfield Logistics',
    companySize: '11-50',
    message:
      'We are pricing 300 steel lockers and benches for a warehouse that opens late next year. We have a budget above $20,000 and are collecting quotations from a few suppliers.',
    budgetRange: '20000-plus',
    timeline: 'over-3-months',
    customer_inquiry_category: 'bulk-order',
    ai_inquiry_category: 'bulk-order',
    intent: 'evaluating',
    summary: 'Collecting quotations for 300 steel lockers and benches for a warehouse opening next year.',
    confidence: 0.7,
    extracted: { products: ['steel lockers', 'benches'], quantity: 300, deadline: 'late next year' },
    score: 69,
    scoreReasons: [
      'Budget: $20,000 or more (+30)',
      'Intent: Evaluating (+15)',
      'Timeline: More than 3 months (+4)',
      'Category: Bulk order (+15)',
      'Company size: 11 to 50 (+5)',
    ],
    priority: 'medium',
    age: 2 * DAY,
    slack: true,
    draft: true,
  },
  {
    submissionId: sampleId.L08,
    contact: '0008',
    firstName: 'Teresa',
    lastName: 'Domingo',
    email: 'teresa.domingo@example.com',
    phone: '555-0108',
    companyName: 'Domingo and Partners Accounting',
    companySize: null,
    message:
      'We lease a new office from next month and need it furnished: reception, 14 workstations and a meeting room.',
    budgetRange: '5000-19999',
    timeline: 'within-30-days',
    customer_inquiry_category: 'office-setup',
    ai_inquiry_category: null,
    intent: null,
    summary: null,
    confidence: null,
    extracted: null,
    score: null,
    scoreReasons: [],
    priority: null,
    reviewReason: 'invalid-ai-output',
    age: 4 * HOUR,
    slack: true,
  },
  {
    submissionId: sampleId.L09,
    contact: '0009',
    firstName: 'Carlo',
    lastName: 'Mendoza',
    email: 'carlo.mendoza@example.com',
    phone: '555-0109',
    companyName: 'Greenline Realty',
    companySize: '11-50',
    message:
      'Please quote 40 stacking chairs and 10 folding tables. We want to order this week and need them within 30 days for a sales event.',
    budgetRange: '1000-4999',
    timeline: 'within-30-days',
    customer_inquiry_category: 'bulk-order',
    ai_inquiry_category: 'bulk-order',
    intent: 'ready-to-buy',
    summary: 'Wants 40 stacking chairs and 10 folding tables within 30 days for a sales event.',
    confidence: 0.9,
    extracted: { products: ['stacking chairs', 'folding tables'], quantity: 50, deadline: 'within 30 days' },
    score: 77,
    scoreReasons: [
      'Budget: $1,000 to $4,999 (+12)',
      'Intent: Ready to buy (+25)',
      'Timeline: Within 30 days (+20)',
      'Category: Bulk order (+15)',
      'Company size: 11 to 50 (+5)',
    ],
    priority: 'high',
    status: 'failed',
    failedStep: 'slack-notification',
    age: 6 * HOUR,
    draft: true,
  },
  {
    submissionId: sampleId.L10,
    contact: '0010',
    firstName: 'Nina',
    lastName: 'Castillo',
    email: 'nina.castillo@example.com',
    phone: '555-0110',
    companyName: 'Castillo Legal Office',
    companySize: '1-10',
    message:
      'We go through a lot of paper, folders and toner. We are thinking about a large order every quarter in place of buying as we go, starting in two or three months. What would that look like?',
    budgetRange: '5000-19999',
    timeline: '1-3-months',
    customer_inquiry_category: 'bulk-order',
    ai_inquiry_category: 'recurring-supply',
    intent: 'evaluating',
    summary: 'Considering a quarterly supply order of paper, folders and toner.',
    confidence: 0.86,
    extracted: { products: ['paper', 'folders', 'toner'], quantity: null, deadline: null },
    score: 66,
    scoreReasons: [
      'Budget: $5,000 to $19,999 (+22)',
      'Intent: Evaluating (+15)',
      'Timeline: 1 to 3 months (+12)',
      'Category: Recurring supply (+15)',
      'Company size: 1 to 10 people (+2)',
    ],
    priority: 'medium',
    status: 'failed',
    failedStep: 'reply-draft',
    age: 8 * DAY,
    slack: true,
  },
  {
    submissionId: sampleId.L11,
    contact: '0003',
    firstName: 'Paolo',
    lastName: 'Reyes',
    email: 'paolo.reyes@example.com',
    phone: '555-0103',
    companyName: 'Harbor Point Dental Group',
    companySize: '11-50',
    message:
      'Separate from the monthly supplies: we are ready to order 30 waiting room chairs and 6 side tables for a fourth clinic. We need them within 30 days.',
    budgetRange: '5000-19999',
    timeline: 'within-30-days',
    customer_inquiry_category: 'bulk-order',
    ai_inquiry_category: 'bulk-order',
    intent: 'ready-to-buy',
    summary: 'Ready to order 30 waiting room chairs and 6 side tables for a new clinic.',
    confidence: 0.93,
    extracted: { products: ['waiting room chairs', 'side tables'], quantity: 36, deadline: 'within 30 days' },
    score: 87,
    scoreReasons: [
      'Budget: $5,000 to $19,999 (+22)',
      'Intent: Ready to buy (+25)',
      'Timeline: Within 30 days (+20)',
      'Category: Bulk order (+15)',
      'Company size: 11 to 50 (+5)',
    ],
    priority: 'high',
    status: 'synced',
    age: 3 * MINUTE,
  },
  {
    submissionId: sampleId.L12,
    contact: '0012',
    firstName: 'Victor',
    lastName: 'Abad',
    email: 'victor.abad@example.com',
    phone: '555-0112',
    companyName: 'Abad Growth Marketing',
    companySize: null,
    message:
      'Hello, we help supply companies get more orders through search ads. Would you have 15 minutes this week to see what we could do for your office furniture pages?',
    budgetRange: null,
    timeline: null,
    customer_inquiry_category: null,
    ai_inquiry_category: 'other',
    intent: 'not-a-buyer',
    summary: 'A sales pitch for search advertising.',
    confidence: 0.699,
    extracted: { products: [], quantity: null, deadline: null },
    score: 0,
    scoreReasons: [
      'Budget: not given (+0)',
      'Intent: Not a buyer (+0)',
      'Timeline: not given (+0)',
      'Category: Other (+0)',
      'Company size: not given (+0)',
    ],
    priority: 'low',
    reviewReason: 'low-confidence',
    age: 9 * DAY,
    slack: true,
  },
]

/** Times are offsets from `loadedAt`, so "last 7 days" stays meaningful. */
export function buildSampleLeads(loadedAt: number): Lead[] {
  return sampleLeads.map((sample, index) => {
    const { age, contact, slack, draft, status = 'completed', failedStep = null, ...rest } = sample
    const number = String(index + 1).padStart(2, '0')
    const submitted = loadedAt - age
    const finished = status === 'completed' || status === 'failed'
    const reviewReason = rest.reviewReason ?? null
    return {
      ...rest,
      source: 'website-form',
      emailNormalized: rest.email.toLowerCase(),
      needsReview: reviewReason !== null,
      reviewReason,
      hubspotContactId: `sample-contact-${contact}`,
      hubspotCompanyId: `sample-company-${contact}`,
      hubspotDealId: `sample-deal-L${number}`,
      // No link: there is no CRM record for a fictional lead.
      hubspotUrl: null,
      slackMessageId: slack ? `sample-slack-L${number}` : null,
      replyDraftId: draft ? `sample-draft-L${number}` : null,
      status,
      failedStep,
      submittedAt: new Date(submitted).toISOString(),
      processedAt: finished ? new Date(submitted + 40_000).toISOString() : null,
    }
  })
}
