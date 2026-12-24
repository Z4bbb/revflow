# Frontend architecture

How the RevFlow frontend is structured, where its data comes from and what it expects from n8n. Built in Phase 2. The folder list below shows the main files; small helpers beside them are not all listed.

Approved with Phase 1. **Decided** marks what the owner or an existing document settled; **Proposed** marks approved defaults that can still change with a reason. The intake contract was confirmed in Phase 3. The dashboard contracts stay proposed until Phase 4.

Other documents own the rest:

| Topic | Document |
|---|---|
| Public page, form fields, copy, form states | [WEBSITE_UX_SPEC.md](WEBSITE_UX_SPEC.md) |
| Dashboard screens, metrics, filters, labels, states | [DASHBOARD_UX_SPEC.md](DASHBOARD_UX_SPEC.md) |
| Colors, type, controls | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Build order, owner decisions, acceptance criteria | [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md) |
| Fields, rules, system boundary | [DATA_MODEL.md](DATA_MODEL.md), [BUSINESS_RULES.md](BUSINESS_RULES.md), [ARCHITECTURE.md](ARCHITECTURE.md) |

## Shape

**Decided:** one Vite app in `frontend/`, written in React and strict TypeScript. The browser calls n8n only.

```
pages and components ── pure functions (metrics, filtering, timeline, formatting)
        │
     api/  ── Zod parse ── transport: fetch to n8n, or in-memory mock
```

One app, not two (a public site and a dashboard), because they share types, styles and tooling. Splitting would pay off only if they were deployed or secured separately.

## Routes

**Decided:** `react-router` in declarative mode.

| Route | Screen |
|---|---|
| `/` | Public site and quote form |
| `/dashboard` | Overview |
| `/dashboard/leads` | Lead list |
| `/dashboard/leads/:submissionId` | Lead details |
| `/dashboard/activity` | Automation activity |
| `*` | Not found |

- The dashboard is loaded with `React.lazy`, so public visitors do not download it. **This reduces size. It is not access control**: anyone can open the route or read the chunk.
- An error boundary around the lazy route offers a reload if the chunk fails to load.
- Declarative mode does no focus or scroll handling. The dashboard layout moves focus to the heading and scrolls to the top when the **path** changes, not when only the search parameters change, so that typing in search keeps focus.
- Document titles use React 19's built-in `<title>` element, so no head library is needed.
- In v8 everything used here is imported from `react-router`.

Alternative: react-router's data or framework mode. Loaders would add a second way of fetching for two requests, and nothing needs server rendering.

## Folders

**Proposed.** Grouped by feature, as the frontend rule requires. A file moves to `components/` or `lib/` only when two features use it. Tests sit beside their file as `*.test.ts`.

