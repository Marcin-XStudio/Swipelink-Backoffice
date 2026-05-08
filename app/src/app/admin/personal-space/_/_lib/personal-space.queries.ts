import "server-only";
import type { Prisma } from "@/prisma/generated/prisma/client";
import prisma from "@/clients/prisma";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";
import {
  smartlinkCountersByOffer,
  validatedCountsByOffer,
} from "@/lib/business/offer-counters";

export const FILTER_KEYS = ["collaborator"] as const;

export type CollaboratorOfferRow = {
  id: string;
  collaborator: string;
  offer_id: string;
  titre: string | null;
  description: string | null;
  organization_name: string | null;
  smartlink_expire_at: Date | null;
  contacts_count: number;
  candidates_in_pipe: number;
  candidates_to_process: number;
  nr_of_yes: number;
  created_at: Date;
};

export type CollaboratorOfferRows = {
  rows: CollaboratorOfferRow[];
  rowCount: number;
};

function buildWhere(
  state: ServerTableState,
): Prisma.Collaborator_to_offerWhereInput {
  const conditions: Prisma.Collaborator_to_offerWhereInput[] = [];

  if (state.globalFilter) {
    const q = state.globalFilter;

    conditions.push({
      Offer: {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
          { Organization: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
    });
  }

  const collaborator = state.columnFilters.collaborator;
  if (collaborator) {
    const list = Array.isArray(collaborator) ? collaborator : [collaborator];

    conditions.push({
      collaborator: { in: list as Prisma.EnumCollaboratorFilter["in"] },
    });
  }

  return conditions.length === 0 ? {} : { AND: conditions };
}

function buildOrderBy(
  state: ServerTableState,
): Prisma.Collaborator_to_offerOrderByWithRelationInput[] {
  if (state.sorting.length === 0) {
    return [{ created_at: "desc" }];
  }

  return state.sorting.map((sort) => {
    const dir = sort.desc ? "desc" : "asc";
    switch (sort.id) {
      case "titre":
        return { Offer: { title: dir } };
      case "organization_name":
        return { Offer: { Organization: { name: dir } } };
      case "smartlink_expire_at":
        return { Offer: { smartlink_expire_at: dir } };
      default:
        return { [sort.id]: dir };
    }
  });
}

export async function listPersonalSpace(
  state: ServerTableState,
): Promise<CollaboratorOfferRows> {
  const where = buildWhere(state);
  const { skip, take } = paginationFromState(state);
  const orderBy = buildOrderBy(state);

  const [base, rowCount] = await Promise.all([
    prisma.collaborator_to_offer.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        collaborator: true,
        offer_id: true,
        created_at: true,
        Offer: {
          select: {
            title: true,
            description: true,
            smartlink_expire_at: true,
            Organization: { select: { name: true } },
          },
        },
      },
    }),
    prisma.collaborator_to_offer.count({ where }),
  ]);

  const offerIds = base.map((row) => row.offer_id);
  const [smartlinkCounts, validatedCounts] = await Promise.all([
    smartlinkCountersByOffer(offerIds),
    validatedCountsByOffer(offerIds),
  ]);

  return {
    rows: base.map((row) => {
      const counts = smartlinkCounts.get(row.offer_id);
      const validated = validatedCounts.get(row.offer_id);

      return {
        id: row.id,
        collaborator: row.collaborator,
        offer_id: row.offer_id,
        titre: row.Offer?.title ?? null,
        description: row.Offer?.description ?? null,
        organization_name: row.Offer?.Organization?.name ?? null,
        smartlink_expire_at: row.Offer?.smartlink_expire_at ?? null,
        contacts_count: counts?.contacts_count ?? 0,
        candidates_in_pipe: counts?.candidates_in_pipe ?? 0,
        candidates_to_process: counts?.candidates_to_process ?? 0,
        nr_of_yes: validated?.nr_of_yes ?? 0,
        created_at: row.created_at,
      };
    }),
    rowCount,
  };
}
