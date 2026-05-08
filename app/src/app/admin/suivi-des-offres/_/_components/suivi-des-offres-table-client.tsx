"use client";

import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { useServerTable } from "@/lib/data-table/use-server-table";
import type { ServerTableState } from "@/lib/data-table/types";
import { columns } from "./columns";
import type { OfferRow } from "../_lib/suivi-des-offres.queries";

export interface SuiviDesOffresTableClientProps {
  initialState: ServerTableState;
  rows: OfferRow[];
  rowCount: number;
}

export function SuiviDesOffresTableClient({
  initialState,
  rows,
  rowCount,
}: SuiviDesOffresTableClientProps) {
  const { isPending, searchInput, setSearchInput, pushState, resetAll } =
    useServerTable(initialState);

  const hasActiveFilters =
    initialState.globalFilter !== "" ||
    initialState.sorting.length > 0 ||
    Object.keys(initialState.columnFilters).length > 0;

  return (
    <DataTable<OfferRow>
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
          searchPlaceholder="Rechercher une offre ou organisation..."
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
