# Proposal

## Why

The release archive gives departure identifiers to bindings and to their users, but no file of the
archive explains them ([#348]). The requirement index (STO-110), the constraint manifest, the
corpus and a parse error (ERR-017) carry identifiers such as `D-008`. The archive does not hold the
departure report, so a consumer with only the archive cannot read the entry of an identifier. A
constraint with the effect `excluded` is only missing from `constraints.json`, with no reason.

The archive kept the report out because "the archive holds only what bindings need" ([#264]).
STO-110, ERR-017 and the `departure` member of the manifest and of the corpus made that reason
wrong.

## What Changes

1. The archive holds `docs/oscal-departures.json` and `docs/oscal-departures.md`. The two
   `:(exclude)` items leave `CONTENTS` of `scripts/build-archive.ts`. The ledger
   `openspec/oscal-departures.yaml` stays out of the archive, and it stays the only file where a
   person records a departure.
2. The JSON report gets its own JSON Schema, `docs/oscal-departures.schema.json`, in the archive.
   The report keeps the member `format` with the value `1`, and an incompatible change of the
   report increases `format`.
3. Each relative link of the Markdown report resolves in the archive. The template
   `scripts/oscal-departures.template.md` names the ledger and its JSON Schema as files of the
   contract store repository, with no link. It drops the citations of STO-092. "Where to go next"
   links "Find OSCAL facts" of `CONTRIBUTING.md` with one full `https://github.com/...` URL, and
   links the JSON report and its schema.
4. The `description` of the JSON report calls the ledger a file of the contract store repository.
5. Each shipped place that explains a departure identifier names `docs/oscal-departures.json`:
   1. The `departure` definition of `manifest/constraints.schema.json`.
   2. ERR-017, and STO-110 for the `departures` of the requirement index.
   3. `corpus/1.2.3/README.md`, for `departure` and `expected-departures`.
   4. `manifest/1.2.3/README.md` and `docs/constraint-manifest.md`. The manifest README no longer
      says that the archive does not hold the ledger.
   5. `templates/binding/AGENTS.md`.
6. The `cannot-fail` reason of `oscal-profile-req-merge-combine` in
   `manifest/1.2.3/constraint-exclusions.json` names the report in place of the ledger path.
7. `VERSION` becomes `0.15.0+oscal.1.2.3`, a minor increment: the archive gains files.

No change adds a requirement that a binding prints the reason of a departure. That choice stays
with each binding, as the decision comment of [#348] states.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: STO-104 requires the spec artifact to hold both report files and the target of
  each relative link of the Markdown report. A new requirement gives the JSON report a JSON Schema
  in the spec artifact and a format version. STO-110 names the report for the `id` of each
  departure of the index.
- `error-model`: ERR-017 states that a departure is the `id` of an entry of
  `docs/oscal-departures.json`.

## Impact

1. Scripts: `scripts/build-archive.ts` (`CONTENTS`, the self-tests of STO-104.03 and the new
   scenarios), `scripts/departures.ts` (the report schema check, the `description`, the self-tests
   that read the template) and `scripts/oscal-departures.template.md`.
2. Shipped files: `docs/oscal-departures.json`, `docs/oscal-departures.md`,
   `docs/oscal-departures.schema.json` (new), `manifest/constraints.schema.json`,
   `manifest/1.2.3/README.md`, `manifest/1.2.3/constraint-exclusions.json`,
   `docs/constraint-manifest.md`, `corpus/1.2.3/README.md`, `templates/binding/AGENTS.md`,
   `openspec/specs/contract-store/spec.md` (not shipped), `openspec/specs/error-model/spec.md` and
   `VERSION`.
3. Generated files: `openspec/coverage.json`. `openspec/requirements.json` does not change,
   because no title of a binding requirement changes.
4. Store documentation: `DEVELOPING.md` and `.agents/summary/`.
5. Bindings: after the release, each binding gets a pin-move issue. A binding can read the entry
   of a departure from the pinned archive.

[#348]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/348
[#264]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/264
