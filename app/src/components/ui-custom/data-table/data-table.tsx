"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ServerTableState } from "@/lib/data-table/types";

export interface DataTableProps<TData, TValue = unknown> {
  data: TData[];
  columns: ColumnDef<TData, TValue>[];
  rowCount: number;
  state: ServerTableState;
  onStateChange: (patch: Partial<ServerTableState>) => void;
  toolbar?: ReactNode;
  pagination?: ReactNode;
  emptyMessage?: string;
  isPending?: boolean;
}

export function DataTable<TData, TValue = unknown>({
  data,
  columns,
  rowCount,
  state,
  onStateChange,
  toolbar,
  pagination,
  emptyMessage = "Aucun résultat.",
  isPending,
}: DataTableProps<TData, TValue>) {
  const sorting: SortingState = state.sorting.map((s) => ({
    id: s.id,
    desc: s.desc,
  }));
  const paginationState: PaginationState = {
    pageIndex: state.pageIndex,
    pageSize: state.pageSize,
  };

  const table = useReactTable<TData>({
    data,
    columns,
    rowCount,
    state: { sorting, pagination: paginationState },
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    onSortingChange: (updater: Updater<SortingState>) => {
      const next =
        typeof updater === "function" ? updater(sorting) : updater;

      onStateChange({
        sorting: next.map((s) => ({ id: s.id, desc: s.desc })),
      });
    },
    onPaginationChange: (updater: Updater<PaginationState>) => {
      const next =
        typeof updater === "function" ? updater(paginationState) : updater;

      onStateChange({
        pageIndex: next.pageIndex,
        pageSize: next.pageSize,
      });
    },
    getCoreRowModel: getCoreRowModel(),
  });

  const colCount = table.getVisibleLeafColumns().length;

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        isPending && "opacity-60 transition-opacity",
      )}
    >
      {toolbar}
      <div className="border-border bg-card rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sortedDir = header.column.getIsSorted();

                  return (
                    <TableHead
                      key={header.id}
                      className={cn(
                        canSort && "cursor-pointer select-none",
                      )}
                      onClick={
                        canSort
                          ? header.column.getToggleSortingHandler()
                          : undefined
                      }
                    >
                      {header.isPlaceholder ? null : (
                        <div className="flex items-center gap-1">
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                          {canSort ? (
                            sortedDir === "asc" ? (
                              <ArrowUp className="size-3" />
                            ) : sortedDir === "desc" ? (
                              <ArrowDown className="size-3" />
                            ) : (
                              <ChevronsUpDown className="size-3 opacity-50" />
                            )
                          ) : null}
                        </div>
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={colCount}
                  className="text-muted-foreground py-8 text-center"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {pagination}
    </div>
  );
}
