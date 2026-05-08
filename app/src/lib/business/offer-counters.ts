import "server-only";
import prisma from "@/clients/prisma";

export type SmartlinkCounters = {
  contacts_count: number;
  candidates_in_pipe: number;
  candidates_to_process: number;
};

export type ValidatedCounter = {
  nr_of_yes: number;
};

/**
 * Forest's three pipeline counters per Offer, computed in a single
 * GROUP BY against `Candidate_to_offer_smartlink` to avoid N+1.
 *
 * - `contacts_count` = operational_status NOT 'EN_ATTENTE'
 * - `candidates_in_pipe` = smartlink_status IN ('PENDING','IN_PROGRESS')
 * - `candidates_to_process` = operational_status='A_RAPPELER' AND
 *   smartlink_status IN ('PENDING','IN_PROGRESS')
 *
 * Used by /admin/suivi-des-offres and /admin/personal-space.
 */
export async function smartlinkCountersByOffer(
  offerIds: string[],
): Promise<Map<string, SmartlinkCounters>> {
  if (offerIds.length === 0) return new Map();

  const rows = await prisma.$queryRaw<
    Array<{
      offer_id: string;
      contacts_count: bigint;
      candidates_in_pipe: bigint;
      candidates_to_process: bigint;
    }>
  >`
    SELECT
      offer_id,
      COUNT(*) FILTER (WHERE operational_status <> 'EN_ATTENTE') AS contacts_count,
      COUNT(*) FILTER (WHERE smartlink_status IN ('PENDING','IN_PROGRESS')) AS candidates_in_pipe,
      COUNT(*) FILTER (
        WHERE operational_status = 'A_RAPPELER'
          AND smartlink_status IN ('PENDING','IN_PROGRESS')
      ) AS candidates_to_process
    FROM "Candidate_to_offer_smartlink"
    WHERE offer_id = ANY(${offerIds}::uuid[])
    GROUP BY offer_id
  `;

  return new Map(
    rows.map((row) => [
      row.offer_id,
      {
        contacts_count: Number(row.contacts_count),
        candidates_in_pipe: Number(row.candidates_in_pipe),
        candidates_to_process: Number(row.candidates_to_process),
      },
    ]),
  );
}

/**
 * Forest's "Nbr de OUI" counter per Offer:
 *   COUNT(*) FROM Candidate_to_offer
 *   WHERE is_liked AND swipelink_validation='VALIDATED' AND source='SMARTLINK'
 */
export async function validatedCountsByOffer(
  offerIds: string[],
): Promise<Map<string, ValidatedCounter>> {
  if (offerIds.length === 0) return new Map();

  const rows = await prisma.$queryRaw<
    Array<{ offer_id: string; nr_of_yes: bigint }>
  >`
    SELECT offer_id, COUNT(*) AS nr_of_yes
    FROM "Candidate_to_offer"
    WHERE offer_id = ANY(${offerIds}::uuid[])
      AND is_liked = TRUE
      AND swipelink_validation = 'VALIDATED'
      AND source = 'SMARTLINK'
    GROUP BY offer_id
  `;

  return new Map(
    rows.map((row) => [row.offer_id, { nr_of_yes: Number(row.nr_of_yes) }]),
  );
}
