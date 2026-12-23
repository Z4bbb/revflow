---
name: test-planning
description: Plan and report tests for RevFlow features, workflows and AI classification. Use when writing test cases or fixtures, choosing pass criteria, measuring classification accuracy, or reporting test results.
argument-hint: "[feature or workflow]"
---

# Test planning

## Plan

1. List the behaviors to prove, taken from acceptance criteria and `docs/BUSINESS_RULES.md`.
2. Write the expected result **before** running anything. For AI cases, a person assigns the expected category first; labels written after seeing the output measure nothing.
3. Cover each group, or say why it does not apply:
   - Normal cases, across inquiry categories
   - Invalid input: wrong format, too long, unexpected type
   - Missing required fields, one at a time
   - Duplicates: same `submissionId`, and same email with a new inquiry
   - Low-confidence classification: vague, mixed or off-topic text
   - API failure for each external service: timeout, 429, 5xx, rejected credential
   - Retry: a temporary failure that recovers, and one that does not
   - Boundaries: one point either side of each score tier and confidence threshold
4. Give each case an ID, input, expected result, and where the evidence will come from.

## Measure

Count false positives and false negatives separately, because they cost the business different things:
- **False positive:** a weak lead marked high priority. It wastes sales time.
- **False negative:** a strong lead marked low, or an uncertain one not sent to review. It loses a sale.

For classification, report correct / total for each category, plus a table of expected against actual. With 30 leads, one case is worth about 3 percentage points: give the counts beside any percentage, and do not claim general accuracy.

## Report

Save results in `tests/results/` with the date, workflow version, model name, and the evidence for each case (execution ID, record ID or screenshot). Record failures as they happened. If a rule or prompt changes after a run, rerun every case and keep the old results.
