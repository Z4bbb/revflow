# Architecture

This is the intended design. Every step of the flow is built. What has been tested against real services is in [TEST_PLAN.md](TEST_PLAN.md).

## Runtime flow

```
React frontend
   │  HTTPS/JSON
   ▼
n8n webhook → validation → duplicate check → AI classification → scoring → HubSpot
                                              (DeepSeek)         (rules)      │
                                                                     ┌────────┴────────┐
                                                                     ▼                 ▼
                                                            Slack notification    Reply draft
```

Locally, the browser and n8n communicate over plain HTTP on `localhost`.

## Components

| Component | Responsible for | Not responsible for |
|---|---|---|
| React frontend | Landing page, form, dashboard, early feedback on input | Trusted validation, secrets, business rules |
| n8n webhook | The only entry point for submissions | Accepting unvalidated data |
| Validation | Enforcing required fields, formats and lengths | Judging lead quality |
| Duplicate check | Recognizing repeated submissions and known contacts | Merging unrelated CRM records |
| AI classification (DeepSeek) | Turning free text into category, intent, summary, confidence and extracted details | Scoring, routing, writing to other systems |
| Scoring | Calculating score and priority from documented rules | Interpreting free text |
| HubSpot | System of record for contacts, companies and deals | Running the workflow |
| Slack | Alerting the sales team | Storing lead history |
| Dashboard API (n8n) | Giving signed-in staff the leads and runs, read-only | Changing anything |
| Reply draft (a HubSpot note) | Giving a person a text to start from | Sending anything |

## Why it is shaped this way

**n8n instead of a custom backend.** The work is mostly connecting services in order. n8n supplies webhooks, credential storage, retries and an execution history that would otherwise be written by hand. The cost is that logic lives in workflow JSON, which is harder to review and unit test than code.

**The LLM classifies, and rules score.** Reading free text is what a language model is good at. A score needs to be repeatable and explainable: the same lead must always score the same, and a sales manager must be able to see why. Rules give both.

**The AI step can fail without stopping a lead.** It has its own workflow and its own tries. An answer that is missing, broken or uncertain only adds a review reason, and the lead continues to HubSpot. Stopping instead would let an outage of the least reliable service block the most important one.

**The AI sees the message and nothing else.** Name, email address, phone number, company and the customer's own category stay out of the request. That limits what leaves the system, and it keeps the AI's category independent of the customer's. A customer can still type personal details into the message itself.

**HubSpot as the system of record.** A separate database would hold a second copy of each lead and create a syncing problem. The exception is the time before a lead reaches HubSpot, when n8n's Data Table holds it.

**Save first, answer second (decision D10).** n8n stores the whole request in a Data Table before it tells the customer that it arrived. All later work runs from that row, can fail, and is retried. The alternatives were worse. Answering after HubSpot would make the customer wait on every service and fail when one is down. Relying on n8n's execution history would depend on a log that is pruned. A queue or a separate database would be one more service to run, for a volume that does not need it. The limits: Data Tables have no unique constraint, so duplicates are found by comparing saved rows instead of by a database rule, and the data is only as safe as the Docker volume, so backups matter.

**CRM write before notifications.** If the workflow stops after the HubSpot write, the lead is already safe, and a Slack message never links to a record that does not exist. A failure before that write is covered by the saved submission.

**Update first, create only if missing.** Any step can run twice, because a lost answer looks the same as a failure. The sync therefore looks a deal up by its submission ID before it creates one, and HubSpot itself refuses a second deal with the same ID. The alternative, remembering in n8n what was created, fails exactly when it matters: when n8n stops between creating and remembering.

**Slack is asked at most once.** HubSpot can be asked whether a deal exists, so that step can be repeated safely. Slack offers no such check to this app. RevFlow therefore writes `sending` on the row before it asks. If no clear answer comes back, the message is not repeated: the row is marked `failed` and a person checks the channel. A missing message that is visible as a failure was preferred over a channel that shows the same lead twice.

**The reply draft is a note in HubSpot, not a Gmail draft.** Gmail was the first plan. It needs a Google Cloud project, and its permission for drafts can also allow sending. A note needs no extra account, sits next to the deal, and cannot be sent by mistake. The cost is that a person copies the text into their own mailbox.

**The dashboard reads through n8n, with a login.** The browser cannot call HubSpot without exposing its key, so a read-only n8n webhook does it. n8n checks a username and password on every request. The dashboard keeps them in memory only, and nothing about the login is in its code. n8n's own user login was considered and rejected: it needs a full OAuth flow, which is a lot for one local user. The limits: one shared login, no limit on attempts, and no HTTPS. That is acceptable only while everything runs on one computer.

**The dashboard combines two sources.** n8n's table knows the processing state, and HubSpot knows what a person corrected. Category, intent, review reason and priority are therefore read from HubSpot each time. Using only the table would be simpler, but a finished review would stay on the screen. If HubSpot cannot be asked, the leads show an error instead of values that may be old.

**Alerts read the stored records, not the errors.** A timer looks every 5 minutes for leads that failed or are unfinished after an hour. That also finds a lead that no workflow ever touched, which an error handler alone would miss. n8n's error workflow covers the rest: errors that leave no record, such as a table that cannot be written. An alert may arrive twice but is not lost while Slack is down. For lead messages the choice is the opposite, because a failed alert has no other record of itself. The limit: nothing can alert while n8n is off or the Slack token is wrong.

**Finished leads leave n8n after 90 days.** They hold personal data, and HubSpot is the system of record. 90 days leaves time to look into a problem or a late duplicate. Leads that failed or are unfinished are never deleted, because n8n may hold the only copy. The cost: a deleted lead is no longer in the dashboard.

**A backup does not contain the encryption key.** Together they would open every credential. The earlier method copied n8n's whole folder, whose `config` file holds the key.

**Validation in two places.** The form gives quick feedback. n8n enforces the rules, because anyone can call a webhook without using the form.

## Development access and runtime access

These are separate paths, and one working says nothing about the other.

| | Development time | Runtime |
|---|---|---|
| Used by | Claude Code, while building | RevFlow, while processing leads |
| Path to n8n | n8n-MCP | The webhook |
| Path to HubSpot | HubSpot Remote MCP | HubSpot's REST API, called from n8n |
| Credentials | User-level Claude Code configuration | n8n credential store |
| Needed to process a lead | No | Yes |

RevFlow must work with Claude Code closed.

## Open decisions

| Decision | Decide in | Notes |
|---|---|---|
| How the dashboard is protected if it ever leaves this computer | Before any deployment | It would need HTTPS, a limit on password attempts, and separate users |

## Local infrastructure

One n8n container, with SQLite (n8n's default) in the named volume `revflow_n8n_data`, bound to `127.0.0.1:5678`. SQLite suits a single local user; PostgreSQL would add a second service with no benefit here. n8n's optional AI assistant sandbox is left out because it runs a privileged container.

External services cannot reach `localhost`, so workflows that need incoming calls from Slack or HubSpot would require a public URL. Nothing in v1 needs one.
