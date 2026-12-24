# Workflows

Exported n8n workflows. The copy running in n8n and the JSON file here are separate. n8n stores its workflows in a Docker volume that Git cannot see, so the export is what makes a workflow reviewable and recoverable.

| File | Purpose | Started by |
|---|---|---|
| `00-setup-storage.json` | Creates the `lead_submissions` Data Table | You, once |
| `01-lead-intake.json` | Validates a submission, saves it, answers the form | The form (`POST /webhook/lead-intake`) |
| `02-lead-processing.json` | Checks one saved record for duplicates and marks it `validated` | Workflows 01 and 03 |
| `03-lead-recovery.json` | Finds unfinished records and continues them | Every 5 minutes, or by hand |
| `04-hubspot-sync.json` | Scores one classified record, writes it to HubSpot and marks it `synced` | Workflows 07 and 03 |
| `05-hubspot-request.json` | Sends one request to HubSpot. The only place that holds the credential. | Workflows 04, 06, 08 and 09 |
| `06-setup-hubspot.json` | Creates the ten deal properties in HubSpot | You, once |
| `07-ai-classification.json` | Asks DeepSeek what one validated record is about and marks it `classified`. The only place that holds the DeepSeek credential. | Workflows 02 and 03 |
| `08-notifications.json` | Posts to Slack and adds a reply draft in HubSpot if the rules call for them, and marks the record `completed`. Holds the Slack credential, as does workflow 10. | Workflows 04 and 03 |
| `09-dashboard-api.json` | Gives the dashboard its leads and runs, read-only and after a login | The dashboard (`GET /webhook/dashboard/leads` and `/runs`) |
| `10-alerts.json` | Tells the Slack channel about leads that failed or hang, and about workflows that break | Every 5 minutes, and by n8n when workflow 01, 03 or 11 fails |
| `11-data-cleanup.json` | Deletes finished leads from n8n after 90 days | Every hour |

Several workflows instead of one, because recovery uses the same steps as intake, and because each step fails and is retried on its own terms.

## How intake works

```
form → validate ─ invalid → 400 with field errors, nothing stored
          │
        save the full request ─ cannot save → 503, the form offers "Try again"
          │
        answer 200 { submissionId }
          │
        process: claim → look for the original → duplicate | validated
          │
        classify: claim → ask the AI → check its answer → classified, with a review reason if needed
          │
        sync: claim → calculate the score → contact → deal → link them → synced
          │
        notify: claim → Slack message? → reply draft? → completed
```

**Save first, answer second.** The visitor sees success only after the record exists. Everything later runs from that record, so it can fail and be retried without losing the lead.

### What happens when a step runs twice or fails

| Step | Effect | If it runs twice | If it fails | Tries | After the last try |
|---|---|---|---|---|---|
| Save submission | One row in `lead_submissions` | A second row, which processing marks `duplicate` | 503; the visitor is asked to try again | 2 | The run is shown as failed in n8n |
| Start processing | Starts workflow 02 | The second run cannot claim the record and stops | The row stays `received` | | Recovery picks it up |
| Claim record | `attempts` + 1 | Only one run succeeds, because the update requires the number it just read | The row stays `received` | 1 | Recovery picks it up |
| Duplicate check | None; it only reads | Same result | `failedStep` and `errorMessage` recorded | 3 runs, at least 5 minutes apart | `failed` |
| Mark as duplicate or validated | Updates the row | Same result | As above | As above | `failed` |
| Ask the AI | A paid question to DeepSeek | Asked again only if n8n stopped before the answer was saved | A reason recorded | 3 runs, about 5 minutes apart; none after a refused request | `classified`, with the review reason `ai-unavailable` |
| Save contact | One HubSpot contact per email address | Finds and updates the same contact | `crm-sync` and a reason recorded | 8 runs, waiting 5, 10, 20 ... 320 minutes | `failed` |
| Save deal | One deal per submission ID, which HubSpot keeps unique | Finds and updates the same deal | As above | As above | `failed` |
| Link deal to contact | One link | Same result | As above | As above | `failed` |
| Post to Slack | One message | Cannot: the row says `sending` or holds the message ID | Rate limit or no connection: tried again. Refused or unconfirmed: `slack-notification` recorded | 8 runs, waiting as above; none after a refused or unconfirmed message | `failed` |
| Add the reply draft | One note on the deal | Looks for the draft on the deal first | `reply-draft` and a reason recorded | 8 runs, waiting as above; none after a refused request | `failed` |

