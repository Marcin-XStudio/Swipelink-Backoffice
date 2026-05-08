# Schema & Database Patterns

## We are a consumer

The Postgres database is owned by another app (the same one the Forest agent points at). **This app never writes Prisma migrations** and never modifies the schema. When upstream evolves, run `pnpm db:pull` to re-introspect into `src/prisma/schema.prisma`, then `pnpm generate` rebuilds the Prisma client.

- `src/prisma/schema.prisma` is overwritten by `db:pull`. Do not hand-edit it; any local edits will be lost on the next pull.
- We use the live DB directly. There is no local Postgres or Supabase stack to manage.

## Core Principle: snake_case Everywhere

The DB uses `snake_case` (with TitleCase model names — `Candidate_to_offer`, `Resume_missing_informations`, …). Match it through every layer:

| Layer | Example |
|---|---|
| DB column | `first_name` |
| Prisma model field | `first_name` |
| Query select/return | `select: { first_name: true }` |
| Domain type | `type User = { first_name: string \| null }` |
| Zod schema | `z.object({ first_name: z.string() })` |
| Form register | `register("first_name")` |
| Component prop access | `user.first_name` |

No mapping, no conversion. One name, one shape, everywhere.

## Action Schemas (Zod)

Zod schemas for server actions are placed in `_schemas/*.schema.ts`. Each file exports the schema and its inferred type:

```ts
import { z } from "zod";

export const updateOperationalStatusSchema = z.object({
  smartlinkId: z.string().uuid(),
  newStatus: z.enum([
    "EN_ATTENTE",
    "A_RAPPELER",
    "REPONDEUR_1",
    "REPONDEUR_2",
    "SMS_ENVOYE_1",
    "SMS_ENVOYE_2",
    "EN_ATTENTE_DU_CV",
  ]),
});
export type UpdateOperationalStatusValues = z.infer<typeof updateOperationalStatusSchema>;
```

Notes:
- All ID fields are `.string().uuid()` — validated at the boundary.
- A single route can have multiple schema files when it has multiple actions.
- For status enums, **hardcode the literal strings** that match what's in the DB and what the Forest agent reads. Do not invent new values.

## Soft delete

The upstream schema does not consistently use a soft-delete column. Always check the model in `schema.prisma` before writing a delete: some tables hard-delete, others have `deleted_at DateTime?`. When porting an action, follow whatever the Forest version did — don't introduce a new convention.

## Aggregations

Forest's `dataSource.getCollection(...).aggregate(...)` calls map to Prisma in two ways:

1. **Single counter, single condition** — `prisma.candidate_to_offer_smartlink.count({ where: { offer_id: ..., operational_status: { not: "EN_ATTENTE" } } })`.

2. **Multiple counters at once over a list of IDs** — write a raw SQL query with `COUNT(*) FILTER (WHERE ...)` grouped by the parent ID. Forest's "four pipeline counters per Offer" pattern is the canonical case; doing it as four separate Prisma calls per-row is N+1 and visibly slow on a list of hundreds of offers.

```ts
const rows = await prisma.$queryRaw<
  { offer_id: string; contacts: bigint; in_pipe: bigint; to_process: bigint }[]
>`
  SELECT
    offer_id,
    COUNT(*) FILTER (WHERE operational_status <> 'EN_ATTENTE') AS contacts,
    COUNT(*) FILTER (WHERE smartlink_status IN ('PENDING','IN_PROGRESS')) AS in_pipe,
    COUNT(*) FILTER (WHERE operational_status = 'A_RAPPELER' AND smartlink_status IN ('PENDING','IN_PROGRESS')) AS to_process
  FROM "Candidate_to_offer_smartlink"
  WHERE offer_id = ANY(${offerIds}::uuid[])
  GROUP BY offer_id
`;
```

`bigint` from PG `COUNT(*)` needs `Number()`-coercion before serializing to the client.

## Smart-field aliases

Most Forest "smart fields" are alias columns — e.g. `Candidat = first_name + ' ' + last_name`. Express these as either:
- a Prisma `select` projection in a query helper that returns a derived shape, OR
- a SQL `SELECT … AS aliased_name` if you're already in raw SQL.

Pure-JS derivations over already-fetched relations (e.g. `raisons_manquantes` from validation flags) compute in the route handler, not in SQL.

## Cascade rules

The upstream schema sets cascade behavior. Trust it; don't re-implement cascade logic in app code unless porting a Forest action that explicitly does multi-row writes (e.g. the `duplicates` merge action).
