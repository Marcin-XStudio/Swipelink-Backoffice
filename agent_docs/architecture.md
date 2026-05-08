# Architecture

## Source Layout (`src/`)

```
app/          Next.js App Router — pages, layouts, route segments
components/   ui/ (shadcn generated), ui-custom/ (custom wrappers), forms/
hooks/        Shared hooks
lib/          Shared utilities, safe-action builders
types/        Shared TypeScript types
clients/      Prisma + Supabase client factories
prisma/       schema.prisma, migrations, generated client
proxy.ts      Next.js middleware (Supabase session refresh)
env.ts        Type-safe env validation (@t3-oss/env-nextjs + Zod)
```

## Next.js Configuration (`next.config.ts`)

- `reactCompiler: true` — React Compiler is on (requires `babel-plugin-react-compiler`). Don't hand-roll `useMemo`/`useCallback` on new code; let the compiler memoize.
- `cacheComponents: true` — top-level (NOT under `experimental`). Enables `"use cache"`, `cacheTag()`, `cacheLife()`. **Strict mode**: every uncached dynamic read (cookies, Prisma, `new Date()`, `Math.random()`) must sit inside a `<Suspense>` boundary or a `"use cache"` function. Break the rule and `pnpm build` fails with "used X before accessing Request data".
- `experimental.staleTimes: { dynamic: 60, static: 300 }` — router cache TTL.
- `modularizeImports` narrows barrel imports to per-member subpaths. Currently active: `date-fns`. When adding a new entry, verify the target package actually ships per-member ESM files (`ls node_modules/<pkg>/dist/esm/`); some packages (lucide-react, recharts) bundle everything into a single file and break the build.
- Bundle analyzer is wired via `@next/bundle-analyzer`; run `ANALYZE=true pnpm build` to inspect chunks.
- Real-user Web Vitals are captured via `<SpeedInsights />` mounted in `src/app/layout.tsx` (`@vercel/speed-insights`).
- Heavy client-only chart libs (recharts, etc.) ship behind `next/dynamic({ ssr: false })` at the consuming component boundary. The lazy boundary lives at the feature, not in the shadcn `ui/chart.tsx` wrapper (never modify shadcn).

## Cross-Request Caching (Cache Components)

Data-fetching queries (`_lib/*.queries.ts`) are wrapped with `"use cache"` + `cacheTag()` so results survive across requests. Mutations bust the tags via `updateTag()` (Next 16 RYOW variant; single-arg).

### Tag taxonomy

> **TBD as features are ported.** Use a two-tier scheme — **list** (org-wide) and **resource** (per-entity) — so a single mutation busts only the narrowest tag and keeps warm cache elsewhere. Static reference data gets its own un-busted tag.
>
> Template:
>
> | Tag | Written by | Busted on |
> |---|---|---|
> | `org:${orgId}:things` | `getThings*` | save / delete thing |
> | `org:${orgId}:thing:${thingId}` | `getThingById` | update / delete thing |

### Query pattern

```ts
import { cacheLife, cacheTag } from "next/cache";

export async function getThings(orgId: string, filters: Filters) {
  "use cache";
  cacheTag(`org:${orgId}:things`);
  cacheLife("minutes");
  return prisma.thing.findMany({ where: { org_id: orgId, ... } });
}
```

**Tenant ids must be passed in as parameters** — do not resolve them from cookies inside a cached function. Cookies are dynamic and would poison the cache key. Resolve once at the page level (a `React.cache()`-wrapped helper) and pass the resolved string down.

### Suspense islands

With `cacheComponents: true`, every page must either be fully cached or split into islands where each uncached await sits inside its own `<Suspense>`. Pattern:

```tsx
export default function ThingsPage() {
  return (
    <>
      <PageHeader title="Things" />
      <ThingsShell />                {/* static shell, painted immediately */}
      <Suspense fallback={null}>
        <ThingsListAsync />          {/* async, reads cookies + Prisma */}
      </Suspense>
    </>
  );
}
```

Dynamic edit pages follow the same shape — the default export is a non-async function that returns `<Suspense fallback={null}><EditPageContent params={params} /></Suspense>`. All awaits (auth, params, Prisma) live inside the inner `*Content` async function.

### Instant client navigation

Primary nav routes can opt into `unstable_instant` so the cached static shell renders synchronously on client-side nav (no loading flash):

```ts
export const unstable_instant = {
  prefetch: "static",
  samples: [{ searchParams: { search: null } }],
};
```

- **Every** searchParam the async children read must appear (as `null`) in at least one `samples` entry; omitting one triggers `INSTANT_VALIDATION_ERROR` at runtime.
- Do **not** use `as const` on the config — Next's AST extractor rejects TS assertions.
- `experimental.ppr` / `export const experimental_ppr` are removed in Next 16 (`cacheComponents: true` is the PPR opt-in).

## Environment Variables

Validated in `src/env.ts` with `@t3-oss/env-nextjs` + Zod. All defined in `.env.local` (gitignored). Import as `import { env } from "@/env"`.

Currently declared:

