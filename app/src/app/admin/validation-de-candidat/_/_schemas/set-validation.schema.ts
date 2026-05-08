import { z } from "zod";

export const setValidationSchema = z.object({
  candidateToOfferId: z.string().uuid(),
  validation: z.enum(["VALIDATED", "REJECTED"]),
});

export type SetValidationValues = z.infer<typeof setValidationSchema>;
