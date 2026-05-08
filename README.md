# Swipelink Backoffice Port

Next.js 16 port of the Swipelink forestadmin backoffice.

The Next.js application lives in [`app/`](./app). All pnpm commands (`dev`, `build`, `lint`, `migrate`, etc.) run from inside that folder.

See [`CLAUDE.md`](./CLAUDE.md) for conventions, and [`agent_docs/`](./agent_docs) for the architecture / patterns / styling guides used by Claude when porting features.

## Quick start

```bash
cd app
pnpm install        # installs deps + runs `prisma generate`
pnpm dev            # starts the dev server on http://localhost:3000
```

Database / Supabase scripts (`pnpm migrate`, `pnpm supabase:start`, etc.) require a populated `app/.env.local` — copy from `app/.env.example` and fill in real values.
