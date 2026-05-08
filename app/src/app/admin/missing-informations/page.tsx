import { parseServerTableState } from "@/lib/data-table/url-state";
import {
  FILTER_KEYS,
  listMissingInformations,
} from "./_/_lib/missing-informations.queries";
import { MissingInformationsTableClient } from "./_/_components/missing-informations-table-client";

export default async function MissingInformationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseServerTableState(params, FILTER_KEYS);
  const { rows, rowCount } = await listMissingInformations(state);

  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Informations manquantes</h1>
      <MissingInformationsTableClient
        initialState={state}
        rows={rows}
        rowCount={rowCount}
      />
    </main>
  );
}
