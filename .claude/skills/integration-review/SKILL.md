---
name: integration-review
description: Review an integration between RevFlow and an external service (HubSpot, DeepSeek, Slack, Gmail or an n8n webhook). Use before calling an integration done, after changing credentials or field mappings, or when an API call misbehaves.
argument-hint: "[integration]"
---

# Integration review

Compare the implementation with the service's current official documentation, not with memory. Record an answer and its evidence for each item, or "not applicable" with the reason.

1. **Authentication.** Which credential type, which scopes, and are any broader than needed? What happens when it expires or is revoked?
2. **Request and response.** Correct endpoint and version? Which status codes are handled? Does a 200 response with an empty or odd body get caught?
3. **Data mapping.** Trace each field from form to destination. Check internal property names, enum values, date formats and empty values.
4. **Pagination.** Does any list or search assume that one page is everything?
5. **Rate limits.** What are the documented limits, and is a 429 handled using the wait time the service returns?
6. **Retries.** Only for temporary failures, with a limit. Is the operation safe to repeat?
7. **Error handling.** Break it on purpose (wrong credential, bad payload, unreachable host). Is the failure visible, and is the lead kept?
8. **Credential safety.** Search the workflow export, logs and frontend bundle for secrets.
9. **Duplicate prevention.** Send the same `submissionId` twice, then a new submission from the same email. Count records, messages and drafts.

## Output

A table of item, result (pass, fail, not tested) and evidence, followed by findings ordered by severity. "Not tested" is a valid result; never record it as a pass.
