# Integration guide

Checked against official documentation on 2026-12-23. These tools change often, so check again before relying on a detail.

## Who does what

| Integration | Responsibility | When | Status |
|---|---|---|---|
| n8n-MCP | Claude Code's access to n8n documentation and the local instance | Development | Installed; documentation tools tested; instance not connected |
| HubSpot Remote MCP | Claude Code's access to HubSpot CRM data | Development | Not configured; needs owner's OAuth setup |
| HubSpot Developer MCP | Claude Code's access to HubSpot app development tools | Development | Not installed; not recommended for v1 |
| n8n lead intake webhook | Receives, checks and stores quote requests | Runtime | Tested in throwaway containers; installed in the owner's n8n on 2026-12-24 |
| HubSpot REST API | RevFlow's CRM integration | Runtime | Working in the test account since 2026-12-24 ([results](TEST_PLAN.md#hubspot-tests-phase-4)) |
| DeepSeek API | RevFlow's AI classification | Runtime | Working since 2026-12-24 ([results](TEST_PLAN.md#ai-classification-tests-phase-5)) |
| Slack | RevFlow's notifications | Runtime | Working since 2026-12-24 ([results](TEST_PLAN.md#scoring-slack-and-draft-tests-phase-6)) |

**MCP connections are not runtime integrations.** They let Claude Code look things up while building. RevFlow must process leads with Claude Code closed.

## Credentials at a glance

| Credential | Created in | Stored in | Used by |
|---|---|---|---|
| n8n encryption key | Generated locally | `.env` | n8n, to encrypt stored credentials |
| n8n Public API key | n8n: Instance settings > n8n API | User-level Claude Code config | n8n-MCP |
| n8n instance-level MCP token (optional) | n8n: Instance settings > Instance-level MCP | User-level Claude Code config | n8n-MCP, for extra tools |
| HubSpot MCP connector ID and secret | HubSpot: Development > MCP Connectors | Claude Code's config and credential store | HubSpot Remote MCP |
| HubSpot service key | HubSpot: Development > Keys > Service keys | n8n credential | Runtime |
| DeepSeek API key | platform.deepseek.com | n8n credential | Runtime |
| Slack token and signing secret | Slack app settings | n8n credential | Runtime |
| Dashboard username and password | You choose them | n8n credential (Basic Auth) | Runtime; typed by the person who signs in |
| Google OAuth client | Google Cloud console | n8n credential | Runtime |

---

## n8n-MCP