```
frontend/
  index.html                   Document shell and metadata
  vite.config.ts               Plugins, tests, optional dev proxy
  .oxlintrc.json               Lint rules, including accessibility
  tsconfig*.json               Strict TypeScript
  package.json
  .env.example                 The two VITE_ variables, empty
  README.md                    Run instructions, mock triggers
  public/
    favicon.svg                Star mark
    images/                    Photographs; see IMAGE_ATTRIBUTIONS.md
  src/
    main.tsx                   Mounts the app
    app.tsx                    Route table and lazy loading
    index.css                  Tailwind import and design tokens
    not-found-page.tsx         Unknown routes
    route-error-boundary.tsx   Chunk and render failures
    api/
      config.ts                Reads env vars; chooses mock or real per capability
      transport.ts             fetch with timeout; returns status and body
      lead-intake.ts           Sends a lead; classifies the outcome
      dashboard.ts             Gets leads and runs
      session.ts               Dashboard login, in memory
    schemas/
      enums.ts                 Allowed values shared by all schemas
      lead.ts                  Lead schema and type
      automation-run.ts        AutomationRun schema and type
      lead-intake.ts           Payload type, success and 400 response schemas
    mocks/
      leads.ts                 Sample leads
      runs.ts                  Sample runs
      intake.ts                Simulated intake webhook
      dashboard.ts             Simulated leads and runs responses
      delay.ts                 A wait that can be aborted
    lib/
      labels.ts                Display labels for enum values
    components/
      button.tsx               Button
      button-styles.ts         Button looks, also used by links
    features/
      landing/
        landing-page.tsx       Section order; embeds the form
        site-header.tsx        Navigation and mobile menu
        hero.tsx
        product-categories.tsx
        company-section.tsx
        how-it-works.tsx
        quote-section.tsx      Introduction and form
        site-footer.tsx
        photo.tsx              Responsive image markup
        wordmark.tsx, photo-credits.tsx, product-groups.ts, layout.ts, section-navigation.ts
      lead-form/
        lead-form.tsx          Fields and layout
        form-field.tsx         Label, help, control, error wiring
        order-sheet.tsx        White sheet around form and result
        submit-result.tsx      Success panel
        form-schema.ts         Input rules and blank-to-null
        use-lead-submission.ts Pending state, submissionId, retry
        server-errors.ts       Maps 400 errors to fields
      dashboard/
        dashboard-layout.tsx   Frame, data loading, outlet context
        use-resource.ts        Loading, error and refresh for one request
        overview-page.tsx
        leads-page.tsx
        lead-detail-page.tsx
        activity-page.tsx
        lead-filters.tsx       Search and filter controls
        lead-collection.tsx    Table or small-screen list
        badges.tsx             Priority, review, status and source tags
        priority-bars.tsx      The one chart
        automation-history.tsx Seven-step timeline
        metrics.ts             Overview counts
        lead-query.ts          URL parameters, filtering, sorting, paging
        status.ts              Status labels
        timeline.ts            Derives the automation steps
        format.ts              Dates, percentages, scores
```

`badges.tsx` holds several very small components, a deliberate exception to one component per file.

## Data types

**Decided:** Zod schemas are the only source of the `Lead` and `AutomationRun` types, and every response is parsed with them. Field names come from DATA_MODEL.md.

```ts
export const leadSchema = z.object({
  submissionId: z.uuid(),
  source: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  emailNormalized: z.string(),
  phone: z.string().nullable(),
  companyName: z.string(),
  companySize: companySizeSchema.nullable(),
  message: z.string(),
  budgetRange: budgetRangeSchema.nullable(),
  timeline: timelineSchema.nullable(),
  customer_inquiry_category: inquiryCategorySchema.nullable(),   // chosen by the customer

  // Nullable because the AI output can be unusable.
  ai_inquiry_category: inquiryCategorySchema.nullable(),
  intent: intentSchema.nullable(),
  summary: z.string().nullable(),
  confidence: z.number().min(0).max(1).nullable(),
  extracted: z.object({
    products: z.array(z.string()),
    quantity: z.number().nullable(),
    deadline: z.string().nullable(),
  }).nullable(),

  score: z.number().int().min(0).max(100).nullable(),
  scoreReasons: z.array(z.string()),   // empty when score is null
  priority: prioritySchema.nullable(),
  needsReview: z.boolean(),
  reviewReason: reviewReasonSchema.nullable(),

  hubspotContactId: z.string().nullable(),
  hubspotCompanyId: z.string().nullable(),
  hubspotDealId: z.string().nullable(),
  hubspotUrl: z.url({ protocol: /^https$/ }).nullable(),
  slackMessageId: z.string().nullable(),
  replyDraftId: z.string().nullable(),

  status: processingStatusSchema,
  failedStep: failedStepSchema.nullable(),
  submittedAt: z.iso.datetime(),       // UTC, "Z"
  processedAt: z.iso.datetime().nullable(),
});
export type Lead = z.infer<typeof leadSchema>;

export const automationRunSchema = z.object({
  submissionId: z.uuid(),
  executionId: z.string().nullable(),
  status: processingStatusSchema,
  failedStep: failedStepSchema.nullable(),
  errorMessage: z.string().nullable(),
  attempts: z.number().int().positive().nullable(),
  submittedAt: z.iso.datetime(),
  processedAt: z.iso.datetime().nullable(),
});
export type AutomationRun = z.infer<typeof automationRunSchema>;
```

