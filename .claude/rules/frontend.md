---
paths:
  - "frontend/**/*.{ts,tsx,css,html}"
---

# Frontend rules

- TypeScript strict mode. No `any`; parse unknown data with Zod and infer types from the schema.
- Function components, one main component per file. Group files by feature (`landing`, `lead-form`, `dashboard`); share code only once two features use it.
- Forms use React Hook Form with a Zod resolver. Rules must match `docs/BUSINESS_RULES.md`.
- Accessibility: semantic elements, a visible label for every input, errors linked with `aria-describedby`, visible focus, full keyboard use.
- Build layouts from small screens up with Tailwind breakpoints.
- Keep webhook calls in one API module, not in components. Set a timeout and parse responses with Zod.
- Every request has loading, success and error states. Disable submit while pending, keep the user's input after an error, and reuse the same `submissionId` for an unchanged retry or after a 400. Create a new one if the payload changed after a server error (see `submissionId` in `docs/FRONTEND_ARCHITECTURE.md`).
- Everything in the bundle is public, including `VITE_` variables. No keys, tokens or CRM identifiers that grant access.
