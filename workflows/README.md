# Workflows

Exported n8n workflows. The copy running in n8n and the JSON file here are separate. n8n stores its workflows in a Docker volume that Git cannot see, so the export is what makes a workflow reviewable and recoverable.

| File | Purpose | Started by |
|---|---|---|
| `00-setup-storage.json` | Creates the `lead_submissions` Data Table | You, once |
| `01-lead-intake.json` | Validates a submission, saves it, answers the form | The form (`POST /webhook/lead-intake`) |
| `02-lead-processing.json` | Checks one saved record for duplicates and marks it `validated` | Workflows 01 and 03 |
| `03-lead-recovery.json` | Finds unfinished records and continues them | Every 5 minutes, or by hand |
| `04-hubspot-sync.json` | Writes one validated record to HubSpot and marks it `synced` | Workflows 02 and 03 |
| `05-hubspot-request.json` | Sends one request to HubSpot. The only place that holds the credential. | Workflows 04 and 06 |
| `06-setup-hubspot.json` | Creates the five deal properties in HubSpot | You, once |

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
        sync: claim → contact → deal → link them → synced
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
| Save contact | One HubSpot contact per email address | Finds and updates the same contact | `crm-sync` and a reason recorded | 8 runs, waiting 5, 10, 20 ... 320 minutes | `failed` |
| Save deal | One deal per submission ID, which HubSpot keeps unique | Finds and updates the same deal | As above | As above | `failed` |
| Link deal to contact | One link | Same result | As above | As above | `failed` |

If n8n is killed between any two steps, the row is still `received` or `validated`. Recovery processes it again once the last attempt is 5 minutes old, which is longer than a run is allowed to take (2 minutes at most).

## How the HubSpot sync works

- **Update first, create only if missing.** The sync asks HubSpot to update the contact with that email address, and creates one only if HubSpot answers that there is none. The deal works the same way, by submission ID. A run that was cut off can therefore start again without making a second record.
- **HubSpot has the last word on duplicates.** `revflow_submission_id` accepts each value once, so even a mistake in the workflow could not create two deals for one request.
- **Corrections are sent, blanks are not.** A resend with a new phone number updates HubSpot (decision D9). An empty answer never erases an earlier one.
- **The sales team's work is kept.** Deal name, pipeline and stage are set once, when the deal is created.
- **Some failures are not retried.** Waiting does not repair a wrong key (401), a missing permission (403) or refused data (400), so these are marked `failed` at once. Outages, rate limits and lost connections are retried for about 10 hours.
- **Known limit:** if one customer sends two different requests within the same few seconds, the older phone number or company name can end up on the contact. Both deals are still correct.
- **A request sent again with another email address** (same submission ID) creates or updates the contact with the new address and links the same deal to it. The contact with the old address stays.

The HTTP Request node is used instead of the HubSpot node, which cannot find a deal by its submission ID. HubSpot's own "upsert" was rejected because it would move a deal back to the first stage when a customer resends a request.

### Looking at failures

- In n8n, open **Data tables > lead_submissions** and look for `status` = `failed`. `failedStep` and `errorMessage` say what happened.
- To try one again, set `status` to `received` and `attempts` to 0. Recovery picks it up. The customer sending the same request again does the same, also while the first is still being retried.
- After repairing a HubSpot key or permission, set the affected rows back in the same way. Rows still `validated` with an `errorMessage` are being retried and need nothing.
- **A row that stays `received` for more than about 20 minutes** means that processing cannot even start: recovery is not published, or n8n cannot read or claim the record. Those errors appear only under Executions, and are retried without a limit because no attempt was used.
- Failed runs are also listed under **Executions**, for 7 days. Successful runs are not kept, because each would hold another copy of the customer's data.

## Installing in local n8n

n8n must be running and its owner account created (see the [main README](../README.md#local-n8n)). You also need a HubSpot **test account** with a service key (see the [integration guide](../docs/INTEGRATION_GUIDE.md#hubspot-rest-api-phase-4)), saved in n8n as a credential of the type **HubSpot Service Key**.

**1. Import.** In PowerShell, from the project folder:

```powershell
docker compose cp workflows/. n8n:/tmp/workflows
docker compose exec n8n n8n import:workflow --separate --input=/tmp/workflows
```

**2. Prepare the storage table.**
- Installed before Phase 4: first open **Data tables > lead_submissions** and add two columns of the type **String**: `hubspotContactId` and `hubspotDealId`. A workflow cannot add columns to an existing table.
- Everyone: open **RevFlow - Setup Storage** and click **Execute**. It creates the table, or names any column that is missing.

**3. Select the credential.** Open **RevFlow - HubSpot Request**, open the node **Ask HubSpot**, choose your credential and save.

**4. Prepare HubSpot.** Publish the request workflow, then open **RevFlow - Setup HubSpot** and click **Execute**. It creates five deal properties and is safe to run again:

```powershell
docker compose exec n8n n8n publish:workflow --id=revflowRequest05
docker compose restart n8n
```

**5. Publish the rest**, in this order:

```powershell
docker compose exec n8n n8n publish:workflow --id=revflowSync04
docker compose exec n8n n8n publish:workflow --id=revflowProcess02
docker compose exec n8n n8n publish:workflow --id=revflowIntake01
docker compose exec n8n n8n publish:workflow --id=revflowRecover03
docker compose restart n8n
```

The order matters, because n8n refuses to publish a workflow that calls an unpublished one. Importing again replaces the workflows, unpublishes them and clears the selected credential, so repeat steps 3 and 5 afterwards. The Data Table is not affected.

If a command answers `SQLITE_BUSY: database is locked`, n8n was using its database at that moment. Run the same command again.

Records that Phase 3 left as `validated` are sent to HubSpot by the first recovery run.

## Tests

```powershell
node --test tests/workflows/code-nodes.test.mjs            # rules only, about a second
node --test tests/workflows/intake.integration.mjs         # real n8n in Docker, about 2 to 3 minutes
node --test tests/workflows/hubspot.integration.mjs        # the same, with a fake HubSpot that can fail
```

The last two create their own n8n containers with their own data and remove both. They never touch the RevFlow instance or the real HubSpot, and can run at the same time. The frontend's `npm test` also checks that the form and `01-lead-intake.json` apply the same field rules.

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
- [ ] No Gmail operation other than creating a draft.
- [ ] The file is valid JSON.

## Editing through the UI and MCP

Use one at a time. If a workflow is open in the browser while Claude Code updates it through n8n-MCP, the later save replaces the earlier one. Save and close the tab first, and reload it afterwards.
