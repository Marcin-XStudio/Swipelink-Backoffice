export default function DuplicatesPage() {
  return (
    <main className="flex flex-1 flex-col gap-4 p-8">
      <h1 className="typo-h1">Doublons</h1>
      <p className="text-muted-foreground">
        Phase 2 fills this in (read-only list of{" "}
        <code>Candidate_to_resume_duplicates</code>). Phase 3 wires the 4
        merge/ignore/create-new actions (riskiest, scheduled last).
      </p>
    </main>
  );
}
