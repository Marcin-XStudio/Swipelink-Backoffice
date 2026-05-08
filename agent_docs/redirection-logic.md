# Redirection Logic

## Current state

The boilerplate ships with a Supabase auth proxy at `src/proxy.ts` → `src/clients/supabase/middleware.ts`, but **no auth pages or `User` model are wired yet**. Until `/auth/login` exists, the middleware will redirect every request to a 404. Either:

1. Comment out the matcher in `src/proxy.ts` while building the first feature unauthenticated, OR
2. Port the auth flow first (recommended), then wire features behind it.

## Middleware (`src/clients/supabase/middleware.ts`)

Called by `src/proxy.ts` on every non-static request.

### Flow

```
Request
  │
  ├─ Static asset? (_next/*, favicon.ico, /api) → pass through
  │
  ├─ Unauthenticated?
  │     ├─ /auth/* → pass through (allow login page)
  │     └─ anything else → redirect to /auth/login
  │
  └─ Authenticated?
        ├─ /auth/* → redirect to / (can't access auth pages when logged in)
        └─ anything else → pass through
```

## Auth Routes

> **TBD — fill in as auth is ported from forestadmin.** Suggested baseline:
>
> | Route | Purpose | Auth required |
> |-------|---------|---------------|
> | `/auth/login` | Sign in (email/password) | No |
> | `/auth/callback` | OAuth / magic-link callback | No |
>
> Decide early whether self-registration is allowed or accounts are seeded by an admin.

## Login flow (template)

```
1. /auth/login
2. loginAction: supabase.auth.signInWithPassword()
3. On success: router.push("/")
```

## Supabase local configuration

`supabase/config.toml` must include the app URLs in `additional_redirect_urls`:

```toml
site_url = "http://127.0.0.1:3000"
additional_redirect_urls = ["http://localhost:3000/**", "http://127.0.0.1:3000/**"]
```

## DB trigger: user provisioning

When the auth flow is ported, define a trigger in `supabase/triggers.sql` that creates a `public."User"` row whenever a new `auth.users` row is inserted. Template:

```sql
INSERT INTO public."User" (id, email, created_at, updated_at)
VALUES (NEW.id::text, NEW.email, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;
```

If the domain has a tenant model (organization / team / workspace), the trigger should also seed a default tenant + membership row in the same statement so the user lands on a usable empty state.

> **Local dev:** Triggers are applied automatically by `pnpm supabase:start` and `pnpm migrate` (chained in `package.json`). They are NOT part of Prisma migrations because Prisma's shadow DB cannot see the `auth` schema.

## Adding new routes

- **New app page** (authenticated): No middleware changes needed. The middleware passes through any path that isn't `/auth/*` or `/` for authenticated users.
- **New auth page** (unauthenticated): Already allowed — middleware passes through all `/auth/*` for unauthenticated users.
