# Page Patterns

## Pages (Server Components)

Pages are thin async server components. Never add `"use client"`. They follow this exact sequence:

1. Authenticate (when auth is implemented)
2. Await `params` (it's a Promise in Next.js 15+)
3. Fetch data via `_lib/` query functions (parallel with `Promise.all`)
4. Guard with `notFound()` if resource is missing
5. Return JSX, passing data down as props

```tsx
export default async function ItemPage({ params }: ItemPageProps) {
  const { id } = await params;
  const [item, relatedItems] = await Promise.all([
    getItem(id),
    getRelatedItems(id),
  ]);
  if (!item) { notFound(); }

  return (
    <main className="flex flex-1 flex-col gap-6 p-10">
      <ItemDetailCard item={item} />
      <RelatedItemsList items={relatedItems} />
    </main>
  );
}
```

### Suspense-islands variant (cacheComponents)

With `cacheComponents: true` (see `architecture.md`), pages that read cookies/auth must isolate the uncached reads behind a `<Suspense>`. Pattern:

```tsx
export default function ThingsPage() {
  return (
    <>
      <PageHeader title="Things" />
      <ThingsShell />                          {/* static shell */}
      <Suspense fallback={null}>
        <ThingsPageContent />                  {/* async */}
      </Suspense>
    </>
  );
}

async function ThingsPageContent() {
  const user = await getAuthenticatedUser();
  const orgId = await resolveOrgIdForUser(user.id);
  if (!orgId) redirect("/onboarding");
  return (
    <>
      <Suspense fallback={<FilterBarShell />}>
        <FilterBarAsync orgId={orgId} filters={filters} />
      </Suspense>
      <Suspense fallback={<ContentShell />}>
        <ThingsList orgId={orgId} filters={filters} />
      </Suspense>
    </>
  );
}
```

Rules:
- The outer page function is a **plain (non-async) server component** that renders only the static shell + `<Suspense>` wrappers. Any `await` must live inside a child component wrapped in Suspense.
- Resolve tenant/org IDs once at the page level (a `React.cache()`-wrapped helper), then pass them down. Cached queries take the resolved id as a parameter so the cache key stays stable across requests.
- Replace loose `<Skeleton>` placeholders with purpose-built shell components (kept next to the real component). Match the real layout so the swap is invisible.
- Builder/edit pages that read cookies inline must also wrap their `async` body in `<Suspense>` — Prisma queries racing against `cookies()` in a `Promise.all` trip the prerender guard. The default export is non-async and returns `<Suspense fallback={null}><EditPageContent params={params} /></Suspense>`; all awaits live in the inner `*Content` async function.
- Detail pages cache their queries with per-resource tags. The caller resolves the tenant id, calls `notFound()` if null, then passes the id + the route param into the cached query. See `architecture.md → Tag taxonomy`.

### Instant navigation (primary nav routes)

Primary nav routes can opt into `unstable_instant` so the cached static shell renders synchronously on client-side nav (no loading flash):

```ts
export const unstable_instant = {
  prefetch: "static",
  samples: [{ searchParams: { search: null } }],
};
```

Every searchParam the async children read must appear (as `null`) in at least one `samples` entry — otherwise Next throws `INSTANT_VALIDATION_ERROR` at runtime. Don't use `as const`.

Pages never:
- Import the database client directly — they call query functions from `_lib/`
- Contain business logic — they orchestrate and render
- Use `"use client"` — they are server components

## Loading Skeletons

Each `loading.tsx` mirrors the corresponding `page.tsx` layout exactly. Never add `"use client"`. Decompose into named skeleton functions that match the real component structure:

```tsx
function DetailCardSkeleton() {
  return (
    <div className="rounded-lg border border-neutral-200 p-6">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="mt-4 h-4 w-2/3" />
    </div>
  );
}

function ContentSkeleton() { /* ... */ }

export default function ItemLoading() {
  return (
    <main className="flex flex-1 flex-col gap-6 p-10">
      <DetailCardSkeleton />
      <ContentSkeleton />
    </main>
  );
}
```

Use `<Skeleton>` from `@/components/ui/skeleton`. Match dimensions of real components.

## Data Queries (`_lib/*.queries.ts`)

Plain async functions — NOT server actions. Called directly from server components. Tenant-scoped reads are wrapped with `"use cache"` + `cacheTag()` so results survive across requests:

```ts
import { cacheLife, cacheTag } from "next/cache";

export async function getThings(orgId: string, filters: Filters) {
  "use cache";
  cacheTag(`org:${orgId}:things`);
  cacheLife("minutes");
  return prisma.thing.findMany({ where: { org_id: orgId, ... } });
}
```

Rules:
- **Accept `orgId` (or whatever the tenant key is) as a parameter** for tenant-scoped data, not `userId`. Resolve it once at the page level so the cache key stays stable. Passing `userId` into a cached function poisons the cache key with cookie identity.
- Cached queries must not read cookies or auth inside the function body — those belong at the page level, above the cached boundary.
- Static reference queries use `cacheLife("hours")` or longer; tenant-scoped list queries use `cacheLife("minutes")`.
- Always `orderBy` for ordered collections.
- Return mapped domain types, not raw models when shapes differ.
- Types can be co-located in the same `*.queries.ts` file or extracted to `*.types.ts` if shared.

### Aggregation in queries

When you can't use SQL `GROUP BY` directly (Prisma doesn't expose it cleanly), fetch flat rows and aggregate in TypeScript. Keep the aggregation logic pure (no DB access) so it can live in a separate `*.aggregations.ts` file alongside the queries — easier to unit-test, and multiple widgets on the same page can share one fetch.

