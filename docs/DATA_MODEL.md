# Data model

This is a **proposed** logical structure for a lead as it moves through the workflow. It is not a database schema: RevFlow has no database of its own, and HubSpot is the system of record.

## Three kinds of data

- **Source:** what the customer submitted. Never overwritten by later steps.
- **Derived:** what RevFlow worked out. It can be recalculated.
- **External:** identifiers issued by other systems. They link records and prevent duplicates.

## Fields

| Field | Type | Kind | Notes |
|---|---|---|---|
| **Identity** | | | |
| `submissionId` | UUID | Source | Created by the form once per inquiry and reused on retry. Used for idempotency. |
| `source` | string | Source | `website-form` in v1 |
| **Contact** | | | |
| `firstName`, `lastName` | string | Source | |
| `email` | string | Source | |
| `emailNormalized` | string | Derived | Trimmed and lowercased. Used to match contacts. |
| `phone` | string or null | Source | |
| **Company** | | | |
| `companyName` | string | Source | |
| `companySize` | enum or null | Source | |
| **Inquiry** | | | |
| `message` | string | Source | |
| `budgetRange` | enum or null | Source | |
| `timeline` | enum or null | Source | |
| `customer_inquiry_category` | enum or null | Source | What the customer chose in the form. Never overwritten by the AI, and never scored. |
| **Classification** | | | |
| `ai_inquiry_category` | enum or null | Derived (AI) | What the AI decided from the message. All five classification fields are null when its output is unusable. |
| `intent` | enum or null | Derived (AI) | |
| `summary` | string or null | Derived (AI) | Up to 300 characters |
| `confidence` | number, 0 to 1, or null | Derived (AI) | The model's own estimate |
| `extracted` | object or null | Derived (AI) | `products` (string array), `quantity` (number or null), `deadline` (string or null) |
| **Decision** | | | |
| `score` | integer, 0 to 100, or null | Derived (rules) | Null when the lead is not scored |
| `scoreReasons` | string array | Derived (rules) | Points per factor, so that a score can be explained |
| `priority` | `high`, `medium`, `low`, or null | Derived (rules) | Null when the lead is not scored |
| `needsReview` | boolean | Derived (rules) | |
| `reviewReason` | enum or null | Derived (rules) | `low-confidence` or `invalid-ai-output` |
| **External identifiers** | | | |
| `hubspotContactId` | string or null | External | |
| `hubspotCompanyId` | string or null | External | Only if companies are written in v1 |
| `hubspotDealId` | string or null | External | |
| `hubspotUrl` | string or null | Derived | Link to the CRM record, built by n8n. Used in the Slack message and the dashboard. |
| `slackMessageId` | string or null | External | Shows that a notification was already sent |
| `gmailDraftId` | string or null | External | Shows that a draft already exists |
| **Processing** | | | |
| `status` | enum | Derived | See below |
| `failedStep` | enum or null | Derived | Values are listed under [Automation run](#automation-run-proposed) |
| **Timestamps** | | | ISO 8601, stored in UTC and shown in Asia/Manila |
| `submittedAt` | datetime | Derived | Set by n8n on receipt, because a browser clock cannot be trusted |
| `processedAt` | datetime or null | Derived | |

Allowed values are in [BUSINESS_RULES.md](BUSINESS_RULES.md), except `status`, `reviewReason` and `failedStep`, which are listed in this document.

**Two categories, two owners.** `customer_inquiry_category` and `ai_inquiry_category` use the same six values but are separate facts, and either can be null. They may disagree, and no step resolves that: screens show both with their source. The names were set by the owner and are the only exception to `camelCase`.

## Processing status

```
received → validated → classified → scored → synced → completed
```

`rejected` (failed validation) and `failed` (stopped after retries) end the flow. Needing review is not a status: `needsReview` is separate, because a lead can be fully processed and still need a person.

## Automation run (proposed)

The lead fields above cannot describe a run that failed before HubSpot was written, because no complete CRM record exists yet. The dashboard's Automation Activity page needs one record per accepted submission. It holds identifiers and status only, with no personal data.

| Field | Type | Notes |
|---|---|---|
| `submissionId` | UUID | Links the run to its lead, if one exists |
| `executionId` | string or null | n8n's own execution identifier |
| `status` | enum | Same values as the lead's processing status. `rejected` submissions are not recorded: they get a 400 response and stop. |
| `failedStep` | enum or null | `duplicate-check`, `scoring`, `crm-sync`, `slack-notification` or `gmail-draft` |
| `errorMessage` | string or null | A short, safe message written by the workflow. Never a raw API response, which can contain personal data. |
| `attempts` | integer or null | Tries made at the step that failed; null when nothing failed |
| `submittedAt`, `processedAt` | datetime, datetime or null | Same meaning as on the lead |
| `slackMessageId`, `gmailDraftId` | string or null | Saved right after each step and before HubSpot is updated, so a rerun cannot notify or draft twice (decision D5). Used by n8n only, and not sent to the dashboard. |

`classification` is not a `failedStep` value: when the AI call fails or returns unusable output, the lead goes to manual review and processing continues.

Where this is stored is decided in Phase 3. An n8n Data Table is the likely option, and could also hold submission keys.

## Format of `scoreReasons`

One string per factor, always all five, including those worth 0, in the order of the scoring table: `"<Factor>: <value> (+<points>)"`. For example `"Budget: $5,000 to $19,999 (+22)"` or `"Timeline: not given (+0)"`. The points add up to `score`. When a lead is not scored, the array is empty. Whether a lead with unusable AI output is scored is open (decision D8 in [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md#needed-later)). Screens show these strings and never recalculate them.

## AI output contract

The model must return only this object. n8n checks it before use, and anything that does not match goes to manual review.

```json
{
  "ai_inquiry_category": "office-setup",
  "intent": "evaluating",
  "summary": "Wants desks and chairs for a new 25-person office.",
  "confidence": 0.86,
  "extracted": { "products": ["desks", "chairs"], "quantity": 25, "deadline": null }
}
```

It has no score, priority or recipient, because the model decides none of those.

## Where the data lives

| Data | Location |
|---|---|
| Contact, company, deal | HubSpot |
| Classification, score, status, `submissionId` | HubSpot custom properties (proposed; to be designed in Phase 4) |
| Automation runs | n8n Data Table (proposed; decided in Phase 3) |
| Step-by-step processing detail | n8n execution history, which n8n prunes over time |

Execution history contains the submitted personal data, so retention settings should be reviewed in Phase 7.

A separate database would be justified only by a need HubSpot cannot meet, such as reports it does not support or lookups too slow for duplicate checks. Neither has been shown.
