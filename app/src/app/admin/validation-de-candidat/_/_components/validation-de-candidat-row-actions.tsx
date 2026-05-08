"use client";

import { useState } from "react";
import { Check, Download, ExternalLink, Upload, X } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import {
  DataTableRowActions,
  type RowActionItem,
} from "@/components/ui-custom/data-table/data-table-row-actions";
import { setValidationAction } from "../_actions/set-validation.action";
import { ReplaceCvDialog } from "./replace-cv-dialog";
import type { CandidateToOfferRow } from "../_lib/validation-de-candidat.queries";

export function ValidationDeCandidatRowActions({
  row,
}: {
  row: CandidateToOfferRow;
}) {
  const [replaceOpen, setReplaceOpen] = useState(false);

  const { execute, isPending } = useAction(setValidationAction, {
    onSuccess: ({ data }) => {
      if (data?.validation === "VALIDATED") {
        toast.success("Candidature validée avec succès.");
      } else if (data?.validation === "REJECTED") {
        toast.success("Candidature rejetée avec succès.");
      }
    },
    onError: ({ error }) => {
      toast.error(
        error.serverError ??
          "Une erreur est survenue lors de la mise à jour.",
      );
    },
  });

  const candidateLabel = row.candidat ?? "candidat";

  const actions: RowActionItem[] = [
    {
      key: "validate",
      label: "Valider",
      icon: <Check className="size-4" />,
      onSelect: () =>
        execute({ candidateToOfferId: row.id, validation: "VALIDATED" }),
      confirm: {
        title: "Valider la candidature ?",
        description: `${candidateLabel} pour ${row.offre ?? "—"}.`,
        confirmLabel: "Valider",
      },
      disabled: isPending || row.swipelink_validation === "VALIDATED",
    },
    {
      key: "reject",
      label: "Rejeter",
      icon: <X className="size-4" />,
      destructive: true,
      onSelect: () =>
        execute({ candidateToOfferId: row.id, validation: "REJECTED" }),
      confirm: {
        title: "Rejeter la candidature ?",
        description: `${candidateLabel} pour ${row.offre ?? "—"}.`,
        confirmLabel: "Rejeter",
      },
      disabled: isPending || row.swipelink_validation === "REJECTED",
    },
  ];

  if (row.cv_view_url) {
    actions.push({
      key: "show-cv",
      label: "Ouvrir le CV",
      icon: <ExternalLink className="size-4" />,
      href: row.cv_view_url,
    });
  }

  if (row.cv_download_url) {
    actions.push({
      key: "download-cv",
      label: "Télécharger le CV",
      icon: <Download className="size-4" />,
      href: row.cv_download_url,
    });
  }

  if (row.bucket_path) {
    actions.push({
      key: "replace-cv",
      label: "Remplacer le CV",
      icon: <Upload className="size-4" />,
      onSelect: () => setReplaceOpen(true),
    });
  }

  return (
    <>
      <DataTableRowActions
        ariaLabel={`Actions pour ${candidateLabel}`}
        actions={actions}
      />
      {row.bucket_path ? (
        <ReplaceCvDialog
          open={replaceOpen}
          onOpenChange={setReplaceOpen}
          bucketPath={row.bucket_path}
          candidateLabel={candidateLabel}
          currentCvUrl={row.cv_view_url}
        />
      ) : null}
    </>
  );
}
