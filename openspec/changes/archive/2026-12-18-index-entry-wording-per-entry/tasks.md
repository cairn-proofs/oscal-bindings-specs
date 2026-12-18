# Tasks

## 1. Specs

- [x] 1.1 Sync the delta spec into `openspec/specs/constraint-validation/spec.md` by hand, as
  decision 2 of [design.md](design.md#2-the-change-is-a-delta-of-the-three-requirements) states.
  Replace the text of `CNS-015`, of scenario `CNS-015.03` and of `CNS-029` with the text of the
  delta. Do not change `openspec/spec-ids.yaml`. Verify that `npm run spec-ids`,
  `npm run requirements:check` and `npm run validate` pass, and that the text of `CNS-015` has 500
  characters or fewer.

## 2. Checks

- [x] 2.1 Run `npm run coverage:check` and `npm run constraints:self-test`. Verify that both pass
  with no change to `openspec/coverage.json`.

## 3. Version

- [x] 3.1 Verify that `VERSION` is `0.13.1+oscal.1.2.3` (decision 3), and that
  `npm run version:check` passes.

## Workflow follow-up

- Each binding that has a pin-move issue for the release gets the changed text of `CNS-015`,
  `CNS-015.03` and `CNS-029` in that issue. State that no behavior and no corpus case changes.
