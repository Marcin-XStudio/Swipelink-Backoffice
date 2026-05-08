import "server-only";
import type { Prisma } from "@/prisma/generated/prisma/client";
import prisma from "@/clients/prisma";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";

export const FILTER_KEYS = [] as const;

export type DuplicateRow = {
  id: string;
  candidate_email: string | null;
  candidate_phone: string | null;
  resume_email: string | null;
  resume_phone: string | null;
  resume_name: string | null;
  resume_first_name: string | null;
  resume_last_name: string | null;
  candidate_name: string | null;
  created_at: Date;
};

export type DuplicateRows = {
  rows: DuplicateRow[];
  rowCount: number;
};

function buildWhere(
  state: ServerTableState,
): Prisma.Candidate_to_resume_duplicatesWhereInput {
  if (!state.globalFilter) return {};
  const q = state.globalFilter;

  return {
    OR: [
      { Candidate: { User: { email: { contains: q, mode: "insensitive" } } } },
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
      { Candidate: { phone_number: { contains: q, mode: "insensitive" } } },
      { Resume: { email: { contains: q, mode: "insensitive" } } },
      { Resume: { phone_number: { contains: q, mode: "insensitive" } } },
      { Resume: { first_name: { contains: q, mode: "insensitive" } } },
      { Resume: { last_name: { contains: q, mode: "insensitive" } } },
    ],
  };
}

function buildOrderBy(
  state: ServerTableState,
): Prisma.Candidate_to_resume_duplicatesOrderByWithRelationInput[] {
  if (state.sorting.length === 0) {
    return [{ created_at: "desc" }];
  }

  return state.sorting.map((sort) => {
    const dir = sort.desc ? "desc" : "asc";
    switch (sort.id) {
      case "candidate_email":
        return { Candidate: { User: { email: dir } } };
      case "candidate_phone":
        return { Candidate: { phone_number: dir } };
      case "resume_email":
        return { Resume: { email: dir } };
      case "resume_phone":
        return { Resume: { phone_number: dir } };
      default:
        return { [sort.id]: dir };
    }
  });
}

export async function listDuplicates(
  state: ServerTableState,
): Promise<DuplicateRows> {
  const where = buildWhere(state);
  const { skip, take } = paginationFromState(state);
  const orderBy = buildOrderBy(state);

  const [base, rowCount] = await Promise.all([
    prisma.candidate_to_resume_duplicates.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        created_at: true,
        Candidate: {
          select: {
            phone_number: true,
            User: { select: { email: true, first_name: true, last_name: true } },
          },
        },
        Resume: {
          select: {
            email: true,
            phone_number: true,
            first_name: true,
            last_name: true,
            name: true,
          },
        },
      },
    }),
    prisma.candidate_to_resume_duplicates.count({ where }),
  ]);

  return {
    rows: base.map((row) => ({
      id: row.id,
      candidate_email: row.Candidate.User.email,
      candidate_phone: row.Candidate.phone_number,
      resume_email: row.Resume.email,
      resume_phone: row.Resume.phone_number,
      resume_name: row.Resume.name,
      resume_first_name: row.Resume.first_name,
      resume_last_name: row.Resume.last_name,
      candidate_name:
        [row.Candidate.User.first_name, row.Candidate.User.last_name]
          .filter(Boolean)
          .join(" ")
          .trim() || null,
      created_at: row.created_at,
    })),
    rowCount,
  };
}
