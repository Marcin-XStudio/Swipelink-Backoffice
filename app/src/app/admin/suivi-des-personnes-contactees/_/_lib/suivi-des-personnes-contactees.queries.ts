import "server-only";
import type { Prisma } from "@/prisma/generated/prisma/client";
import prisma from "@/clients/prisma";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";

export const FILTER_KEYS = [
  "operational_status",
  "smartlink_status",
  "offer_id",
] as const;

export type SmartlinkRow = {
  id: string;
  candidate_id: string;
  offer_id: string;
  candidat: string | null;
  offre: string | null;
  salaire: number | null;
  operational_status: string;
  smartlink_status: string;
  operational_status_last_modified_at: Date;
  compatibility_rate: number | null;
  distance_km: number | null;
  created_at: Date;
};

export type SmartlinkRows = {
  rows: SmartlinkRow[];
  rowCount: number;
};

function buildWhere(
  state: ServerTableState,
): Prisma.Candidate_to_offer_smartlinkWhereInput {
  const conditions: Prisma.Candidate_to_offer_smartlinkWhereInput[] = [];

  if (state.globalFilter) {
    const q = state.globalFilter;

    conditions.push({
      OR: [
        { Offer: { title: { contains: q, mode: "insensitive" } } },
        {
          Candidate: {
            User: { first_name: { contains: q, mode: "insensitive" } },
          },
        },
        {
          Candidate: {
            User: { last_name: { contains: q, mode: "insensitive" } },
          },
        },
      ],
    });
  }

  const operational = state.columnFilters.operational_status;
  if (operational) {
    const list = Array.isArray(operational) ? operational : [operational];

    conditions.push({
      operational_status: {
        in: list as Prisma.EnumOperational_statusFilter["in"],
      },
    });
  }

  const smartlink = state.columnFilters.smartlink_status;
  if (smartlink) {
    const list = Array.isArray(smartlink) ? smartlink : [smartlink];

    conditions.push({
      smartlink_status: {
        in: list as Prisma.EnumSmartlink_statusFilter["in"],
      },
    });
  }

  const offerId = state.columnFilters.offer_id;
  if (offerId) {
    if (Array.isArray(offerId)) {
      conditions.push({ offer_id: { in: offerId } });
    } else {
      conditions.push({ offer_id: offerId });
    }
  }

  return conditions.length === 0 ? {} : { AND: conditions };
}

function buildOrderBy(
  state: ServerTableState,
): Prisma.Candidate_to_offer_smartlinkOrderByWithRelationInput[] {
  if (state.sorting.length === 0) {
    return [{ operational_status_last_modified_at: "desc" }];
  }

  return state.sorting.map((sort) => {
    const dir = sort.desc ? "desc" : "asc";
    switch (sort.id) {
      case "candidat":
        return { Candidate: { User: { first_name: dir } } };
      case "offre":
        return { Offer: { title: dir } };
      case "salaire":
        return { Offer: { gross_salary: dir } };
      default:
        return { [sort.id]: dir };
    }
  });
}

/**
 * Forest's `compatibility_rate` smart field reads from `Candidate_to_offer`
 * by `(candidate_id, offer_id)`. Forest's `distance` reads from
 * `Candidate_to_offer_match` by the same pair. Hydrate both in one extra
 * round-trip rather than per-row.
 */
async function hydrateExtras(
  pairs: Array<{ candidate_id: string; offer_id: string }>,
) {
  if (pairs.length === 0) {
    return {
      compatibility: new Map<string, number | null>(),
      distance: new Map<string, number | null>(),
    };
  }

  const orFilter = pairs.map((p) => ({
    AND: [{ candidate_id: p.candidate_id }, { offer_id: p.offer_id }],
  }));

  const [cto, match] = await Promise.all([
    prisma.candidate_to_offer.findMany({
      where: { OR: orFilter },
      select: { candidate_id: true, offer_id: true, compatibility_rate: true },
    }),
    prisma.candidate_to_offer_match.findMany({
      where: { OR: orFilter },
      select: { candidate_id: true, offer_id: true, distance: true },
    }),
  ]);

  const key = (c: string, o: string) => `${c}:${o}`;

  return {
    compatibility: new Map(
      cto.map((row) => [key(row.candidate_id, row.offer_id), row.compatibility_rate ?? null]),
    ),
    distance: new Map(
      match.map((row) => [key(row.candidate_id, row.offer_id), row.distance ?? null]),
    ),
  };
}

export async function listSmartlinks(
  state: ServerTableState,
): Promise<SmartlinkRows> {
  const where = buildWhere(state);
  const { skip, take } = paginationFromState(state);
  const orderBy = buildOrderBy(state);

  const [base, rowCount] = await Promise.all([
    prisma.candidate_to_offer_smartlink.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        candidate_id: true,
        offer_id: true,
        operational_status: true,
        smartlink_status: true,
        operational_status_last_modified_at: true,
        created_at: true,
        Offer: { select: { title: true, gross_salary: true } },
        Candidate: {
          select: { User: { select: { first_name: true, last_name: true } } },
        },
      },
    }),
    prisma.candidate_to_offer_smartlink.count({ where }),
  ]);

  const { compatibility, distance } = await hydrateExtras(
    base.map((row) => ({ candidate_id: row.candidate_id, offer_id: row.offer_id })),
  );

  return {
    rows: base.map((row) => {
      const key = `${row.candidate_id}:${row.offer_id}`;

      return {
        id: row.id,
        candidate_id: row.candidate_id,
        offer_id: row.offer_id,
        candidat:
          [row.Candidate.User.first_name, row.Candidate.User.last_name]
            .filter(Boolean)
            .join(" ")
            .trim() || null,
        offre: row.Offer.title,
        salaire: row.Offer.gross_salary,
        operational_status: row.operational_status,
        smartlink_status: row.smartlink_status,
        operational_status_last_modified_at:
          row.operational_status_last_modified_at,
        compatibility_rate: compatibility.get(key) ?? null,
        distance_km: distance.get(key) ?? null,
        created_at: row.created_at,
      };
    }),
    rowCount,
  };
}
