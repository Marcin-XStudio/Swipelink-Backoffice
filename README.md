# Swipelink Backoffice Port

Next.js port of the Swipelink Forest Admin self-hosted backoffice. We replace
the Forest agent with a custom Next.js admin app on top of the same Postgres DB.

The Next.js application lives in [`app/`](./app). All pnpm commands (`dev`,
`build`, `lint`, `db:pull`, etc.) run from inside that folder.

See [`CLAUDE.md`](./CLAUDE.md) for conventions, and [`agent_docs/`](./agent_docs)
for the architecture / patterns / business-logic docs that guide the port.

## Quick start

```bash
cd app
pnpm install        # installs deps + runs `prisma generate`
pnpm db:pull        # introspect the live DB into src/prisma/schema.prisma
pnpm dev            # starts the dev server on http://localhost:3000
```

You'll need `app/.env.local` populated with real Supabase + DB credentials —
copy from `app/.env.example` and fill in.
