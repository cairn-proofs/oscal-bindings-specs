# Tasks

## 1. Check

- [x] 1.1 In `scripts/check-constraint-exclusions.ts`, add the `cannot-fail` items to the set of
  items that cover a corrected `matches` constraint in the STO-090.03 loop, and update the file
  comment. Add the self-test "STO-090.06: a corrected matches constraint that a cannot-fail item
  names needs no corrected item", and a self-test that a `corrected` item and a `cannot-fail` item
  for the same constraint still fail. Check that `npx tsx scripts/check-constraint-exclusions.ts
  --self-test` passes.
- [x] 1.2 In `docs/constraint-manifest.md`, state that a constraint that an item with the effect
  `cannot-fail` names needs no item with the effect `corrected`. Check that the text agrees with
  [STO-090](specs/contract-store/spec.md).

## 2. Integration

- [x] 2.1 Run `npm run coverage:write` and `npm run requirements:write`, then check that
  `npm run validate` and `npm run check` pass.

## Workflow follow-up

- Archive the change in PR #285 after review.
