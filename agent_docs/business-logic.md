# Business Logic

This file is the human-readable map of *what the app does and why*. The Forest agent at `/Users/marcinwidz/Work/swipelink-backoffice/swipelink-backoffice/` is the **authoritative source for behavior** — when in doubt, read its action files (`workspaces/<workspace>/...`) directly. This file summarizes; it doesn't replace the source.

## What this app is

Internal recruitment-ops backoffice on top of the Swipelink production Postgres. Six **workspaces**, each customizing the list view, columns, and actions of one primary table. Operators triage candidates, manage offer pipelines, and send SMS contact templates.

## Workspaces

| Route | Primary table | Purpose | Action count |
|---|---|---|---|
| `/admin/personal-space` | `Collaborator_to_offer` | Per-collaborator offer dashboard with deep-link into the SMS workflow. | 1 |
| `/admin/suivi-des-offres` | `Offer` | Offer-level pipeline counters and collaborator assignment. | 1 |
| `/admin/suivi-des-personnes-contactees` | `Candidate_to_offer_smartlink` | The SMS contact workflow — operational-status state machine + two SMS templates. | 15 |
| `/admin/validation-de-candidat` | `Candidate_to_offer` | Validate/reject candidates; manage their CVs and substructures. | 5 |
| `/admin/missing-informations` | `Resume_missing_informations` | Triage resumes with missing data; validate-and-complete workflow. | 17 |
| `/admin/duplicates` | `Candidate_to_resume_duplicates` | Resolve candidate/resume duplicate matches: merge, ignore, or create-as-new. | 4 |

Total: ~44 actions, ~50 computed columns, ~20 explicit cross-collection relations on top of a 69-table `public` schema.

## Domain glossary

> **TBD — fill in as ports of each workspace land.** Capture the user-facing names operators use, the schema names they map to, and any non-obvious naming mismatches (e.g. the Forest UI calls a thing "Candidat" but the schema uses `Candidate_to_offer`). Resolve French/English drift here.

## Access rules

- **Single allowlist** — `ADMIN_ALLOWLIST_EMAILS` env var. Anyone whose email is on the list sees everything; anyone else sees `/forbidden`. The Forest agent had no per-user permissions either.
- No tenant scoping — operators see the entire DB. Don't add `where: { user_id: ... }` filters; that's not the model.

## Workflows

### SMS contact workflow (`suivi-des-personnes-contactees`)

`operational_status` is a state machine on `Candidate_to_offer_smartlink`. Operators move rows through these states using single-row actions:

```
EN_ATTENTE  ─────────► A_RAPPELER ────► REPONDEUR_1 ────► REPONDEUR_2
   │                       │
   │                       └─► SMS_ENVOYE_1 (auto-set by "Envoyer SMS 1" action)
   │                       └─► SMS_ENVOYE_2 (auto-set by "Envoyer SMS 2" action)
   │
   └─► EN_ATTENTE_DU_CV
```

- The "En attente", "À rappeler", "Répondeur 1/2", "SMS 1/2 envoyé", "En attente du CV" actions are **status-only** — they update `operational_status` and `operational_status_last_modified_at`.
- "Envoyer SMS 1" and "Envoyer SMS 2" do real work: they fetch the contact context, render the SMS template, sanitize for GSM-7, look up or create a `Conversation`, insert a `Message` row (`type='SENDING'`, `status='PENDING'`), and only then flip `operational_status` to `SMS_ENVOYE_1` / `SMS_ENVOYE_2`. On any error, the action rolls back the operational status.
- "Yes Action" / "No Action" set `smartlink_status` to `YES` / `NO`.
- "Ouvrir le CV" / "Télécharger le CV" / "Remplacer le CV" wrap Supabase Storage operations on `Resume.bucket_path`.

### Offer pipeline counters (`suivi-des-offres`)

Four counts per Offer row, all computed against `Candidate_to_offer_smartlink` and `Candidate_to_offer`:

