# RevFlow

AI-assisted lead management for **Northstar Office Supply**, a fictional office supply company. RevFlow is designed to take a website inquiry, classify it with AI, score it with fixed rules, record it in HubSpot, notify sales in Slack, and prepare a reply draft in HubSpot for a person to review.

> **Status: Phase 6, scoring and notifications.** The quote form can send to local n8n, which validates, stores and deduplicates requests and writes each one to HubSpot as a contact and a deal. DeepSeek first classifies the message, and uncertain results are flagged for review. Fixed rules then calculate a score, strong or uncertain leads are posted to Slack, and strong ones get a reply draft. The dashboard shows sample data by default, and can read the real leads from n8n after signing in.

```
Form → n8n webhook → validate → deduplicate → classify (AI) → score (rules) → HubSpot → Slack + reply draft
```

**Planned stack:** React, Vite, TypeScript, Tailwind CSS, n8n, HubSpot, DeepSeek, Slack.

## Documentation

| Document | Contents |
|---|---|
| [Project overview](docs/PROJECT_OVERVIEW.md) | The business problem, users and scope |
| [Architecture](docs/ARCHITECTURE.md) | Components, reasoning and open decisions |
| [Business rules](docs/BUSINESS_RULES.md) | Validation, duplicates, scoring, notifications |
| [Data model](docs/DATA_MODEL.md) | Lead fields and the AI output contract |
| [Website UX](docs/WEBSITE_UX_SPEC.md) | The public page and quote form |
| [Dashboard UX](docs/DASHBOARD_UX_SPEC.md) | The internal screens, metrics and states |
| [Design system](docs/DESIGN_SYSTEM.md) | Colors, type, spacing and components |
| [Frontend architecture](docs/FRONTEND_ARCHITECTURE.md) | Structure, routes, API contracts and mock data |
| [Frontend implementation plan](docs/FRONTEND_IMPLEMENTATION_PLAN.md) | Build order, acceptance criteria and open decisions |
| [Development plan](docs/DEVELOPMENT_PLAN.md) | Phases and what completes each one |
| [Integration guide](docs/INTEGRATION_GUIDE.md) | MCP servers, APIs and credentials |
| [Test plan](docs/TEST_PLAN.md) | The planned 30-lead evaluation |
| [Workflows](workflows/README.md) | How lead intake works, and how to install and test it |
| [Image attributions](docs/IMAGE_ATTRIBUTIONS.md) | Source and license of every photo |

## Frontend

The website and dashboard run on sample data by default, and then need only Node.js. Setup, commands and demo states: [frontend/README.md](frontend/README.md).

## Local n8n

Requires Docker Desktop. Commands are for Windows PowerShell, run from the project folder.

### First-time setup

1. Create `.env` with a random encryption key. This does not overwrite an existing `.env`, and does not display the key:

   ```powershell
   if (Test-Path .env) { "A .env file already exists; leaving it unchanged." } else {
     $bytes = New-Object byte[] 32
     [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
     $key = -join ($bytes | ForEach-Object { $_.ToString('x2') })
     (Get-Content .env.example) -replace '^N8N_ENCRYPTION_KEY=.*', "N8N_ENCRYPTION_KEY=$key" | Set-Content .env -Encoding ascii
     Remove-Variable key, bytes
   }
   ```

2. Copy the key from `.env` into a password manager. Without it, a backup's stored credentials cannot be decrypted.
3. Check that port 5678 is free. This lists any running container that uses it:

   ```powershell
   docker ps --filter "publish=5678"
   ```

4. Start n8n, then open <http://localhost:5678> and create the owner account. The first start downloads the n8n image, which is about 2 GB.

5. Install the workflows: [workflows/README.md](workflows/README.md#installing-in-local-n8n).
6. To connect the form, see [frontend/README.md](frontend/README.md#connecting-real-services).

### Everyday commands

| Task | Command |
|---|---|
| Start | `docker compose up -d` |
| Stop | `docker compose stop` |
| Stop and remove the container (data is kept) | `docker compose down` |
| View logs | `docker compose logs -f n8n` (Ctrl+C to exit) |
| Check status | `docker compose ps` |
| Check health | `Invoke-RestMethod http://localhost:5678/healthz` |

> **Warning:** `docker compose down -v` permanently deletes all n8n workflows, credentials and history.

### Back up

n8n is stopped first so that its database file is copied in a consistent state.

```powershell
New-Item -ItemType Directory -Force backups | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
docker compose stop
docker run --rm -v revflow_n8n_data:/data:ro -v "${PWD}\backups:/backup" alpine:3 tar czf "/backup/n8n-data-$stamp.tgz" -C /data .
docker compose start
```

`backups/` is ignored by Git. A backup is only useful with the matching key from `.env`, so store the two separately.

### Recover

**This replaces all current n8n data.** Make a backup first if anything there matters. On a new computer, put the original key in `.env` before starting.

```powershell
$file = "n8n-data-YYYYMMDD-HHMMSS.tgz"   # a file in backups\
docker compose up --no-start
docker compose stop
docker run --rm -v revflow_n8n_data:/data -v "${PWD}\backups:/backup:ro" alpine:3 sh -c "tar tzf /backup/$file > /dev/null && find /data -mindepth 1 -delete && tar xzf /backup/$file -C /data"
docker compose start
```

The archive is checked before anything is deleted, so a wrong file name leaves the data unchanged.

## Security

Secrets are kept in `.env`, n8n's encrypted credential store, or user-level Claude Code configuration, never in this repository. n8n is reachable only from this computer. All leads are fictional.
