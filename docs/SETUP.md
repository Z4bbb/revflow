# Setup and operation

How to run RevFlow on your own computer. Commands are for Windows PowerShell, run from the project folder. RevFlow is for local use: nothing here makes it safe to put on the internet.

## What you need

| To see | You need |
|---|---|
| The website and dashboard with sample data | Node.js 22.22 or later |
| Requests being checked, saved and deduplicated | Also Docker Desktop |
| Everything | Also a HubSpot test account, a DeepSeek API key with a small balance, and a Slack workspace where you can add an app |

HubSpot test accounts and Slack's free plan cost nothing. DeepSeek is paid: the 23 questions of the evaluation used 12,817 tokens, which is less than $0.02 at the price checked on 2026-12-24.

## 1. Website and dashboard with sample data

```powershell
git clone https://github.com/Z4bbb/revflow.git
Set-Location revflow\frontend
npm install
npm run dev
```

Open <http://localhost:5173> for the website and <http://localhost:5173/dashboard> for the dashboard. Both say that they show sample data, and nothing is sent anywhere. More states to try, such as errors and an empty list: [frontend/README.md](../frontend/README.md#see-the-other-states).

## 2. Start n8n

In a second PowerShell window, from the project folder:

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

4. Start n8n. The first start downloads the n8n image, which is about 2 GB:

   ```powershell
   docker compose up -d
   ```

5. Open <http://localhost:5678> and create the owner account. It exists only in your n8n. If the page does not load yet, wait half a minute.

## 3. Create the accounts and keys

| Service | What to create | Guide |
|---|---|---|
| HubSpot | A developer test account, and a service key inside it | [HubSpot](INTEGRATION_GUIDE.md#hubspot-rest-api-phase-4) |
| DeepSeek | An API key | [DeepSeek](INTEGRATION_GUIDE.md#deepseek-api-phase-5) |
| Slack | An app with a bot token, and a channel with the app in it | [Slack](INTEGRATION_GUIDE.md#slack-phase-6) |

Type the keys into n8n's credential screens and nowhere else.

**Without these accounts** you can still do step 4, skipping the credentials, "Prepare HubSpot" and the dashboard workflow. Requests are then saved and deduplicated, and the table shows that DeepSeek could not be reached.

## 4. Install the workflows

Follow [workflows/README.md](../workflows/README.md#installing-in-local-n8n): import, create the table, select the credentials, prepare HubSpot, publish.

## 5. Connect the website and dashboard

```powershell
Copy-Item frontend\.env.example frontend\.env.local
notepad frontend\.env.local
```

Fill in the two addresses that the comments in the file show, save, and restart `npm run dev`. These are addresses, not secrets. The dashboard now asks for the username and password from the Basic Auth credential.

## 6. Check that it works

Send a request from the website with an invented person and an `example.com` address, for example "We need 40 desks and 40 chairs by the end of next month. Budget is approved, please send a quote."

- The dashboard shows it after **Refresh**, with a score and its reasons.
- HubSpot has a contact and a deal.
- Slack has one message, unless the priority is low and no review is needed.
- Sending the same request again adds nothing.

If something is missing, open **Automation activity** in the dashboard, then [Looking at failures](../workflows/README.md#looking-at-failures).

## Everyday commands

| Task | Command |
|---|---|
| Start | `docker compose up -d` |
| Stop | `docker compose stop` |
| Stop and remove the container (data is kept) | `docker compose down` |
| View logs | `docker compose logs -f n8n` (Ctrl+C to exit) |
| Check status | `docker compose ps` |
| Check health | `Invoke-RestMethod http://localhost:5678/healthz` |

> **Warning:** `docker compose down -v` permanently deletes all n8n workflows, credentials and history.

## Back up

```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
```

This saves n8n's database (workflows, encrypted credentials and stored leads) in `backups\`, while n8n keeps running. The copy is checked before it is saved, and the 14 newest are kept.

- **The key is not in the backup.** Keep the key from `.env` in a password manager. Without it, the credentials in a backup cannot be read, by a thief or by you.
- **Backups hold personal data** and are ignored by Git. Data that n8n has deleted stays in them until they are replaced by newer ones.
- Nothing makes backups on its own. Run it before each update and after changing workflows or credentials. A copy on the same disk does not help if the disk breaks.

## Recover

**This replaces all current n8n data**, including leads that arrived after the backup. On a new computer, first put the original key in `.env` and run `docker compose up --no-start`.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\restore.ps1 -File backups\revflow-YYYYMMDD-HHMMSS.sqlite
```

The file is checked before anything is touched, and you are asked to confirm. The replaced database stays in n8n's data folder as `database.sqlite.before-restore` until the next restore.
