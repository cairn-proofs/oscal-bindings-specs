# Tasks

## 1. Sync the specs

- [x] 1.1 Sync the delta specs into the main specs. Put ERR-017 directly below ERR-003. Put PRS-029
      directly below PRS-015, and PRS-030 directly below PRS-029. Put CLI-008 directly below
      CLI-005. Put STO-110 directly below STO-087, STO-111 directly below STO-107 and STO-112
      directly below STO-014. Replace STO-090 and STO-091 in place. In `openspec/spec-ids.yaml`,
      set `next` of `ERR` to 18, of `PRS` to 31, of `CLI` to 9 and of `STO` to 113. Run
      `npm run requirements:write`. Verify `npm run spec-ids`, `npm run requirements:check` and
      `npm run validate` pass.
- [x] 1.2 Add `CLI-008` to `openspec/conditional-requirements.yaml`. Give `ERR-017`, `PRS-029`,
      `PRS-030` and `CLI-008` the value `false` in `openspec/oscal-classification.yaml` ([D8]).
      Add `by-design` reasons for `CLI-008.01` and `CLI-008.02` to
      `openspec/scenario-checks.yaml`, with the text of the reasons of `CLI-005.01`. Verify
      `npm run requirements:self-test` and `npm run departures:check` pass.

## 2. The ledger schema

- [x] 2.1 In `openspec/oscal-departures.schema.json`, allow any `kind` of `constraint-kind` on a
      `corrected` item, and require for an entry with a `corrected` item an `upstream` that is an
      issue of `usnistgov/OSCAL` or `usnistgov/metaschema` ([D4]). Keep the rule of an `excluded`
      item. In `scripts/departures.ts`, change the self-test `STO-090: a corrected item with the
      module form and another kind fails the schema` so that the module form with any kind passes,
      and extend `extra: STO-097: a kind beside an id fails for an excluded or cannot-fail item` so
      that a `corrected` item with the kind `matches` passes. Add the self-test `STO-090.05` with a
      synthetic entry. Verify `npm run departures:self-test` passes.
## 3. Corrected constraints

- [x] 3.1 In `scripts/metaschema.ts`, export `datatypePatternAsWritten`, and make
      `datatypePattern` call it. In `scripts/check-constraint-exclusions.ts`, implement items 1 to 4
      of [D4]: `rows(constraints, release)` with the member `corrected`, the generic
      `identifyCorrected`, `checkCorrectedItem` and the check for an unnamed corrected `matches`
      constraint. Update each caller of `rows`. Update the header comment of the script. Replace
      the self-tests `STO-090: an item that identifies no index-has-key constraint fails` and
      `STO-090: an item that identifies two index-has-key constraints fails` with self-tests of the
      generic identification, and add `STO-090.03` and `STO-090.04`. Verify
      `npm run exclusions:self-test` passes. `npm run exclusions:check` fails until task 3.3 adds
      the items of D-012.
- [x] 3.2 In `Generator.select()` of `scripts/constraints-lib.ts`, apply the prefix only to the
      `index-has-key` constraints of `corrected` items ([D4] item 5). Update the messages that the
      self-tests `STO-090: generation fails for ...` of `scripts/constraints.ts` expect. In
      `scripts/constraint-reference.ts`, make the self-test `STO-089.01` read only the
      `index-has-key` constraints of the list `corrected`. Verify `npm run constraints:self-test`
      and `npm run reference:self-test` pass.
- [x] 3.3 Edit D-007, D-008 and D-012, and add D-013 and D-014, as [D7] states. Run `npm run departures:write`.
      Verify `npm run departures:self-test`, `npm run departures:check`,
      `npm run exclusions:check` and `npm run constraints:check` pass, and verify
      `docs/oscal-departures.md` lists D-013 and D-014 and lists `PRS-019` in the row of D-012.

## 4. The generated members

- [x] 4.1 In `scripts/requirements.ts`, implement [D2]: read the ledger text in `buildIndex`, write
      `departures`, and report the faults of item 1 of [D2]. Pass the ledger text in `main` and in
      each call of `buildIndex` in `scripts/departures.ts`, including its self-test fixtures. Add
      the ledger to the fixture of the self-test of `scripts/requirements.ts`, and add the
      self-tests `STO-110.01` to `STO-110.05` with synthetic ledger ids. Run
      `npm run requirements:write`. Verify `npm run requirements:self-test`,
      `npm run requirements:check`, `npm run departures:self-test` and `npm run departures:check`
      pass, and verify that the index entries of `PRS-017`, `PRS-018`, `PRS-019` and `PRS-028`
      hold `departures`.
