---
name: workflow-design
description: Design an n8n workflow for RevFlow before building it, covering the split between AI and deterministic logic, node choice, error paths, retries and idempotency. Use when creating a workflow or changing its flow or side effects.
argument-hint: "[workflow or change]"
---

# Workflow design

1. **Describe the business process** without n8n terms: the trigger, the decisions, the outcome, and who notices when it fails.
2. **Split the logic.** For each decision ask: "could I write this as a rule?" If yes, it is deterministic. Only interpreting free text goes to the LLM.
3. **Define inputs and outputs** for the workflow and each external call, using names from `docs/DATA_MODEL.md`.
4. **Select nodes.** Search with n8n-MCP (`search_nodes`, `get_node`) rather than memory. Prefer, in order: a built-in node, the HTTP Request node, a Code node. If n8n-MCP is unavailable, use docs.n8n.io and mark node details as unverified.
5. **Fill in the side-effect table.** Every row needs an answer in every column:

   | Step | External effect | If it runs twice | If it fails | Retry? | After the last retry |
   |---|---|---|---|---|---|

6. **Check ordering.** For a crash between any two steps, say what state is left and how a rerun recovers. Put the CRM write before notifications, so that a message never points to a record that does not exist.
7. **Define test scenarios**: normal, invalid, duplicate, low confidence, and one failure per external service.
8. **Validate** the design with n8n-MCP (`validate_node`, `validate_workflow`) once JSON exists. Validation checks structure, not behavior.

## Output

Flow in one line, node list with purpose, the side-effect table, test scenarios, and open decisions. Get the owner's agreement before building.
