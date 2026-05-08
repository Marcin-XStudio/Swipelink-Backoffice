"use server";

import { revalidatePath } from "next/cache";
import { action, ActionError } from "@/lib/safe-actions/safe-actions";
import { assignCollaboratorSchema } from "../_schemas/assign-collaborator.schema";

export const assignCollaboratorAction = action
  .metadata({ actionName: "assignCollaborator" })
  .schema(assignCollaboratorSchema)
  .action(async ({ parsedInput }) => {
    const { default: prisma } = await import("@/clients/prisma");

    try {
      await prisma.collaborator_to_offer.create({
        data: {
          offer_id: parsedInput.offerId,
          collaborator: parsedInput.collaborator,
        },
      });
    } catch (error) {
      throw new ActionError(
        `Failed to assign collaborator: ${(error as Error).message}`,
        "Une erreur est survenue lors de l'assignation du collaborateur.",
        error as Error,
      );
    }

    revalidatePath("/admin/suivi-des-offres");
    revalidatePath("/admin/personal-space");

    return { success: true as const };
  });
