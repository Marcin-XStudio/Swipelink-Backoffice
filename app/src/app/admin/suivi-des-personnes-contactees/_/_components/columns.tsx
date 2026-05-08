"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatDateTime, formatNumber } from "@/lib/data-table/format";
import type { SmartlinkRow } from "../_lib/suivi-des-personnes-contactees.queries";

export const columns: ColumnDef<SmartlinkRow>[] = [
  {
    id: "candidat",
    accessorKey: "candidat",
    header: "Candidat",
    cell: ({ row }) => row.original.candidat ?? "—",
  },
  {
    id: "offre",
    accessorKey: "offre",
    header: "Offre",
    cell: ({ row }) => row.original.offre ?? "—",
  },
  {
    id: "salaire",
    accessorKey: "salaire",
    header: "Salaire",
    cell: ({ row }) =>
      row.original.salaire == null
        ? "—"
        : `${formatNumber(row.original.salaire)} €`,
  },
  {
    id: "operational_status",
    accessorKey: "operational_status",
    header: "Statut opérationnel",
  },
  {
    id: "smartlink_status",
    accessorKey: "smartlink_status",
    header: "Smartlink",
  },
  {
    id: "compatibility_rate",
    accessorKey: "compatibility_rate",
    header: "Compatibilité",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.compatibility_rate == null
        ? "—"
        : `${(row.original.compatibility_rate * 100).toFixed(0)} %`,
  },
  {
    id: "distance_km",
    accessorKey: "distance_km",
    header: "Distance",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.distance_km == null
        ? "—"
        : `${row.original.distance_km.toFixed(1)} km`,
  },
  {
    id: "operational_status_last_modified_at",
    accessorKey: "operational_status_last_modified_at",
    header: "Dernier changement",
    cell: ({ row }) =>
      formatDateTime(row.original.operational_status_last_modified_at),
  },
];
