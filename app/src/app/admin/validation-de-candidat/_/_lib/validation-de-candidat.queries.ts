import "server-only";
import type { Prisma } from "@/prisma/generated/prisma/client";
import prisma from "@/clients/prisma";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";

export const FILTER_KEYS = ["swipelink_validation", "source"] as const;

export type CandidateToOfferRow = {
  id: string;
  candidat: string | null;
  offre: string | null;
  salaire: number | null;
  swipelink_validation: string;
  source: string;
  is_liked: boolean;
  beginning_date: Date | null;
  expected_salary: number | null;
  compatibility_rate: number | null;
  created_at: Date;
};

export type CandidateToOfferRows = {
  rows: CandidateToOfferRow[];
  rowCount: number;
};

function buildWhere(state: ServerTableState): Prisma.Candidate_to_offerWhereInput {
  const conditions: Prisma.Candidate_to_offerWhereInput[] = [];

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

  const validation = state.columnFilters.swipelink_validation;
  if (validation) {
    const list = Array.isArray(validation) ? validation : [validation];

    conditions.push({
      swipelink_validation: {
        in: list as Prisma.EnumSwipelink_validationFilter["in"],
      },
    });
  }

  const source = state.columnFilters.source;
  if (source) {
    const list = Array.isArray(source) ? source : [source];

    conditions.push({
      source: { in: list as Prisma.EnumCandidate_sourceFilter["in"] },
    });
  }

  return conditions.length === 0 ? {} : { AND: conditions };
}

function buildOrderBy(
  state: ServerTableState,
): Prisma.Candidate_to_offerOrderByWithRelationInput[] {
  if (state.sorting.length === 0) {
    return [{ created_at: "desc" }];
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

export async function listCandidateToOffer(
  state: ServerTableState,
): Promise<CandidateToOfferRows> {
  const where = buildWhere(state);
  const { skip, take } = paginationFromState(state);
  const orderBy = buildOrderBy(state);

  const [rows, rowCount] = await Promise.all([
    prisma.candidate_to_offer.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        is_liked: true,
        source: true,
        swipelink_validation: true,
        beginning_date: true,
        expected_salary: true,
        compatibility_rate: true,
        created_at: true,
        Offer: { select: { title: true, gross_salary: true } },
        Candidate: {
          select: { User: { select: { first_name: true, last_name: true } } },
        },
      },
    }),
    prisma.candidate_to_offer.count({ where }),
  ]);

  return {
    rows: rows.map((row) => ({
      id: row.id,
      candidat:
        [row.Candidate.User.first_name, row.Candidate.User.last_name]
          .filter(Boolean)
          .join(" ")
          .trim() || null,
      offre: row.Offer.title,
      salaire: row.Offer.gross_salary,
      swipelink_validation: row.swipelink_validation,
      source: row.source,
      is_liked: row.is_liked,
      beginning_date: row.beginning_date,
      expected_salary: row.expected_salary,
      compatibility_rate: row.compatibility_rate,
      created_at: row.created_at,
    })),
    rowCount,
  };
}
