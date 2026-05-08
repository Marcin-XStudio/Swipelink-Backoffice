import "server-only";
import type { Prisma } from "@/prisma/generated/prisma/client";
import prisma from "@/clients/prisma";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";
import {
  smartlinkCountersByOffer,
  validatedCountsByOffer,
} from "@/lib/business/offer-counters";

export const FILTER_KEYS = ["status"] as const;

export type OfferRow = {
  id: string;
  title: string;
  organization_name: string | null;
  status: string;
  collaborator: string | null;
  contacts_count: number;
  candidates_in_pipe: number;
  candidates_to_process: number;
  nr_of_yes: number;
  smartlink_expire_at: Date | null;
  created_at: Date;
};

export type OfferRows = {
  rows: OfferRow[];
  rowCount: number;
};

function buildWhere(state: ServerTableState): Prisma.OfferWhereInput {
  const conditions: Prisma.OfferWhereInput[] = [];

  if (state.globalFilter) {
    const q = state.globalFilter;

    conditions.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { Organization: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const status = state.columnFilters.status;
  if (status) {
    const list = Array.isArray(status) ? status : [status];

    conditions.push({
      status: { in: list as Prisma.EnumOffer_statusFilter["in"] },
    });
  }

  return conditions.length === 0 ? {} : { AND: conditions };
}

function buildOrderBy(
  state: ServerTableState,
): Prisma.OfferOrderByWithRelationInput[] {
  if (state.sorting.length === 0) {
    return [{ created_at: "desc" }];
  }

  return state.sorting.map((sort) => {
    const dir = sort.desc ? "desc" : "asc";
    switch (sort.id) {
      case "organization_name":
        return { Organization: { name: dir } };
      default:
        return { [sort.id]: dir };
    }
  });
}

export async function listOffers(
  state: ServerTableState,
): Promise<OfferRows> {
  const where = buildWhere(state);
  const { skip, take } = paginationFromState(state);
  const orderBy = buildOrderBy(state);

  const [base, rowCount] = await Promise.all([
    prisma.offer.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        title: true,
        status: true,
        smartlink_expire_at: true,
        created_at: true,
        Organization: { select: { name: true } },
        Collaborator_to_offer: {
          select: { collaborator: true },
          take: 1,
        },
      },
    }),
    prisma.offer.count({ where }),
  ]);

  const offerIds = base.map((row) => row.id);
  const [smartlinkCounts, validatedCounts] = await Promise.all([
    smartlinkCountersByOffer(offerIds),
    validatedCountsByOffer(offerIds),
  ]);

  return {
    rows: base.map((row) => {
      const counts = smartlinkCounts.get(row.id);
      const validated = validatedCounts.get(row.id);

      return {
        id: row.id,
        title: row.title,
        organization_name: row.Organization?.name ?? null,
        status: row.status,
        collaborator: row.Collaborator_to_offer[0]?.collaborator ?? null,
        contacts_count: counts?.contacts_count ?? 0,
        candidates_in_pipe: counts?.candidates_in_pipe ?? 0,
        candidates_to_process: counts?.candidates_to_process ?? 0,
        nr_of_yes: validated?.nr_of_yes ?? 0,
        smartlink_expire_at: row.smartlink_expire_at,
        created_at: row.created_at,
      };
    }),
    rowCount,
  };
}
