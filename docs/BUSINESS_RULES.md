# Business rules

**Confirmed** rules are fixed product requirements. **Proposed** values are starting points: use them for building, and confirm or change them before Phase 8 testing. Field definitions are in [DATA_MODEL.md](DATA_MODEL.md).

## Lead fields (proposed)

| Field | Required | Validation |
|---|---|---|
| `firstName`, `lastName` | Yes | 1 to 80 characters after trimming |
| `email` | Yes | Valid format, up to 254 characters, lowercased for comparison |
| `companyName` | Yes | 1 to 120 characters |
| `message` | Yes | 20 to 2,000 characters |
| `phone` | No | 7 to 20 characters: digits, spaces and `+ - ( )` |
| `companySize` | No | One of `1-10`, `11-50`, `51-200`, `201+` |
| `budgetRange` | No | One of `under-1000`, `1000-4999`, `5000-19999`, `20000-plus` (USD) |
| `timeline` | No | One of `within-30-days`, `1-3-months`, `over-3-months`, `not-sure` |
| `customer_inquiry_category` | No | One of the six category values under [AI classification](#ai-classification) |

Confirmed: `customer_inquiry_category` is the customer's own choice. The AI never overwrites it, and it earns no points.

## Validation

- Confirmed: n8n validates every submission, whatever the form did.
- Confirmed in Phase 3: an invalid submission gets a 400 response listing the failing fields, and stops before any external call.
- Confirmed in Phase 3: unknown fields are ignored, not stored.
- A valid submission is saved in full before the customer is told that it arrived. If it cannot be saved, they are asked to try again.

## Duplicates

Confirmed: a duplicate creates no second CRM record and no repeated notification.

Two different situations need different treatment (proposed):

| Situation | How it is recognized | Result |
|---|---|---|
| The same submission arrives again (double click, network retry) | Same `submissionId` | Return the earlier outcome. No new record, message or draft. |
| The same inquiry is submitted again | Same email and same normalized message within 24 hours | Treated as above |
| A known contact sends a new inquiry | Same email, different message | Update the contact and process the inquiry as new |

Details settled in Phase 3:

- **Normalized** means that capitals, repeated spaces and line breaks, and character width are ignored.
- The earliest saved record is the original, even when copies arrive at the same moment.
- A duplicate is still saved, marked `duplicate` and linked to its original. If the customer corrected a phone number, the correction is kept, and HubSpot gets the newest details (decision D9).
- If the original had **failed**, or is still being retried after a failure, a repeat gives it three new attempts. A failure is never repeated back to the customer as if it were the result (decision D10).

## HubSpot records (confirmed)

- One contact per email address, and **one deal per inquiry**, linked to the contact (decision D6). A second inquiry never overwrites the first.
- Every inquiry becomes a deal, including support questions and spam. The AI category tells them apart, but it can be wrong, so it never decides whether a lead is saved.
- New details replace old ones on the contact. A blank answer erases nothing.
- RevFlow sets the deal's name, pipeline and stage only when it creates the deal. After that they belong to the sales team.
- Companies are not created in v1. The company name is stored on the contact.

## AI classification

Confirmed: the output is structured and contains a category (`ai_inquiry_category`), intent, summary, confidence and relevant extracted information.

Proposed categories:

| Category | Meaning |
|---|---|
| `bulk-order` | A quantity purchase of supplies or equipment |
| `office-setup` | Furnishing or equipping a space |
| `recurring-supply` | An ongoing supply arrangement |
| `product-question` | A question before buying |
| `support` | A problem with an existing order |
| `other` | Spam, job applications, sales pitches, or unclear |

Proposed intents: `ready-to-buy`, `evaluating`, `researching`, `not-a-buyer`.

## Manual review

Confirmed: low-confidence classifications are flagged for manual review.

- Confirmed in Phase 5: confidence below **0.70** (`low-confidence`). The classification is kept.
- Confirmed in Phase 5: review is also required if the model's output is blank, breaks the [contract](DATA_MODEL.md#ai-output-contract) or uses an unknown category (`invalid-ai-output`), and if the AI cannot be reached (`ai-unavailable`). The lead then has no classification.
- Confirmed in Phase 5: an outage is tried 3 times, about 5 minutes apart. A rejected key or an empty balance is not retried.
- A resend is classified again only if its message changed. Otherwise the classification stays, and a correction that a person made in HubSpot is not overwritten.
- A lead in review is still saved. It is never discarded.

A model's confidence is its own estimate, not a measured probability. In Phase 8 the unclear leads got 0.35 to 0.62 and the clear ones 0.82 or more, so 0.70 stays. No answer was wrong, so whether low values match wrong answers is still unknown.

## Scoring

Confirmed: the score comes from deterministic rules and is never generated by an LLM. The AI's category and intent may be inputs to those rules, so an incorrect classification can still affect a score. This is why uncertain ones go to review.

Confirmed in Phase 6, 100 points maximum:

| Factor | Points |
|---|---|
| Budget | `20000-plus` 30, `5000-19999` 22, `1000-4999` 12, `under-1000` 4, not given 0 |
| Intent | `ready-to-buy` 25, `evaluating` 15, `researching` 5, `not-a-buyer` 0 |
| Timeline | `within-30-days` 20, `1-3-months` 12, `over-3-months` 4, `not-sure` or not given 0 |
| Category (`ai_inquiry_category` only) | `office-setup`, `bulk-order` or `recurring-supply` 15, `product-question` 5, others 0 |
| Company size | `201+` 10, `51-200` 8, `11-50` 5, `1-10` 2, not given 0 |

## Priority (confirmed)

| Priority | Score |
|---|---|
| High | 70 to 100 |
| Medium | 40 to 69 |
| Low | 0 to 39 |

Priority and review status are separate: a high-scoring lead can also need review.

- A lead without a usable AI answer gets no score and no priority (decision D8). A partial score would look like a real low one.
- A resend that changes the budget, timeline or company size changes the score.
- Changing the category or intent by hand in HubSpot does not change the score.
- A priority that a person changes in HubSpot stays, until the score itself changes.

## Dashboard definitions (confirmed)

- **Qualified:** priority is high or medium, `needsReview` is false, and `ai_inquiry_category` is not `support` or `other`. This is the same condition as for creating a reply draft.
- **New:** submitted within the last 7 days. It says nothing about a sales stage in the CRM.
- **Read-only:** the dashboard changes nothing in v1. Editing records and making review decisions happen in HubSpot.

## Slack notifications (confirmed)

- Notify for high and medium priority, and for every lead needing review. Low priority leads appear only in HubSpot and the dashboard.
- At most one message per submission, sent after the HubSpot write succeeds. A correction causes no second message. If Slack does not confirm a message, it is not repeated, and the lead is marked `failed` for a person to check.
- Include company, the AI's category, priority, score, review status and a HubSpot link. Leave out the email address, phone number and full message.

## Reply drafts (confirmed)

- A draft is a note on the HubSpot deal. A person reads it, changes it and sends it from their own mailbox. RevFlow sends no customer email.
- One draft per submission, for high and medium priority leads that do not need review.
- None for leads whose `ai_inquiry_category` is `support` or `other`.
- The text is a fixed template per category, not written by the AI. It states no price, discount, stock level or delivery date, because the system has no source for them.
- Slack and the draft do not wait for each other: one can fail while the other succeeds.
