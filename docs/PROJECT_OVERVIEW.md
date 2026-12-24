# Project overview

## What RevFlow is

RevFlow is a lead management system for a small sales team. It takes an inquiry from a website form, checks it, works out what the customer wants, scores it, records it in the CRM, tells the sales team, and prepares a reply for a person to review.

It is a portfolio project. The business is fictional, the leads are synthetic, and the integrations are real: they have run against a HubSpot test account, DeepSeek and Slack.

**Status:** v1 is built and tested, and runs on one computer. What it cannot do: [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

## The business

**Northstar Office Supply** is a fictional company selling office furniture, supplies and equipment to other businesses. Inquiries range from a one-off chair order to outfitting a new office.

## The problem

Without automation, someone at Northstar reads each inquiry, decides whether it matters, copies it into the CRM and writes back. That causes four problems:

- Large orders wait in the same queue as spam and support questions.
- Details are retyped, so records are incomplete or duplicated.
- Priority depends on who happens to be reading.
- Nobody notices when an inquiry is missed.

## Users

| User | Needs |
|---|---|
| Prospective customer | A short, clear form and confirmation that it was received |
| Sales representative | Prioritized leads with a summary, and a reply draft to edit |
| Sales manager | A view of incoming leads, and which ones need a human decision |

## What v1 does

1. A landing page for Northstar.
2. A lead submission form.
3. An internal dashboard for viewing leads, their priority and status, and those needing review.
4. An n8n workflow that validates, deduplicates, classifies, scores, and updates HubSpot.
5. A Slack notification for qualifying leads.
6. A reply draft for follow-up, saved as a note in HubSpot and never sent automatically.
7. An evaluation using 30 fictional leads, with results reported as they are.

## Out of scope

- Sending customer email automatically
- Customer onboarding automation
- A second CRM, or syncing between CRMs
- Customer accounts, orders, payments or inventory
- Training or fine-tuning a model
- Production hosting, scaling or high availability
- Real customer data
