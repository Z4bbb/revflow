import type {
  BudgetRange,
  CompanySize,
  FailedStep,
  InquiryCategory,
  Intent,
  Priority,
  ReviewReason,
  Timeline,
} from '../schemas/enums'

export const categoryLabels: Record<InquiryCategory, string> = {
  'bulk-order': 'Bulk order',
  'office-setup': 'Office setup',
  'recurring-supply': 'Recurring supply',
  'product-question': 'Product question',
  support: 'Support',
  other: 'Other',
}

/** The same values, worded for a customer. */
export const customerCategoryLabels: Record<InquiryCategory, string> = {
  'bulk-order': 'Bulk order',
  'office-setup': 'Setting up an office',
  'recurring-supply': 'Regular supply arrangement',
  'product-question': 'Question about a product',
  support: 'Help with an existing order',
  other: 'Something else',
}

export const intentLabels: Record<Intent, string> = {
  'ready-to-buy': 'Ready to buy',
  evaluating: 'Evaluating',
  researching: 'Researching',
  'not-a-buyer': 'Not a buyer',
}

export const priorityLabels: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

export const budgetLabels: Record<BudgetRange, string> = {
  'under-1000': 'Under $1,000',
  '1000-4999': '$1,000 to $4,999',
  '5000-19999': '$5,000 to $19,999',
  '20000-plus': '$20,000 or more',
}

export const timelineLabels: Record<Timeline, string> = {
  'within-30-days': 'Within 30 days',
  '1-3-months': '1 to 3 months',
  'over-3-months': 'More than 3 months',
  'not-sure': 'Not sure yet',
}

export const companySizeLabels: Record<CompanySize, string> = {
  '1-10': '1 to 10 people',
  '11-50': '11 to 50',
  '51-200': '51 to 200',
  '201+': '201 or more',
}

export const reviewReasonLabels: Record<ReviewReason, string> = {
  'low-confidence': 'The AI was not confident in this classification',
  'invalid-ai-output': 'The AI did not return a usable classification',
  'ai-unavailable': 'The AI could not be reached',
}

export const failedStepLabels: Record<FailedStep, string> = {
  'duplicate-check': 'Duplicate check',
  scoring: 'Scoring',
  'crm-sync': 'HubSpot update',
  'slack-notification': 'Slack notification',
  'gmail-draft': 'Gmail draft',
}
