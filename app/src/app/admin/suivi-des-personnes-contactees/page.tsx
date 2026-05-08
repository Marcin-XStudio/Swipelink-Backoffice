export default function SuiviDesPersonnesContacteesPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Suivi des personnes contactées</h1>
      <p className="text-muted-foreground">
        Phase 2 fills this in (read-only list of{" "}
        <code>Candidate_to_offer_smartlink</code>). Phase 3 wires the SMS
        workflow + 15 actions.
      </p>
    </main>
  );
}
