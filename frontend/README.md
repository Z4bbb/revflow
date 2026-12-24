# RevFlow frontend

The Northstar public page with its quote form (`/`), and the read-only RevFlow dashboard (`/dashboard`). By default both run on **labeled sample data** and nothing is sent anywhere. Both can be connected to local n8n in `.env.local`; see `.env.example`. The dashboard then asks for the username and password stored in n8n. Never put them in a `VITE_` variable: those are readable by anyone who opens the site.

## Run it

In Windows PowerShell, from the project folder, with Node.js 22.22 or later:

```powershell
Set-Location frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Press Ctrl+C to stop.

| Command | Does |
|---|---|
| `npm run typecheck` | TypeScript check |
| `npm run lint` | Oxlint, including accessibility rules. Warnings fail. |
| `npm test` | Unit tests |
| `npm run build` | Type check and production build in `dist/` |
| `npm run preview` | Serves the build |

## See the other states

These work only with sample data.

| Email entered in the quote form | Result |
|---|---|
| `invalid@example.com` | The server rejects fields |
| `server-error@example.com` | Server error every time |
| `flaky@example.com` | Fails once, then the retry works |
| `timeout@example.com` | No answer for 15 seconds |

| Dashboard address | Result |
|---|---|
| `/dashboard?mock=empty` | No data yet |
| `/dashboard?mock=leads-error` or `runs-error` | One source fails, the other still works |
| `/dashboard?mock=refresh-error` | Loads, then every Refresh fails |
| `/dashboard?mock=slow` | Loading states, for 5 seconds |
| `/dashboard/leads?mock=many` | 60 leads, to show paging |

## Connecting real services

Copy `.env.example` to `.env.local` and restart. An empty value means sample data.

- `VITE_LEAD_INTAKE_URL`: the intake webhook, `http://localhost:5678/webhook/lead-intake`. Install the [workflows](../workflows/README.md#installing-in-local-n8n) first. n8n lets a browser page send requests only from `http://localhost:5173` and `http://127.0.0.1:5173`.
- `VITE_DASHBOARD_API_URL`: the dashboard's address, `http://localhost:5678/webhook/dashboard`. n8n answers only with the username and password of its Basic Auth credential.

Everything starting with `VITE_` is readable in the browser. Never put a secret in one.

## Structure

`src/features` holds the three features: `landing`, `lead-form` and `dashboard`. `src/api` is the only code that makes requests, `src/schemas` defines and checks the data, and `src/mocks` is the sample data. The reasoning is in [FRONTEND_ARCHITECTURE.md](../docs/FRONTEND_ARCHITECTURE.md).

## Images

Real photographs with free licences, in `public/images`. Two need a visible credit, which is in the site's footer. Creators, sources and licences: [IMAGE_ATTRIBUTIONS.md](../docs/IMAGE_ATTRIBUTIONS.md). `Photo` in `src/features/landing` writes the responsive markup. Interface icons are from [Lucide](https://lucide.dev) (ISC license).