Source: [czlonkowski/n8n-mcp](https://github.com/czlonkowski/n8n-mcp). A community project, not made by n8n.

### What works with which credential

| Needs | What it gives |
|---|---|
| Nothing | Node search and details, templates, node and workflow validation (7 tools), from a database bundled with the package |
| Running n8n and a **Public API key** | List, create, update, test and delete workflows; inspect executions; manage credentials |
| Also an **instance-level MCP token** | Test runs with pinned data, n8n's native version history, live dropdown values, n8n Agents |

The API key and the MCP token are different secrets for different interfaces: `N8N_API_KEY` is for n8n's REST API, and `N8N_MCP_ACCESS_TOKEN` is for n8n's own MCP server. Neither works in place of the other. RevFlow needs only the API key to begin with.

### Current configuration

Added at user scope, without credentials:

```powershell
claude mcp add n8n-mcp --scope user -e MCP_MODE=stdio -e LOG_LEVEL=error -e DISABLE_CONSOLE_OUTPUT=true -e N8N_MCP_TELEMETRY_DISABLED=true -- npx -y n8n-mcp@2.109.0
```

- **Telemetry is off.** It is on by default, and n8n-MCP's policy allows collected usage data to be used for datasets and model training.
- **The version is pinned**, so it changes only when you decide.
- **Node.js:** the package asks for Node 24.22.1 or later in the 24 line. This computer has 24.21.0. It runs with a warning, but updating Node is recommended.

### Connecting it to local n8n

Do this after n8n is running and its owner account exists.

1. In n8n, open **Instance settings > n8n API > Create an API key**. Set an expiration, and only the workflow and execution scopes.
2. In Windows PowerShell, replace the current entry. `Read-Host` keeps the key out of your command history:

   ```powershell
   $key = Read-Host "n8n API key"
   claude mcp remove n8n-mcp --scope user
   claude mcp add n8n-mcp --scope user -e MCP_MODE=stdio -e LOG_LEVEL=error -e DISABLE_CONSOLE_OUTPUT=true -e N8N_MCP_TELEMETRY_DISABLED=true -e WEBHOOK_SECURITY_MODE=moderate -e N8N_API_URL=http://localhost:5678 -e "N8N_API_KEY=$key" -- npx -y n8n-mcp@2.109.0
   Remove-Variable key
   ```

3. Restart Claude Code, check `/mcp`, then ask it to run `n8n_health_check`.

`WEBHOOK_SECURITY_MODE=moderate` is required: the default `strict` mode blocks requests to `localhost`.

The key is stored as plain text in `C:\Users\<you>\.claude.json`. Keep that file out of any Git repository.

### Version pinning

n8n is pinned to **3.6.8** and n8n-MCP to **2.109.0**. On the day of checking, n8n's stable release was 3.7.5, but n8n-MCP 2.109.0 carries node definitions for n8n 3.6. A newer n8n could offer node versions that n8n-MCP rejects as unknown. 3.6.8 was the newest 3.6 patch.

To upgrade: check n8n-MCP's changelog for the n8n version it supports, back up n8n, then change both versions together.

### Working safely

- Do not edit a workflow in the browser and through MCP at the same time. The later save wins.
- Validate, then test with synthetic data, then publish.

---

## n8n-skills

Source: [czlonkowski/n8n-skills](https://github.com/czlonkowski/n8n-skills), by the author of n8n-MCP. **Not installed.** It is a Claude Code plugin containing 14 skills and a router skill, covering expressions, workflow patterns, validation, node configuration, Code nodes, error handling, sub-workflows, agents, self-hosting and more.

It does not duplicate this project's skills: `workflow-design` covers how to decide on a design, and n8n-skills covers how n8n behaves.

The plugin also installs **hooks**, which are shell scripts that run at session start and before n8n-MCP calls. Because they run automatically, review the `hooks/` folder in the repository first. To install it for this project only:

```powershell
Set-Location "$HOME\revflow"
claude plugin marketplace add czlonkowski/n8n-skills
claude plugin install n8n-mcp-skills@n8n-mcp-skills --scope local
```

Restart Claude Code and check `/plugin`. Installing at the start of Phase 3 is early enough. Do not also copy the skills into `.claude/skills/`, which would load them twice.

---

## HubSpot Remote MCP

Source: [HubSpot's remote MCP server documentation](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/integrate-with-the-remote-hubspot-mcp-server). Hosted by HubSpot at `https://mcp.hubspot.com`.

### What it offers

- **Read:** contacts, companies, deals, tickets, properties, owners, activities and more. Useful tools include `get_user_details`, `discover_hubspot_schema`, `search_crm_objects`, `get_crm_objects`, `search_properties` and `get_properties`.
- **Write:** creating and editing records, properties, pipelines and marketing content, through tools whose names start with `manage_`.
- What appears depends on the HubSpot plan, the user's permissions, and what was granted.

### Authentication

- OAuth with PKCE. HubSpot requires both a client ID and a client secret.
- The server does not offer automatic client registration, so `claude mcp add` with only the URL is not enough. You create an **MCP connector** in HubSpot first.
- Scopes are not set on the connector. They follow from the available tools and **what you grant on the consent screen**.
- Every request acts as the signed-in user. HubSpot states that the server is not designed for unattended use, which is one more reason it cannot be RevFlow's runtime integration.

### Setup (owner)

1. Use a free HubSpot account created for this project, not one with real contacts.
2. Create a test account: **Development > Testing > Test Accounts > Create developer test account**.
3. Go to **Development > MCP Connectors > Create MCP connector**. Name it `RevFlow Claude Code`, with this redirect URL:

   ```
   http://localhost:8765/callback
   ```

4. In Windows PowerShell, run the following. It asks for the secret with hidden input:

   ```powershell
   $id = Read-Host "HubSpot MCP client ID"
   claude mcp add --transport http --scope user --client-id $id --client-secret --callback-port 8765 hubspot https://mcp.hubspot.com
   ```

5. Start Claude Code in the project folder, run `/mcp`, select **hubspot** and authenticate. **Choose the test account**, and grant read permissions only.
6. Ask Claude to run `get_user_details`, and confirm that it names the test account.

Keep the server name `hubspot`: the permission rules in `.claude/settings.json` depend on it.

HubSpot also has a ready-made connector for Claude that is added through claude.ai and needs no client ID. The custom connector is preferred here because it belongs to this project and is easy to delete.

### Write protection

1. Grant only read permissions during OAuth. This is the real control, because HubSpot enforces it.
2. `.claude/settings.json` makes Claude Code ask before any `manage_*` tool on this server.
3. CLAUDE.md tells Claude not to change CRM records without approval.

---

## HubSpot Developer MCP

Source: [HubSpot's developer MCP documentation](https://developers.hubspot.com/docs/developer-tooling/local-development/developer-mcp/setup). Official, and separate from the Remote MCP.

| | Remote MCP | Developer MCP |
|---|---|---|
| Works with | CRM data in an account | HubSpot app and CMS projects |
| Runs | On HubSpot's servers | On your computer, through the HubSpot CLI (8.2.0 or later) |
| Setup | OAuth connector | `hs mcp setup` |
| Authentication | OAuth | HubSpot CLI account authentication, for tools that act on an account |
| Typical use | "Show this contact's properties" | "Create an app", "Why did this build fail?" |

**Recommendation: do not install it.** RevFlow v1 is not a HubSpot app and has no CRM UI extension or CMS content. The one useful part, documentation search, is covered by HubSpot's public documentation. Reconsider only if the project adds a HubSpot app or CRM card.

---

## Runtime integrations

All three have run against the real services.

### HubSpot REST API (Phase 4)

- **Authentication:** a [service key](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/account-service-keys), stored in n8n as a **HubSpot Service Key** credential. HubSpot now treats private apps created in the interface as legacy.
- **Create it inside the test account:** Development > Keys > Service keys. A key belongs to one account.
- **Scopes:** `crm.objects.contacts.read`, `crm.objects.contacts.write`, `crm.objects.deals.read`, `crm.objects.deals.write`, `crm.schemas.deals.read`, `crm.schemas.deals.write`. The last one is only for the setup workflow and can be removed after it has run.
- **HTTP Request node, not the HubSpot node:** the reason is in [workflows/README.md](../workflows/README.md#how-the-hubspot-sync-works).
- **Limits:** 100 requests per 10 seconds, and 250,000 per day. One lead uses 3 to 8. The free plan lists 10 custom properties in total, and RevFlow uses all of them.
- **Reply drafts are notes.** The project's service key could create them without a change. If a draft fails with "lacks a permission for notes", add one to the service key.
- **Test accounts expire** after 90 days unless renewed on HubSpot's Test Accounts page.
- **Stage name:** new deals enter HubSpot's first stage, labeled "Appointment scheduled". You can rename the label to "New request" in HubSpot. The internal ID stays the same.

### DeepSeek API (Phase 5)

- **Authentication:** API key. Usage is paid.
- **Credential:** save the key in n8n as a **DeepSeek** credential.
- **Model:** `deepseek-flash`, the lower-cost of the two current models (checked in DeepSeek's documentation on 2026-12-24). Older names have been retired before, so check again if requests start to fail with 400 or 404.
- **Thinking is on by default** and is switched off in the request. It costs more, and the temperature has no effect while it is on.
- **Price on 2026-12-24,** per million tokens at peak hours: $0.30 in, $1.20 out. One lead should cost well under $0.001 (an estimate, not measured).
- **JSON output** guarantees neither the schema nor content. DeepSeek documents that a response can come back blank, so n8n must handle empty and invalid output.
- **Errors:** 401 is a wrong key and 402 an empty balance. Neither is retried. 429 and 5xx are.
- **HTTP Request node, not the Chat DeepSeek node:** the request is visible in the export, and a test can point it at a fake DeepSeek.

### Slack (Phase 6)

- **Authentication:** a Slack app's bot token (`xoxb-`), in a workspace you control. The only scope it needs is `chat:write`.
- **Credential:** save the token in n8n as a **Slack API** credential. n8n 3 also asks for the app's **signing secret**.
- **Invite the app to the channel** with `/invite @<app name>`. Without that, Slack answers `not_in_channel`.
- **Use the right token.** Slack answers `not_allowed_token_type` if the credential holds another kind, such as an app-level token (`xapp-`). The bot token is under **OAuth & Permissions > Bot User OAuth Token** in the Slack app settings.
- **Channel:** set in the first lines of "Write the Slack message" in `08-notifications.json`. It is `#revflow-leads` until changed.
- **Errors arrive with status 200.** Slack puts `"ok": false` and a reason in the body, so the status code alone proves nothing.
- **Limit:** about one message per second per channel. After a 429, RevFlow waits and tries again.
- **HTTP Request node, not the Slack node:** the workflow must tell a refused message from an unconfirmed one, and a test can point the request at a fake Slack.
