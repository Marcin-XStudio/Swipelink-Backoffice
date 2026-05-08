import type { ServerTableState } from "./types";

/**
 * Server-side helper that turns the pagination + sort slice of a
 * `ServerTableState` into Prisma-flavored query args. The caller is
 * responsible for building the `where` clause from `globalFilter` and
 * `columnFilters` because filter mapping is workspace-specific (which
 * column does the search hit, what comparator does each filter use, etc).
 */
export type PrismaPaginationArgs = {
  skip: number;
  take: number;
  orderBy: Array<Record<string, "asc" | "desc">>;
};

export function paginationFromState(state: ServerTableState): PrismaPaginationArgs {
  return {
    skip: state.pageIndex * state.pageSize,
    take: state.pageSize,
    orderBy: state.sorting.map((sort) => ({
      [sort.id]: sort.desc ? "desc" : "asc",
    })),
  };
}

/** Total page count given a row count + state. Always at least 1. */
export function pageCountFromRowCount(rowCount: number, pageSize: number): number {
  return Math.max(1, Math.ceil(rowCount / pageSize));
}
