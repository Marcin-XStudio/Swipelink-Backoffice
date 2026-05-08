# Business Logic

> **TBD — fill in as features are ported from the forestadmin Swipelink backoffice.** This file is the human-readable map of *what the app does and why*, not *how it's implemented* (that goes in the other agent_docs files).

## What to capture here

For every feature ported, document the following so future agents can make correct judgement calls without reverse-engineering the code:

### Domain glossary
- Entities, the names users see for them, and the names the schema uses.
- Relationships between entities in plain English ("a coach owns many teams; a team has many players").

### Access rules
- Who can see what (per role / membership / status).
- What happens when access is denied (404 vs. redirect vs. error).
- Cross-tenant guards: every Prisma query that touches user data must be scoped to the active tenant — list the scope key here (`team_id`, `org_id`, `workspace_id`, …).

### Workflows / state machines
- Status transitions for any entity that has a lifecycle (draft → published → archived, etc.).
- Triggers that move state forward (user action vs. cron vs. external event).
- Side effects on transition (notifications, related-row mutations, cache invalidation).

### UI constraints
- Rules that aren't enforced by the schema but the UI must respect (e.g. "you can't add a child after the parent is published").
- Form-level validations that go beyond Zod's structural checks.

### Edge cases / "watch out"
- Behaviors that surprise people coming from the forestadmin original.
- Known divergences from forestadmin (intentional simplifications, deferred features).

## Source of truth

When this file conflicts with code, **the code wins** and this file is the bug. Keep it tight and update it during the post-implementation review (see `CLAUDE.md → Post-Implementation Review`).
