# Proposal

## Why

The departure report `docs/oscal-departures.md` starts with a comment line and count tables
([#304](https://github.com/cairn-proofs/oscal-bindings-specs/issues/304)). It does not tell a
reader what a departure is, why a departure matters, how to read an entry, when the report changes
or where to go next. The report is not in the spec artifact, so a reader on GitHub or on the
published site has no other context. The JSON report `docs/oscal-departures.json` has the same gap.

## What Changes

1. The generator writes the Markdown report from a template, `scripts/oscal-departures.template.md`.
   The template holds the fixed prose. The generator fills in the data: the definition of each kind
   and each status, the counts, the indexes and the entries.
2. The report starts with an introduction before `## Summary`. The introduction states:
   1. What a departure is.
   2. Who reads the report, and that a binding that follows the NIST sources fails each corpus case
      that tests the departure. The corpus does not test each entry: corpus cases name 5 of the 20
      open entries.
   3. How to read each member of an entry: the kinds, the statuses, the upstream value `none` and
      why the summary counts it, the NIST sources, the constraint items and the OSCAL release.
   4. When the report changes. The data comes from two inputs, the ledger and the main specs.
   5. Links to the ledger, its JSON Schema, STO-092 and the section "Find OSCAL facts" of
      `CONTRIBUTING.md`.
3. The definition of each kind and each status has one source: the spec. The generator reads the
   list of STO-093 for the kinds and a new list in STO-096 for the statuses. STO-096 now states the
   statuses in prose, so the change writes them again as a list.
4. A new requirement STO-121 states the subjects of the introduction, not its words, with one
   scenario. STO-105 keeps the full order of the sections: its item 1 is the introduction, as
   STO-121 states. Its other items get shorter words with the same meaning, so that STO-105 stays
   within 500 characters, the limit of `openspec validate --strict`. STO-105 gets a title that
   names the introduction.
5. The JSON report gets a top-level member `description` that states what the file holds. STO-104
   gets a sentence and a scenario for it.
6. The section "Find OSCAL facts" of `CONTRIBUTING.md` gets a step that tells a reader how to
   dispute a ledger entry: open an issue in this repository that names the entry.

The decisions of the issue:

1. The spec holds the definition of each kind and each status, because the spec is the normative
   text. The schema holds only the names.
2. STO-105 lists all sections of the Markdown report in order, the introduction first, so that one
   requirement holds the full order. STO-104 states only how the store generates the two files.
   STO-105 has no room for the subjects within 500 characters, so STO-121 holds them, just before
   STO-105.
3. The prose is fixed text in a template, and the generator fills in the data. A change of the
   prose then is an edit of one Markdown file, not of TypeScript.
4. The JSON report explains itself with a `description` member.
5. The dispute step goes into `CONTRIBUTING.md`, so the steps to add and to dispute an entry stay in
   one section.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: STO-096 lists the statuses. STO-104 requires the `description` member of the
  JSON report. STO-105 lists the introduction as its first section, with shorter words for its
  other items and a new title. New requirement STO-121 states the subjects of the introduction.

## Impact

1. `scripts/departures.ts`: reads the template and the definitions, fills the template, and adds
   `description` to the JSON report. Its self-tests get cases for the introduction, the template
   and the `description` member.
2. New file `scripts/oscal-departures.template.md`.
3. `docs/oscal-departures.md` and `docs/oscal-departures.json`: regenerated. The part from
   `## Summary` to the end does not change.
4. `openspec/specs/contract-store/spec.md`, `openspec/coverage.json`: the synced requirements and
   their new scenarios.
5. `CONTRIBUTING.md`: the dispute step. `DEVELOPING.md`: the inputs of `departures:write` in
   "Generated files".
6. No binding is affected. The spec artifact holds neither report file ([STO-104]) nor the
   contract-store spec (`CONTENTS` in `scripts/build-archive.ts`). `VERSION` stays
   `0.14.0+oscal.1.2.3`.

[STO-104]: ../../specs/contract-store/spec.md#requirement-sto-104-the-contract-store-generates-the-departure-report-from-the-ledger
