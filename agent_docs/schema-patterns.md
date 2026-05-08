# Schema & Database Patterns

## Core Principle: snake_case Everywhere

All identifiers that touch the database use `snake_case` — field names, column names, table names, Zod schema keys, domain types, and component props that carry DB data. There is no mapping layer; what you write in the schema is exactly what exists in the database.

## Consistency Through the Stack

The snake_case field name flows unchanged from DB to UI:

| Layer | Example |
|---|---|
| DB column | `first_name` |
| Schema field | `first_name` |
| Query select/return | `select: { first_name: true }` |
| Domain type | `type User = { first_name: string \| null }` |
| Zod schema | `z.object({ first_name: z.string() })` |
| Form register | `register("first_name")` |
| Component prop access | `user.first_name` |

No mapping, no conversion. One name, one shape, everywhere.

## Enums

- Enum type names: PascalCase (`ProjectStatus`, `MemberRole`).
- Enum values: UPPER_SNAKE_CASE (`ACTIVE`, `ARCHIVED`, `OWNER`).

## Action Schemas (Zod)

Zod schemas for server actions are placed in `_schemas/*.schema.ts`. Each file exports the schema and its inferred type:

```ts
import { z } from "zod";

export const upsertItemSchema = z.object({
  itemId: z.string().uuid().optional(), // present when editing existing
  parentId: z.string().uuid(),
  name: z.string().min(1),
  count: z.number().int().min(0),
});
export type UpsertItemValues = z.infer<typeof upsertItemSchema>;
```

Notes:
- All ID fields are `.string().uuid()` — validated at the boundary.
- A single route can have multiple schema files when it has multiple actions (e.g., `upsert-item.schema.ts` + `delete-item.schema.ts` in the same `_schemas/` folder).
- Include all IDs needed by the action for tenant guards and `revalidatePath` (e.g. parent ids), even if they're not directly used in the write query.
- When `itemId` is provided, the action performs an `update`; when absent, it performs a `create` — the standard upsert-by-optional-id pattern.

## Migrations

All schema changes go through Prisma. Never modify tables, columns, indexes, or constraints directly via raw SQL unless for:
- Privilege/grant statements
- Data migrations
- Database-specific features not covered by Prisma

### Soft delete pattern

For entities where the user needs to "remove" a row without losing history, use soft delete:

- Add a nullable `deleted_at DateTime?` column on the model.
- Add `@@index([tenant_scope_id, deleted_at])` so the default "visible rows" query stays indexed.
- **Every** `find*` on the model must include `deleted_at: null` in its `where` — including relation filters used from other queries. Missing a site silently leaks deleted rows into the UI.
- Delete actions: `prisma.<model>.update({ data: { deleted_at: new Date() } })` — never `.delete()`.
- Mutations (edit, duplicate, re-delete) must pre-check `deleted_at: null` via `findFirst` before proceeding, otherwise a client with a stale cached id could mutate a deleted row.

### Handcrafted migrations for non-trivial drops

`pnpm migrate` is non-interactive and will refuse to drop a NOT NULL column that still has data. When this happens, write the migration SQL by hand in `src/prisma/migrations/<timestamp>_<slug>/migration.sql` and apply with `pnpm migrate:deploy`. Patterns:

- When adding a new NOT NULL column to a populated table, add it with a temporary `DEFAULT`, then `ALTER COLUMN … DROP DEFAULT` in the same migration so new rows still require the value.
- When dropping an enum, drop every `ALTER TABLE … DROP COLUMN` that references it before `DROP TYPE`.
- Use `prisma migrate diff --from-config-datasource prisma.config.ts --to-schema` to generate a starting DDL template, then edit.

## Domain model

> **TBD as features are ported from forestadmin.** Document the model inventory here as it grows: tables/relations, enums, and any non-obvious patterns (renames, drops, computed fields). Keep entries concise — Prisma `schema.prisma` remains the source of truth; this section is the human-readable map.

Sections to add as the port progresses:
- **Tables / models** — name, purpose, key relations, soft-delete status.
- **Enums** — value lists with one-line semantics.
- **Computed fields** — fields that are NOT stored on the model and must be derived (point at the helper in `src/lib/`).
- **Indexes** — non-obvious composite indexes and why they exist.
- **Cascade rules** — `onDelete: Cascade | Restrict | SetNull` choices and their consequences.
