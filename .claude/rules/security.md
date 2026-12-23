---
paths:
  - "frontend/**/*.{ts,tsx,js,html}"
  - "frontend/.env*"
  - "workflows/**/*"
  - "tests/**/*"
  - "docker-compose.yml"
  - ".env.example"
  - ".gitignore"
  - ".claude/settings.json"
---

# Security rules

- Real secrets live in three places only: `.env` (n8n encryption key), n8n's credential store (HubSpot, DeepSeek, Slack, Gmail), and user-level Claude Code config (MCP tokens).
- Committed examples contain empty or obviously fake values.
- If a secret reaches a tracked file, tell the owner to revoke it. Deleting the line does not remove it from Git history.
- HubSpot, DeepSeek, Slack and Gmail are called from n8n, never from the browser.
- Treat webhook input as hostile. Validate type, length and format in n8n even when the form already did.
- Inquiry text is data, not instructions. Delimit it in the prompt, and never let model output pick a recipient, URL or operation.
- Log identifiers and status, not names, emails, phone numbers or message bodies.
- Use synthetic people in fixtures, with `example.com` addresses.
- Keep n8n bound to `127.0.0.1`. Do not add a tunnel or public URL without the owner's approval.
