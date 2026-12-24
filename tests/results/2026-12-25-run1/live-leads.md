# Five leads through the real services

Sent on 2026-12-25 to the form's address in the owner's local n8n, with the real DeepSeek, the HubSpot test account and Slack. The values were read from n8n's `lead_submissions` table afterwards.

| Lead | Expected | Category | Confidence | Score | Priority | Review | HubSpot contact | HubSpot deal | Slack message | Reply draft |
|---|---|---|---|---|---|---|---|---|---|---|
| L01 | 90, high, message and draft | bulk-order | 0.93 | 90 | high | no | 630694691553 | 384299825876 | 1798130346.507309 | 440646668986 |
| L19 (L01 again) | Nothing new | | | | | | none | none | none | none |
| L12 | 5, low, HubSpot only | support | 0.95 | 5 | low | no | 630608667350 | 384270053059 | none | none |
| L23 | Review, message, no draft | other | 0.45 | 5 | low | low-confidence | 630723155644 | 384299825877 | 1798130358.469549 | none |
| L30 | 40, medium, message and draft | recurring-supply | 0.9 | 40 | medium | no | 630719517401 | 384191496949 | 1798130366.057219 | 440699140832 |

L19 was marked `duplicate` of L01. Every step finished at the first attempt.