- `processingStatusSchema` excludes `rejected`, which is never stored. Leads should realistically show only `synced`, `completed` or `failed`; runs can show earlier values.
- A "lead" is one accepted submission, not one contact. A returning customer has several.
- A lead whose `crm-sync` failed usually has no CRM record, so it appears only in runs. A partial write is possible (contact saved, deal not), so the screens must also handle a lead with `failedStep` of `crm-sync`.
- HubSpot returns property values as strings. n8n must convert them to the JSON types above.
- One invalid record fails the whole response. A broken contract should be visible, not a lead quietly missing. The alternative, skipping bad records, keeps the screen working but hides the loss.

### Form schema

**Decided:** the form schema is separate from `leadSchema`. A lead includes derived and external fields the customer never supplies, and the form has input concerns (trimming, blank selects) a stored lead does not.

```ts
type LeadIntakePayload = {
  submissionId: string;
  source: 'website-form';
  firstName: string;
  lastName: string;
  email: string;
  companyName: string;
  message: string;
  phone: string | null;
  companySize: CompanySize | null;
  budgetRange: BudgetRange | null;
  timeline: Timeline | null;
  customer_inquiry_category: InquiryCategory | null;
};
```

Blank optional values are sent as `null`. Limits follow BUSINESS_RULES.md. The form does not lowercase the email; n8n derives `emailNormalized`. The payload carries only the customer's category. The AI's category is added later by n8n, in its own field.

## Webhook contracts

The intake request is **built** ([workflows/README.md](../workflows/README.md)). So are the two dashboard requests, which need a login.

| Request | Env var | Success |
|---|---|---|
| `POST {VITE_LEAD_INTAKE_URL}`, for example `…/webhook/lead-intake` | `VITE_LEAD_INTAKE_URL` | Any 2xx, `{ "submissionId": "…" }` |
| `GET {VITE_DASHBOARD_API_URL}/leads` | `VITE_DASHBOARD_API_URL` | `{ "leads": Lead[] }` |
| `GET {VITE_DASHBOARD_API_URL}/runs` | `VITE_DASHBOARD_API_URL` | `{ "runs": AutomationRun[] }` |

### Intake

| Response | Browser treats it as |
|---|---|
| 2xx with a `submissionId` | Success. Duplicates get the same response. The ID may be the earlier one, so it is not compared with the one sent. |
| 400 `{ "errors": [{ "field": "email", "message": "…" }] }` | Field errors. An unknown `field` goes to the form message. |
| Anything else: other status, unparseable body, network or CORS failure, no reply in 15 s | Server error. The outcome is unknown. |

- The success body carries **no score, category or priority**. They are internal, and the parser drops unknown keys, but n8n must not send them: the browser's network tab shows everything.
- n8n answers once the full request is saved, and before the duplicate check. A duplicate gets the same answer, so the customer loses nothing by not waiting for it. If the request cannot be saved, n8n answers 503 and the form offers a retry.
- The parts of the form schema that n8n repeats are compared by `intake-parity.test.ts`, which runs the code in the exported workflow.

### Dashboard reads

- Both lists return everything, with full records. Lead details finds its lead by `submissionId` in the loaded list, so **there is no third endpoint**. n8n reads its own table and asks HubSpot for the current values, 100 deals at a time.
- Revisit at about **500 leads**, with server-side paging and a detail endpoint. This is a judgment about payload size and HubSpot request limits, not a measurement.
- Alternative now: a detail endpoint. It would add a contract, a workflow and a second loading path for data already in memory.

### `submissionId`

**Decided.** Created with `crypto.randomUUID()` and kept in memory with the payload last sent.

