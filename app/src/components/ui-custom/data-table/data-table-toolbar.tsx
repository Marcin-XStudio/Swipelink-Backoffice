"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface DataTableToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Render slot for additional filter controls (selects, popovers, chips). */
  filters?: ReactNode;
  /** Reset everything (search + filters + sort). Hidden if undefined. */
  onReset?: () => void;
  hasActiveFilters?: boolean;
}

export function DataTableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Rechercher...",
  filters,
  onReset,
  hasActiveFilters,
}: DataTableToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder={searchPlaceholder}
        className="max-w-xs"
      />
      {filters}
      {hasActiveFilters && onReset ? (
        <Button variant="ghost" size="sm" onClick={onReset}>
          <X className="size-4" />
          Réinitialiser
        </Button>
      ) : null}
    </div>
  );
}
