import { parseServerTableState } from "@/lib/data-table/url-state";
import {
  FILTER_KEYS,
  listSmartlinks,
} from "./_/_lib/suivi-des-personnes-contactees.queries";
import { SuiviDesPersonnesContacteesTableClient } from "./_/_components/suivi-des-personnes-contactees-table-client";

export default async function SuiviDesPersonnesContacteesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseServerTableState(params, FILTER_KEYS);
  const { rows, rowCount } = await listSmartlinks(state);

  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Suivi des personnes contactées</h1>
      <SuiviDesPersonnesContacteesTableClient
        initialState={state}
        rows={rows}
        rowCount={rowCount}
      />
    </main>
  );
}
