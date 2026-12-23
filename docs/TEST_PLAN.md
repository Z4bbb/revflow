# Test plan

This describes the evaluation planned for Phase 8. **No test has been run and no result exists yet.** The dataset is created in that phase.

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
