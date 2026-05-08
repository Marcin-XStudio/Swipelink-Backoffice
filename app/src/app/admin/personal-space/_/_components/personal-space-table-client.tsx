"use client";

import { DataTable } from "@/components/ui-custom/data-table/data-table";
import { DataTablePagination } from "@/components/ui-custom/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/ui-custom/data-table/data-table-toolbar";
import { useServerTable } from "@/lib/data-table/use-server-table";
import type { ServerTableState } from "@/lib/data-table/types";
import { columns } from "./columns";
import type { CollaboratorOfferRow } from "../_lib/personal-space.queries";

export interface PersonalSpaceTableClientProps {
  initialState: ServerTableState;
  rows: CollaboratorOfferRow[];
  rowCount: number;
}

export function PersonalSpaceTableClient({
  initialState,
  rows,
  rowCount,
}: PersonalSpaceTableClientProps) {
  const { isPending, searchInput, setSearchInput, pushState, resetAll } =
    useServerTable(initialState);

  const hasActiveFilters =
    initialState.globalFilter !== "" ||
    initialState.sorting.length > 0 ||
    Object.keys(initialState.columnFilters).length > 0;

  return (
    <DataTable<CollaboratorOfferRow>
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
          searchPlaceholder="Rechercher une offre..."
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
