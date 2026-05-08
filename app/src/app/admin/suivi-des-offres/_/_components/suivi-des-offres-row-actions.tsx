"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { DataTableRowActions } from "@/components/ui-custom/data-table/data-table-row-actions";
import { AssignCollaboratorDialog } from "./assign-collaborator-dialog";
import type { OfferRow } from "../_lib/suivi-des-offres.queries";

export function SuiviDesOffresRowActions({ row }: { row: OfferRow }) {
  const [assignOpen, setAssignOpen] = useState(false);

  return (
    <>
      <DataTableRowActions
        ariaLabel={`Actions pour l'offre ${row.title}`}
        actions={[
          {
            key: "assign",
            label: "Assigner collaborateur",
            icon: <UserPlus className="size-4" />,
            onSelect: () => setAssignOpen(true),
          },
        ]}
      />
      <AssignCollaboratorDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        offerId={row.id}
        offerTitle={row.title}
      />
    </>
  );
}
