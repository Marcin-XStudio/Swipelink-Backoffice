# Swipelink Backoffice

Next.js port of the forestadmin-based Swipelink backoffice
(Next.js 16 · React 19 · Tailwind v4 · shadcn/ui · Prisma 7 · Supabase).

All code lives in `app/`. Run all commands from there.

## Verify Your Work

```
pnpm build          # Must pass before any PR
pnpm lint           # ESLint is sole formatter (no Prettier)
pnpm dev            # Dev server
```

## Source of Truth

**The forestadmin Swipelink backoffice (located outside this repo) is the source of truth for behavior.** Port features file-by-file as instructed. The Prisma data model (`app/src/prisma/schema.prisma`) is the local source of truth for the schema — it grows incrementally as features arrive. When in doubt about behavior, surface the gap and ask rather than invent.

## Database

```
pnpm migrate         # prisma migrate dev + applies supabase/triggers.sql (INTERACTIVE)
pnpm migrate:deploy  # prisma migrate deploy — applies existing migrations only, no triggers
pnpm generate        # Regenerate Prisma client
pnpm db:seed         # Seed local database
pnpm supabase:start  # Start local Supabase stack + applies supabase/triggers.sql
pnpm supabase:stop   # Stop local Supabase stack
```

- `pnpm migrate` and `pnpm migrate:deploy` are **not** equivalent:
  - `migrate` (= `prisma migrate dev`) detects schema drift, generates new migration files from `schema.prisma` changes, and prompts for migration names — it will hang silently in non-interactive contexts. It also runs `triggers.sql` afterward.
  - `migrate:deploy` (= `prisma migrate deploy`) only applies existing migration files — never creates new ones, never prompts, and does **not** run `triggers.sql`.
  - Use `migrate:deploy` in scripts/agent runs only when there are no pending schema changes to turn into a new migration, and you've applied `triggers.sql` separately (e.g. via `psql "$DATABASE_URL" -f supabase/triggers.sql`).
- Supabase auth triggers live in `supabase/triggers.sql` and are applied automatically by `pnpm migrate` and `pnpm supabase:start`. They are **not** a Prisma migration because Prisma's shadow DB can't see the `auth` schema. If you need to add/change a trigger, edit `supabase/triggers.sql` directly — do not create a Prisma migration for it.

## Dev login (UI verification)

> **TBD — fill in once auth is wired and `pnpm db:seed` provisions a deterministic dev user.** When you port the auth flow from forestadmin, replicate the Sk4B pattern: write a fixed coach/admin into `auth.users` + `auth.identities` with a bcrypt password so the normal email/password flow works locally. Until then, manual signup is the only way in.

## Key Architecture

- `@/*` maps to `src/*`
- Env validated in `src/env.ts` via `@t3-oss/env-nextjs` + Zod
- Server actions via `next-safe-action` with required `{ actionName }` metadata
- Supabase auth refresh runs in `src/proxy.ts` (Next.js middleware). **The matcher is empty by default** — restore it (template lives in the file) once `/auth/login` is wired and real Supabase keys are in `.env.local`.

## Critical Rules

- Named exports everywhere; no default exports except client factories
- Route-scoped code goes in `_/` folders: `_actions/`, `_components/`, `_schemas/`, `_lib/`, `_hooks/`, `_contexts/`
- Never modify `src/components/ui/` (shadcn generated); custom wrappers go in `ui-custom/`
- Parallel independent async calls with `Promise.all`; never sequential awaits for independent work
- `await params` in pages — it's a Promise in Next.js 15+
- No unnecessary local helpers; inline trivial expressions, extract genuinely complex logic to a separate module in `_lib/` or `src/lib/`
- Use `.typo-*` classes from `globals.css` for typography; never hand-roll font sizes
- Use semantic color tokens (`bg-background`, `text-foreground`, `bg-primary`); never raw hex or Tailwind scales like `text-zinc-500` in components
- UI primitives: use shadcn/ui exclusively; do not build custom buttons/inputs/dialogs/selects. Ask before creating a non-shadcn component
- Mobile-first responsive design: base styles target mobile, use `md:` / `lg:` to scale up for larger screens. Never write desktop-first styles that rely on overriding down with `sm:` or smaller breakpoints

## Guardrails (Common Mistakes)

- Don't use Prettier or format outside ESLint — ESLint is the sole formatter
- Don't put actions/schemas/components at the top level of a route — always under `_/`
- Don't add `"use client"` to pages or loading files — they are server components
- Don't forget `revalidatePath()` after mutations in server actions
- Don't create data-fetching functions as server actions — use plain async functions in `_lib/*.queries.ts` called from server components
- Don't use `useAction` for server-only data fetching — call query functions directly in async pages
- Filters and sorting go in URL search params, not client state

## Post-Implementation Review ⚠️ MANDATORY

After **every** feature implementation, **before the handoff brief**, review ALL of the following — not just the areas you think you touched:

### Agent docs (`agent_docs/`)
Read every file and update any that are now stale or incomplete:
- `architecture.md` — new route handlers, new clients, env vars, auth flows
- `business-logic.md` — access rules, workflow changes, status logic, UI constraints
- `page-patterns.md` — new page shapes, loading patterns, data fetching changes
- `action-patterns.md` — new action patterns, schema changes, middleware changes
- `styling-guide.md` — new tokens, component conventions
- `file-conventions.md` — new folder structures, naming rules
- `schema-patterns.md` — schema changes, new models, migration patterns
- `redirection-logic.md` — new redirects, guard changes

Do not skip a file because you "didn't touch that area" — side effects are common. Read, then update.

## Session Handoff Brief

After every feature implementation (or partial implementation of a plan), output a ready-to-paste brief for the next Claude session. Format:

```
## Session Handoff

**What was done**
- <bullet per meaningful change: file path + what changed and why>

**What's left** *(omit section if the plan is fully complete)*
- <bullet per remaining task, ordered by suggested execution sequence>

**Key context for next session**
- <anything non-obvious a fresh Claude needs to know: decisions made, tradeoffs, gotchas>
```

Rules:
- Always include this brief at the end of the response, even for small features.
- File paths should be relative to `app/` (e.g. `src/app/(dashboard)/...`).
- "What's left" must match the original plan exactly — do not reinterpret or expand scope.
- Keep each bullet to one line; link to files rather than repeating code.

## Deeper Context

Read the relevant file BEFORE starting work on that area:
- `agent_docs/architecture.md` — Source layout, client details, env vars
- `agent_docs/page-patterns.md` — Pages, loading skeletons, data queries
- `agent_docs/action-patterns.md` — Server actions, Zod schemas, client components, contexts, hooks
- `agent_docs/styling-guide.md` — Typography tokens, color tokens, shadcn usage rules
- `agent_docs/file-conventions.md` — Naming, export rules, folder structure
- `agent_docs/schema-patterns.md` — Prisma model conventions
- `agent_docs/business-logic.md` — Access rules, workflows (filled in as features ported)
- `agent_docs/redirection-logic.md` — Auth guards, redirects (filled in as auth wired)
