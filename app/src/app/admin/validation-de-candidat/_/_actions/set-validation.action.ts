"use server";

import { revalidatePath } from "next/cache";
import { action, ActionError } from "@/lib/safe-actions/safe-actions";
import { setValidationSchema } from "../_schemas/set-validation.schema";

export const setValidationAction = action
  .metadata({ actionName: "setValidation" })
  .schema(setValidationSchema)
  .action(async ({ parsedInput }) => {
    const { default: prisma } = await import("@/clients/prisma");

    try {
      await prisma.candidate_to_offer.update({
        where: { id: parsedInput.candidateToOfferId },
        data: { swipelink_validation: parsedInput.validation },
      });
    } catch (error) {
      throw new ActionError(
        `Failed to set swipelink_validation: ${(error as Error).message}`,
        parsedInput.validation === "VALIDATED"
          ? "Une erreur est survenue lors de la validation de la candidature."
          : "Une erreur est survenue lors du rejet de la candidature.",
        error as Error,
      );
    }

    revalidatePath("/admin/validation-de-candidat");

    return { success: true as const, validation: parsedInput.validation };
  });