## Layouts

Layouts are async server components. A typical dashboard layout:
- Gates the section (auth check when implemented)
- Reads persistent UI state from cookies (e.g., sidebar state)
- Wraps children with providers and navigation chrome

### Persisting UI across sibling dynamic routes

Next.js layouts are **preserved** across navigation that only changes a *child* segment. Place the layout on the **parent** segment of the dynamic part, never on the dynamic segment itself, so chrome (e.g. a tab bar) stays mounted across navigation instead of flashing through `loading.tsx`:

- `parent/[id]/layout.tsx` ⇒ persisted across child navigation; only `{children}` suspends.
- `parent/[id]/[childId]/layout.tsx` ⇒ re-mounted whenever `[childId]` changes (useless for sibling persistence).

Pattern: have the parent `layout.tsx` fetch a lightweight nav query, then render a client breadcrumb/tab-bar that reads the active segment via `useParams()` and returns `null` on deeper child routes where the chrome would conflict with the child UI.

## List-row `⋮` actions menu (DropdownMenu + AlertDialog)

Pattern for per-row actions on a list of cards (edit / duplicate / soft-delete etc.). Prefer this over inline action icons — one tap target per card keeps the list calm and scales to N actions.

Shape:
- **Trigger:** `Button variant="ghost" size="icon"` containing `MoreVertical` from `lucide-react`, with an `aria-label` describing the target entity.
- **Content:** `DropdownMenuContent align="end"` so the menu anchors to the card's right edge.
- **Items:** one `DropdownMenuItem` per action. For navigational actions use `asChild` with a Next `<Link prefetch>`. For server actions, call the action directly from `onSelect`. Each item includes a lucide icon before the label.
- **Destructive item:** pass `variant="destructive"` to `DropdownMenuItem`. When the action needs confirmation, use `onSelect={(e) => { e.preventDefault(); setConfirmOpen(true); }}` — `preventDefault` keeps the dropdown from auto-closing before React mounts the dialog.
- **Confirmation:** controlled `AlertDialog` (`open` / `onOpenChange`) rendered as a sibling of the card. Title asks the question, description explains the consequence (and reversibility, for soft deletes). Footer: `AlertDialogCancel` + `AlertDialogAction` calling the action.
- **Optimistic feedback:** call `useAction` with a `toast.success(...)` `onSuccess`. The cache-tag invalidation in the server action triggers the list to refetch, so no manual `router.refresh()` is needed.
- **Disable during pending:** gate the trigger button `disabled` on an `isBusy = isA || isB` flag derived from every `useAction` hook on the card.

## Inline expansion with URL-driven open state

Pattern for collapsible cards on a list page where multiple cards can be open simultaneously and the open set survives reload + sharing.

