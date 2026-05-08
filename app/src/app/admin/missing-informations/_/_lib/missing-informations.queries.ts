import "server-only";
import type { Prisma } from "@/prisma/generated/prisma/client";
import prisma from "@/clients/prisma";
import { paginationFromState } from "@/lib/data-table/query-helpers";
import type { ServerTableState } from "@/lib/data-table/types";

export const FILTER_KEYS = [] as const;

export type MissingInformationsRow = {
  id: string;
  resume_id: string;
  resume_name: string | null;
  email_valeur: string | null;
  prenom_valeur: string | null;
  nom_valeur: string | null;
  telephone_valeur: string | null;
  adresse_valeur: string | null;
  has_email: boolean;
  has_prenom: boolean;
  has_nom: boolean;
  has_telephone: boolean;
  has_adresse: boolean;
  experiences_count: number;
  experiences_sans_metier_count: number;
  formations_count: number;
  formations_sans_type_count: number;
  raisons_manquantes: string;
  created_at: Date;
};

export type MissingInformationsRows = {
  rows: MissingInformationsRow[];
  rowCount: number;
};

function buildWhere(
  state: ServerTableState,
): Prisma.Resume_missing_informationsWhereInput {
  if (!state.globalFilter) return {};
  const q = state.globalFilter;

  return {
    Resume: {
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { first_name: { contains: q, mode: "insensitive" } },
        { last_name: { contains: q, mode: "insensitive" } },
        { phone_number: { contains: q, mode: "insensitive" } },
      ],
    },
  };
}

function buildOrderBy(
  state: ServerTableState,
): Prisma.Resume_missing_informationsOrderByWithRelationInput[] {
  if (state.sorting.length === 0) {
    return [{ created_at: "desc" }];
  }

  return state.sorting.map((sort) => {
    const dir = sort.desc ? "desc" : "asc";
    switch (sort.id) {
      case "email_valeur":
        return { Resume: { email: dir } };
      case "prenom_valeur":
        return { Resume: { first_name: dir } };
      case "nom_valeur":
        return { Resume: { last_name: dir } };
      case "telephone_valeur":
        return { Resume: { phone_number: dir } };
      case "adresse_valeur":
        return { Resume: { address: dir } };
      default:
        return { [sort.id]: dir };
    }
  });
}

const isBlank = (v: string | null | undefined) =>
  v == null || v.trim() === "";

function computeRaisonsManquantes(row: {
  has_adresse: boolean;
  has_telephone: boolean;
  experiences_count: number;
  formations_sans_type_count: number;
}): string {
  const raisons: string[] = [];
  if (!row.has_adresse) raisons.push("adresse");
  if (!row.has_telephone) raisons.push("téléphone");
  if (row.experiences_count === 0) raisons.push("aucune expérience");
  if (row.formations_sans_type_count > 0)
    raisons.push("formation sans type");

  return raisons.length === 0 ? "OK" : raisons.join(", ");
}

export async function listMissingInformations(
  state: ServerTableState,
): Promise<MissingInformationsRows> {
  const where = buildWhere(state);
  const { skip, take } = paginationFromState(state);
  const orderBy = buildOrderBy(state);

  const [base, rowCount] = await Promise.all([
    prisma.resume_missing_informations.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        resume_id: true,
        created_at: true,
        Resume: {
          select: {
            email: true,
            first_name: true,
            last_name: true,
            phone_number: true,
            address: true,
            name: true,
          },
        },
      },
    }),
    prisma.resume_missing_informations.count({ where }),
  ]);

  // Forest's experiences/training counts: per-resume count of related rows
  // (and a sub-count of rows whose `job_id` / `training_type_id` is null).
  // One round-trip each instead of per-row.
  const resumeIds = base.map((row) => row.resume_id);

  const [experienceRows, trainingRows] =
    resumeIds.length === 0
      ? [[], []]
      : await Promise.all([
        prisma.experience.findMany({
          where: { resume_id: { in: resumeIds } },
          select: { resume_id: true, job_id: true },
        }),
        prisma.training.findMany({
          where: { resume_id: { in: resumeIds } },
          select: { resume_id: true, training_type_id: true },
        }),
      ]);

  const experienceCounts = new Map<string, number>();
  const experienceSansMetierCounts = new Map<string, number>();
  for (const row of experienceRows as Array<{
    resume_id: string;
    job_id: string | null;
  }>) {
    if (!row.resume_id) continue;
    experienceCounts.set(
      row.resume_id,
      (experienceCounts.get(row.resume_id) ?? 0) + 1,
    );
    if (row.job_id == null) {
      experienceSansMetierCounts.set(
        row.resume_id,
        (experienceSansMetierCounts.get(row.resume_id) ?? 0) + 1,
      );
    }
  }

  const formationCounts = new Map<string, number>();
  const formationSansTypeCounts = new Map<string, number>();
  for (const row of trainingRows as Array<{
    resume_id: string | null;
    training_type_id: string | null;
  }>) {
    if (!row.resume_id) continue;
    formationCounts.set(
      row.resume_id,
      (formationCounts.get(row.resume_id) ?? 0) + 1,
    );
    if (row.training_type_id == null) {
      formationSansTypeCounts.set(
        row.resume_id,
        (formationSansTypeCounts.get(row.resume_id) ?? 0) + 1,
      );
    }
  }

  return {
    rows: base.map((row) => {
      const has_email = !isBlank(row.Resume.email);
      const has_prenom = !isBlank(row.Resume.first_name);
      const has_nom = !isBlank(row.Resume.last_name);
      const has_telephone = !isBlank(row.Resume.phone_number);
      const has_adresse = row.Resume.address !== null;
      const experiences_count = experienceCounts.get(row.resume_id) ?? 0;
      const experiences_sans_metier_count =
        experienceSansMetierCounts.get(row.resume_id) ?? 0;
      const formations_count = formationCounts.get(row.resume_id) ?? 0;
      const formations_sans_type_count =
        formationSansTypeCounts.get(row.resume_id) ?? 0;

      return {
        id: row.id,
        resume_id: row.resume_id,
        resume_name: row.Resume.name,
        email_valeur: row.Resume.email,
        prenom_valeur: row.Resume.first_name,
        nom_valeur: row.Resume.last_name,
        telephone_valeur: row.Resume.phone_number,
        adresse_valeur: row.Resume.address,
        has_email,
        has_prenom,
        has_nom,
        has_telephone,
        has_adresse,
        experiences_count,
        experiences_sans_metier_count,
        formations_count,
        formations_sans_type_count,
        raisons_manquantes: computeRaisonsManquantes({
          has_adresse,
          has_telephone,
          experiences_count,
          formations_sans_type_count,
        }),
        created_at: row.created_at,
      };
    }),
    rowCount,
  };
}
