"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatDate } from "@/lib/data-table/format";
import type { OfferRow } from "../_lib/suivi-des-offres.queries";
import { SuiviDesOffresRowActions } from "./suivi-des-offres-row-actions";

export const columns: ColumnDef<OfferRow>[] = [
  {
    id: "title",
    accessorKey: "title",
    header: "Titre",
  },
  {
    id: "organization_name",
    accessorKey: "organization_name",
    header: "Organisation",
    cell: ({ row }) => row.original.organization_name ?? "—",
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Statut",
  },
  {
    id: "collaborator",
    accessorKey: "collaborator",
    header: "Collaborateur",
    enableSorting: false,
    cell: ({ row }) => row.original.collaborator ?? "—",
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
    id: "smartlink_expire_at",
    accessorKey: "smartlink_expire_at",
    header: "Smartlink expire",
    cell: ({ row }) => formatDate(row.original.smartlink_expire_at),
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Créée le",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row }) => <SuiviDesOffresRowActions row={row.original} />,
  },
];
