# File Conventions

## Folder Structure

Every route segment scopes its private code inside a `_/` folder:

```
src/app/dashboard/
  layout.tsx                    # Dashboard layout (async server component)
  (overview)/                   # Route group — no URL segment
    page.tsx
    loading.tsx
  some-feature/
    page.tsx
    loading.tsx
    _/
      _actions/
        create-item.action.ts
        delete-item.action.ts
      _components/
        item-form.tsx
        item-list.tsx
      _contexts/
        item-context.tsx
      _hooks/
        use-item-editor.ts
      _lib/
        item.queries.ts
        item.types.ts
      _schemas/
        item.schema.ts
  some-feature/[id]/
    page.tsx
    loading.tsx
    _/
      _actions/
      _components/
      _lib/
```

Only `page.tsx`, `loading.tsx`, `layout.tsx`, and `_/` exist at the route level. Nothing else.

Shared code lives in top-level directories:

```
src/
  components/ui/          shadcn/ui generated — never edit
  components/ui-custom/   Custom reusable wrappers
  hooks/                  Shared hooks
  lib/                    Shared utilities, safe-action builders
  types/                  Shared TypeScript types
```

### When code is consumed by two routes, promote it

Any module imported from two distinct route segments **must not live in a route's `_/`**. Move it up:
- UI components → `src/components/ui-custom/`
- Pure helpers / domain logic → `src/lib/`
- Shared types → `src/lib/*-types.ts` (re-exportable from route-scoped `*.queries.ts` for backward compat)

## File Naming

| Type | Filename | Export |
|---|---|---|
| Component | `item-card.tsx` | `export function ItemCard()` |
| Hook | `use-item-editor.ts` | `export function useItemEditor()` |
| Action | `create-item.action.ts` | `export const createItemAction` |
| Schema | `item.schema.ts` | `export const itemSchema` + `export type ItemValues` |
| Query | `item.queries.ts` | `export async function getItemById()` |
| Types | `item.types.ts` | `export type ItemWithRelations` |
| Constants | `item.constants.ts` | `export const ITEM_TYPES` |

## Multiple files per subfolder

A single route can have multiple files in each `_/` subfolder — one per action, schema, or component:

```
record/[itemId]/
  page.tsx
  loading.tsx
  _/
    _actions/
      upsert-record.action.ts
      delete-record.action.ts
    _schemas/
      upsert-record.schema.ts
      delete-record.schema.ts
    _lib/
      record.queries.ts      # multiple exported functions in one file is fine
    _components/
      record-form.tsx
```

All query functions for a single feature typically live in one `*.queries.ts` file. Types used exclusively by those queries can be co-located in the same file or in a `*.types.ts` file.

## Export Rules

- **Named exports everywhere** — components, hooks, utilities, types, schemas
- **No default exports** except: client factories
- Props interfaces: `ComponentNameProps`, defined directly above the component
- Types that combine models: intersection types in `_lib/*.types.ts`

```tsx
// Good
export function ItemCard({ item }: ItemCardProps) { ... }

// Bad
export default function ItemCard({ item }: ItemCardProps) { ... }
```