| Situation | ID |
|---|---|
| Retry with an unchanged payload | Same |
| Retry after a 400, edited or not | Same |
| Payload changed after a server error | New: reusing it could return the earlier outcome and silently drop the edit |
| After success, a new inquiry | New |

`crypto.randomUUID` exists only in secure contexts. `http://localhost` qualifies; opening the dev server from a phone over a LAN address does not, so test mobile widths with browser device emulation.

The new ID does not guarantee the edit survives: the [duplicate rules](BUSINESS_RULES.md#duplicates) also match the same email and message within 24 hours. An edit to another field, such as the phone number, is still a duplicate, but n8n keeps the resent details (decision D9).

## Mock and real data

**Decided:** the switch is per capability, because the form connects in Phase 3 and the dashboard in Phase 4. An unset variable means mock data with a visible label.

- `api/config.ts` is the only reader of `import.meta.env`. Vite fixes the values at build time, so a change needs a restart or rebuild.
- Each mock transport returns a status and body, which pass through the same parsing and outcome code as real responses. Alternative: a mock service worker library, which is more realistic but another dependency and setup.
- A configured endpoint that fails shows an error. It never falls back to mock data.

**Every `VITE_` value is readable in the bundle. No secrets go in them.**

### Dashboard access

**Decided and built (D7):** the Webhook node's Basic Auth. The user types the login, `api/session.ts` keeps it in memory and adds it to each request, and n8n checks it every time.

- `DashboardGate` shows the sign-in form or the dashboard. That is convenience, not protection: without the login n8n gives no data, whatever the browser shows.
- The login is not in browser storage, where any script on the page could read it later. The cost is signing in again after a reload.
- A header or password compiled into the bundle is **not** protection. Restricting CORS is not authentication either: it limits other web pages, not direct requests.
- Alternative: "n8n User Auth (OAuth2)", also in the Webhook node. It would give each person their own login, and needs an OAuth flow in the browser.

### CORS

The dev server and n8n are different origins. The Webhook node's **Allowed Origins (CORS)** option lists `http://localhost:5173` and `http://127.0.0.1:5173`. Verified in Phase 3 with a preflight request and in Chrome. That option alone does not stop another site from posting a plain HTML form, so intake also rejects anything that is not JSON.

Chrome also stops pages that come from the internet from calling a local address. That does not affect a page served from this computer, but a hosted copy of the site could not reach a local n8n.

## State

**Proposed:** no state library.

| State | Lives in |
|---|---|
| Form values and errors | React Hook Form |
| Submission progress and `submissionId` | `use-lead-submission` |
| Leads and runs | `DashboardLayout`, passed to pages through outlet context |
| Filters, search, sort, page | URL search parameters |
| Menu open and similar | Local component state |

- Leads and runs load **independently**, each with its own data, error and last-loaded time, so one failure does not blank the other. If leads are unavailable, Activity shows short IDs and does not claim a lead is missing from HubSpot.
- Refresh reloads both. If it fails, the old data stays on screen.
- In-flight requests are aborted on unmount, and a stale response is ignored.
- Parameters: `q`, `priority`, `category`, `status`, `show`, `sort`, `dir`, `page`. Unknown values are ignored. Search updates replace the history entry, so Back does not step through keystrokes.

Alternatives: TanStack Query gives caching and retries that two requests loaded once do not need. Redux or Zustand would hold data that outlet context already reaches. Revisit if the dashboard gains writes or polling.

## Pure functions

Logic with branches lives outside components and is unit tested. The current time is passed in.

| Function | Cases that matter |
|---|---|
| Metrics | [Definitions](DASHBOARD_UX_SPEC.md#metrics); exactly 7 days; unscored; empty list |
| Filter, search, sort, page | Filters combined; unscored last; ties to newest; page out of range |
| Status labels | Every status |
| Timeline derivation | Done, waiting, failed, not needed, not recorded; no run record |
| Formatting | UTC to Asia/Manila across midnight; confidence rounds down (0.699 is 69%) without float error (0.57 is 57%) |
| Server error mapping | Known field, unknown field, empty list |
| Form schema and `submissionId` rule | Limits, blank to null, each row of the ID table |
| Response handling | Every row of the intake table; a malformed list |

The frontend never calculates a score or priority. The timeline's "Not needed" state does repeat the [Slack and draft eligibility rules](BUSINESS_RULES.md#slack-notifications-confirmed), so it must change when they do. Returning that outcome from n8n would remove the copy.

## Mock data

**Proposed.** 12 leads and 14 runs, clearly synthetic, with `example.com` addresses. This is **not** the 30-lead dataset of Phase 8.

- Times are written as offsets from page load, so "last 7 days" stays meaningful and Refresh does not move them.
- `score` and `scoreReasons` are literal values, not computed in the app. A test checks that the reasons add up to the score.

### Leads

Points are budget + intent + timeline + category + size, from the [scoring table](BUSINESS_RULES.md#scoring). A dash means not given.

| # | AI category, intent | Budget, timeline, size | Points | Score, priority | Confidence, review | Status, age | Covers |
|---|---|---|---|---|---|---|---|
| L01 | office-setup, ready-to-buy | 20000-plus, within-30-days, 201+ | 30+25+20+15+10 | 100 high | 0.94 | completed, 2 h | Top score |
| L02 | bulk-order, ready-to-buy | 20000-plus, -, - | 30+25+0+15+0 | 70 high | 0.88 | completed, 1 d | High boundary; 2,000-character message and long names |
| L03 | recurring-supply, evaluating | 1000-4999, 1-3-months, 11-50 | 12+15+12+15+5 | 59 medium | 0.82 | completed, 12 d | Repeat contact, first inquiry |
| L04 | product-question, researching | -, -, - | 0+5+0+5+0 | 10 low | 0.91 | completed, 3 d | All optionals null, including phone |
| L05 | support, not-a-buyer | -, not-sure, 11-50 | 0+0+0+0+5 | 5 low | 0.96 | completed, 5 d | No Slack, no draft |
| L06 | office-setup, ready-to-buy | 20000-plus, within-30-days, 51-200 | 30+25+20+15+8 | 98 high | 0.55, low-confidence | completed, 5 h | High priority and needs review |
| L07 | bulk-order, evaluating | 20000-plus, over-3-months, 11-50 | 30+15+4+15+5 | 69 medium | 0.70 | completed, 2 d | 0.70 is not flagged; top of medium |
| L08 | all AI fields null | 5000-19999, within-30-days, - | none | not scored | null, invalid-ai-output | completed, 4 h | Unusable AI output |
| L09 | bulk-order, ready-to-buy | 1000-4999, within-30-days, 11-50 | 12+25+20+15+5 | 77 high | 0.90 | failed at slack-notification, 6 h | Failed Slack; draft exists |
| L10 | recurring-supply, evaluating | 5000-19999, 1-3-months, 1-10 | 22+15+12+15+2 | 66 medium | 0.86 | failed at reply-draft, 8 d | Failed draft; Slack sent |
| L11 | bulk-order, ready-to-buy | 5000-19999, within-30-days, 11-50 | 22+25+20+15+5 | 87 high | 0.93 | synced, 3 min | Repeat contact of L03; still processing |
| L12 | other, not-a-buyer | -, -, - | 0+0+0+0+0 | 0 low | 0.699, low-confidence | completed, 9 d | Just below threshold; low priority still notified |

`customer_inquiry_category`: the same as the AI's for L01, L03, L05, L07, L09 and L11. **Different** for L06 (`product-question`) and L10 (`bulk-order`). Given while the AI has none for L08 (`office-setup`). Null for L02, L04 and L12.

Slack message IDs: L01, L02, L03, L06, L07, L08, L10, L12. Reply draft IDs: L01, L02, L03, L07, L09. L11 has neither yet.

### Runs

| Runs | Content |
|---|---|
| R01 to R12 | One per lead, matching its status. R09 and R10 have `failedStep`, a safe `errorMessage` and `attempts` 3. |
| R13 | `failed` at `crm-sync`, `attempts` 3, 1 h, **no lead** |
| R14 | `classified`, in progress, 1 min, no lead yet |

### Expected results from this data

Total 12. New in 7 days: 9 (all but L03, L10, L12). Qualified: 7 (L01, L02, L03, L07, L09, L10, L11). High priority: 5, of which 1 needs review. By priority: 5 high, 3 medium, 3 low, 1 not scored. Needs review: 3 (L06, L08, L12). Failed runs: 3.

### Simulating outcomes

These work **only in mock mode**. A real endpoint treats the addresses as ordinary ones.

| Form email | Mock response |
|---|---|
| `invalid@example.com` | 400 with an error on `email` and one on an unknown field |
| `server-error@example.com` | 500 |
| `flaky@example.com` | 500 once, then success: shows the retry keeping its ID |
| `timeout@example.com` | No reply, so the real 15 s timeout fires |
| Any other | Success after a short delay |

Dashboard states use a `mock` URL parameter, read once on page load and kept when filters change:

| Value | Effect |
|---|---|
| `empty` | No leads and no runs |
| `leads-error`, `runs-error` | That request fails |
| `refresh-error` | The first load works; every Refresh fails |
| `slow` | Responses take 5 seconds, to show loading states |
| `many` | The sample repeated to 60 leads and 70 runs with new IDs, to show paging. The expected results above do not apply. |

## Dependencies

React, Vite, TypeScript, Tailwind CSS, React Hook Form and Zod are **decided**. The rest are **proposed**.

| Package | Seen on npm, 23 Dec 2026 | Why |
|---|---|---|
| `react`, `react-dom` | 19.3.1 | Stack |
| `vite`, `@vitejs/plugin-react` | 8.4.5, 6.4.0 | Stack and its React support |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | Stack |
| `react-hook-form` | 7.94.0 | Stack |
| `zod` | 4.6.7 | Stack |
| `@hookform/resolvers` | 7.0.26 | Connects Zod to React Hook Form; writing the adapter gains nothing |
| `react-router` | 8.5.5 | Five routes, URL parameters, detail links. Hand-written history handling is easy to get wrong. |
| `typescript` | 6.0.3, not 7.1.2 | Decided by the owner |
| `vitest` | 5.1.2 | Uses the Vite config; tests the pure functions |
| `oxlint` | 1.99.0 | The Vite template's linter. Covers TypeScript, React hooks and accessibility in one package. |
| `@fontsource-variable/archivo`, `…/source-sans-3` | 5.3.1, 5.3.2 | Self-hosted fonts from the design system; no requests to a font host |
| `lucide-react` | 1.96.0 | Consistent accessible icons; only imported icons are bundled |

- TypeScript was held at 6.0 because `typescript-eslint` did not support 7. Oxlint has no such limit, so this can be reviewed later.
- `react-router` 8.5.5 declares Node 22.22.0 or later and React 19.2.7 or later.
- Template type packages (`@types/react`, `@types/react-dom`) come with these. Re-check versions and peer ranges at install.

**Rejected:**

| Kind | Reason |
|---|---|
| Component library | Few controls, mostly native elements; the design system would be spent overriding a library's look |
| Chart library | One chart of four bars, built in HTML and CSS |
| Data-fetching library | Two requests loaded once; see State |
| Table library | Four sortable columns and one page size; small pure functions cover it |
| Date library | `Intl.DateTimeFormat` handles Asia/Manila |
| Testing Library and a browser test runner | Component behavior is checked by hand for now. Add them if form regressions start slipping through. |

## Verification

Type check, lint, unit tests and build, then manual checks of each screen at mobile and desktop widths with the keyboard. Component behavior, accessibility and real webhook calls are not covered by the unit tests. Acceptance criteria are in [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md).

## To confirm later

| Item | Phase |
|---|---|
