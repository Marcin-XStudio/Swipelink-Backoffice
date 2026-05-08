import { z } from "zod";
import type {
  ColumnFilterValue,
  ServerTableState,
  SortSpec,
} from "./types";

export const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 200;

const RESERVED_KEYS = new Set(["page", "size", "sort", "q"]);

const baseSchema = z.object({
  page: z.coerce.number().int().min(1).default(1).catch(1),
  size: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE)
    .catch(DEFAULT_PAGE_SIZE),
  sort: z.string().optional().catch(undefined),
  q: z.string().optional().catch(undefined),
});

function parseSort(raw: string | undefined): SortSpec[] {
  if (!raw) return [];

  return raw
    .split(",")
    .map((segment) => {
      const [id, dir] = segment.split(":");

      return { id: id ?? "", desc: dir === "desc" } satisfies SortSpec;
    })
    .filter((s) => s.id);
}

function pickFirst(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];

  return value;
}

/**
 * Parse a Next.js `searchParams` object (or a URLSearchParams) into a
 * `ServerTableState`. Pass `knownColumnFilterKeys` to whitelist which URL
 * params are treated as column filters — anything not in the reserved set
 * (`page` / `size` / `sort` / `q`) and not in the whitelist is ignored.
 *
 * Multi-value filter keys (`?status=A&status=B` or `?status=A,B`) are
 * normalized to `string[]`.
 */
export function parseServerTableState(
  searchParams: Record<string, string | string[] | undefined> | URLSearchParams,
  knownColumnFilterKeys: readonly string[] = [],
): ServerTableState {
  const raw =
    searchParams instanceof URLSearchParams
      ? Object.fromEntries(searchParams.entries())
      : searchParams;

  const base = baseSchema.parse({
    page: pickFirst(raw.page as string | string[] | undefined),
    size: pickFirst(raw.size as string | string[] | undefined),
    sort: pickFirst(raw.sort as string | string[] | undefined),
    q: pickFirst(raw.q as string | string[] | undefined),
  });

  const columnFilters: Record<string, ColumnFilterValue> = {};
  for (const key of knownColumnFilterKeys) {
    if (RESERVED_KEYS.has(key)) continue;
    const value = (raw as Record<string, string | string[] | undefined>)[key];
    if (value === undefined) continue;

    if (Array.isArray(value)) {
      const list = value.flatMap((v) => v.split(",")).filter(Boolean);
      if (list.length > 0) columnFilters[key] = list;
      continue;
    }

    if (value.includes(",")) {
      const list = value.split(",").filter(Boolean);
      if (list.length > 0) columnFilters[key] = list;
      continue;
    }

    if (value !== "") columnFilters[key] = value;
  }

  return {
    pageIndex: base.page - 1,
    pageSize: base.size,
    sorting: parseSort(base.sort),
    globalFilter: base.q ?? "",
    columnFilters,
  };
}

/**
 * Apply a partial state patch on top of the current URLSearchParams, returning
 * a new URLSearchParams. Default values are deleted from the URL so it stays
 * tidy. The caller chooses whether to push or replace; this helper is pure.
 */
export function applyTableStatePatch(
  current: URLSearchParams,
  patch: Partial<ServerTableState>,
): URLSearchParams {
  const next = new URLSearchParams(current);

  if (patch.pageIndex !== undefined) {
    if (patch.pageIndex === 0) next.delete("page");
    else next.set("page", String(patch.pageIndex + 1));
  }

  if (patch.pageSize !== undefined) {
    if (patch.pageSize === DEFAULT_PAGE_SIZE) next.delete("size");
    else next.set("size", String(patch.pageSize));
  }

  if (patch.sorting !== undefined) {
    if (patch.sorting.length === 0) next.delete("sort");
    else
      next.set(
        "sort",
        patch.sorting
          .map((s) => `${s.id}:${s.desc ? "desc" : "asc"}`)
          .join(","),
      );
  }

  if (patch.globalFilter !== undefined) {
    if (!patch.globalFilter) next.delete("q");
    else next.set("q", patch.globalFilter);
  }

  if (patch.columnFilters !== undefined) {
    for (const [key, value] of Object.entries(patch.columnFilters)) {
      if (RESERVED_KEYS.has(key)) continue;
      if (
        value === undefined ||
        value === "" ||
        (Array.isArray(value) && value.length === 0)
      ) {
        next.delete(key);
      } else if (Array.isArray(value)) {
        next.set(key, value.join(","));
      } else {
        next.set(key, value);
      }
    }
  }

  return next;
}
