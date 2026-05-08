export default function MissingInformationsPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Informations manquantes</h1>
      <p className="text-muted-foreground">
        Phase 2 fills this in (read-only list of{" "}
        <code>Resume_missing_informations</code>). Phase 3 wires the 17
        validate-and-complete actions.
      </p>
    </main>
  );
}
