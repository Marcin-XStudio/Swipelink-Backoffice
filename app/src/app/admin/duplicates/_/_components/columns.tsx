"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatDate } from "@/lib/data-table/format";
import type { DuplicateRow } from "../_lib/duplicates.queries";

export const columns: ColumnDef<DuplicateRow>[] = [
  {
    id: "candidate_name",
    accessorKey: "candidate_name",
    header: "Candidat existant",
    enableSorting: false,
    cell: ({ row }) => row.original.candidate_name ?? "—",
  },
  {
    id: "candidate_email",
    accessorKey: "candidate_email",
    header: "Email candidat",
    cell: ({ row }) => row.original.candidate_email ?? "—",
  },
  {
    id: "candidate_phone",
    accessorKey: "candidate_phone",
    header: "Téléphone candidat",
    cell: ({ row }) => row.original.candidate_phone ?? "—",
  },
  {
    id: "resume_name",
    accessorKey: "resume_name",
    header: "CV (nom)",
    enableSorting: false,
    cell: ({ row }) => {
      const fromParts =
        [row.original.resume_first_name, row.original.resume_last_name]
          .filter(Boolean)
          .join(" ")
          .trim() || null;

      return fromParts ?? row.original.resume_name ?? "—";
    },
  },
  {
    id: "resume_email",
    accessorKey: "resume_email",
    header: "Email CV",
    cell: ({ row }) => row.original.resume_email ?? "—",
  },
  {
    id: "resume_phone",
    accessorKey: "resume_phone",
    header: "Téléphone CV",
    cell: ({ row }) => row.original.resume_phone ?? "—",
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Détecté le",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
];
