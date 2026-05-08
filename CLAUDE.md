# Swipelink Backoffice

Next.js port of the Swipelink Forest Admin self-hosted backoffice. We are
**replacing** the Forest agent (sibling repo at
`/Users/marcinwidz/Work/swipelink-backoffice/swipelink-backoffice/`, read-only)
with a custom admin app on top of the same Postgres database.

Stack: Next.js 16 / React 19 / Tailwind v4 / shadcn/ui / Prisma 7 /
TanStack Table / TanStack React Query / Supabase JS (anon + service-role).

All code lives in `app/`. Run all commands from there.

## Verify Your Work

```
pnpm build          # Must pass before any PR
pnpm lint           # ESLint is sole formatter (no Prettier)
pnpm dev            # Dev server
pnpm db:pull        # Re-introspect the live DB into src/prisma/schema.prisma
```

## Source of Truth

- **Forest agent (`/Users/marcinwidz/Work/swipelink-backoffice/swipelink-backoffice/`)** is the source of truth for *behavior* — ports of actions/fields/relations must read the original action file, not infer from the table name. Read `workspaces/<workspace>/...` directly.
- **The live Postgres `public` schema** is the source of truth for the *data model*. We are a CONSUMER — never write Prisma migrations from this app. When the upstream schema changes, run `pnpm db:pull` to re-introspect.
- **Do not** copy `@forestadmin/*` code; Forest's API is proprietary and we are replacing it.

## Database

```
pnpm db:pull         # prisma db pull (introspect) + prisma generate
pnpm generate        # prisma generate only (after manual schema edits or after db:pull)
```

- The live DB is shared with the Forest agent and other apps. We never own it.
- `DATABASE_URL` is the runtime URL (Supabase pooler is fine).
- `DIRECT_DATABASE_URL` is used by `prisma db pull` only.
- pgvector columns (5 of them, on `Company.embeddings` etc.) are skipped by the introspector — non-blocking; the port doesn't touch embeddings.

## Auth model

- Supabase Auth on the existing Supabase project.
- The proxy (`src/proxy.ts`) refreshes the session on every non-asset request and redirects unauthenticated visitors to `/auth/login`.
- The `app/src/app/admin/layout.tsx` calls `requireAdmin()` from `src/lib/auth/require-admin.ts`, which checks the user's email against `ADMIN_ALLOWLIST_EMAILS`. Non-allowlist users land on `/forbidden`.
- **No `User` table mirror.** Auth users live in Supabase `auth.users`; we never create a `public.User` row of our own. The Forest agent didn't use per-user permissions either — one allowlist of trusted operators is enough.

## Critical conventions

1. **CV file storage** — Supabase Storage, bucket `${RESUMES_BUCKET}` (default `resumes`), path = `Resume.bucket_path`. Upload uses `upsert: true`, `contentType: 'application/pdf'`, `cacheControl: '0'`. Public URL: `https://<SUPABASE_PROJECT_ID>.supabase.co/storage/v1/object/public/${RESUMES_BUCKET}/<bucket_path>`. Download = same URL with `?download=...`.

2. **SMS is queue-based** — actions write a `Message` row (`type='SENDING'`, `status='PENDING'`, `content`, `conversation_id`, `offer_id`). An external worker consumes and sends. Do NOT call any SMS API. Look up or create a `Conversation` per candidate before inserting the `Message`.

3. **GSM-7 sanitization** — port the `sanitizeForSms` function from `workspaces/suivi-des-personnes-contactees/send-first-sms-action.ts` as-is.

4. **Status enums** (hardcode these strings — counters and the Forest agent reference them):
   - `operational_status`: `EN_ATTENTE`, `A_RAPPELER`, `REPONDEUR_1`, `REPONDEUR_2`, `SMS_ENVOYE_1`, `SMS_ENVOYE_2`, `EN_ATTENTE_DU_CV`
   - `smartlink_status`: `PENDING`, `IN_PROGRESS`, `YES`, `NO`, `NO_RESPONSE`
   - `swipelink_validation` (on `Candidate_to_offer`): `PENDING`, `VALIDATED`, `REJECTED`
   - `source` (on `Candidate_to_offer`): `SMARTLINK`, `INTERNAL`, `EXTERNAL`
   - `Message.status`: `PENDING`, `SENT`, `DELIVERED`, `REJECTED`; `Message.type`: `SENDING`, `RECEPTION`; `Message.response_type`: `OUI`, `NON`, `PAS_COMPRIS`, `STOP`

5. **UI strings are French** — copy verbatim from the source action labels (`À rappeler`, `Envoyer SMS 1`, `Télécharger le CV`, etc.). The `resultBuilder.success(...)` strings are also in French.

