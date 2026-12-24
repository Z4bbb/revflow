# Frontend implementation plan

How to build Phase 2 from the specifications: [website](WEBSITE_UX_SPEC.md), [dashboard](DASHBOARD_UX_SPEC.md), [design system](DESIGN_SYSTEM.md) and [architecture](FRONTEND_ARCHITECTURE.md). The owner approved Phase 2 on 2026-12-23.

## Goal

A visitor can read the Northstar page and complete the quote form. A sales representative can find, understand and prioritize sample leads in the dashboard. Everything runs without n8n, and is labeled as sample data.

## Decisions

### Decided by the owner on 2026-12-23

| ID | Decision |
|---|---|
| **D1** | The form has an optional customer category, `customer_inquiry_category`, separate from the AI's `ai_inquiry_category`. The AI never overwrites it, and it earns no points. |
| **D2** | A lead is qualified when priority is high or medium, it needs no review, and its AI category is not `support` or `other`. |
| **D3** | New means submitted within the last 7 days. The label is "New leads (last 7 days)", and it does not imply a CRM sales stage. |
| **D4** | The dashboard is read-only in v1. Editing records and making review decisions happen in HubSpot. |

### Needed later

| ID | Question | Decide in | Recommendation |
|---|---|---|---|
| **D6** | Which HubSpot record holds an inquiry? | Phase 4 | One deal per inquiry, linked to the contact. Properties on the contact would be overwritten by that customer's next inquiry. The number of custom properties needed must be checked against the account's limit. |
| **D7** | How is the dashboard protected? | Before it shows CRM data | Already open in [ARCHITECTURE.md](ARCHITECTURE.md#open-decisions). n8n's own user login on the webhook is worth testing first. |
| **D8** | Is a lead scored when the AI output is unusable? | Phase 6 | No: leave score and priority empty. A partial score would look like a real low priority. BUSINESS_RULES.md does not cover this case. |

D8 affects the sample data, which uses the recommendation. The screens handle both answers.

### Settled in Phase 3

| ID | Decision |
|---|---|
| **D5** | Automation runs are read from the n8n Data Table `lead_submissions`. Slack and Gmail IDs will be saved there right after each step, before HubSpot is updated. |
| **D9** | A resend with a corrected detail is a duplicate, but it is saved in full. Phase 4 uses the newest details for the contact. |
| **D10** | The full request is saved before the customer is told that it arrived. Unfinished records are retried up to 3 times and then marked `failed`. The same request sent again gives a failed one new attempts. Details: [workflows/README.md](../workflows/README.md#how-intake-works). |

### Settled during planning

Routine choices, listed so that they can be challenged:

- `companySize` and `timeline` stay in the form, although the Phase 1 brief did not list them. They carry 30 of 100 scoring points.
- Full name is two fields, and order value is a range, both to match the data model.
- Priority is shown by weight, and red is reserved for failures.
- One app with a lazily loaded dashboard, instead of two apps.
- No component, chart, table, state or data-fetching library.
- Phase numbers after 0 moved up by one, because planning became its own phase.

## Dependencies

| Item | Status |
|---|---|
| Node.js | Installed (24.21.0), new enough for current Vite and React Router |
| npm packages | Installed. Listed in [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) |
| TypeScript and linter compatibility | Settled: TypeScript 6.0 with Oxlint |
| Licensed photos | Seven, added in the redesign before Phase 3. See [IMAGE_ATTRIBUTIONS.md](IMAGE_ATTRIBUTIONS.md) |
| Northstar logo SVG | Drawn |
| n8n, HubSpot and other accounts | Not needed in Phase 2 |

## Build order

Each step ends in something that can be checked, and each is a sensible commit for the owner to make.

| Step | Work | Check |
|---|---|---|
| **0** | Recheck the Phase 1 documents and update CLAUDE.md | CLAUDE.md permits Phase 2; no known documentation error is open |
| **1** | Create the Vite project in `frontend/`. Strict TypeScript, Tailwind, lint, Vitest, routes with placeholder pages. | Type check, lint, test and build all pass; every route opens |
| **2** | Design tokens, fonts, logo, the shared button, the form feature's field and the dashboard's badges | These parts match the design system in all states |
| **3** | Lead form schema and its tests | Every limit in BUSINESS_RULES.md is tested on both sides |
| **4** | Quote form, with the simulated intake: success, 400, server error and timeout | Form criteria F1 to F12 |
| **5** | The public page around the form | Website criteria W1 to W7 |
| **6** | Lead and run schemas, sample data, and pure functions with tests: metrics, filters, sorting, labels, history steps, formatting | Tests pass; all sample data parses; every score matches its reasons |
| **7** | Dashboard frame and data loading, with loading and error states | One source failing leaves the other working |
| **8** | Leads list: table, search, filters, sorting, paging, small-screen list | Dashboard criteria D-1 to D-7 |
| **9** | Lead details | D-8 to D-11 and D-16 |
| **10** | Automation activity, then Overview | D-12 to D-15 and D-17 |
| **11** | Accessibility and responsive pass, photos, `frontend/README.md` | Shared criteria A1 to A10, and W7 again with photos in place |
| **12** | Independent review by `qa-reviewer`, then fixes | No open Critical or High finding |

The form comes before the page because it carries the most risk. The Overview comes last because it only summarizes the other screens.

If time runs short, cut in this order: photos, column sorting by company, the search box's typing delay. Do not cut error states or keyboard access.

## Acceptance criteria

### Public website

| ID | Criterion |
|---|---|
| W1 | All seven sections appear in order, with one `h1` and an `h2` for every later section |
| W2 | "Get a quote" in the header and "Send us your list" in the hero bring the form heading into view, not covered by the header, and moves focus to it |
| W3 | At 375 x 667, the hero heading and button are visible without scrolling |
| W4 | The mobile menu opens and closes by touch and keyboard, and Escape returns focus to its button |
| W5 | No page element looks clickable without being so, and there is no cart, account, price or product page |
| W6 | The footer states that the business is fictional |
| W7 | With images blocked, the page is still readable and complete |

### Quote form

| ID | Criterion |
|---|---|
| F1 | Valid required fields alone produce the success panel |
| F2 | An empty submit shows one message for each of the five required fields, focuses the first, and sends nothing |
| F3 | A 19-character message is rejected and a 20-character one accepted; 2,000 accepted and 2,001 rejected |
| F4 | A message of only spaces counts as empty |
| F5 | Correcting a field clears its error without another submit |
| F6 | Double-clicking the button makes one call |
| F7 | After a simulated server error, every entered value is still there, and an unchanged retry sends the same `submissionId` |
| F8 | After a server error and an edit, the retry sends a different `submissionId` |
| F9 | A simulated 400 puts the server's message on the matching field |
| F10 | "Send another request" gives an empty form with a new `submissionId` |
| F11 | Blank optional fields are sent as `null`, and a chosen type of inquiry is sent as `customer_inquiry_category` |
| F12 | In sample mode, the notice and success panel both say that nothing was sent |

### Dashboard

| ID | Criterion |
|---|---|
| D-1 | The sample data notice is visible on every dashboard page |
| D-2 | Search finds a lead by part of its company, name or email, in any letter case |
| D-3 | Combined filters return only leads matching all of them, and the count is right |
| D-4 | Reloading, or opening a lead and pressing Back, keeps filters, sort and page (page is checked with `?mock=many`) |
| D-5 | Unscored leads come last when sorting by score, in both directions |
| D-6 | A filter with no matches offers to clear the filters; no data at all shows a different message |
| D-7 | A URL with an unknown filter value still opens the list |
| D-8 | Every value under AI analysis is tagged as an estimate, and every value under Lead assessment as fixed rules |
| D-9 | The listed scoring points add up to the displayed score for every sample lead |
| D-10 | A lead whose Slack step failed shows HubSpot as done, Slack as failed, and no invented times |
| D-11 | An unknown lead ID shows "Lead not found" |
| D-12 | A run that never reached HubSpot appears in Automation activity and not in Leads |
| D-13 | Each Overview number equals the row count of the list it links to |
| D-14 | If leads fail to load, activity still appears, and the reverse; no failed load is shown as zero |
| D-15 | No text says or implies that an email was sent |
| D-16 | A lead whose customer category differs from the AI's shows each under its own source, unchanged |
| D-17 | No dashboard screen has a control that edits a lead |

### Both

| ID | Criterion |
|---|---|
| A1 | **Mobile (360 and 390 px):** no horizontal page scrolling; public touch targets are at least 44 px; form inputs do not cause zoom |
| A2 | **Tablet (768 px):** the leads table shows its reduced columns without scrolling sideways |
| A3 | **Desktop (1280 and 1440 px):** all lead columns are visible |
| A4 | **Keyboard:** every action works without a mouse, focus is always visible, and the order is logical |
| A5 | **Semantics:** landmarks, heading order, real tables with header cells, lists, buttons and links used for their purpose |
| A6 | **Contrast:** text at least 4.5:1, controls and graphics at least 3:1 |
| A7 | **Zoom:** usable at 200% browser zoom and at 400% on a 1280 px window |
| A8 | **Screen reader:** form errors, submission result, and filter counts are announced (checked with Narrator or NVDA) |
| A9 | **States:** every data view has been seen in its loading, empty, error and failed-refresh state, using the [mock modes](FRONTEND_ARCHITECTURE.md#simulating-outcomes) |
| A10 | An automated accessibility check in browser tools reports no serious problem on any page |

A10 is a minimum. Automated checks find only some problems, which is why A4 and A8 are done by hand.

## Tests

| Kind | Covers | How |
|---|---|---|
| Unit | Form schema limits, metrics, filters, sorting, history steps, sample data against the schemas | Vitest |
| Manual, normal | F1, F10, D-2, D-3, and all pages at each width | Checklist |
| Manual, invalid | F2 to F5, F9, D-7, D-11 | Checklist |
| Manual, failure | F7, F8, D-14 | Simulated failures |

There is no duplicate test against a real workflow in Phase 2, because no workflow exists. F6 to F8 cover the browser's part. The real duplicate case belongs to Phase 3.

Record what was run and what was not. Do not mark a manual check as passed unless someone did it.

### Results, 2026-12-23

Type check, lint, 111 unit tests and the production build pass. The criteria were checked with temporary scripts driving Chrome on Windows. The scripts are not part of the project, because end-to-end tests are out of scope.

| Criteria | Result |
|---|---|
| F1 to F12 | Passed. F6, F8 and F11 were checked with intercepted requests, not a real n8n |
| W1 to W7 | Passed. W7 holds because the page loads no image files |
| D-1 to D-17 | Passed |
| A1 to A3 | Passed at 320, 360, 390, 768, 1024, 1280 and 1440 px, in desktop Chrome only |
| A4 | Passed by script: Tab order, visible focus, the whole form, sorting and opening a lead. **Nobody has gone through it by hand yet** |
| A5, A7, A9 | Passed. Also checked with the browser font size doubled |
| A6, A10 | axe found no problem on any page at 390, 768 and 1440 px. It measures text contrast only; the 3:1 ratio for controls and graphics was not measured on the built pages |
| A8 | **Not tested.** Live regions and focus are in place, but nobody has listened with Narrator or NVDA |

Not tested: Firefox, Safari, a physical phone, or any real service.

### Results after the redesign, 2026-12-23

The form, website, dashboard and accessibility scripts were run again on the redesigned pages, and all passed. Additional checks:

| Check | Result |
|---|---|
| Focused fields and their labels stay clear of the sticky header, at 390, 768, 1280 x 600 and 1440 px | Passed after a fix |
| The connected build in Chrome, sending to a real local n8n: success, repeat, storage failure, retry | Passed |
| W7 (page complete with images blocked) | Passed: alt text and the full product lists remain |
| A8 (screen reader) | **Still not tested** |


## Risks

| Risk | Effect | Response |
|---|---|---|
| Phase 4 stores fewer fields than the details page needs | Empty sections with real data | The data requirements table in DASHBOARD_UX_SPEC.md is an input to the Phase 4 property design |
| The frontend repeats two business rules (qualified, and when Slack or Gmail is not needed) | They drift from n8n | Keep them in one file that names its source section in BUSINESS_RULES.md; move them to n8n's response if they change often |
| An accepted lead fails before HubSpot and cannot be recovered | A lost customer inquiry | Settled: saved first, retried, visible as `failed` |
| Loading every lead at once | Slow with many leads | Acceptable at portfolio scale; the architecture document says when to change it |
| Someone mistakes sample data for working integrations | Damages credibility | Labels on every sample screen, and in the README and demo |
| The dashboard is opened to others before access control exists | Exposes customer data | Sample data only until D7 is settled |
| Scope grows (charts, editing, retry buttons, dark mode) | Phase 2 does not finish | See Not now |
| New major versions of tools | Setup problems | Install the versions listed, commit the lock file, and check compatibility first |

## Not now

Editing leads, retrying runs, assigning owners, exports, date-range pickers, saved views, live updates, dark mode, translations, analytics, user accounts, product pages, end-to-end browser tests, deployment, and the 30-lead evaluation dataset.
