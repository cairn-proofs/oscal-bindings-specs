# Tasks

## 1. Sync the specs and record the departures

- [x] 1.1 Sync the delta spec into the main spec. Replace the 13 requirements of
      `document-parsing` in place, with their scenarios. Remove the 13 identifiers from
      `missing-source` in `openspec/oscal-classification.yaml`, and keep each value `true`. Do not
      change `openspec/spec-ids.yaml`: the change adds no requirement. Run
      `npm run requirements:write`. Verify `npm run spec-ids`, `npm run requirements:check`,
      `npm run departures:check` and `npm run validate` pass, and verify that `missing-source` holds
      49 identifiers and still holds `PRS-007`.
- [x] 1.2 Add the three entries of [D3] to `openspec/oscal-departures.yaml` as D-017 (email,
      `chooses-between-sources`), D-018 (`PRS-020`) and D-019 (`PRS-023`). Run `npm run requirements:write` and `npm run departures:write`. Verify
      `npm run departures:self-test`, `npm run departures:check` and `npm run requirements:check`
      pass. Verify that the index entries in `openspec/requirements.json` hold these `departures`:
      `PRS-016` D-017, `PRS-018` D-013 and D-017, `PRS-020` D-018, and `PRS-023` D-019. Verify
      that `docs/oscal-departures.md` lists the three entries.
- [x] 1.3 Run `npm run corpus:check`. Verify that it passes with no change to
      `corpus/1.2.3/cases.json`, so that no parse case changes its departure ([PRS-030]).

## 2. Integration

- [x] 2.1 Run `npm run check`. Verify that it passes.

## Workflow follow-up

- Report upstream, with the approval of a maintainer for each report. Then set the `upstream` of
  each entry to its report, remove its `upstream-reason`, and run `npm run departures:write`:
  1. To `usnistgov/OSCAL`: the three formats of an email address disagree (D-017).
  2. To `usnistgov/OSCAL`: NIST states no result for a duplicate key (D-018) or a lone surrogate
     escape (D-019).
- Post the audit result of [D1] on #284, and keep #284 open for the other packages.
- #249 rebases onto this change.
- The next release holds this change. No rule changes, so it adds no item to a pin-move issue.

[D1]: design.md#d1-the-result-of-each-requirement
[D3]: design.md#d3-three-ledger-entries
[PRS-030]: ../../specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure
