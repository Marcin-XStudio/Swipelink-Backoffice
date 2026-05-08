import { z } from "zod";

/**
 * Forest's `Collaborator` enum (1..10). Hard-coded here so the form's Select
 * can ship without reading the Prisma DMMF at runtime; if upstream extends
 * the enum, run `pnpm db:pull` and update this list.
 */
export const COLLABORATOR_VALUES = [
  "COLLABORATOR_1",
  "COLLABORATOR_2",
  "COLLABORATOR_3",
  "COLLABORATOR_4",
  "COLLABORATOR_5",
  "COLLABORATOR_6",
  "COLLABORATOR_7",
  "COLLABORATOR_8",
  "COLLABORATOR_9",
  "COLLABORATOR_10",
] as const;

export type CollaboratorValue = (typeof COLLABORATOR_VALUES)[number];

export const assignCollaboratorSchema = z.object({
  offerId: z.string().uuid(),
  collaborator: z.enum(COLLABORATOR_VALUES),
});

export type AssignCollaboratorValues = z.infer<typeof assignCollaboratorSchema>;
