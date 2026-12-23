# Workflows

This folder holds exported n8n workflows. It contains none yet: the first arrives in Phase 3.

The copy running in n8n and the JSON file here are separate. n8n stores its workflows in a Docker volume that Git cannot see, so the export is what makes a workflow reviewable and recoverable.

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

## Importing

In n8n, create a workflow, choose **Import from File**, then select your own credential in each node that needs one. Test it before publishing.

## Editing through the UI and MCP

Use one at a time. If a workflow is open in the browser while Claude Code updates it through n8n-MCP, the later save replaces the earlier one. Save and close the tab first, and reload it afterwards.
