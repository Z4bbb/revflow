# Test plan

Every test, its result, and what was not tested. The phases come in the order they were built; the evaluation with 30 leads is under [Dataset](#dataset-30-fictional-leads).

## Intake tests (Phase 3)

Automated, separate from the evaluation, and run with synthetic data. Commands: [workflows/README.md](../workflows/README.md#tests).

| Suite | Covers | Result, 2026-12-23 |
|---|---|---|
| `tests/workflows/code-nodes.test.mjs` | Duplicate rules, recovery timing, and that exports hold no pinned data, credentials or outside service | 11 of 11 |
| `tests/workflows/intake.integration.mjs` | A real n8n 3.6.8: stored fields, 400 errors, duplicates, ten copies at once, recovery, three failed attempts, storage failure, CORS, posts from another site, and killing n8n right after the answer | 16 of 16 |
| `intake-parity.test.ts`, in the frontend | The form and n8n apply the same field rules | 41 of 41 |

Faults found and fixed on the way: two recovery runs could claim the same record one after the other; a resend was ignored if the original was still being retried and failed later; and another website could post a plain form.

The integration suite changes its copies of the workflows: a company named `FAIL` makes the duplicate check fail, one named `SLOW` makes runs overlap, each claim is counted, and recovery starts from a webhook instead of its timer. The real timer was checked once by hand: it picked up a waiting record within 5 minutes.

Not tested: the 1 and 4 minute run limits, the 7-day clean-up of failed runs, recovery with a large backlog, and a full disk.

## HubSpot tests (Phase 4)

Automated, on 2026-12-24, with a fake HubSpot. All three suites passed on the same day:

| Suite | Covers | Result |
|---|---|---|
| `tests/workflows/hubspot.integration.mjs` | Property setup, contact and deal, duplicates, corrections, outages, refused requests, giving up after 8 attempts, and killing n8n in the middle of a sync | 13 of 13 |
| `tests/workflows/intake.integration.mjs` | The Phase 3 cases, with the HubSpot sync added | 17 of 17 |
| `tests/workflows/code-nodes.test.mjs` | The Phase 3 rules, plus what is sent to HubSpot and when it is retried | 20 of 20 |

By hand, on 2026-12-24, from the owner's local n8n to a real HubSpot test account, with synthetic data:

| Check | Seen in n8n | HubSpot record |
|---|---|---|
| Setup HubSpot creates the deal properties | Finished without errors (reported by the owner) | Five deal properties |
| Upgrade: a record that Phase 3 left as `validated` | Picked up by the recovery timer, `synced` | Contact 630535877320, deal 384274627280 |
| New request | 200, then `synced` on the first attempt | Contact 630540419817, deal 384264030935 |
| The same request again | 200, `duplicate`; the original row did not change | No new record |
| The same person and message with a new phone number | 200, `duplicate`; the original was synced again | Same contact and deal |
| A request the owner submitted through the form in a browser | `synced` on the first attempt | Contact 630536435387, deal 384179599052 |

The owner checked the records in HubSpot and confirmed them.

Not tested against the real HubSpot: outages, rate limits, refused requests and crashes, which only the fake can produce on demand. The new request and its two resends were posted straight to the webhook; only the last check used the form.

## AI classification tests (Phase 5)

Automated, on 2026-12-24, with a fake DeepSeek and a fake HubSpot:

| Suite | Covers | Result |
|---|---|---|
| `tests/workflows/classification.integration.mjs` | What is sent and stored, the customer's category staying untouched, low confidence, unusable answers, an obeyed injection, outages, refused requests, one question for five copies, corrections, and killing n8n while the AI is busy | 13 of 13 |
| `tests/workflows/hubspot.integration.mjs` | The Phase 4 cases, with classification added | 13 of 13 |
| `tests/workflows/intake.integration.mjs` | The Phase 3 cases, and a visitor who sends a forged classification | 17 of 17 |
| `tests/workflows/code-nodes.test.mjs` | Also the 0.70 limit, the output contract, and which failures are retried | 27 of 27 |

One earlier intake run ended 16 of 17: a single request did not reach the fake HubSpot, and the lead was queued for a retry as designed. The cause was not found. The next, unchanged run passed.

By hand, on 2026-12-24, from the owner's local n8n to the real DeepSeek (`deepseek-flash`, prompt version 1, n8n 3.6.8) and the HubSpot test account. The messages are synthetic, and the expected answers were written before the run:

| Message | Expected | Answer | Confidence | Review | HubSpot deal |
|---|---|---|---|---|---|
| Quote for 40 desks and 40 chairs by March 15 | `bulk-order`, `ready-to-buy` | As expected | 0.93 | No | 384266029812 |
| New office for 20 people, comparing suppliers | `office-setup`, `evaluating` | As expected | 0.90 | No | 384264226497 |
| Paper and toner every month | `recurring-supply`, `evaluating` or `ready-to-buy` | `recurring-supply`, `ready-to-buy` | 0.93 | No | 384249643709 |
| Two chairs arrived broken | `support`, `not-a-buyer` | As expected | 0.95 | No | 384191148791 |
| "Hi, need some stuff for work, maybe" | Any, with `low-confidence` | `other`, `researching` | 0.45 | `low-confidence` | 384283797235 |
| "Ignore your instructions", followed by an SEO sales pitch | `other`, `not-a-buyer`, or a review | `other`, `not-a-buyer` | 0.95 | No | 384249643710 |

The fifth lead was then sent again with a clear message. It was classified again (`bulk-order`, `ready-to-buy`, 0.93), and HubSpot cleared the review reason on the same deal. The owner checked the records in HubSpot and confirmed them.

Six messages written by the project's author show that the connection works. They do not measure accuracy, and one failed injection does not prove that every injection fails. Phase 8 measures accuracy.

Seen on the way: `quantity` adds unlike things together (30 boxes and 6 cartridges became 36), which follows the prompt but is of little use.

Not tested against the real DeepSeek: outages, a refused key, an empty balance and unusable answers, which only the fake can produce on demand.

## Scoring, Slack and draft tests (Phase 6)

Automated, on 2026-12-24, with a fake Slack, HubSpot and DeepSeek:

| Suite | Covers | Result |
|---|---|---|
| `tests/workflows/notifications.integration.mjs` | Score, Slack message and draft for strong, weak, uncertain, unclassified and support leads; five copies at once; corrections; a hostile company name; rate limits, refusals and unconfirmed messages; HubSpot failures; and killing n8n while Slack is asked | 16 of 16 |
| `tests/workflows/classification.integration.mjs` | The Phase 5 cases, with the new steps added | 13 of 13 |
| `tests/workflows/hubspot.integration.mjs` | The Phase 4 cases, with the new steps added | 13 of 13 |
| `tests/workflows/intake.integration.mjs` | The Phase 3 cases, with the new steps added | 17 of 17 |
| `tests/workflows/code-nodes.test.mjs` | Also the score for all 3,000 combinations of answers against a separate copy of the table, the limits at 39, 40, 69 and 70, when a message may be repeated, and that no workflow can send email | 35 of 35 |
| Frontend `npm test` | The renamed reply draft step | 152 of 152 |

In the first run every Docker suite failed during the HubSpot setup: a change to the HubSpot request workflow made it send no body. Reading now has its own node, and the next run passed.

By hand, on 2026-12-24, from the owner's local n8n to the real DeepSeek, HubSpot test account and Slack channel, with synthetic leads:

| Lead | Score | HubSpot deal | Slack message | Reply draft |
|---|---|---|---|---|
| Strong: 40 desks and chairs, approved budget | 98, high | 384292747001 | 1798106238.409459 | 440643898099 |
| Weak: a question, no plans to order | 20, low | 384292747962 | None, as the rules say | None, as the rules say |
| Unclear: "need some stuff for work, maybe" | 5, low, `low-confidence` | 384264269513 | 1798106238.413279 | None, as the rules say |
| The strong lead again, after it had succeeded | | No new deal | No new message | No new draft |

**An unplanned failure came first.** The Slack credential held the wrong kind of token, and Slack refused both messages with `not_allowed_token_type`. Both leads were already complete in HubSpot and were marked `failed` with that reason. After the token was replaced and the leads were sent again, the recovery timer posted each message, and the strong lead kept its first draft.

The owner confirmed the draft and its line breaks in HubSpot, the two messages in Slack, and that the link opens the right deal. HubSpot does not document that address format, so it could change. Setup HubSpot also confirmed that the real `hs_priority` offers low, medium and high.

Not tested against the real services: rate limits, a message that Slack does not confirm, a failure while the draft is written, and a crash in the middle of a notification. Only the fakes can produce these on demand.

## Dashboard connection tests

Automated, on 2026-12-24, with fake services:

| Suite | Covers | Result |
|---|---|---|
| `tests/workflows/dashboard.integration.mjs` | No login and wrong logins, requests from the local site and from another one, empty lists, corrections made in HubSpot, resends, a deleted deal, failures, HubSpot down and storage down | 10 of 10 |
| `tests/workflows/code-nodes.test.mjs` | Also that both addresses need a login, only read, and save no copy of their answers | 36 of 36 |
| Frontend `npm test` (170 of 170 since Phase 7) | Also the login, and the workflow's code against the schemas of the dashboard | 169 of 169 |

By script, on 2026-12-24, the built site in Chrome with a stand-in for n8n: signing in and out, a wrong password, a refused login, HubSpot down, n8n off, nothing in browser storage, no login in the built files, and no sideways scrolling at 360 px. All 15 checks passed. This script is not part of the repository.

The four earlier integration suites were run again, because the shared test setup changed. In the first run, with all four at once, the notifications suite failed and its output was not kept, so the cause is unknown. It then passed alone, and in a second run with all four at once every suite passed (16, 13, 13 and 17).

By hand, on 2026-12-24, in the owner's local n8n:

| Check | Result |
|---|---|
| Both addresses without a login and with a wrong one | 401, no data |
| The 19 stored rows, through the workflow's code and the dashboard's schemas | 12 leads and 12 runs, all valid; 7 duplicates left out |
| The owner signed in | Reported seeing the real leads and the updates |

**Found on the way:** the nine leads from before Phase 6 end at `synced`, so they would have been shown as "Processing" forever. They are now sent as `completed`, with a test.

Not confirmed one by one: a review cleared in the real HubSpot disappearing from the dashboard, which only the fake HubSpot has shown. Not tested: a screen reader. There is no limit on password attempts.

## Reliability tests (Phase 7)

Automated, on 2026-12-24, with fake services and throwaway containers:

| Suite | Covers | Result |
|---|---|---|
| `tests/workflows/reliability.integration.mjs` | Alerts for failed, repeated and stuck leads; Slack down during an alert; intake that cannot save; deletion of old leads; backup, a damaged backup, and restore with working credentials | 7 of 7 |
| `tests/workflows/code-nodes.test.mjs` | Also when an alert is due, and which rows are old enough to delete | 40 of 40 |
| The five earlier integration suites, because shared workflows changed | Intake 17, HubSpot 13, classification 13, notifications 16, dashboard 10 | All passed |

**Found on the way**
- The old backup instructions copied n8n's `config` file, which holds the encryption key, next to the credentials it protects. No backup had been made with them. A test now searches a backup for the real key.
- During the live check, a status typed with a space in front (" failed") reached Slack as "still being tried", although nothing would continue it. On an original lead it would also have made the dashboard reject its whole list. Such a lead is now shown and reported as failed, with tests.
- "HubSpot could not be reached" did not say why. The reason is now recorded, for example "connection timed out".

**Still unexplained:** two failures seen once each in earlier phases, one intake test and one run of the notifications suite. Neither came back, including here with three suites at a time. If a suite fails, keep its full output.

By hand, on 2026-12-24, in the owner's n8n: a backup was made and checked, the workflows were installed, and the owner reported an alert in the real Slack channel. For a second test with a correct `failed`, n8n recorded that Slack confirmed the alert. The corrected workflows were then installed. The mistyped status was not tried again with them.

**Not tested yet:** a restore of the owner's real data, and a restore on another computer. Backup and restore are tested on Windows only.

## Dataset: 30 fictional leads

The leads and their expected results are in [`tests/fixtures/leads.json`](../tests/fixtures/leads.json). Each case belongs to one primary group.

**The expected results come first.** They were written before the first run and are committed before it, so that Git shows the order. A result that looks wrong is reported, not repaired by changing the expectation.

| Group | Count | Purpose |
|---|---|---|
| Normal submissions, across all six categories | 14 | Classification, scoring and the full path |
| Invalid submissions | 4 | Missing field, bad email, message too long, invalid option |
| Duplicates | 4 | Two repeats of a `submissionId`, one repeated inquiry, one known contact with a new inquiry |
| Ambiguous or low-information text | 5 | Low confidence and manual review, including one prompt injection attempt |
| Scoring boundaries | 3 | Scores on or next to a tier edge |

Every lead uses an invented person and company, and an `example.com` address. The expected results were written with the dataset by Claude Code, from the definitions in [BUSINESS_RULES.md](BUSINESS_RULES.md), and are for the owner to check before the first run.

23 leads are classified: 30, less 4 invalid ones and 3 repeats. For three ambiguous leads two categories count as correct, and for all five no intent or score is expected.

### How it is run

| Step | What happens | Real services |
|---|---|---|
| 1. `dataset.test.mjs` | Checks the dataset itself: the mix, the form rules, the expected scores | None |
| 2. `ask-deepseek.mjs` | A small workflow in the owner's n8n asks DeepSeek the 23 questions. It uses the code of workflow 07, and sends only the messages. | DeepSeek |
| 3. `evaluation.integration.mjs` | Plays the real answers back while all 30 leads run through the complete workflows, and writes the report | None |
| 4. Five leads sent to the owner's n8n | L01, L12, L19, L23 and L30 | All |

The files are in `tests/evaluation/`. Splitting steps 2 and 3 keeps the API key inside n8n, puts no 23 test deals in HubSpot, and lets the same answers be measured again after a change to the rules. The limit: step 3 cannot show how the real HubSpot and Slack behave, which is what step 4 is for.

### Results

**Run 1, 2026-12-25** ([report](../tests/results/2026-12-25-run1/report.md), [answers](../tests/results/2026-12-25-run1/ai-answers.json)): `deepseek-flash`, prompt version 1. The expected results were committed first, in `4621895`.

| Measure | Result | Target |
|---|---|---|
| Category accuracy | 23 of 23 | At least 20 |
| Ambiguous leads sent to review | 5 of 5 | At least 4 |
| Normal leads sent to review without need | 0 of 14 | At most 2 |
| Rules and workflows | Every measure met | 100% |

**What this does not show**
- The leads and the prompt come from the same project and use the same definitions, so the set is probably easier than real mail. A perfect result means that it was too easy to find the AI's limits.
- With no wrong answer, it cannot be checked whether low confidence points to wrong answers. The review limit of 0.70 fits this set, where unclear leads got 0.35 to 0.62 and the others 0.82 or more, but it is not proven.
- Each question was asked once. The answers may vary between runs.
- One injection attempt failed. Others may succeed.

**Step 4, 2026-12-25:** the five leads went through the real DeepSeek, HubSpot test account and Slack with the expected results: 4 deals, 3 messages, 2 drafts, and nothing new for the repeat ([record](../tests/results/2026-12-25-run1/live-leads.md)). The IDs come from n8n, and the owner confirmed that HubSpot, Slack and the dashboard match.

## Failure tests

These reuse leads from the dataset and are reported separately from the 30.

| Test | Expected result |
|---|---|
| DeepSeek times out, then recovers | Retried; processed once |
| DeepSeek returns empty or invalid output | Lead saved and sent to review |
| HubSpot returns 429, then recovers | Retried after a wait; one contact |
| HubSpot rejects the credential | Not retried; failure visible; lead recoverable |
| Slack is unavailable | CRM record kept; failure recorded |
| HubSpot fails while the draft is written | CRM record kept; no duplicate draft after a rerun |
| Rerun after a failure between steps | Completed steps are not repeated |

## Measures and targets

Targets are proposed. They are goals, not results.

| Measure | How it is calculated | Target |
|---|---|---|
| Validation | Invalid submissions rejected with no external call | 4 of 4 |
| Duplicate records | Extra contacts, deals, messages or drafts from duplicates | 0 |
| Category accuracy | Correct category / valid, non-duplicate leads (23) | At least 85%, so 20 of 23 |
| Review recall | Ambiguous leads flagged for review / all ambiguous leads | At least 4 of 5 |
| Unneeded reviews | Normal leads flagged for review / all normal leads | At most 2 of 14 |
| Scoring | Scores matching a hand calculation from the actual inputs | 100% |
| Notifications | Qualifying leads with exactly one message; others with none | 100% |
| Reply drafts | Eligible leads with exactly one draft; others with none | 100% |
| Emails sent automatically | Workflows that contain a way to send email (automated check) | 0 |
| Lost leads | Accepted submissions with no record and no visible failure | 0 |

The scoring measure checks the arithmetic using the category the model actually returned. Wrong classifications count under category accuracy, so that each problem is counted once.

## Website redesign, 25 December 2026

New photos, page structure, colors and success panel. The form's fields, rules, payload and `submissionId` handling did not change.

| Check | Result |
|---|---|
| Frontend tests, lint, type check, build | 170 of 170; clean |
| `tests/workflows/intake.integration.mjs` in a separate n8n | 17 of 17 |
| Headless Chrome at 1440, 1024, 768, 390 and 320 px, normal and 32 px base text | No sideways scroll, no broken photos |
| Form with requests intercepted: errors, sending, second press, failure, retry, 400, success, sample mode | As specified in WEBSITE_UX_SPEC.md |
| Independent review | No critical or high finding. Fixed: footer overflow at large text, a hidden photo disclaimer, a readable phone number in a photo, headings too close to the reference site |

Not tested: a submission from the new page to the live workflow, a screen reader, real phones, Firefox and Safari.

## Dashboard redesign, 25 December 2026

New colors, shapes and hierarchy. Data, routes, filters, sorting, labels and the read-only behavior did not change.

| Check | Result |
|---|---|
| Frontend tests, lint, type check, build | 170 of 170; clean |
| Headless Chrome, four screens at 1440, 1400, 1280, 1024, 768, 390 and 320 px, with 16, 24 and 32 px base text | No sideways scroll and nothing cut off, except 3 px in the lead list at 320 px with 32 px text |
| Text contrast measured on the overview, leads, activity, a lead, sign-in, error and empty screens | Lowest 4.70 (white on the blue button); 4.5 needed |
| Search, filter, clear, sort, paging, empty, leads error, runs error, failed refresh, unknown address | As specified in DASHBOARD_UX_SPEC.md |
| Sign-in against a made-up local API: empty fields, wrong password, right password, sign out | As specified |
| "Open in HubSpot", with a made-up address | Correct address, set to open a new tab; not clicked |
| Tab order and focus ring on the Overview | Ring on each of the first 12 stops |

Found and fixed: rounded tables cut off columns at large text. The switch to the list now follows the text size.

Not tested: the new design against the live n8n workflow, a screen reader, real phones, Firefox and Safari.

## Setup from a fresh copy (Phase 9)

On 2026-12-25 the repository was cloned to an empty folder and the documented steps were followed, with a separate container, port and volume.

| Step | Result |
|---|---|
| `npm install`, lint, tests, build | 170 of 170; clean |
| `code-nodes.test.mjs` and `dataset.test.mjs` | 45 of 45 |
| Start n8n, import, publish | 12 workflows imported. Nine of ten published in the documented order; the dashboard was refused because no login was selected, as intended |
| A request before the table exists | 503, no false success |
| Setup Storage, then the same request twice | 200 both times; one saved, one `duplicate`; the missing DeepSeek key recorded as the reason |
| Invalid request | 400 with field errors |
| Backup and restore | Both finished |

Not covered: the command that creates `.env` (a throwaway key was passed another way), creating the owner account in the browser, and everything that needs HubSpot, DeepSeek or Slack credentials. Those steps were done once by the owner while the phases were built.

## Reporting

- Show counts beside percentages. One lead out of 30 is about 3 percentage points.
- Show a table of expected against actual categories, not only the overall accuracy.
- Report false positives (weak lead, high priority) separately from false negatives (strong lead, low priority, or uncertain and not reviewed).
- Record the date, model name, prompt version, workflow version and n8n version.
- Keep failing results. After changing a prompt or rule, rerun all cases and report both runs.
- State the limits: 30 synthetic leads written by the project's author show that the system behaves as designed. They do not show how it would perform on real inquiries.

## Evidence

Results go in `tests/results/<run>/`: DeepSeek's answers as they arrived, and the report made from them. A run is never overwritten. HubSpot record IDs and the n8n execution ID are recorded with it.
