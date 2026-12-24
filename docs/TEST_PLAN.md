# Test plan

This describes the evaluation planned for Phase 8. **None of it has been run.** The dataset is created in that phase. The tests already run for Phases 3 and 4 come first.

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

## Dataset: 30 fictional leads

Each case belongs to one primary group. The mix is proposed.

| Group | Count | Purpose |
|---|---|---|
| Normal submissions, across all six categories | 14 | Classification, scoring and the full path |
| Invalid submissions | 4 | Missing field, bad email, message too long, invalid option |
| Duplicates | 4 | Two repeats of a `submissionId`, one repeated inquiry, one known contact with a new inquiry |
| Ambiguous or low-information text | 5 | Low confidence and manual review, including one prompt injection attempt |
| Scoring boundaries | 3 | Scores on or next to a tier edge |

Every lead uses an invented person and company, and an `example.com` address. Expected category, intent, score, priority and review status are written by a person before the first run.

## Failure tests

These reuse leads from the dataset and are reported separately from the 30.

| Test | Expected result |
|---|---|
| DeepSeek times out, then recovers | Retried; processed once |
| DeepSeek returns empty or invalid output | Lead saved and sent to review |
| HubSpot returns 429, then recovers | Retried after a wait; one contact |
| HubSpot rejects the credential | Not retried; failure visible; lead recoverable |
| Slack is unavailable | CRM record kept; failure recorded |
| Gmail is unavailable | CRM record kept; no duplicate draft after a rerun |
| Rerun after a failure between steps | Completed steps are not repeated |

## Measures and targets

Targets are proposed. They are goals, not results.

| Measure | How it is calculated | Target |
|---|---|---|
| Validation | Invalid submissions rejected with no external call | 4 of 4 |
| Duplicate records | Extra contacts, deals, messages or drafts from duplicates | 0 |
| Category accuracy | Correct category / valid, non-duplicate leads | At least 85% |
| Review recall | Ambiguous leads flagged for review / all ambiguous leads | At least 4 of 5 |
| Unneeded reviews | Normal leads flagged for review / all normal leads | At most 2 of 14 |
| Scoring | Scores matching a hand calculation from the actual inputs | 100% |
| Notifications | Qualifying leads with exactly one message; others with none | 100% |
| Email drafts | Eligible leads with exactly one draft; others with none | 100% |
| Emails sent automatically | Count in the Sent folder of the test mailbox | 0 |
| Lost leads | Accepted submissions with no record and no visible failure | 0 |

The scoring measure checks the arithmetic using the category the model actually returned. Wrong classifications count under category accuracy, so that each problem is counted once.

## Reporting

- Show counts beside percentages. One lead out of 30 is about 3 percentage points.
- Show a table of expected against actual categories, not only the overall accuracy.
- Report false positives (weak lead, high priority) separately from false negatives (strong lead, low priority, or uncertain and not reviewed).
- Record the date, model name, prompt version, workflow version and n8n version.
- Keep failing results. After changing a prompt or rule, rerun all cases and report both runs.
- State the limits: 30 synthetic leads written by the project's author show that the system behaves as designed. They do not show how it would perform on real inquiries.

## Evidence

Results go in `tests/results/`: n8n execution IDs, HubSpot record IDs, and screenshots of Slack messages and Gmail drafts.
