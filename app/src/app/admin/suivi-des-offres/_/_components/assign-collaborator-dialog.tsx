"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  COLLABORATOR_VALUES,
  type CollaboratorValue,
} from "../_schemas/assign-collaborator.schema";
import { assignCollaboratorAction } from "../_actions/assign-collaborator.action";

export interface AssignCollaboratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  offerId: string;
  offerTitle: string;
}

export function AssignCollaboratorDialog({
  open,
  onOpenChange,
  offerId,
  offerTitle,
}: AssignCollaboratorDialogProps) {
  const [collaborator, setCollaborator] = useState<CollaboratorValue | "">("");
  const { execute, isPending } = useAction(assignCollaboratorAction, {
    onSuccess: () => {
      toast.success("Le collaborateur a bien été assigné à cette offre.");
      setCollaborator("");
      onOpenChange(false);
    },
    onError: ({ error }) => {
      toast.error(
        error.serverError ??
          "Une erreur est survenue lors de l'assignation du collaborateur.",
      );
    },
  });

  function handleSubmit() {
    if (!collaborator) return;
    execute({ offerId, collaborator });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assigner un collaborateur</DialogTitle>
          <DialogDescription>{offerTitle}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="assign-collaborator">Collaborateur</Label>
          <Select
            value={collaborator}
            onValueChange={(value) => setCollaborator(value as CollaboratorValue)}
          >
            <SelectTrigger id="assign-collaborator">
              <SelectValue placeholder="Sélectionner un collaborateur" />
            </SelectTrigger>
            <SelectContent>
              {COLLABORATOR_VALUES.map((value) => (
                <SelectItem key={value} value={value}>
                  {value.replace("COLLABORATOR_", "Collaborateur ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={!collaborator || isPending}
          >
            {isPending ? "Assignation..." : "Assigner"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
