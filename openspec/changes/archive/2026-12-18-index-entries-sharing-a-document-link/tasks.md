# Tasks

## 1. Specs

- [x] 1.1 Sync the delta spec into `openspec/specs/constraint-validation/spec.md` by hand, as
  decision 6 of [design.md](design.md#6-the-sync-is-by-hand-in-the-implementation) states. Replace
  the description of `CNS-028` with the text of the delta, and add scenario `CNS-028.04` after
  `CNS-028.03`. Do not change `openspec/spec-ids.yaml`. Run `npm run requirements:write`. Verify
  that `npm run spec-ids`, `npm run requirements:check` and `npm run validate` pass, and that the
  description of `CNS-028` has 500 characters or fewer.

## 2. Self-tests

- [x] 2.1 In `scripts/constraints.ts`, give the helper `operate` the two optional arguments of
  decision 3 (the entries and the constraints, with the defaults `entries` and `selected`). Add
  the file `l-component.json` to `files`, and the constant `KEY_COMPONENT`. Verify that
  `npm run typecheck` passes and that each existing self-test of `CNS-027` to `CNS-030` still
  passes with `npm run constraints:self-test`.
- [x] 2.2 Add the constraints `second-index`, `second-has-key` and `same-name-index` of decision 2,
  and build their entries with `gen.buildEntry`. Add the self-tests `CNS-028.04` and the
  same-name test of decision 3. Verify that `npm run constraints:self-test` passes. Verify that
  `CNS-028.04` fails when the test gives `second-has-key` an index that holds no remote key, for
  example when the remote target query of the `second-index` entry selects nothing. Then restore
  the query.
- [x] 2.3 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives the self-test
  of task 2.2 for `CNS-028.04`, and that `npm run coverage:check` passes.

## 3. Version

- [x] 3.1 Verify that `VERSION` is `0.13.1+oscal.1.2.3` (decision 5), and that
  `npm run version:check` passes.

## Workflow follow-up

- After the merge, push the release tag and publish the release, as DEVELOPING.md (Release)
  states. Record the archive `sha256` in the release notes.
- Close issue #217 with the merge.
- Each binding gets a pin-move issue. It names the changed text of `CNS-028` and the new scenario
  `CNS-028.04`, and states that no corpus case changes.
