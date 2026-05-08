import { parseServerTableState } from "@/lib/data-table/url-state";
import {
  FILTER_KEYS,
  listPersonalSpace,
} from "./_/_lib/personal-space.queries";
import { PersonalSpaceTableClient } from "./_/_components/personal-space-table-client";

export default async function PersonalSpacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const state = parseServerTableState(params, FILTER_KEYS);
  const { rows, rowCount } = await listPersonalSpace(state);

  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <div className="flex flex-col gap-1">
        <h1 className="typo-h1">Mon espace</h1>
        <p className="text-muted-foreground text-sm">
          Filtrer par collaborateur via <code>?collaborator=COLLABORATOR_3</code>{" "}
          (la portée par-utilisateur du Forest Admin n&apos;a pas été portée — voir{" "}
          <code>agent_docs/business-logic.md</code>).
        </p>
      </div>
      <PersonalSpaceTableClient
        initialState={state}
        rows={rows}
        rowCount={rowCount}
      />
    </main>
  );
}