- [x] 4.2 In `scripts/departures.ts`, `scripts/constraints-lib.ts` and `scripts/constraints.ts`,
      implement [D3]. Add the member `departure` to each branch of `entry` in
      `manifest/constraints.schema.json`, and describe it in `docs/constraint-manifest.md`. Add the
      self-tests `STO-111.01` to `STO-111.07` with synthetic ledger entries, and a self-test of `scripts/check-constraint-exclusions.ts` for `[duplicate]` with a kind-less `corrected` item for an `id` that two constraints share and for a kind-less item over an `index` and an `index-has-key` constraint. Run
      `npm run constraints:write`. Verify `npm run constraints:self-test` and
      `npm run constraints:check` pass, and verify `git diff manifest/1.2.3/constraints.json` adds
      only `departure` members, and adds one to each entry whose constraint an item of an `open`
      ledger entry identifies. Verify that the `index` entry of
      `oscal-index-system-implementation-component-uuid-service` has no `departure` and that the
      `index-has-key` entry has `D-007`.

## 5. The corpus

- [x] 5.1 In `scripts/check-corpus.ts`, implement [D5] and [D6] items 1 and 2: `validateAsWritten`,
      `schemaDepartures`, `CONTRACT_RULES` with its guard, the field `expected-departures`, the
      member `departure` of `expected-constraints`, and a new numbered check in the header comment.
      Add the self-tests `PRS-029.02`, `PRS-029.03`, `PRS-030.03`, `PRS-030.06` and `STO-112.01` to
      `STO-112.04`, and `PRS-030.07`, with fixture manifests, indexes and cases. Verify `npm run corpus:self-test`
      passes.
- [x] 5.2 In `scripts/corpus-constraint-cases.ts`, write `departure` and cite `PRS-029.01` as [D6]
      item 3 states, and update its self-tests. Run `npm run corpus:cases`. Verify
      `npm run corpus:cases:self-test` passes, and verify that the diff of `cases.json` changes only
      the generated cases whose manifest entry holds `departure`.
- [x] 5.3 Add `expected-departures` to each `parse` case for which `npm run corpus:check` reports a
      missing departure. Cite `ERR-017.01` in `parse/unknown-field-top`, `ERR-017.02` and
      `PRS-030.01` in `parse/datetime-two-digit-year`, `PRS-030.02` in `parse/uri-reference-space`
      and `PRS-030.04` in `parse/datetime-leap-day-1997`. Add `expected-departures` with D-014 to the cases
      `parse/oscal-version-major-2`, `parse/oscal-version-major-0` and
      `parse/oscal-version-major-10`. Add the input
      `documents/invalid/departures-three-faults.json` and the case `parse/departures-three-faults`
      of `PRS-030.05`, with `expected-min-failures` and `expected-max-failures` 3. Verify
      `npm run corpus:check` passes, and verify that the case `parse/datetime-leap-day-1997` has
      no `expected-departures`.
- [x] 5.4 Describe `expected-departures`, the member `departure` of `expected-constraints` and the
      runner rule of [D6] item 4 in `corpus/1.2.3/README.md`. Verify `npm run corpus:check` passes.
- [x] 5.5 Run `npm run corpus:write` and `npm run coverage:write`. Verify `npm run coverage:check`
      passes and lists a check for each new scenario of [D8]. Verify
      `npm run evaluator:corpus:check` passes.

## Workflow follow-up

- Report to `usnistgov/metaschema` that the pattern of `EmailAddressDatatype` accepts an ASCII
  control character, and that the pattern of `URIDatatype` accepts a space. Then set the
  `upstream` of D-013 and D-008 to the reports.
- Close #283 with the pull request. Comment on dfkunstler/mcp-server-for-oscal#64 that the
  release holds the departure.
- The next release holds this change. `VERSION` stays `0.14.0+oscal.1.2.3`. After the release, each
  binding gets a pin-move issue.

[D2]: design.md#d2-the-index-member
[D3]: design.md#d3-the-manifest-member
[D4]: design.md#d4-the-effect-corrected-for-each-constraint-that-the-contract-corrects
[D5]: design.md#d5-the-departure-of-a-schema-fault-in-the-corpus-check
[D6]: design.md#d6-the-case-fields
[D7]: design.md#d7-the-ledger-edits
[D8]: design.md#d8-the-new-requirements-and-their-checks
