# Tasks

The tasks run in the contract store on the branch
`301-cns-018-decide-an-index-entry-when-every-index-entry-of-its-name-is-in-the-element-type`.
Group 2 lands the generator, the evaluators, the checks, the regenerated manifest and the
documents. Group 3 lands the sync, the records and the corpus cases in one commit ([D8]). Each
commit message holds `#301`.

## 1. Planning commit

- [ ] 1.1 Commit the planning artifacts of this change as the first commit. Verify that
      `git branch --show-current` prints
      `301-cns-018-decide-an-index-entry-when-every-index-entry-of-its-name-is-in-the-element-type`,
      that `openspec list` shows only this change, and that
      `openspec validate 301-validate-index-in-element --strict` passes.

## 2. Generator, evaluators, checks and documents

- [ ] 2.1 In `scripts/constraints-lib.ts`, add the method `elementTypesOfIndexes`, the member
      `elementTypesOfIndex` of `Inputs`, its value in `generate()` and the skip in `buildEntry`,
      as [D3] items 1 to 3 state. Add the member to the two `inputs` objects in
      `scripts/constraints.ts` ([D3] item 4). Verify that `npm run typecheck` and `npm run lint`
      pass.
- [ ] 2.2 Make the changes of [D4] items 1 to 4 in `scripts/constraints-manifest.ts`,
      `scripts/constraints-check.ts` and `scripts/corpus-constraints.ts`, with their comments.
      Verify that `grep -n '"element" in form' scripts/constraints-manifest.ts` prints nothing,
      that `grep -n 'except the index kinds\|except .index. and .index-has-key.' scripts/*.ts`
      prints nothing, and that `npm run typecheck` and `npm run lint` pass.
- [ ] 2.3 Run `npm run constraints:write`. Verify that `npm run constraints:check` passes, and
      that this command prints `365 21 255`:
      `node -e 'const m=require("./manifest/1.2.3/constraints.json");const x=m.entries.filter(e=>e.kind==="index"||e.kind==="index-has-key");const k=x.flatMap(e=>Object.keys(e.context.elements));console.log(k.length,new Set(k).size,620-k.length)'`.
      Verify that `git diff --stat manifest` shows a change to `manifest/1.2.3/constraints.json`
      only.
- [ ] 2.4 Add the five self-tests of [D5] to `selfTest` in `scripts/constraints.ts`. Verify that
      `npm run constraints:self-test` passes and prints a `PASS` line for each of the five names.
      Verify that test 4 of [D5] fails when the skip of [D3] item 3 is removed, and when the skip
      drops one extra type, with the manifest generated again in memory each time, then restore
      the skip.
- [ ] 2.5 Run `npm run corpus:cases`. Verify that `git status --short corpus` shows no change, and
      that `npm run corpus:check` prints `corpus: ok (630 cases, 10 error categories)`.
- [ ] 2.6 Make the edits of [D7] in `docs/evaluator.md` and `docs/constraint-manifest.md`. Verify
      that `grep -c 'for a document only' docs/evaluator.md` prints `0`, that
      `grep -c 'each .index. entry with its name' docs/constraint-manifest.md` prints `1`, and that
      `npm run shipped:check` passes.
- [ ] 2.7 Commit group 2. Verify before the commit that `npm run typecheck`, `npm run lint`,
      `npm run constraints:self-test`, `npm run constraints:check`, `npm run reference:self-test`,
      `npm run corpus:self-test`, `npm run corpus:cases:self-test`, `npm run corpus:check`,
      `npm run coverage:faults:self-test`, `npm run coverage:faults`, `npm run evaluator:corpus:check`
      and `npm run headers:check` pass.

## 3. Sync, records and corpus cases

- [ ] 3.1 Sync the deltas by hand ([D8] item 1). In `openspec/specs/constraint-validation/spec.md`,
      replace the block of CNS-018 with the block of
      [specs/constraint-validation/spec.md](specs/constraint-validation/spec.md). In
      `openspec/specs/contract-store/spec.md`, replace the block of STO-068 with the block of
      [specs/contract-store/spec.md](specs/contract-store/spec.md), and insert the block of STO-127
      directly after it, before STO-069 ([D1]). Change no other block. Verify that
      `grep -c '^### Requirement: ' openspec/specs/constraint-validation/spec.md` prints `20`, that
      `grep -c '^#### Scenario: ' openspec/specs/constraint-validation/spec.md` prints `46`, that
      `grep -c '^### Requirement: ' openspec/specs/contract-store/spec.md` prints `108`, and that
      `grep -c '^#### Scenario: ' openspec/specs/contract-store/spec.md` prints `378`.
- [ ] 3.2 Set `next: 128` for `STO` in `openspec/spec-ids.yaml` ([D8] item 1). Run
      `npm run requirements:write`. Verify that `npm run spec-ids` and `npm run validate` pass, that
      `npm run requirements:check` prints `179 requirements`, that
      `git status --short openspec/requirements.json` shows no change ([D8] item 2), and that
      `npm run departures:check` passes.
- [ ] 3.3 Add the two inputs of [D6] item 1 to `corpus/1.2.3/elements/`, their entries in
      `corpus/1.2.3/document-register.yaml` ([D6] item 3), and the two cases of [D6] item 2 to
      `corpus/1.2.3/cases.json`. Run `npm run corpus:write`. Verify that `npm run corpus:check`
      prints `corpus: ok (632 cases, 10 error categories)`, and that `git status --short corpus`
      shows changes only to `cases.json`, `document-register.yaml`, the two inputs and
      `elements/README.md`.
- [ ] 3.4 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `coverage: ok (990 scenarios: 893 checked, 97 by-design, 0 gap)` ([D8] item 3).
- [ ] 3.5 Commit group 3. Verify before the commit that `npm run spec-ids`, `npm run validate`,
      `npm run requirements:check`, `npm run departures:check`, `npm run corpus:check`,
      `npm run coverage:check`, `npm run shipped:check`, `npm run headers:check`,
      `npm run templates:check` and `npm run version:check` pass, and that `VERSION` is
      `0.14.0+oscal.1.2.3` ([D9]).

## Workflow follow-up

- After the merge, tag the next release on `main`, with the user's approval. The release notes
  name CNS-018 and STO-127 and mark the change of element validation as breaking.
- After the release, each binding gets a pin-move issue. Also open an issue in the tracker of the
  Go binding, with the user's approval, for its requirement CEV-010, its scenario CEV-010.04 and
  `buildElementEntries` in `internal/constraint/manifest.go`.
- The pull request closes #301.

[D1]: design.md#d1-split-sto-068-and-add-sto-127
[D3]: design.md#d3-the-generator
[D4]: design.md#d4-the-evaluators-and-the-checks
[D5]: design.md#d5-self-tests
[D6]: design.md#d6-corpus
[D7]: design.md#d7-documents
[D8]: design.md#d8-records-sync-and-commits
[D9]: design.md#d9-version
