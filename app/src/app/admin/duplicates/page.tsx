import { parseServerTableState } from "@/lib/data-table/url-state";
import { FILTER_KEYS, listDuplicates } from "./_/_lib/duplicates.queries";
import { DuplicatesTableClient } from "./_/_components/duplicates-table-client";

export default async function DuplicatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseServerTableState(params, FILTER_KEYS);
  const { rows, rowCount } = await listDuplicates(state);

  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Doublons</h1>
      <DuplicatesTableClient
        initialState={state}
        rows={rows}
        rowCount={rowCount}
      />
    </main>
  );
}
