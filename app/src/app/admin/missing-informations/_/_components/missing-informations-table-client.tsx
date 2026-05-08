"use client";

import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { useServerTable } from "@/lib/data-table/use-server-table";
import type { ServerTableState } from "@/lib/data-table/types";
import { columns } from "./columns";
import type { MissingInformationsRow } from "../_lib/missing-informations.queries";

export interface MissingInformationsTableClientProps {
  initialState: ServerTableState;
  rows: MissingInformationsRow[];
  rowCount: number;
}

export function MissingInformationsTableClient({
  initialState,
  rows,
  rowCount,
}: MissingInformationsTableClientProps) {
  const { isPending, searchInput, setSearchInput, pushState, resetAll } =
    useServerTable(initialState);

  const hasActiveFilters =
    initialState.globalFilter !== "" ||
    initialState.sorting.length > 0 ||
    Object.keys(initialState.columnFilters).length > 0;

  return (
    <DataTable<MissingInformationsRow>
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
          searchPlaceholder="Rechercher dans le CV..."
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
