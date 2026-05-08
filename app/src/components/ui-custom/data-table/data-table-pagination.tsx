"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { pageCountFromRowCount } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";

const DEFAULT_PAGE_SIZES = [20, 50, 100, 200] as const;

export interface DataTablePaginationProps {
  state: ServerTableState;
  rowCount: number;
  onStateChange: (patch: Partial<ServerTableState>) => void;
  pageSizeOptions?: readonly number[];
}

export function DataTablePagination({
  state,
  rowCount,
  onStateChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
}: DataTablePaginationProps) {
  const pageCount = pageCountFromRowCount(rowCount, state.pageSize);
  const start = rowCount === 0 ? 0 : state.pageIndex * state.pageSize + 1;
  const end = Math.min(rowCount, start + state.pageSize - 1);
  const canPrev = state.pageIndex > 0;
  const canNext = state.pageIndex + 1 < pageCount;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <div className="text-muted-foreground tabular-nums">
        {rowCount === 0 ? "Aucun résultat" : `${start}–${end} sur ${rowCount}`}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-muted-foreground">Lignes par page</span>
        <Select
          value={String(state.pageSize)}
          onValueChange={(value) => onStateChange({ pageSize: Number(value) })}
        >
          <SelectTrigger className="w-20" aria-label="Lignes par page">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageSizeOptions.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onStateChange({ pageIndex: 0 })}
          disabled={!canPrev}
          aria-label="Première page"
        >
          <ChevronsLeft className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onStateChange({ pageIndex: state.pageIndex - 1 })}
          disabled={!canPrev}
          aria-label="Page précédente"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-muted-foreground tabular-nums">
          {state.pageIndex + 1} / {pageCount}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onStateChange({ pageIndex: state.pageIndex + 1 })}
          disabled={!canNext}
          aria-label="Page suivante"
        >
          <ChevronRight className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onStateChange({ pageIndex: pageCount - 1 })}
          disabled={!canNext}
          aria-label="Dernière page"
        >
          <ChevronsRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