| Var | Scope | Notes |
|---|---|---|
| `DATABASE_URL` | server | Postgres URL Prisma uses at runtime (Supabase pooler is fine) |
| `DIRECT_DATABASE_URL` | server | Direct/session-pooler URL — used by `prisma db pull` only |
| `SUPABASE_PROJECT_ID` | server | Used to build public storage URLs (`https://<id>.supabase.co/...`) |
| `SUPABASE_SERVICE_ROLE_KEY` | server | Service-role key, used by `@/clients/supabase/admin` |
| `RESUMES_BUCKET` | server | Supabase Storage bucket for CV files (default `resumes`) |
| `ADMIN_ALLOWLIST_EMAILS` | server | Comma-separated; Zod-transformed into `string[]`. Gates `/admin/*` |
| `NEXT_PUBLIC_SUPABASE_URL` | client | Public Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client | Anon key |
| `NEXT_PUBLIC_APP_URL` | client (optional) | Used for absolute URLs |
| `VERCEL_URL` | server (optional) | Auto-set in Vercel deployments |

## Safe Actions

Base client in `src/lib/safe-actions/safe-actions.ts`:
- `action` — base client (extend with auth middleware as needed)
- `ActionError` class — `new ActionError("internal message", "user-facing message")`
- Metadata schema requires `{ actionName: string }`

For actions running inside `/admin/*`, the `requireAdmin()` helper (`src/lib/auth/require-admin.ts`) resolves the session inside the leaf action when the user id is needed. There is no per-tenant context to inject because the app is single-tenant (one allowlist of trusted operators).

## Clients

| Client | Path | Use |
|--------|------|-----|
| Prisma singleton | `src/clients/prisma/prisma.ts` | Server-side DB queries (default export) |
| Supabase server (anon) | `src/clients/supabase/server.ts` | Server components, page-level session reads (default export) |
| Supabase browser (anon) | `src/clients/supabase/client.ts` | Client components: OAuth, session exchange (default export) |
| Supabase middleware (anon) | `src/clients/supabase/middleware.ts` | Proxy/middleware session refresh |
| Supabase admin (service-role) | `src/clients/supabase/admin.ts` | Server-only. Storage uploads (CVs) + SMS-queue inserts (`Message`/`Conversation`). Never import from a client component. |

## Next.js 16 / Turbopack Caveats

### `proxy.ts` replaces `middleware.ts`

Next.js 16 uses `src/proxy.ts` instead of `src/middleware.ts`. The proxy calls `updateSession()` from `src/clients/supabase/middleware.ts`.

### `"use server"` module rules

Only leaf action files (`_actions/*.action.ts`) should have `"use server"`. Utility modules must NOT have it:

- `src/lib/safe-actions/safe-actions.ts` — NO `"use server"` (exports `action` client + `ActionError` class)
- Any future `src/lib/safe-actions/authenticated-actions/*.ts` — NO `"use server"`
- `src/app/*/_actions/*.action.ts` — YES `"use server"` (leaf action files)

If a utility module has `"use server"`, importing it from another `"use server"` file causes Turbopack to treat it as a server action reference, breaking non-function exports.

### Dynamic imports in server actions

Top-level `import` of Prisma or `createSSClient` in `"use server"` files can cause Turbopack bundling errors. If you hit one, switch to dynamic imports inside the action body:

```tsx
"use server";
export const myAction = action
  .schema(mySchema)
  .action(async ({ parsedInput }) => {
    const { default: prisma } = await import("@/clients/prisma/prisma");
    // use prisma...
  });
```

`createSSClient` (uses `cookies()` from `next/headers`) cannot be dynamically imported in server actions at all. Workaround: pass the userId from a server component prop and use only Prisma in the action.

## Auth

- Two-layer gate: proxy refreshes the session and bounces unauthenticated visitors to `/auth/login`; the `admin/layout.tsx` calls `requireAdmin()` to enforce the email allowlist.
- **No `public.User` mirror.** Auth users live in Supabase `auth.users`; there is no `User` table in the public schema we maintain. The Forest agent has its own `User` table (created by the upstream Swipelink app, not us); query it via Prisma for joins, but never `INSERT` / `UPDATE` from this app — we are a consumer.
- See `agent_docs/redirection-logic.md` for the full flow.

## Route Groups & Shared Layouts

When UI elements are identical across sibling routes, lift them into a shared `layout.tsx` so Next.js keeps them mounted during navigation. Only the varying content below reloads via `{children}`.

Rules:
1. Before building a new page, check if it shares persistent UI with a sibling route. If yes, create or extend a layout.
2. Use **route groups** `(groupName)/` when the layout only applies to a subset of sibling routes.
3. Wrap shared data-fetching functions with `React.cache()` so the layout and page deduplicate within the same request.
4. Loading files (`loading.tsx`) inside the group must NOT include skeletons for layout-level content — only for the `{children}` portion.

## Route Inventory

> **TBD as features are ported from forestadmin.** Maintain this section as a top-down map of every route, its data dependencies, and the components/actions it owns. Keep entries one-line where possible; expand only routes with non-obvious data flow.
