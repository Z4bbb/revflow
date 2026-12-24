---
paths:
  - "workflows/**/*"
  - "docs/BUSINESS_RULES.md"
  - "docs/DATA_MODEL.md"
  - "docs/INTEGRATION_GUIDE.md"
---

# Automation rules

- Name nodes for what they do ("Check for existing contact"), not their type ("HTTP Request1").
- Keep one main workflow until a part is reused or needs its own error handling.
- Validate input before any external call. Reject bad requests with a 4xx response and field-level errors.
- Use n8n credentials for all authentication. Never put a secret in a parameter, header field, expression or Code node.
- Every side effect needs a guard, so that a repeated `submissionId` creates no second CRM record, Slack message or reply draft.
- Retry only temporary failures (timeouts, 429, 5xx), with a limit and a delay. Do not retry other 4xx responses.
- When retries run out, record the failed step where a person will see it. Never drop a lead silently.
- Validate LLM output against the schema in `docs/DATA_MODEL.md`. Empty, invalid or low-confidence output goes to manual review.
- Scoring is deterministic and never uses an LLM-generated score.
- Reply drafts are notes in HubSpot. No workflow may send email.
- Export each workflow after a tested change, following `workflows/README.md`. Remove pinned data first.
