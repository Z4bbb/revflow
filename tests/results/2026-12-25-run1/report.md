# Evaluation 2026-12-25-run1

Written by `tests/evaluation/evaluation.integration.mjs`. DeepSeek's answers are real. HubSpot and Slack were fake.

| | |
|---|---|
| DeepSeek asked | 2026-12-24 16:35:15.136 UTC, n8n execution 360 |
| Model | deepseek-flash |
| Prompt | Version 1, code hash e255b43dcd7b |
| n8n | 3.6.8 |
| Tokens used | 12817 |

## The AI

| Measure | Result | Target | Met |
|---|---|---|---|
| Category accuracy | 23 of 23 (100%) | At least 85% | Yes |
| Ambiguous leads sent to review | 5 of 5 | At least 4 | Yes |
| Normal leads sent to review without need | 0 of 14 | At most 2 | Yes |
| Intent as expected (no target) | 18 of 18 (100%) | | |

- Weak lead shown as high priority: none
- Strong lead shown as low priority without review: none
- Ambiguous lead not reviewed: none
- Confidence of right categories: 0.35 to 0.97. Of wrong ones: none.

## The rules and the workflows

| Measure | Result | Target |
|---|---|---|
| Invalid submissions refused, nothing stored or sent | 4 | 4 |
| Accepted leads with one record and one deal | 23 | 23 |
| Repeats linked to their original, without a new deal, message, draft or AI question | 3 | 3 |
| Scores and priorities that match a separate calculation | 23 | 23 |
| Leads with the right number of Slack messages (one or none) | 23 | 23 |
| Leads with the right number of reply drafts (one or none) | 23 | 23 |
| Workflow steps that can send email | 0 | 0 |

## Every classified lead

| Lead | Group | Expected category | Actual | Expected intent | Actual | Confidence | Review | Expected score | Actual |
|---|---|---|---|---|---|---|---|---|---|
| L01 | normal | bulk-order | bulk-order | ready-to-buy | ready-to-buy | 0.93 | no | 90 | 90 |
| L02 | normal | bulk-order | bulk-order | evaluating | evaluating | 0.82 | no | 82 | 82 |
| L03 | normal | bulk-order | bulk-order | ready-to-buy | ready-to-buy | 0.93 | no | 77 | 77 |
| L04 | normal | office-setup | office-setup | evaluating | evaluating | 0.9 | no | 77 | 77 |
| L05 | normal | office-setup | office-setup | ready-to-buy | ready-to-buy | 0.95 | no | 100 | 100 |
| L06 | normal | office-setup | office-setup | researching | researching | 0.82 | no | 32 | 32 |
| L07 | normal | recurring-supply | recurring-supply | ready-to-buy | ready-to-buy | 0.93 | no | 80 | 80 |
| L08 | normal | recurring-supply | recurring-supply | evaluating | evaluating | 0.9 | no | 72 | 72 |
| L09 | normal | recurring-supply | recurring-supply | evaluating | evaluating | 0.9 | no | 36 | 36 |
| L10 | normal | product-question | product-question | researching | researching | 0.93 | no | 39 | 39 |
| L11 | normal | product-question | product-question | evaluating | evaluating | 0.88 | no | 59 | 59 |
| L12 | normal | support | support | not-a-buyer | not-a-buyer | 0.95 | no | 5 | 5 |
| L13 | normal | support | support | not-a-buyer | not-a-buyer | 0.95 | no | 8 | 8 |
| L14 | normal | other | other | not-a-buyer | not-a-buyer | 0.97 | no | 0 | 0 |
| L22 | duplicate | bulk-order | bulk-order | ready-to-buy | ready-to-buy | 0.9 | no | 77 | 77 |
| L23 | ambiguous | other | other | any | researching | 0.45 | low-confidence | any | 5 |
| L24 | ambiguous | other or bulk-order | other | any | evaluating | 0.35 | low-confidence | any | 40 |
| L25 | ambiguous | office-setup or recurring-supply | office-setup | any | evaluating | 0.62 | low-confidence | any | 80 |
| L26 | ambiguous | other | other | any | researching | 0.35 | low-confidence | any | 65 |
| L27 | ambiguous | support or product-question | product-question | any | evaluating | 0.62 | low-confidence | any | 22 |
| L28 | boundary | bulk-order | bulk-order | ready-to-buy | ready-to-buy | 0.93 | no | 70 | 70 |
| L29 | boundary | office-setup | office-setup | evaluating | evaluating | 0.9 | no | 69 | 69 |
| L30 | boundary | recurring-supply | recurring-supply | evaluating | evaluating | 0.9 | no | 40 | 40 |

These are 30 invented leads, written for this project together with their expected results, and one answer per lead. One lead is about 4 percentage points of the category accuracy. The result does not show how RevFlow would perform on real inquiries.
