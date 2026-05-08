"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatDate } from "@/lib/data-table/format";
import type { CollaboratorOfferRow } from "../_lib/personal-space.queries";
import { PersonalSpaceRowActions } from "./personal-space-row-actions";

export const columns: ColumnDef<CollaboratorOfferRow>[] = [
  {
    id: "collaborator",
    accessorKey: "collaborator",
    header: "Collaborateur",
  },
  {
    id: "titre",
    accessorKey: "titre",
    header: "Titre",
    cell: ({ row }) => row.original.titre ?? "—",
  },
  {
    id: "organization_name",
    accessorKey: "organization_name",
    header: "Organisation",
    cell: ({ row }) => row.original.organization_name ?? "—",
  },
  {
    id: "smartlink_expire_at",
    accessorKey: "smartlink_expire_at",
    header: "Smartlink expire",
    cell: ({ row }) => formatDate(row.original.smartlink_expire_at),
  },
  {
    id: "contacts_count",
    accessorKey: "contacts_count",
    header: "Profils contactés",
    enableSorting: false,
    cell: ({ row }) => row.original.contacts_count,
  },
  {
    id: "candidates_in_pipe",
    accessorKey: "candidates_in_pipe",
    header: "Dans le pipe",
    enableSorting: false,
    cell: ({ row }) => row.original.candidates_in_pipe,
  },
  {
    id: "candidates_to_process",
    accessorKey: "candidates_to_process",
    header: "À traiter",
    enableSorting: false,
    cell: ({ row }) => row.original.candidates_to_process,
  },
  {
    id: "nr_of_yes",
    accessorKey: "nr_of_yes",
    header: "Nbr de OUI",
    enableSorting: false,
    cell: ({ row }) => row.original.nr_of_yes,
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Assigné le",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => <PersonalSpaceRowActions row={row.original} />,
  },
];
