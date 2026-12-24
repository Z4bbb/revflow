# RevFlow

AI-assisted lead management for **Northstar Office Supply**, a fictional office supply business. A portfolio project: it must be realistic, explainable in an interview, and honest about what works. All businesses, people and leads are synthetic.

## Current phase: Phase 9, portfolio documentation

Phases 1 to 8 are done: the form posts to n8n, which validates, stores and deduplicates each request, lets DeepSeek classify the message, calculates a score, writes a contact and a deal to HubSpot, posts to Slack and adds a reply draft (`workflows/README.md`). The dashboard now reads real leads through a password-protected n8n webhook, or shows labeled sample data if none is set. Phase 7 added alerts for failed or stuck leads, the deletion of old personal data, and tested backups. The website and dashboard were redesigned after Phase 8. Phase 9 is the last planned phase. Without the owner's approval, do **not**:

- show real customer data, or let the dashboard change anything
- add user accounts, or open n8n or the dashboard to other computers
- deploy anything

Never add onboarding automation, a second CRM or unrelated features. Phases: `docs/DEVELOPMENT_PLAN.md`.

## Product

Three areas are planned: a business landing page, a lead submission form, and an internal lead dashboard. Submissions follow this path:

form → n8n webhook → validation → duplicate check → AI classification → deterministic scoring → HubSpot → Slack notification → reply draft

Rules that do not bend:
- The LLM classifies text. Rules in code calculate the score.
- Low-confidence classifications go to manual review.
- The reply draft is a note on the HubSpot deal. Nothing sends customer email.
- A duplicate submission creates no second CRM record or notification.
- The customer's category and the AI's category are separate fields. The AI never overwrites the customer's.
- The dashboard is read-only. Edits and review decisions happen in HubSpot.

## Stack

| Area | Choice |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS, React Hook Form, Zod |
| Automation | n8n in Docker Compose, local only |
| CRM | HubSpot, also the system of record for leads |
| AI | DeepSeek API |
| Notifications | Slack |
| Reply drafts | Notes in HubSpot |

There is no separate backend or database. Adding either needs a documented reason and the owner's approval.

## Structure

- `docs/`: overview, setup, architecture, business rules, data model, plan, integrations, test plan, UX specs, design system, frontend architecture, known limitations, demo script, interview notes, screenshots
- `workflows/`: exported n8n workflows, with export rules in its README
- `scripts/`: backup and restore of the n8n data
- `.claude/`: agents, path-scoped rules, skills, shared permissions
- `frontend/`: the React app
- `tests/workflows/`: automated tests of the exported workflows
- `tests/fixtures/`, `tests/evaluation/` and `tests/results/`: the 30 leads, the code that measures them, and the results. Never change an expected result to match an answer.

## Working principles

- Inspect before modifying. Prefer the simple, maintainable option.
- Avoid dependencies and abstractions that nothing needs yet.
- Pick sensible defaults for reversible choices and mention them. Ask only when a decision affects security, architecture, cost, account permissions or scope.
- Run the relevant checks after a change. Never say something works without testing it; say what was not tested.
- Update the matching document when architecture, rules or data change.
- The owner wants to understand the work, not just receive it. Explain what was chosen, the main alternative, and why, in words they could use in an interview.

## Conventions

- TypeScript strict mode. `camelCase` for variables and JSON fields, `PascalCase` for components, `kebab-case` for other files.
- Field names come from `docs/DATA_MODEL.md`. Do not invent variants. `customer_inquiry_category` and `ai_inquiry_category` are deliberate exceptions to `camelCase`.
- Comments explain why, not what.
- The owner works on Windows: give commands for Windows PowerShell 5.1 (no `&&`).

## Security

- Secrets live only in `.env`, n8n's credential store, or user-level Claude Code config. Never print, commit or invent one.
- The browser calls n8n only. It never holds a private key.
- Log identifiers and status, not personal data.
- n8n stays bound to `127.0.0.1`.

## Testing

Each feature needs a normal case, an invalid case and a failure case. Workflow changes also need a duplicate case. Test with synthetic data in a HubSpot test account. Record evidence, and never invent results.

## Git

The owner stages, commits, pushes and publishes. Never run `git add`, `git commit` or `git push` unless explicitly told to.

## Agents

Use one when the task fits it; handle small tasks directly. Do not add agents without a clear need.

- `frontend-specialist`: UI, forms, calls to webhooks
- `n8n-specialist`: workflows and service integrations
- `qa-reviewer`: independent review of finished work; reports and does not edit

## Skills

- `project-planning`: before starting a phase or cross-component feature
- `workflow-design`: before building or restructuring a workflow
- `integration-review`: before calling an integration done
- `test-planning`: when designing tests or reporting results

## MCP boundaries

MCP servers are development tools for Claude Code. They are never part of the running product, which must process leads with Claude Code closed.

- **n8n-MCP**: node documentation, validation, and workflow management in local n8n
- **HubSpot Remote MCP**: inspecting the HubSpot test account. Read-only by default; ask before any create, update or delete.
- **HubSpot Developer MCP**: not installed, not needed for the current scope

At runtime, RevFlow reaches HubSpot through n8n's HubSpot node or HubSpot's REST API. A working MCP connection says nothing about whether that integration works. Setup and status: `docs/INTEGRATION_GUIDE.md`.
