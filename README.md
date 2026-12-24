# RevFlow

**AI-assisted lead management for a small sales team.** A customer asks for a quote on a website. RevFlow checks the request, lets an AI read what it is about, scores it with fixed rules, saves it in HubSpot, tells sales in Slack and prepares a reply for a person to review.

It runs on one computer, for **Northstar Office Supply**, a fictional company. All people and leads are invented. The integrations are real: it has run against DeepSeek, a HubSpot test account and Slack.

![The dashboard overview: leads that need review, failed runs, counts and recent submissions](docs/images/dashboard-overview.png)

## The problem

When someone reads each inquiry by hand, a $20,000 order waits behind spam, details are retyped with mistakes, and nobody notices a lost message. RevFlow does the sorting and copying. Decisions and replies stay with people.

## How it works

```mermaid
flowchart TD
    form["Quote form<br/>React"] -->|webhook| check["Validate"]
    check -->|invalid| reject["400 with field errors"]
    check --> save[("Save the request<br/>n8n Data Table")]
    save --> dup{"Seen before?"}
    dup -->|yes| stop["Linked to the first one<br/>no new record or message"]
    dup -->|no| ai["Classify the message<br/>DeepSeek"]
    ai --> valid{"Answer valid<br/>and confident?"}
    valid -->|no| flag["Flag for human review"]
    valid -->|yes| score["Score and priority<br/>fixed rules"]
    flag --> score
    score --> crm[("HubSpot<br/>contact and deal")]
    crm --> slack["Slack message<br/>if it matters"]
    crm --> draft["Reply draft if it qualifies<br/>a note, never sent"]
    crm -.-> dash["Dashboard<br/>read-only, with login"]
    save -.-> dash

    classDef aiStep fill:#fbe122,stroke:#003a61,color:#003a61
    classDef rules fill:#0077c8,stroke:#003a61,color:#ffffff
    class ai aiStep
    class score,valid,check,dup rules
```

Yellow is the only step where an AI is used. Blue steps are fixed rules in code. A flagged lead with no usable AI answer gets no score.

**The ideas behind it**

- **The AI reads, rules decide.** The AI turns free text into a category and an intent. A table of points turns those and the customer's answers into a score, so every score can be explained.
- **The AI may be wrong or missing.** Its answer must fit an exact format. If it does not, or its confidence is below 70%, a person is asked to look. An AI outage never stops a lead.
- **Save first, answer second.** The customer sees "received" only after the request is stored. Everything after that can fail and be tried again.
- **Repeating is safe.** The same request twice makes one contact, one deal, one message and one draft.
- **No email is sent.** The draft is a note in HubSpot. A person edits and sends it.

The reasons and the rejected alternatives: [Architecture](docs/ARCHITECTURE.md).

## Screens

| | |
|---|---|
| ![The Northstar home page](docs/images/website.png) | ![The quote request form](docs/images/quote-form.png) |
| The public website | The quote form |
| ![The list of leads with filters, priority, score and status](docs/images/dashboard-leads.png) | ![One lead: the inquiry, the AI's analysis and the score with its reasons](docs/images/dashboard-lead.png) |
| Leads, with search and filters | One lead: what the customer wrote, what the AI estimated and what the rules calculated are kept apart |

The dashboard pictures show the built-in sample data.

## What was tested

| | Result |
|---|---|
| 30 invented leads with real AI answers and stand-ins for HubSpot and Slack, expected results written first | 23 of 23 categories right, 5 of 5 unclear messages sent to a person, no duplicate records ([report](tests/results/2026-12-25-run1/report.md)) |
| Five of them through the real DeepSeek, HubSpot and Slack | All as expected ([record](tests/results/2026-12-25-run1/live-leads.md)) |
| Failures on purpose: services down, refused keys, bad AI answers, n8n killed halfway | No lead lost or duplicated in the automated tests ([test plan](docs/TEST_PLAN.md)) |

**Read the 23 of 23 with care.** The leads and the prompt were written for the same project, so the set is probably easier than real mail. It shows that the system behaves as designed, not how it would do with real customers. More in [Known limitations](docs/KNOWN_LIMITATIONS.md).

## Try it

With Node.js 22.22 or later, in PowerShell. No accounts are needed, and nothing is sent anywhere:

```powershell
git clone https://github.com/Z4bbb/revflow.git
Set-Location revflow\frontend
npm install
npm run dev
```

Open <http://localhost:5173> and <http://localhost:5173/dashboard>.

To run the automation as well, with Docker Desktop and your own HubSpot, DeepSeek and Slack accounts: [Setup and operation](docs/SETUP.md).

## Built with

| Part | Tool |
|---|---|
| Website and dashboard | React, TypeScript, Vite, Tailwind CSS, React Hook Form, Zod |
| Automation | n8n in Docker, 12 workflows |
| AI | DeepSeek |
| CRM and reply drafts | HubSpot |
| Alerts | Slack |

It was built in phases with Claude Code as a coding assistant. The plan, the decisions and the results of each phase are in `docs/`.

## Documentation

| Start here | |
|---|---|
| [Project overview](docs/PROJECT_OVERVIEW.md) | The business, the users and what is out of scope |
| [Architecture](docs/ARCHITECTURE.md) | The parts, and why it is built this way |
| [Setup and operation](docs/SETUP.md) | Install, run, back up and recover |
| [Known limitations](docs/KNOWN_LIMITATIONS.md) | What it cannot do and what was not tested |

| Details | |
|---|---|
| [Business rules](docs/BUSINESS_RULES.md) and [data model](docs/DATA_MODEL.md) | Validation, duplicates, scoring, fields |
| [Workflows](workflows/README.md) | Each step, and what happens when it fails |
| [Integration guide](docs/INTEGRATION_GUIDE.md) | HubSpot, DeepSeek, Slack and the development tools |
| [Test plan](docs/TEST_PLAN.md) | Every test, result and gap |
| [Frontend](frontend/README.md) and [its architecture](docs/FRONTEND_ARCHITECTURE.md) | Commands, structure, contracts |
| [Website](docs/WEBSITE_UX_SPEC.md), [dashboard](docs/DASHBOARD_UX_SPEC.md) and [design system](docs/DESIGN_SYSTEM.md) | What each screen does and how it looks |
| [Development plan](docs/DEVELOPMENT_PLAN.md) | The phases |
| [Image attributions](docs/IMAGE_ATTRIBUTIONS.md) | Source and license of every photo |

## Security

Secrets are kept in `.env` and in n8n's encrypted credential store, never in this repository or in the browser. n8n is reachable only from the computer it runs on.
