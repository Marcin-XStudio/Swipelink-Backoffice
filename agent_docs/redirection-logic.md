# Redirection & Auth Gating

## Two-layer gate

1. **Proxy** (`src/proxy.ts` → `src/clients/supabase/middleware.ts`) — runs on every non-asset request.
   - Refreshes the Supabase session.
   - Unauthenticated visitors hitting anything other than `/auth/*` are redirected to `/auth/login`.
   - Authenticated visitors hitting `/auth/*` are redirected to `/admin`.
   - Static assets (`_next/*`, favicon, image extensions) pass through.
   - The proxy does **not** check the email allowlist — it only knows "is there a session?".

2. **Allowlist** (`src/lib/auth/require-admin.ts`) — called from `src/app/admin/layout.tsx`.
   - Reads the Supabase user via the SSR cookie client.
   - If `user.email` is not in `ADMIN_ALLOWLIST_EMAILS` → `redirect("/forbidden")`.
   - Wrapped in `React.cache()` so the layout + page can both call it without an extra round-trip.

## Flow

```
Request
  │
  ├─ Static asset?  → pass through
  │
  ├─ Unauthenticated?
  │     ├─ /auth/*      → pass through (login page)
  │     ├─ /forbidden   → redirected to /auth/login (no session yet)
  │     └─ anything else → redirect to /auth/login
  │
  └─ Authenticated?
        ├─ /auth/*      → redirect to /admin
        ├─ /admin/*     → admin layout calls requireAdmin()
        │                 ├─ email in allowlist → render
        │                 └─ email NOT in allowlist → redirect to /forbidden
        ├─ /forbidden   → render (always reachable for authenticated users)
        └─ anything else → pass through (only /admin is gated by the layout)
```

## Routes

| Route | Auth required | Allowlist required | Notes |
|---|---|---|---|
| `/auth/login` | No | — | Email + password form. |
| `/auth/logout` | (any) | — | POST handler that signs out and redirects to `/auth/login`. |
| `/forbidden` | Yes (proxy) | No | 403 page for users not on the allowlist. |
| `/admin` | Yes | Yes | Redirects to `/admin/personal-space`. |
| `/admin/<workspace>` | Yes | Yes | Layout calls `requireAdmin()`. |

## Login flow

```
1. /auth/login
2. loginAction (next-safe-action wrapper around supabase.auth.signInWithPassword)
3. On success → redirect("/admin")
4. /admin → redirect("/admin/personal-space")
5. /admin/personal-space → admin layout calls requireAdmin()
     ├─ allowlisted → page renders
     └─ not allowlisted → redirect("/forbidden")
```

## Adding new admin routes

- Create the page at `src/app/admin/<segment>/page.tsx`. The shared `admin/layout.tsx` already runs `requireAdmin()`; no per-page guard needed.
- Add a sidebar entry in `src/components/ui-custom/admin-sidebar.tsx`.

## Adding non-admin authenticated routes

If you ever need an authenticated route OUTSIDE `/admin/*` (e.g. a public-ish landing page), it lives outside `src/app/admin/` and does **not** get the allowlist check — only the proxy's session refresh applies.

## Local dev — getting in

You need a Supabase auth user whose email is in `ADMIN_ALLOWLIST_EMAILS`. Two options:

1. **Use an existing user.** Sign in with credentials of any account whose email you've added to `ADMIN_ALLOWLIST_EMAILS` in `.env.local`.
2. **Provision a fresh user.** Use the Supabase dashboard (or the service-role admin API) to create a user, then add that email to `ADMIN_ALLOWLIST_EMAILS`.

There is no self-registration flow in this app. The Forest agent didn't have one either.
