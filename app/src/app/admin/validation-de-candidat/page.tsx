import { parseServerTableState } from "@/lib/data-table/url-state";
import {
  FILTER_KEYS,
  listCandidateToOffer,
} from "./_/_lib/validation-de-candidat.queries";
import { ValidationDeCandidatTableClient } from "./_/_components/validation-de-candidat-table-client";

export default async function ValidationDeCandidatPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseServerTableState(params, FILTER_KEYS);
  const { rows, rowCount } = await listCandidateToOffer(state);

  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Validation de candidat</h1>
      <ValidationDeCandidatTableClient
        initialState={state}
        rows={rows}
        rowCount={rowCount}
      />
    </main>
  );
}
