# Dashboard UX specification

RevFlow's internal screens for Northstar's sales staff. Visual rules are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Field definitions are in [DATA_MODEL.md](DATA_MODEL.md).

**Decided by the owner:** four screens (Overview, Leads, Lead details, Automation activity), and Leads as the main working area.
**Approved with Phase 1:** everything else here. D1 to D4 were decided by the owner and are recorded in [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md#decisions).

## What the dashboard is

A place to see which leads to work on, why they were ranked that way, and whether the automation did its job.

It is **not** a CRM. It is read-only in v1 (D4): sales staff edit contacts, manage deals and clear review flags in HubSpot, and each lead links there. The screens must never suggest that RevFlow stores, sends or edits something it does not.

**A "lead" is one accepted submission**, identified by `submissionId`. It is not one person: a returning customer who sends a new inquiry appears as a second lead.

## Screens and navigation

| Screen | Route | Question it answers |
|---|---|---|
| Overview | `/dashboard` | What came in, and does anything need attention? |
| Leads | `/dashboard/leads` | Which lead do I work on next? |
| Lead details | `/dashboard/leads/:submissionId` | What does this customer want, and why this score? |
| Automation activity | `/dashboard/activity` | Did processing work, and where did it stop? |

**Frame**

- From 1024 px: a 220 px `deep` sidebar with the wordmark and three links (Overview, Leads, Automation activity). Lead details is reached from a list, and keeps "Leads" highlighted.
- Below 1024 px: a top bar with the wordmark and the same three links in a row. Three links fit at 360 px with the last shortened to "Activity", so no hidden menu is needed.
- Every page has a header with its title, "Updated 10:42", and a "Refresh" button.
- The active link has `aria-current="page"`.
- A bar across the top while sample data is used: "Sample data. These people, companies and results are fictional."
- With real data, "Sign out" stands below the links, and beside the wordmark on small screens. There is no user menu, notifications or settings: nothing supports them.

**Signing in**

- With real data, every dashboard address first shows a sign-in form. After signing in, the page that was asked for opens. Sample data needs no login.
- A wrong login and an unreachable n8n have different messages. After a wrong one the username stays, the password is emptied and has focus.
- The login is kept in memory, so reloading the page signs out. The form says so.
- If n8n stops accepting the login, the form returns with "Your login is no longer accepted."

**Moving between pages**

- No page animation. On navigation, focus moves to the page heading, the document title changes, and scroll returns to the top.
- The browser's Back button restores filters and page, because they are in the URL. "Back to leads" on a detail page does the same.
- An unknown route shows "Page not found" with a link to the Overview.

The dashboard does not link to the public site. The public footer links to the dashboard only while it shows sample data.

## Display labels

| Field | Value to label |
|---|---|
| `ai_inquiry_category`, `customer_inquiry_category` | `bulk-order` Bulk order; `office-setup` Office setup; `recurring-supply` Recurring supply; `product-question` Product question; `support` Support; `other` Other |
| `intent` | `ready-to-buy` Ready to buy; `evaluating` Evaluating; `researching` Researching; `not-a-buyer` Not a buyer |
| `priority` | High; Medium; Low; null shows "Not scored" |
| `status` | `completed` Processed; `failed` Failed; `received`, `validated`, `classified`, `scored`, `synced` Processing |
| `reviewReason` | `low-confidence` "The AI was not confident in this classification"; `invalid-ai-output` "The AI did not return a usable classification"; `ai-unavailable` "The AI could not be reached" |
| `failedStep` | `duplicate-check` Duplicate check; `scoring` Scoring; `crm-sync` HubSpot update; `slack-notification` Slack notification; `reply-draft` Reply draft |

`reviewReason` and `failedStep` accept only the listed values, so an unknown one is caught as a contract error, not shown without a label.

Labels for `budgetRange`, `timeline` and `companySize` match the [quote form](WEBSITE_UX_SPEC.md#fields-in-order). A missing value reads "Not given". Times are shown in Asia/Manila as "22 Dec 2026, 14:05", with the zone named once per page.

## A. Overview

**Purpose:** a short look that leads to work. Every number links to the leads behind it.

**Order on the page**

1. **Attention strip**, only when there is something to act on: "3 leads need review" and "2 automation runs failed", each with one line saying what to do and linking to the filtered list. These two blocks are the strongest thing on the page, because nothing else on it asks for an action. When both are zero, the strip is absent.
2. **Four metrics** in one row, sharing one bordered panel with dividers.
3. **Recent submissions** (8 columns) beside **Leads by priority** (4 columns).
4. **Recent automation activity**.

The brief did not list needs review as a metric. It is added as the attention strip because the sales manager's documented need is to see "which ones need a human decision".

### Metrics

| Metric | Business meaning | Calculation | Data | Shown as |
|---|---|---|---|---|
| Total leads | Everything accepted and saved in the CRM | Count of leads | `submissionId` | Number |
| New leads (D3) | Recent demand | `submittedAt` within the last 7 days, to the minute | `submittedAt` | Number, labeled "New leads (last 7 days)" |
| Qualified leads (D2) | Ready for sales follow-up | `priority` is high or medium, **and** `needsReview` is false, **and** `ai_inquiry_category` is not `support` or `other` | `priority`, `needsReview`, `ai_inquiry_category` | Number, with the visible caption "High or medium priority, no review needed. Excludes support and other." |
| High-priority leads | Best opportunities, including uncertain ones | `priority` is high | `priority`, `needsReview` | Number, with "1 needs review" beneath when it applies |

- The Qualified definition is visible text, not a tooltip, because the word means different things to different sales teams. It is the same condition that BUSINESS_RULES.md uses for creating a reply draft, so there is one rule to remember.
- No percentages, trends or comparisons with an earlier period. With little data they would mislead, and nobody has defined a target.
- Not possible with the current data model, and therefore not shown: conversion rate, revenue, response time, lead owner, and won or lost.

### Leads by priority

- **Question:** how much of the workload is worth acting on first?
- **Form:** four horizontal bars in fixed order (High, Medium, Low, Not scored), each with its label and count as text. One color, `blue`, with `control` grey for Not scored. Bars start at a shared baseline, so lengths compare directly, which a donut makes harder.
- "Not scored" appears only when it is above zero.
- Built with HTML and CSS. Each row links to the filtered list, and the visible text means that no tooltip or separate table is needed.
- This is the only chart in the product.

### Recent submissions

The five newest leads: company, AI category, priority, review badge, received time. Each links to its details. "View all leads" is beside the heading.

### Recent automation activity

The five newest runs: status, lead, failed step if any, time. "View all activity" is beside the heading.

### States

| State | Behavior |
|---|---|
| Loading | Panel outlines with static grey placeholders. "Loading" is announced once. |
| No leads yet | Metrics show 0. The submissions panel says "No leads yet. New inquiries appear here after they are processed." |
| Leads fail to load | Metrics, chart and submissions are replaced by one error panel with "Try again". Activity still works. |
| Runs fail to load | Only the activity panel and its part of the attention strip show the error. A missing count is never shown as zero. |

## B. Leads

**Purpose:** the working list.

### Columns

| Column | Content | Sortable | Hidden below |
|---|---|---|---|
| Company | `companyName` as a link to the details, with the person's name beneath | Yes, by company | Never |
| Category (AI) | `ai_inquiry_category` label, or "Not classified" | No | 1280 px |
| Priority | Priority badge | Yes | Never |
| Score | `score`, right-aligned, or a dash with the accessible text "Not scored" | Yes | Never |
| Review | "Needs review" badge, otherwise empty | No | Never |
| Order value | `budgetRange` label | No | 1280 px |
| Status | Processing status | No | 1024 px, except Failed, which then shows under the company |
| Received | `submittedAt` | Yes | Never |

Email, phone, intent, confidence and summary are on the details page. They do not help to choose a lead from a list, and leaving out contact details limits what is visible on a shared screen.

### Search and filters

One row above the table:

- **Search**, labeled "Search leads": company, first and last name, email. Case-insensitive, matches part of a word, updates after 250 ms without typing. Message text is not searched, and the help text says what is: "Company, name or email".
- **Priority:** All, High, Medium, Low, Not scored
- **Category (AI):** filters on `ai_inquiry_category`. All, the six categories, and "Not classified"
- **Status:** All, Processing, Processed, Failed
- **Show:** All leads, Needs review, Qualified, Last 7 days. These match the Overview, so that its links land on a filter the user can see and change.

All filters combine with AND. Filters, search, sort and page are kept in the URL, so a view can be bookmarked and survives a refresh. An unknown value in the URL is ignored.

Beside the count ("Showing 4 of 12 leads"), "Clear filters" appears when any filter is active. The count is announced politely after a change. Any change of filter or sort returns to page 1.

### Sorting

Default: newest first. Priority sorts high, medium, low, not scored. Unscored leads are always last when sorting by score, in both directions. Ties go to the newest. The header is a button, and the column has `aria-sort`.

Newest first is the default because it matches what people expect of an incoming list. Priority is one click away, and the Overview links straight to it.

### Pagination

25 rows per page, with Previous, Next and "Page 1 of 3". Hidden when there is one page. All leads are loaded at once, and paging happens in the browser. Chosen over infinite scroll, which makes it hard to return to a position and to reach the end by keyboard.

### States

| State | Behavior |
|---|---|
| Loading | Header row with eight placeholder rows. Filters are visible but disabled. |
| No leads at all | "No leads yet. New inquiries appear here after they are processed." |
| No match | "No leads match these filters." with "Clear filters" |
| Error | "Leads could not be loaded. Check that n8n is running, then try again." with "Try again" |
| Refresh fails with leads on screen | The list stays, with a notice above it: "Could not refresh. Showing leads from 10:42." |

### Small screens

Below 768 px (48 rem, so a larger browser font size switches earlier) each lead becomes a list item: company and priority on the first line, name and AI category on the second, then review and failed badges, score and received time. The whole item is one link. Sorting moves into a "Sort by" select. Filters collapse under a "Filters" button that shows how many are active; search stays visible.

The table and the list are two layouts of the same data. Only one is in the page at a time, so a screen reader does not read both.

## C. Lead details

**Purpose:** everything needed to act on one lead, with a clear line between what the customer said, what the AI estimated and what the rules calculated.

**Header:** company name (`h1`), person's name, priority badge, review badge, received time, and "Open in HubSpot" as the only filled button, because edits and decisions happen there.

"Open in HubSpot" uses `hubspotUrl`. When it is null, the page shows the text "HubSpot link not available" and no disabled button.

**Review notice**, when `needsReview` is true, directly under the header: the reason in words, then "Read the original inquiry and check the category and intent. Record your decision in HubSpot."

**Layout from 1024 px:** main column (8) with Original inquiry, AI analysis, and Lead assessment. Side column (4) with Contact and Automation history. Below 1024 px: Contact, Original inquiry, AI analysis, Lead assessment, Automation history.

### Contact

Name, email (`mailto:` link), company, phone (`tel:` link), company size. In sample data, email and phone are plain text, because the addresses reach nobody.

### Original inquiry (tag: Customer wrote)

- The full `message`, with line breaks kept, shown as text and never as HTML.
- Estimated order value and timeline, as submitted.
- "Type of inquiry": `customer_inquiry_category`, or "Not given". It appears here and never under AI analysis. When it differs from the AI's category, both are simply shown; no rule says which is right.

### AI analysis (tag: AI estimate)

- Summary
- Category (`ai_inquiry_category`) and intent
- Confidence as a whole percentage, with the text: "The model's own estimate, not a measured accuracy. Below 70% goes to manual review."
- Details found in the text (`extracted`): products, quantity, deadline. Empty ones are left out.
- With no usable output: "No usable AI result. Read the original inquiry to classify it."

Confidence is text, not a gauge or meter. A gauge would make a self-reported number look like a measurement. The display never rounds across the threshold: 0.699 shows as 69%, because values are rounded down.

### Lead assessment (tag: Fixed rules)

- Score "72 of 100" with the priority badge
- A list of the five `scoreReasons`, exactly as provided, followed by the total
- One line: "High is 70 and above, medium is 40 to 69. The AI's category and intent are inputs to this score, but the AI does not set it."
- When not scored: "Not scored, because there is no usable classification."

The screen never calculates a score. If it did, there would be two versions of the rules.

### Automation history

Seven steps in order. The brief's six, plus scoring, which is a separate step and the most important to show as "not AI".

RevFlow stores the final status, the failed step, two timestamps and the external IDs. **It does not store a time for each step**, so the page shows a time only for the first step and for the end of processing. It never invents the others.

| Step | Done when | Otherwise |
|---|---|---|
| Form received | Always. Shows `submittedAt` | |
| Validated and checked for duplicates | The lead exists | |
| AI classification | `ai_inquiry_category` is present | "No usable result, sent to review" |
| Score calculated | `score` is present | "Not scored" |
| Saved to HubSpot | `hubspotContactId` is present and `failedStep` is not `crm-sync` | Failed if it is the `failedStep`, with "The record may be incomplete"; otherwise "Not recorded" |
| Slack notification | `slackMessageId` is present: "Sent" | Failed if it is the `failedStep`; "Not needed" if the rules do not call for one; "Waiting" while processing; otherwise "Not recorded" |
| Reply draft | `replyDraftId` is present: "Draft added as a note in HubSpot. Review it and send it yourself." | Same logic as Slack |

"Not needed" needs a reason beside it. It follows from the documented rules: Slack is skipped for low priority leads without a review flag; a draft is skipped for low priority, for leads needing review, and when `ai_inquiry_category` is `support` or `other`.

If processing finished, the last line is "Processing finished" with `processedAt`. If a run record exists, its error message, attempts and execution ID appear under the failed step.

The draft text must never say or imply that an email was sent.

### States

| State | Behavior |
|---|---|
| Loading (opened directly) | Placeholder blocks |
| ID not found | "Lead not found. It may have failed before reaching HubSpot." with links to Leads and Automation activity |
| Error | Same as Leads |
| Runs unavailable | The history still shows, with "Error details could not be loaded." |

## D. Automation activity

**Purpose:** find runs that failed, and see where. It is a list, not a monitoring system: no charts, live updates, logs or retry buttons.

| Column | Content |
|---|---|
| Received | `submittedAt`, newest first |
| Lead | Company name linking to details, when a lead with that `submissionId` exists. Otherwise the first 8 characters of the ID, with "No complete HubSpot record" for a failed run, "Not in HubSpot yet" for one still processing, or "Lead details unavailable" if the leads could not be loaded. |
| Status | Processing, Processed or Failed |
| Failed step | Label, or empty |
| Details | `errorMessage`, and "3 attempts" when known |
| Execution | `executionId`, as text to look up in n8n, or a dash |

- **Filter:** All, Failed, Processing, Processed, kept in the URL. No search or column sorting.
- **Pagination:** same as Leads.
- **A failed run whose lead never reached HubSpot** is the most important row, because no other screen can show it. It carries the text: "No complete HubSpot record. Find the execution in n8n to recover it." It does not say that nothing was saved, because a contact may have been written before the failure.
- **Rejected submissions** are not listed. They get a 400 response and are not stored.
- **AI failures** are not failed runs. They go to manual review, and the lead shows it.
- **Empty:** "No automation runs yet." **No failures:** "No failed runs."
- **Error:** same pattern as Leads.
- **Small screens:** a list below 768 px, with status and time first, then lead, failed step and details.

Retrying is done in n8n. A retry button here would need a write endpoint and duplicate protection, and nothing in v1 calls for one.

## Data requirements

Which parts of each screen have a source today:

| Data | In the data model | Stored where | Risk |
|---|---|---|---|
| Contact, company, score, priority, `ai_inquiry_category`, status | Yes | HubSpot; see [HubSpot fields](DATA_MODEL.md#hubspot-fields) | Low |
| `message`, `customer_inquiry_category`, `budgetRange`, `timeline`, `intent`, `summary`, `confidence`, `extracted`, `scoreReasons`, `needsReview`, `reviewReason`, `failedStep` | Yes | **No location decided.** Must be included in the Phase 4 property design | The details page is incomplete without them |
| `submissionId`, `submittedAt`, `processedAt` | Yes | HubSpot for `submissionId`. **No location decided** for the two times | The default sort and New leads depend on `submittedAt` |
| Several leads for one contact | Implied by the duplicate rules | One HubSpot deal per inquiry (D6) | Low |
| Slack and reply draft IDs, final status | Yes | n8n run record first (D5), then HubSpot | n8n must update the record again after notifications |
| `hubspotUrl` | Added, proposed | Built by n8n | Low |
| Runs, including those that never reached HubSpot | Added, proposed | n8n Data Table, decided in Phase 3 | Without it, HubSpot failures are invisible |
| Time of each step | No | n8n execution history only, which is pruned | Not shown |
| Person assigned, sales stage, reply sent | No | HubSpot | Not shown |
