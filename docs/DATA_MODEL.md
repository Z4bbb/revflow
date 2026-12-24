# Data model

This is a **proposed** logical structure for a lead as it moves through the workflow. It is not a database schema: RevFlow has no database of its own, and HubSpot is the system of record. Until a lead reaches HubSpot, the n8n Data Table `lead_submissions` holds it.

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
| `reviewReason` | enum or null | Derived (rules) | `low-confidence`, `invalid-ai-output` or `ai-unavailable` |
| **External identifiers** | | | |
| `hubspotContactId` | string or null | External | |
| `hubspotCompanyId` | string or null | External | Only if companies are written in v1 |
| `hubspotDealId` | string or null | External | |
| `hubspotUrl` | string or null | Derived | Link to the CRM record, built by n8n. Used in the Slack message and the dashboard. |
| `slackMessageId` | string or null | External | Shows that a notification was already sent |
| `replyDraftId` | string or null | External | ID of the HubSpot note that holds the draft. Shows that one already exists. |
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

`rejected` (failed validation) and `failed` (stopped after retries) end the flow. `duplicate` also ends it: the record repeats an earlier one. n8n does not store `scored`: the score is calculated and saved in the same step as `synced`, so a record goes from `classified` straight to `synced`.

A lead can be `failed` and still be complete in HubSpot, when only the Slack message or the draft failed. `failedStep` tells them apart.

`rejected` and `duplicate` never reach the dashboard. Rejected submissions are not stored, and `09-dashboard-api.json` leaves duplicates out.

 Needing review is not a status: `needsReview` is separate, because a lead can be fully processed and still need a person.

## Stored submission

The Data Table `lead_submissions`, one row per accepted request. It holds every source field, `emailNormalized` and `submittedAt`, and these:

| Column | Meaning |
|---|---|
| `id` | Row number, given by n8n. The lowest number among copies is the original. |
| `status` | `received`, then `duplicate`, or `validated`, `classified`, `synced` and `completed`. `failed` after the last try. Records from before Phase 6 end at `synced`. |
| `attempts` | How many times the current step has claimed the record: 3 at most for the duplicate check, 3 for the AI, 8 for HubSpot, 8 for the notifications. Starts again at 0 for each step. |
| `executionId` | The n8n run that claimed it last |
| `lastAttemptAt` | When that was. It also keeps other runs away for 5 minutes. Cleared when a step succeeds. |
| `failedStep`, `errorMessage` | What went wrong last. Cleared on success. |
| `duplicateOf` | `id` of the original, for a duplicate |
| `ai_inquiry_category`, `intent`, `summary`, `confidence`, `extracted` | The AI's answer. `extracted` is stored as JSON text. All empty when the answer was unusable. |
| `reviewReason` | Why a person should look. Empty means that no review is needed, so `needsReview` is not stored. |
| `classifiedRowId` | `id` of the row whose message was classified: this one, or a resend that changed the message |
| `hubspotContactId`, `hubspotDealId` | Set when the record is `synced` |
| `score`, `priority`, `scoreReasons` | Set when the record is `synced`. `scoreReasons` is stored as JSON text, and is `[]` when the lead was not scored. |
| `slackMessageId` | Slack's message ID. `sending` means that Slack was asked and did not confirm. |
| `replyDraftId` | ID of the HubSpot note |
| `lastAlert` | What was last reported to Slack about this record: `waiting`, or `failed` with the time. Set only after Slack confirmed. |
| `processedAt` | Set when the record is `synced`, and emptied by a new classification |

It contains personal data. `11-data-cleanup.json` deletes a finished lead with its resends 90 days after the last request. Rows that failed or are unfinished stay until a person has dealt with them.

## HubSpot fields

HubSpot's free plan lists **10 custom properties in total**, so standard properties are used where they fit.