If n8n is killed between any two steps, the row is still `received`, `validated`, `classified` or `synced`. Recovery processes it again once the last attempt is 5 minutes old, which is longer than a run is allowed to take (2 minutes at most).

## How the AI classification works

- **Only the message is sent.** No name, email address, phone number, company, or the category the customer chose.
- **The answer is checked, not trusted.** Code accepts exactly the fields and values of the [contract](../docs/DATA_MODEL.md#ai-output-contract). One wrong or extra field and the whole answer is dropped.
- **A lead never waits for the AI for long.** After three tries, or at once for a wrong key or an empty balance, it goes to HubSpot with a review reason.
- **Injection.** The message is wrapped in JSON and the instructions call it data. That lowers the risk and does not remove it: a message can still talk the model into a wrong label. What it cannot do is add a field, change a score or reach another service, because only checked labels leave this step.
- **A review in HubSpot is kept.** The AI fields are sent once per classification. Only a resend with a changed message is classified again.

To look at classifications that failed, open **Executions**: each lead sent to review as `ai-unavailable` has a failed run that names the reason.

## How the score works

One Code node, "Calculate the score", holds the table from [BUSINESS_RULES.md](../docs/BUSINESS_RULES.md#scoring). It uses the customer's newest answers and the AI's category and intent. A test compares it with a separate copy of the table for every combination of answers.

## How the notifications work

- **After HubSpot, never before.** A Slack message always refers to a deal that exists, and a Slack problem cannot lose a lead.
- **Slack gets no personal details:** no name of a person, email address, phone number or message. The company name was typed by a stranger, so it is shown as plain text and cannot alert the channel or hide a link.
- **Not posted twice.** `slackMessageId` is set to `sending` before Slack is asked. An unclear answer leaves it there, and a person looks in the channel.
- **Drafts cannot be sent.** A draft is a note on the deal, with a fixed text per category. A run first looks for an existing one, because the previous run may have stopped after adding it.
- **Known limit:** HubSpot may need a few seconds before its search finds a new note. The wait of at least 5 minutes before another try covers that.

## How the HubSpot sync works

- **Update first, create only if missing.** The sync asks HubSpot to update the contact with that email address, and creates one only if HubSpot answers that there is none. The deal works the same way, by submission ID. A run that was cut off can therefore start again without making a second record.
- **HubSpot has the last word on duplicates.** `revflow_submission_id` accepts each value once, so even a mistake in the workflow could not create two deals for one request.
- **Corrections are sent, blanks are not.** A resend with a new phone number updates HubSpot (decision D9). An empty answer never erases an earlier one.
- **The sales team's work is kept.** Deal name, pipeline and stage are set once, when the deal is created.
- **Some failures are not retried.** Waiting does not repair a wrong key (401), a missing permission (403) or refused data (400), so these are marked `failed` at once. Outages, rate limits and lost connections are retried for about 10 hours.
- **Known limit:** if one customer sends two different requests within the same few seconds, the older phone number or company name can end up on the contact. Both deals are still correct.
- **A request sent again with another email address** (same submission ID) creates or updates the contact with the new address and links the same deal to it. The contact with the old address stays.

The HTTP Request node is used instead of the HubSpot node, which cannot find a deal by its submission ID. HubSpot's own "upsert" was rejected because it would move a deal back to the first stage when a customer resends a request.

## How the dashboard gets its data

- **Both addresses need the login** in the Basic Auth credential. Without a selected credential, n8n refuses everybody.
- **HubSpot is asked for the values a person may correct:** category, intent, review reason and priority. If it does not answer, `/leads` returns 503 and the dashboard shows an error. `/runs` needs only the table.
- **No copies.** Runs of this workflow are never saved in n8n, not even failed ones, because each would hold every lead.
- **Known limit:** the whole list is sent each time. That is fine up to about 500 leads.
- **Known limit:** after a review is cleared in HubSpot, no reply draft is written later. The lead's history then says "Not recorded" for the draft.

## How alerts and cleanup work

- **What is reported:** a lead that failed, once per failure; a lead that is unfinished after an hour, once; a lead whose `status` is not a valid one, once; and a workflow that breaks, at most once an hour.
- **What an alert contains:** the start of the submission ID, the step and the recorded reason. No name, company or message.
- **Reported only counts if Slack confirmed it.** Otherwise the alert is tried again 5 minutes later.
- **What cannot be reported:** n8n being off, and a wrong Slack token. The dashboard still shows failed leads.
- **Cleanup** removes a lead and its resends together, 90 days after the last request. HubSpot keeps the lead. The number of days is in **Choose what is old enough**.

### Looking at failures

- In n8n, open **Data tables > lead_submissions** and look for `status` = `failed`. `failedStep` and `errorMessage` say what happened.
- When you edit `status`, type it exactly, without spaces or capital letters. A mistyped status stops the lead; it is then reported and shown as failed.
- To try one again, set `status` to `received` and `attempts` to 0. Recovery picks it up. To have the AI look again, also empty `classifiedRowId`. The customer sending the same request again does the same, also while the first is still being retried.
- After repairing a HubSpot key or permission, set the affected rows back in the same way. Rows still `validated` or `classified` with an `errorMessage` are being retried and need nothing.
- **Only the Slack message or draft failed** (`failedStep` is `slack-notification` or `reply-draft`): the lead is complete in HubSpot. After the repair, set `status` to `synced` and `attempts` to 0. If `slackMessageId` is `sending`, first look in the channel, and empty that field only if the message is not there.
- **A row that stays `received` for more than about 20 minutes** means that processing cannot even start: recovery is not published, or n8n cannot read or claim the record. Those errors appear only under Executions, and are retried without a limit because no attempt was used.
- Failed runs are also listed under **Executions**, for 7 days. Successful runs are not kept, because each would hold another copy of the customer's data.

## Installing in local n8n

n8n must be running and its owner account created (see the [setup guide](../docs/SETUP.md#2-start-n8n)). You also need a HubSpot **test account** with a service key (see the [integration guide](../docs/INTEGRATION_GUIDE.md#hubspot-rest-api-phase-4)), saved in n8n as a credential of the type **HubSpot Service Key**, and a DeepSeek API key saved as a credential of the type **DeepSeek**, and a Slack bot token saved as a credential of the type **Slack API** (see the [integration guide](../docs/INTEGRATION_GUIDE.md#slack-phase-6)).

**1. Import.** In PowerShell, from the project folder:

```powershell
docker compose cp workflows/. n8n:/tmp/workflows
docker compose exec n8n n8n import:workflow --separate --input=/tmp/workflows
```

**2. Prepare the storage table.**
- Installed before Phase 4: first open **Data tables > lead_submissions** and add two columns of the type **String**: `hubspotContactId` and `hubspotDealId`. A workflow cannot add columns to an existing table.
- Installed before Phase 5: add five columns of the type **String** (`ai_inquiry_category`, `intent`, `summary`, `extracted`, `reviewReason`) and two of the type **Number** (`confidence`, `classifiedRowId`).
- Installed before Phase 6: add one column of the type **Number** (`score`) and four of the type **String** (`scoreReasons`, `priority`, `slackMessageId`, `replyDraftId`).
- Installed before Phase 7: add one column of the type **String**: `lastAlert`.
- Everyone: open **RevFlow - Setup Storage** and click **Execute**. It creates the table, or names any column that is missing.

**3. Select the credentials.** Open **RevFlow - HubSpot Request**, and choose your credential in both **Ask HubSpot** and **Read from HubSpot**, then save. Do the same in **RevFlow - AI Classification**, in the node **Ask DeepSeek**, and in **RevFlow - Notifications** and **RevFlow - Alerts**, in the node **Post to Slack**.

For the dashboard, first create a credential of the type **Basic Auth** with a username and a long password that you use nowhere else. Select it in **RevFlow - Dashboard API**, in **Asked for leads** and **Asked for runs**.

The Slack channel is in the first lines of the node **Write the Slack message**, and of both **Write the ... alert** nodes in **RevFlow - Alerts**. Invite the Slack app to that channel.

**4. Prepare HubSpot.** Publish the request workflow, then open **RevFlow - Setup HubSpot** and click **Execute**. It creates ten deal properties, skips those that exist, checks that HubSpot's own priority field has the expected values, and is safe to run again:

```powershell
docker compose exec n8n n8n publish:workflow --id=revflowRequest05
docker compose restart n8n
```

**5. Publish the rest**, in this order:

```powershell
docker compose exec n8n n8n publish:workflow --id=revflowAlerts010
docker compose exec n8n n8n publish:workflow --id=revflowNotify08
docker compose exec n8n n8n publish:workflow --id=revflowSync04
docker compose exec n8n n8n publish:workflow --id=revflowClassify07
docker compose exec n8n n8n publish:workflow --id=revflowProcess02
docker compose exec n8n n8n publish:workflow --id=revflowIntake01
docker compose exec n8n n8n publish:workflow --id=revflowRecover03
docker compose exec n8n n8n publish:workflow --id=revflowDashbd09
docker compose exec n8n n8n publish:workflow --id=revflowCleanup11
docker compose restart n8n
```

The order matters, because n8n refuses to publish a workflow that calls an unpublished one. Importing again replaces the workflows, unpublishes them and clears the selected credentials, so repeat steps 3 and 5 afterwards. The Data Table is not affected.

If a command answers `SQLITE_BUSY: database is locked`, n8n was using its database at that moment. Run the same command again.

Records that an earlier version left as `validated` are classified and sent to HubSpot by the first recovery run. Records that were `synced` before Phase 6 are left alone: they get no score and cause no message.

## Tests

```powershell
node --test tests/workflows/code-nodes.test.mjs            # rules only, about a second
node --test tests/workflows/intake.integration.mjs         # real n8n in Docker, about 2 to 3 minutes
node --test tests/workflows/hubspot.integration.mjs        # the same, with a fake HubSpot that can fail
node --test tests/workflows/classification.integration.mjs # the same, with a fake DeepSeek that can fail
node --test tests/workflows/notifications.integration.mjs  # the same, with a fake Slack that can fail
node --test tests/workflows/dashboard.integration.mjs      # what the dashboard may read, and who may read it
node --test tests/workflows/reliability.integration.mjs    # alerts, cleanup, backup and restore (Windows)
```

The last six create their own n8n containers with their own data and remove both. They never touch the RevFlow instance, the real HubSpot, DeepSeek or Slack, and can run at the same time, though three at once is enough for most computers. The frontend's `npm test` also checks that the form and `01-lead-intake.json` apply the same field rules.

## Naming

- File: `<nn>-<purpose>.json`, for example `01-lead-intake.json`.
- Workflow name in n8n: `RevFlow - <Purpose>`.

## Exporting

1. Finish editing and run the workflow with synthetic data.
2. Remove pinned data. Pinned data is saved inside the export.
3. In the n8n editor, open the workflow menu and choose **Download**.
4. Save the file here over the previous version.
5. Review the diff using the checklist below, then commit it yourself.

## Checklist before committing

- [ ] No API keys, tokens or `Authorization` values in parameters, headers, URLs or Code nodes.
- [ ] No pinned data or real personal information.
- [ ] Credentials appear only as a name and ID. n8n does not export the secret, but the credential name is visible, so keep it neutral.
- [ ] Nothing that can send email.
- [ ] The file is valid JSON.

## Editing through the UI and MCP

Use one at a time. If a workflow is open in the browser while Claude Code updates it through n8n-MCP, the later save replaces the earlier one. Save and close the tab first, and reload it afterwards.