| Column | Formula |
|---|---|
| Profils contactés | `COUNT(*) WHERE operational_status <> 'EN_ATTENTE'` (per offer) |
| Candidats dans le pipe | `COUNT(*) WHERE smartlink_status IN ('PENDING','IN_PROGRESS')` |
| Candidats à traiter | `COUNT(*) WHERE operational_status = 'A_RAPPELER' AND smartlink_status IN ('PENDING','IN_PROGRESS')` |
| Nbr de OUI | `COUNT(*) FROM Candidate_to_offer WHERE is_liked AND swipelink_validation = 'VALIDATED' AND source = 'SMARTLINK'` |

Implementation: one `GROUP BY offer_id` raw SQL with `COUNT(*) FILTER (WHERE ...)` per counter. See `agent_docs/schema-patterns.md → Aggregations`.

The "Assigner collaborateur" action wires a `Collaborator_to_offer` row.

### Candidate validation (`validation-de-candidat`)

`swipelink_validation` on `Candidate_to_offer`: `PENDING` → `VALIDATED` / `REJECTED`. Five actions: Validate, Reject, Show CV, Télécharger le CV, Replace CV.

### Missing informations workflow (`missing-informations`)

A row in `Resume_missing_informations` flags fields that need attention. 17 actions span the validate-and-complete checklist (mark a field as resolved, edit it inline, add a sub-row like Experience or Training with dynamic-search dropdowns over reference tables).

### Duplicates workflow (`duplicates`)

A row in `Candidate_to_resume_duplicates` ties a new resume to an existing candidate it might match. Four actions: merge into existing candidate, treat as same person, create a brand-new candidate, ignore (mark resolved without action). Multi-table mutations with rollback — riskiest workspace; scheduled last.

## Status enums (canonical strings)

Hardcode these everywhere. They're referenced by Forest counters AND this app:

- `operational_status`: `EN_ATTENTE`, `A_RAPPELER`, `REPONDEUR_1`, `REPONDEUR_2`, `SMS_ENVOYE_1`, `SMS_ENVOYE_2`, `EN_ATTENTE_DU_CV`
- `smartlink_status`: `PENDING`, `IN_PROGRESS`, `YES`, `NO`, `NO_RESPONSE`
- `swipelink_validation` (on `Candidate_to_offer`): `PENDING`, `VALIDATED`, `REJECTED`
- `source` (on `Candidate_to_offer`): `SMARTLINK`, `INTERNAL`, `EXTERNAL`
- `Message.status`: `PENDING`, `SENT`, `DELIVERED`, `REJECTED`
- `Message.type`: `SENDING`, `RECEPTION`
- `Message.response_type`: `OUI`, `NON`, `PAS_COMPRIS`, `STOP`

## SMS sending — DO NOT call any SMS API

SMS dispatch is queue-based. Actions only **insert** a `Message` row. An external worker (out of our scope) consumes pending rows, sends via the SMS provider, and updates `Message.status` + `provider_message_id`. The "Envoyer SMS 1/2" actions in this app stop at the `INSERT INTO "Message"` step.

## Inter-workspace deep link

The Forest "Redirection" action on `Collaborator_to_offer` builds a Forest-specific URL with workspace UUID `ccb47f4c-6e0a-479d-ba72-1cf78492a3d5`. We replace it with `/admin/suivi-des-personnes-contactees?offer_id=<id>` and pre-filter the `Candidate_to_offer_smartlink` table by that offer.

## Edge cases / "watch out"

- The SMS template anonymizes the organization name when `Organization.anonymized_contact = true`. Don't leak it.
- The contact phone number defaults to `06 16 66 37 18` unless `Offer.is_smartlink_demo = true`, in which case it's `07 69 71 98 45`. (Both numbers live in the template; preserve them verbatim.)
- pgvector columns (`embeddings` on Company / Job / Mobility / Training_type) are skipped by Prisma's introspector. The port doesn't reference them; if you ever need to read them, use raw SQL via the service-role Supabase client.