Shape:
- **URL contract:** comma-separated IDs in a single param: `?open=id1,id2`. Empty set deletes the param entirely.
- **Server page** awaits `searchParams: Promise<{ open?: string }>`, parses into `Set<string>`, passes `defaultOpen={openSet.has(card.id)}` to each card.
- **Client card** wraps `Collapsible` (shadcn/Radix). `useState` is seeded from `defaultOpen`; `onOpenChange` reads current `?open`, adds/removes this card's id, joins with `,`, and `router.replace({ scroll: false })`. Delete the key when the resulting set is empty.
- **Trigger row:** `CollapsibleTrigger asChild` wraps a full-width button. A `ChevronDown` rotates 180° on `data-state=open` via Tailwind variants.
- **Collapsed preview:** keep a compact summary visible (e.g., bullet items) so the list is still scannable when nothing is expanded.
- **Expanded content:** render the full child cards inline. They can be plain server components composed by the parent server page; the client wrapper only owns the open/close state.

## URL-Driven Filters

When a page has search + filters, drive all filter state via URL search params. Never store filter values in React state:

- `searchParams` is awaited in the page (Next.js 15+, it's a Promise).
- Multi-select params can be `string | string[]` when using `?cat=A&cat=B` — always normalize with `Array.isArray`.
- The server page passes resolved params to query functions; client components only read/write via `router.push()` + `useSearchParams()`.
- Filter sheets use local state internally, then push to URL on "Apply".

### Debounced Search + URL Filters: the `isFirstRender` Pattern

When a component has both a debounced text input (e.g., search) and URL-driven filters, add an `isFirstRender` ref to prevent the debounce effect from firing on mount:

```tsx
const isFirstRender = useRef(true);
const searchParamsRef = useRef(searchParams);
searchParamsRef.current = searchParams; // keep ref current without adding to deps

useEffect(() => {
  if (isFirstRender.current) {
    isFirstRender.current = false;
    return; // skip debounce on mount — avoids reverting filter param changes
  }
  const timer = setTimeout(() => {
    const params = new URLSearchParams(searchParamsRef.current.toString());
    if (value) { params.set("search", value); } else { params.delete("search"); }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, 350);
  return () => clearTimeout(timer);
}, [value, pathname, router]); // searchParams NOT in deps
```

**Why:** Without the guard, when the filter sheet calls `router.push("/things")` to clear filters, the old 350ms debounce timer (started on mount) fires afterward and calls `router.replace("/things?cat=foo")` — reverting the navigation. The `isFirstRender` guard makes the mount-time timer a no-op.

**Also:** Use `searchParamsRef` instead of `searchParams` in the effect body — otherwise adding `searchParams` to deps creates an infinite loop.

## List-view primitive (`<DataTable />`)

The backbone of every workspace list page. TanStack-Table-backed, server-driven (pagination + sort + filters all live in URL search params). Lives at `src/components/ui-custom/data-table/` with helpers in `src/lib/data-table/`.

### URL contract

| Param | Meaning | Default |
|---|---|---|
| `?page=N` | 1-indexed page number | `1` |
| `?size=N` | Rows per page (1–200) | `20` |
| `?sort=col1:asc,col2:desc` | Multi-column sort, in the listed order | `none` |
| `?q=...` | Free-text search (debounced 350ms client-side, mapped to a `where` by the caller) | `""` |
| `?<column>=value[,value2]` | Column filter, keyed by column id; multi-value uses comma | `none` |

Default values are deleted from the URL by `applyTableStatePatch` so URLs stay tidy.

### Page shape

The server page is the single source of truth for state. It parses URL → state, fetches data, and hands both to a client `<DataTable />`.

```tsx
// app/admin/<workspace>/page.tsx
import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { parseServerTableState } from "@/lib/data-table/url-state";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import { columns } from "./_/_components/columns";
import { ThingTableClient } from "./_/_components/thing-table-client";
import prisma from "@/clients/prisma";

const FILTER_KEYS = ["status"] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const state = parseServerTableState(sp, FILTER_KEYS);
  const pageArgs = paginationFromState(state);

  const where = buildWhere(state); // workspace-specific
  const [rows, rowCount] = await Promise.all([
    prisma.thing.findMany({ ...pageArgs, where }),
    prisma.thing.count({ where }),
  ]);

  return <ThingTableClient initialState={state} rows={rows} rowCount={rowCount} />;
}
```

```tsx
// app/admin/<workspace>/_/_components/thing-table-client.tsx
"use client";

import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { useServerTable } from "@/lib/data-table/use-server-table";
import { columns } from "./columns";

export function ThingTableClient({ initialState, rows, rowCount }: Props) {
  const { isPending, searchInput, setSearchInput, pushState, resetAll } =
    useServerTable(initialState);

  const hasActive =
    initialState.globalFilter !== "" ||
    initialState.sorting.length > 0 ||
    Object.keys(initialState.columnFilters).length > 0;

  return (
    <DataTable
      data={rows}
      columns={columns}
      rowCount={rowCount}
      state={initialState}
      onStateChange={pushState}
      isPending={isPending}
      toolbar={
        <DataTableToolbar
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          onReset={resetAll}
          hasActiveFilters={hasActive}
        />
      }
      pagination={
        <DataTablePagination
          state={initialState}
          rowCount={rowCount}
          onStateChange={pushState}
        />
      }
    />
  );
}
```

### Rules

- **Server parses, client interacts.** The page passes `state` (parsed from the URL) to the client; user interactions call `pushState({ ... })` which replaces the URL. Next re-renders the page server-side with the new state.
- **Global search is debounced 350ms client-side**, then written to `?q=`. `useServerTable` owns the input value and the timer.
- **Column filters are workspace-specific.** The `<DataTable />` doesn't know which Prisma column each filter maps to — the page's `buildWhere(state)` does. Pass the relevant filter key list (`FILTER_KEYS`) into `parseServerTableState` so unrelated URL params are ignored.
- **Resetting page on filter/sort/size changes is automatic** — `useServerTable.pushState` resets `pageIndex` to 0 unless the patch explicitly sets `pageIndex`.
- **`isPending`** from `useTransition` toggles a low-opacity overlay so the user sees the table is refetching without a flash of empty state.
- **Row actions** use `<DataTableRowActions />` — list of `RowActionItem`s, each either a `Link` (`href`) or a server-action callback (`onSelect`). Destructive actions get `destructive: true`; confirmable ones supply a `confirm` block. The component owns the `AlertDialog` state.

### When NOT to use `<DataTable />`

- For aggregated dashboard tiles (counts, KPIs) — those are not paginated lists.
- For tree/expansion structures with non-tabular layouts — build a bespoke component.
- For mobile-first card lists — TanStack Table assumes a row/column shape.

## Dashboard Pattern (Filtered Aggregation View)

Reference shape for an investigative aggregation view — every widget reflects the **same active filter slice**:

1. **Server page** awaits `searchParams` + auth in parallel → `resolveTenantDefaults(userId)` (redirect if no tenant).
2. Parse URL params into a typed filter object via a Zod schema — every field has a `.catch()` default so invalid/missing params never throw.
3. Fetch **only the header-level** data (e.g. options for the inline filter bar) on the page itself. Everything else moves into a content server component wrapped in `<Suspense>`.
4. Feed raw rows into **pure aggregation functions** (`*-aggregations.ts`) — no DB access, easily unit-testable. Each widget gets a purpose-built shape.
5. All URL writes use `useSearchParams()` + `useRouter().replace()` inside `useTransition`. No local filter state on the page. Works with deep links and the back button.
6. Per-request dedup: tenant-resolution helpers wrapped in React's `cache()` so concurrent callers reuse the same Promise.

**Why pure aggregations?** Raw Prisma rows are queried once but used by multiple widgets. Doing the group-by in TypeScript keeps the page fast and the widgets trivially testable.

**Map serialization:** `Map<>` is not JSON-serializable across the server-client boundary. Convert to `Array<[K, V]>` on the server side and reconstruct as `Map` on the client.

## Global Top Bar Pattern (when a single persistent header makes sense)

When the app has a single persistent top bar mounted once in a parent layout, pages register their title/back/actions declaratively rather than rendering their own `<header>`:

- A module-level store (`store.ts`) holds the current config + `Set<listener>`.
- A `<TopBar>` (`"use client"`) reads via `useSyncExternalStore` and renders sticky chrome.
- A `<TopBarConfig />` (`"use client"`, effect-only) pushes props into the store and returns `null`.

Usage:

```tsx
export default async function MyPage() {
  return (
    <>
      <TopBarConfig
        title={entity.name}
        backHref="/parent"
        actions={<Button asChild><Link href="...">Edit</Link></Button>}
      />
      <MyPageContent />
    </>
  );
}
```

The store does **not** clear on unmount — during navigation A→B the child suspends and `loading.tsx` renders, so if A's config cleared the store on unmount the bar would flash empty. Instead it stays on A's config until B's `TopBarConfig` effect runs and overwrites. Loading skeletons must NOT include a top-bar skeleton.
