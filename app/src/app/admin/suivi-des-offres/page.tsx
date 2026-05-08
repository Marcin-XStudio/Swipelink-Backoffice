import { parseServerTableState } from "@/lib/data-table/url-state";
import { FILTER_KEYS, listOffers } from "./_/_lib/suivi-des-offres.queries";
import { SuiviDesOffresTableClient } from "./_/_components/suivi-des-offres-table-client";

export default async function SuiviDesOffresPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseServerTableState(params, FILTER_KEYS);
  const { rows, rowCount } = await listOffers(state);

  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Suivi des offres</h1>
      <SuiviDesOffresTableClient
        initialState={state}
        rows={rows}
        rowCount={rowCount}
      />
    </main>
  );
}
