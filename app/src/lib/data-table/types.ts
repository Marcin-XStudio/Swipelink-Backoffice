/**
 * Single source of truth for the list-view primitive's state shape.
 *
 * Server components parse the URL into `ServerTableState`, fetch data, and
 * pass both into `<DataTable />`. The client side mirrors any user
 * interaction back into URL search params so the state is shareable +
 * survives reload.
 */

export type SortSpec = {
  /** Column id — must match a column in the `columns` array. */
  id: string;
  desc: boolean;
};

export type ColumnFilterValue = string | string[];

export type ServerTableState = {
  /** 0-indexed; URL `?page=N` is 1-indexed. */
  pageIndex: number;
  pageSize: number;
  sorting: SortSpec[];
  /** Free-text search; lives in `?q=...` */
  globalFilter: string;
  /** Per-column filters keyed by column id. URL keys are reserved column ids. */
  columnFilters: Record<string, ColumnFilterValue>;
};

export type PaginatedResult<TRow> = {
  rows: TRow[];
  rowCount: number;
};