6. **Smart-field translation patterns:**
   - **Alias smart field** (most of them) — Forest's `addField('Candidat', { dependencies: ['candidate:user:first_name', ...], getValues: ... })` is just a Prisma `select` projection or a derived column.
   - **Aggregate counters** (Offer / Collaborator_to_offer pipelines) — Forest's `aggregate(...)` with a multi-condition tree maps to Prisma `count({ where: ... })` or, for the four counters at once over a list of `Offer.id`s, a single SQL `GROUP BY offer_id` with `COUNT(*) FILTER (WHERE ...)`. Prefer the latter on list views to avoid N+1.
   - **Validation derived fields** (`raisons_manquantes` etc.) — pure JS over already-fetched relations; compute in the route handler, not in SQL.

7. **Inter-workspace deep link** — `personal-space`'s "Redirection" action used a Forest-specific URL with workspace UUID. Replace with `/admin/suivi-des-personnes-contactees?offer_id=<id>` and pre-filter the table.

## Key Architecture

- `@/*` maps to `src/*`
- Env validated in `src/env.ts` via `@t3-oss/env-nextjs` + Zod
- Server actions via `next-safe-action` with required `{ actionName }` metadata
- Two Supabase clients: anon (`server.ts`/`client.ts`/`middleware.ts`) for auth + RLS reads; service-role (`admin.ts`) for storage and SMS-queue inserts
- Prisma for all read/write against `public` tables
- TanStack Query owns client-side cache; TanStack Table owns the list-view primitive (`components/ui-custom/data-table/`)

## Critical Rules

- Named exports everywhere; no default exports except client factories (Prisma, Supabase clients)
- Route-scoped code goes in `_/` folders: `_actions/`, `_components/`, `_schemas/`, `_lib/`, `_hooks/`, `_contexts/`
- Never modify `src/components/ui/` (shadcn generated); custom wrappers go in `ui-custom/`
- Parallel independent async calls with `Promise.all`; never sequential awaits for independent work
- `await params` in pages — it's a Promise in Next.js 15+
- Use `.typo-*` classes from `globals.css` for typography; never hand-roll font sizes
- Use semantic color tokens (`bg-background`, `text-foreground`, `bg-primary`); never raw hex or Tailwind scales like `text-zinc-500` in components
- UI primitives: use shadcn/ui exclusively
- Filters and sorting go in URL search params, not client state

## Guardrails (Common Mistakes)

- Don't call SMS APIs directly — write to the `Message` queue
- Don't import `@/clients/supabase/admin` from a client component or anything that ends up in the public bundle
- Don't create new Prisma migrations — we are a consumer
- Don't put actions/schemas/components at the top level of a route — always under `_/`
- Don't add `"use client"` to pages or loading files — they are server components
- Don't forget `revalidatePath()` after mutations in server actions

## Post-Implementation Review ⚠️ MANDATORY

After every feature implementation, before the handoff brief, review every file in `agent_docs/` and update any that are now stale or incomplete. Do not skip a file because you "didn't touch that area" — side effects are common.

## Session Handoff Brief

After every feature implementation (or partial implementation of a plan), output a ready-to-paste brief for the next Claude session:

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
- File paths should be relative to `app/`.
- "What's left" must match the original plan exactly — do not reinterpret or expand scope.
- Keep each bullet to one line.

## Migration phases (locked plan)

- **Phase 0** ✅ Bootstrap (this commit): Prisma introspect, Supabase clients, allowlist auth gate, sidebar shell, six placeholder routes.
- **Phase 1** Generic list-view primitive (TanStack-Table, server-side pagination/sort/filter, row-action menu).
- **Phase 2** Read-only list views for all six workspaces in parallel — match Forest's column sets and aggregate counts.
- **Phase 3** Actions per workspace: personal-space → suivi-des-offres → validation-de-candidat → suivi-des-personnes-contactees → missing-informations → duplicates.
- **Phase 4** Parity check against the Forest agent.

## Deeper Context

Read the relevant file BEFORE starting work on that area:
- `agent_docs/architecture.md` — Source layout, client details, env vars
- `agent_docs/page-patterns.md` — Pages, loading skeletons, data queries
- `agent_docs/action-patterns.md` — Server actions, Zod schemas, client components
- `agent_docs/styling-guide.md` — Typography tokens, color tokens, shadcn usage rules
- `agent_docs/file-conventions.md` — Naming, export rules, folder structure
- `agent_docs/schema-patterns.md` — DB conventions (we are a consumer; introspect only)
- `agent_docs/business-logic.md` — Workspace inventory, status enums, action lists
- `agent_docs/redirection-logic.md` — Auth proxy + allowlist guard
