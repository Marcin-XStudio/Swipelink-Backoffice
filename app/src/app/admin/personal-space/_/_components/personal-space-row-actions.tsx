"use client";

import { ExternalLink } from "lucide-react";
import { DataTableRowActions } from "@/components/ui-custom/data-table/data-table-row-actions";
import type { CollaboratorOfferRow } from "../_lib/personal-space.queries";

export function PersonalSpaceRowActions({
  row,
}: {
  row: CollaboratorOfferRow;
}) {
  return (
    <DataTableRowActions
      ariaLabel={`Actions pour ${row.titre ?? row.offer_id}`}
      actions={[
        {
          key: "redirection",
          label: "Voir les personnes contactées",
          icon: <ExternalLink className="size-4" />,
          href: `/admin/suivi-des-personnes-contactees?offer_id=${row.offer_id}`,
        },
      ]}
    />
  );
}
