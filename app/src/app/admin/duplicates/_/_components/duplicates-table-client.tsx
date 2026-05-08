"use client";

import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { useServerTable } from "@/lib/data-table/use-server-table";
import type { ServerTableState } from "@/lib/data-table/types";
import { columns } from "./columns";
import type { DuplicateRow } from "../_lib/duplicates.queries";

export interface DuplicatesTableClientProps {
  initialState: ServerTableState;
  rows: DuplicateRow[];
  rowCount: number;
}

export function DuplicatesTableClient({
  initialState,
  rows,
  rowCount,
}: DuplicatesTableClientProps) {
  const { isPending, searchInput, setSearchInput, pushState, resetAll } =
    useServerTable(initialState);

  const hasActiveFilters =
    initialState.globalFilter !== "" ||
    initialState.sorting.length > 0 ||
    Object.keys(initialState.columnFilters).length > 0;

  return (
    <DataTable<DuplicateRow>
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
          searchPlaceholder="Rechercher un email, téléphone, ou nom..."
          onReset={resetAll}
          hasActiveFilters={hasActiveFilters}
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
