# Development plan

Foundation is Phase 0. Phase 1 plans the website and dashboard. The eight phases after that match the original eight-session learning plan, one phase per session. A phase starts only when the owner says so.

| Phase | Name | Status |
|---|---|---|
| 0 | Foundation | Done |
| 1 | Website and dashboard planning | Approved |
| 2 | Frontend application | Built and committed; public site redesigned before Phase 3, and both parts after Phase 8 |
| 3 | Local n8n setup and webhook | Done |
| 4 | HubSpot integration | Done |
| 5 | AI classification | Done |
| 6 | Scoring, Slack and reply drafts | Done |
| | Dashboard connection | Done |
| 7 | Reliability and error handling | Done |
| 8 | Testing with 30 fictional leads | Done |
| 9 | Portfolio documentation and demo | Documents done; recording is the owner's step |

## Phase 0: Foundation

Project structure, documentation, Claude Code configuration, Docker Compose file and MCP setup.

**Done when:** the files pass their checks, and every remaining step is one only the owner can do.

## Phase 1: Website and dashboard planning

Specify the public page, quote form, dashboard, visual identity and frontend structure. Documentation only.

**Done when:** the specifications have been independently reviewed and the owner has approved them.

**You will be able to explain:** what each screen is for, where its data comes from, and which data does not exist yet.

## Phase 2: Frontend application

Create the Vite project and build the public page, the quote form and the dashboard using sample data, in the order given in [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md).

**Status:** built, reviewed and committed on 2026-12-23. The public site was then redesigned with real photographs. Open checks: a screen reader, and a keyboard pass by hand. See the [results](FRONTEND_IMPLEMENTATION_PLAN.md#results-2026-12-23).

**Done when:** the form accepts valid input, explains invalid input, works by keyboard and on mobile, and builds without errors. The dashboard is clearly labeled as sample data.

**You will be able to explain:** schema-based validation, and why browser validation is not a security control.

## Phase 3: Local n8n setup and webhook

Start n8n and build a webhook that validates, stores and deduplicates submissions. How it works: [workflows/README.md](../workflows/README.md).

**Status:** built and tested in throwaway n8n containers on 2026-12-23. The owner installed it in their own n8n on 2026-12-24 and reported that the setup steps were done.

**Needs:** port 5678 free. An n8n API key is needed only to connect n8n-MCP, which is optional.

**Done when:** the form reaches n8n, bad input gets a 400 response with field errors, and a repeated `submissionId` is recognized.

**You will be able to explain:** webhooks, CORS, idempotency, and why a lead is saved before the customer gets an answer.

## Phase 4: HubSpot integration

Design the properties, then create or update contacts and deals from n8n. Connecting the dashboard moved to after Phase 6 (decision D7), when scores and AI categories exist.

**Status:** done on 2026-12-24. Tested against a fake HubSpot, then run from local n8n against a real HubSpot test account, where the owner confirmed the records. See the [results](TEST_PLAN.md#hubspot-tests-phase-4).

**Needs:** a HubSpot developer test account and a service key with minimal scopes.

**Done when:** a new lead creates the right records, and a repeat contact updates the existing one.

**You will be able to explain:** CRM objects and associations, upserts, and how MCP access differs from a runtime integration.

## Phase 5: AI classification

Call DeepSeek with a fixed output format, validate the response, and route uncertain results to review.

**Status:** done on 2026-12-24. Tested against a fake DeepSeek, then run from local n8n against the real DeepSeek and the HubSpot test account, where the owner confirmed the records. Accuracy is measured in Phase 8. See the [results](TEST_PLAN.md#ai-classification-tests-phase-5).

**Needs:** a DeepSeek API key with a small balance. This is the first phase with a usage cost.

**Done when:** valid output is stored, and empty, invalid or low-confidence output goes to review without losing the lead.

**You will be able to explain:** structured output, prompt injection, and handling an unreliable component.

## Phase 6: Scoring, Slack and reply drafts

Implement the scoring rules, notifications and draft creation. Drafts are HubSpot notes instead of Gmail drafts ([why](ARCHITECTURE.md#why-it-is-shaped-this-way)).

**Status:** done on 2026-12-24. Tested against a fake Slack, HubSpot and DeepSeek, then run from local n8n against the real services, where the owner confirmed the messages, the deal link and the draft. See the [results](TEST_PLAN.md#scoring-slack-and-draft-tests-phase-6).

**Needs:** a Slack workspace and app.

**Done when:** hand-calculated scores match, each submission causes at most one message and one draft, and nothing is sent to a customer.

**You will be able to explain:** why the score is not generated by AI.

## Dashboard connection

Moved here from Phase 4 (decision D7). A read-only n8n webhook gives the dashboard its leads and runs after a username and password.

**Status:** done on 2026-12-24. Tested against fake services, then connected to the owner's n8n, where the owner signed in and saw the real test leads. See the [results](TEST_PLAN.md#dashboard-connection-tests).

**Needs:** a Basic Auth credential in n8n.

**Done when:** nobody gets data without the login, and a correction made in HubSpot shows after a refresh.

**You will be able to explain:** why a password in frontend code protects nothing, and why CORS is not access control.

## Phase 7: Reliability and error handling

Retries, recovery and failure records came with phases 3 to 6. This phase adds alerts, an error workflow, the deletion of old personal data, and backups with a tested restore.

**Status:** done on 2026-12-25. Tested against fake services, then installed in the owner's n8n, where a test alert reached Slack. See the [results](TEST_PLAN.md#reliability-tests-phase-7).

**Done when:** each external service has been made to fail on purpose, and no lead disappeared or was duplicated.

**You will be able to explain:** temporary and permanent failures, backoff, and partial failure.

## Phase 8: Testing with 30 fictional leads

Create the dataset with expected results, run it, and report what happened. See [TEST_PLAN.md](TEST_PLAN.md).

**Done when:** every case has recorded evidence, including the failures.

**Status:** done on 2026-12-25: all 30 leads with real DeepSeek answers and fake HubSpot and Slack, and five leads through the real services. See the [results](TEST_PLAN.md#results).

## Phase 9: Portfolio documentation and demo

Final README, architecture diagram, screenshots, a demo recording, known limitations and interview notes.

**Status:** on 2026-12-25 the README, [setup guide](SETUP.md), [known limitations](KNOWN_LIMITATIONS.md), [demo script](DEMO_SCRIPT.md) and interview notes (kept private) were written, and the setup was tried from a fresh copy ([results](TEST_PLAN.md#setup-from-a-fresh-copy-phase-9)). Still open: the recording.

**Done when:** a stranger can understand the project in a few minutes, and can run it by following the README.

## Not planned

Onboarding automation, a second CRM, production hosting, and automatic customer email.
