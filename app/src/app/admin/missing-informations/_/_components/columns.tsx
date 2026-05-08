"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Check, X } from "lucide-react";
import { formatDate } from "@/lib/data-table/format";
import type { MissingInformationsRow } from "../_lib/missing-informations.queries";

function FlagCell({ ok }: { ok: boolean }) {
  return ok ? (
    <Check className="text-success size-4" aria-label="présent" />
  ) : (
    <X className="text-destructive size-4" aria-label="manquant" />
  );
}

export const columns: ColumnDef<MissingInformationsRow>[] = [
  {
    id: "raisons_manquantes",
    accessorKey: "raisons_manquantes",
    header: "Raisons manquantes",
    enableSorting: false,
    cell: ({ row }) => row.original.raisons_manquantes,
  },
  {
    id: "prenom_valeur",
    accessorKey: "prenom_valeur",
    header: "Prénom",
    cell: ({ row }) => row.original.prenom_valeur ?? "—",
  },
  {
    id: "nom_valeur",
    accessorKey: "nom_valeur",
    header: "Nom",
    cell: ({ row }) => row.original.nom_valeur ?? "—",
  },
  {
    id: "email_valeur",
    accessorKey: "email_valeur",
    header: "Email",
    cell: ({ row }) => row.original.email_valeur ?? "—",
  },
  {
    id: "telephone_valeur",
    accessorKey: "telephone_valeur",
    header: "Téléphone",
    cell: ({ row }) => row.original.telephone_valeur ?? "—",
  },
  {
    id: "has_adresse",
    accessorKey: "has_adresse",
    header: "Adresse",
    enableSorting: false,
    cell: ({ row }) => <FlagCell ok={row.original.has_adresse} />,
  },
  {
    id: "experiences_count",
    accessorKey: "experiences_count",
    header: "Exp.",
    enableSorting: false,
    cell: ({ row }) => row.original.experiences_count,
  },
  {
    id: "experiences_sans_metier_count",
    accessorKey: "experiences_sans_metier_count",
    header: "Exp. sans métier",
    enableSorting: false,
    cell: ({ row }) => row.original.experiences_sans_metier_count,
  },
  {
    id: "formations_count",
    accessorKey: "formations_count",
    header: "Formations",
    enableSorting: false,
    cell: ({ row }) => row.original.formations_count,
  },
  {
    id: "formations_sans_type_count",
    accessorKey: "formations_sans_type_count",
    header: "Formations sans type",
    enableSorting: false,
    cell: ({ row }) => row.original.formations_sans_type_count,
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Détecté le",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
];