| HubSpot | From | Custom |
|---|---|---|
| Contact `email`, `firstname`, `lastname`, `phone`, `company` | `emailNormalized`, `firstName`, `lastName`, `phone`, `companyName` | |
| Deal `dealname` | `<company>: quote request, <date>` | |
| Deal `description` | `message` | |
| Deal `pipeline`, `dealstage` | `default`, `appointmentscheduled` (HubSpot's first stage) | |
| Deal `revflow_submission_id` | `submissionId`; HubSpot enforces that it is unique | Yes |
| Deal `revflow_customer_inquiry_category` | `customer_inquiry_category` | Yes |
| Deal `revflow_budget_range` | `budgetRange` | Yes |
| Deal `revflow_timeline` | `timeline` | Yes |
| Deal `revflow_company_size` | `companySize` | Yes |
| Deal `revflow_ai_inquiry_category` | `ai_inquiry_category` | Yes |
| Deal `revflow_ai_intent` | `intent` | Yes |
| Deal `revflow_review_reason` | `reviewReason`. Empty means that no review is needed; a person clears it after the review. | Yes |
| Deal `revflow_ai_notes` | `summary`, `confidence`, `extracted`, `score` and `scoreReasons`, as text for a person to read | Yes |
| Deal `revflow_score` | `score` | Yes |
| Deal `hs_priority` | `priority` | |
| Note on the deal and contact | The reply draft | |

The category, intent and review reason are sent once per classification, so that a correction made in HubSpot stays. Score, priority and notes are sent again when the score changes. **Do not write in the AI notes by hand:** RevFlow replaces that text.

All 10 custom properties are now used. Another one would need a paid plan, or one of these removed.

## Automation run (proposed)

The lead fields above cannot describe a run that failed before HubSpot was written, because no complete CRM record exists yet. The dashboard's Automation Activity page needs one record per accepted submission. It holds identifiers and status only, with no personal data.

| Field | Type | Notes |
|---|---|---|
| `submissionId` | UUID | Links the run to its lead, if one exists |
| `executionId` | string or null | n8n's own execution identifier |
| `status` | enum | Same values as the lead's processing status. `rejected` submissions are not recorded: they get a 400 response and stop. |
| `failedStep` | enum or null | `duplicate-check`, `scoring`, `crm-sync`, `slack-notification` or `reply-draft` |
| `errorMessage` | string or null | A short, safe message written by the workflow. Never a raw API response, which can contain personal data. |
| `attempts` | integer or null | Tries made at the step that failed; null when nothing failed. The stored `attempts` counts processing runs, so it is sent only when `failedStep` is set. |
| `submittedAt`, `processedAt` | datetime, datetime or null | Same meaning as on the lead |
| `slackMessageId`, `replyDraftId` | string or null | Kept on the row, so a rerun cannot notify or draft twice (decision D5). Used by n8n only, and not sent to the dashboard. |

`classification` is not a `failedStep` value: when the AI call fails or returns unusable output, the lead goes to manual review and processing continues.

A run is not stored separately. It is read from `lead_submissions`, leaving out the personal data (decision D5, settled in Phase 3).

## What the dashboard receives

Built by `09-dashboard-api.json` from two sources:

| Data | Source |
|---|---|
| The customer's answers | `lead_submissions`, the newest among the original and its resends |
| `ai_inquiry_category`, `intent`, `reviewReason`, `priority` | HubSpot, because a person may correct them there. The row is used until the lead has reached HubSpot. |
| `needsReview` | True when there is a `reviewReason` |
| Everything else | `lead_submissions` |

A lead whose deal was deleted in HubSpot is left out, and its run stays. `failedStep`, `errorMessage` and `attempts` are sent only for `failed`, not while a step is being tried again. Records that ended at `synced` before Phase 6 are sent as `completed`, because nothing more happens to them. `hubspotCompanyId` is always null, because companies are not created.

## Format of `scoreReasons`

One string per factor, always all five, including those worth 0, in the order of the scoring table: `"<Factor>: <value> (+<points>)"`. For example `"Budget: $5,000 to $19,999 (+22)"` or `"Timeline: not given (+0)"`. The points add up to `score`. When a lead is not scored, the array is empty. A lead with unusable AI output is not scored (decision D8). Screens show these strings and never recalculate them.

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

It has no score, priority or recipient, because the model decides none of those. An extra field makes the whole answer invalid. Limits: `summary` 300 characters, `products` 30 entries, each product and the `deadline` 100 characters.

## Where the data lives

| Data | Location |
|---|---|
| Contact, company, deal | HubSpot |
| `submissionId` and the customer's answers | HubSpot deal properties |
| Classification | `lead_submissions`, then HubSpot deal properties |
| Score and priority | `lead_submissions`, then HubSpot deal properties |
| Reply draft | HubSpot note on the deal |
| Accepted submissions and their processing state | n8n Data Table `lead_submissions` |
| Step-by-step processing detail | n8n execution history, which n8n prunes over time |

n8n keeps only failed executions, for 7 days, because each holds the submitted personal data. Phase 7 reviewed this and kept it: a week is enough to look into a failure. The alert workflows hold no personal data, and the dashboard workflow saves nothing.

A separate database would be justified only by a need HubSpot cannot meet, such as reports it does not support or lookups too slow for duplicate checks. Neither has been shown.
