"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatDate, formatNumber } from "@/lib/data-table/format";
import type { CandidateToOfferRow } from "../_lib/validation-de-candidat.queries";
import { ValidationDeCandidatRowActions } from "./validation-de-candidat-row-actions";

export const columns: ColumnDef<CandidateToOfferRow>[] = [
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
    id: "swipelink_validation",
    accessorKey: "swipelink_validation",
    header: "Validation",
  },
  {
    id: "source",
    accessorKey: "source",
    header: "Source",
  },
  {
    id: "is_liked",
    accessorKey: "is_liked",
    header: "Liké",
    cell: ({ row }) => (row.original.is_liked ? "Oui" : "Non"),
  },
  {
    id: "compatibility_rate",
    accessorKey: "compatibility_rate",
    header: "Compatibilité",
    cell: ({ row }) =>
      row.original.compatibility_rate == null
        ? "—"
        : `${(row.original.compatibility_rate * 100).toFixed(0)} %`,
  },
  {
    id: "expected_salary",
    accessorKey: "expected_salary",
    header: "Salaire attendu",
    cell: ({ row }) =>
      row.original.expected_salary == null
        ? "—"
        : `${formatNumber(row.original.expected_salary)} €`,
  },
  {
    id: "beginning_date",
    accessorKey: "beginning_date",
    header: "Date de début",
    cell: ({ row }) => formatDate(row.original.beginning_date),
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Créé le",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => (
      <ValidationDeCandidatRowActions row={row.original} />
    ),
  },
];
