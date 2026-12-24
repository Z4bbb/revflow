# Workflows

Exported n8n workflows. The copy running in n8n and the JSON file here are separate. n8n stores its workflows in a Docker volume that Git cannot see, so the export is what makes a workflow reviewable and recoverable.

| File | Purpose | Started by |
|---|---|---|
| `00-setup-storage.json` | Creates the `lead_submissions` Data Table | You, once |
| `01-lead-intake.json` | Validates a submission, saves it, answers the form | The form (`POST /webhook/lead-intake`) |
| `02-lead-processing.json` | Checks one saved record for duplicates and marks it `validated`. Phase 4 continues here. | Workflows 01 and 03 |
| `03-lead-recovery.json` | Finds unfinished records and processes them again | Every 5 minutes, or by hand |

Three workflows instead of one, because processing is used by both intake and recovery, and because each fails on its own terms.

## How intake works

```
form → validate ─ invalid → 400 with field errors, nothing stored
          │
        save the full request ─ cannot save → 503, the form offers "Try again"
          │
        answer 200 { submissionId }
          │
        process: claim → look for the original → duplicate | validated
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

If n8n is killed between any two steps, the row is still `received`. Recovery processes it again once the last attempt is 5 minutes old, which is longer than a run is allowed to take (1 minute).

### Looking at failures

- In n8n, open **Data tables > lead_submissions** and look for `status` = `failed`. `failedStep` and `errorMessage` say what happened.
- To try one again, set `status` to `received` and `attempts` to 0. Recovery picks it up. The customer sending the same request again does the same, also while the first is still being retried.
- **A row that stays `received` for more than about 20 minutes** means that processing cannot even start: recovery is not published, or n8n cannot read or claim the record. Those errors appear only under Executions, and are retried without a limit because no attempt was used.
- Failed runs are also listed under **Executions**, for 7 days. Successful runs are not kept, because each would hold another copy of the customer's data.

## Installing in local n8n

n8n must be running and its owner account created (see the [main README](../README.md#local-n8n)). In PowerShell, from the project folder:

```powershell
docker compose cp workflows/. n8n:/tmp/workflows
docker compose exec n8n n8n import:workflow --separate --input=/tmp/workflows
```

In the editor, open **RevFlow - Setup Storage** and click **Execute**. It cannot be run from the command line, where n8n turns Data Tables off. Then:

```powershell
docker compose exec n8n n8n publish:workflow --id=revflowProcess02
docker compose exec n8n n8n publish:workflow --id=revflowIntake01
docker compose exec n8n n8n publish:workflow --id=revflowRecover03
docker compose restart n8n
```

Processing comes first, because n8n refuses to publish a workflow that calls an unpublished one. Importing again replaces the workflows and unpublishes them, so publish again afterwards. The Data Table is not affected.

## Tests

```powershell
node --test tests/workflows/code-nodes.test.mjs            # rules only, about a second
node --test tests/workflows/intake.integration.mjs         # real n8n in Docker, about 2 minutes
```

The second creates its own n8n container with its own data and removes both. It never touches the RevFlow instance. The frontend's `npm test` also checks that the form and `01-lead-intake.json` apply the same field rules.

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
