---
name: project-planning
description: Plan a RevFlow feature or phase before any code or workflow is written. Use when starting a new phase, when a request touches more than one component, or when the owner asks for a plan, scope or acceptance criteria.
argument-hint: "[feature or phase]"
---

# Project planning

Produce a plan the owner can approve or correct in one read. Do not implement during this skill.

1. **Inspect.** Read `docs/DEVELOPMENT_PLAN.md` for the phase, then the files the change will touch. Note where the docs and the code disagree.
2. **State the requirement** in one or two sentences: who does what, and what they get. Separate what the owner asked for from what you are assuming.
3. **List dependencies.** Accounts, credentials, earlier phases, field names, other components. Mark each as ready, missing or unknown.
4. **Name scope risks.** Say what could make this grow and where you will stop. Anything outside the phase goes in a "Not now" list.
5. **Propose the smallest plan that works.** Order the steps so that each one can be checked. For each new dependency or abstraction, say what breaks without it; if nothing does, drop it.
6. **Write acceptance criteria** as things that can be observed. "Submitting the same form twice leaves one HubSpot contact" works; "duplicates are handled" does not.
7. **Define tests** for each criterion, including at least one failure case. Use the `test-planning` skill for larger features.

## Output

- Goal
- Assumptions and open decisions (only decisions the owner must make, each with a recommendation)
- Steps, with the files or workflows affected
- Acceptance criteria and the test for each
- Not now
