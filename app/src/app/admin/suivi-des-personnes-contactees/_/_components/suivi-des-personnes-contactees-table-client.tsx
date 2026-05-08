"use client";

import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { useServerTable } from "@/lib/data-table/use-server-table";
import type { ServerTableState } from "@/lib/data-table/types";
import { columns } from "./columns";
import type { SmartlinkRow } from "../_lib/suivi-des-personnes-contactees.queries";

export interface SuiviDesPersonnesContacteesTableClientProps {
  initialState: ServerTableState;
  rows: SmartlinkRow[];
  rowCount: number;
}

export function SuiviDesPersonnesContacteesTableClient({
  initialState,
  rows,
  rowCount,
}: SuiviDesPersonnesContacteesTableClientProps) {
  const { isPending, searchInput, setSearchInput, pushState, resetAll } =
    useServerTable(initialState);

  const hasActiveFilters =
    initialState.globalFilter !== "" ||
    initialState.sorting.length > 0 ||
    Object.keys(initialState.columnFilters).length > 0;

  return (
    <DataTable<SmartlinkRow>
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
          searchPlaceholder="Rechercher un candidat ou une offre..."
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
