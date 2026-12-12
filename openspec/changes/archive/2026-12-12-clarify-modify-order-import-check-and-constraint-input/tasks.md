# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand. In
  `openspec/specs/constraint-validation/spec.md`, replace the description of `CNS-017` with the text
  of the delta. In `openspec/specs/profile-resolution/spec.md`, replace the descriptions of
  `PRR-003` with the text of the delta, and add the requirement `PRR-051` after `PRR-039`. Add the
  scenario `PRR-003.03` after `PRR-003.02`. Set the next `PRR` number of `openspec/spec-ids.yaml` to
  52. Run `npm run requirements:write`. Verify that `npm run spec-ids`, `npm run requirements:check`
  and `npm run validate` pass.

## 2. Corpus

- [x] 2.1 Add `corpus/1.2.3/documents/resolution/rp-profile-set-added-param.json`, as decision 4 of
  [design.md](design.md#decisions) states. Add the case `resolve-profile/set-added-param` to
  `corpus/1.2.3/cases.json`, after `resolve-profile/set-first`, with the `requirements`
  `["PRR-051.01"]`. Run `npm run corpus:write`. Verify that
  `corpus/1.2.3/expected/resolve-profile-set-added-param.json` holds `p2` in `ac-1` with the
  `label` `added` and no `values`, and that `npm run corpus:check` passes.
- [x] 2.2 Confirm that `corpus/1.2.3/documents/resolution/rp-basic.json` fails the entry
  `oscal-catalog-control-require-statement-when-appropriate`. Use a one-off call of `evaluate` of
  `scripts/constraint-reference.ts` with `manifest/1.2.3/constraints.json`, and do not commit it.
  Add `PRR-003.03` to the `requirements` of the case `resolve-profile/basic`. Verify that
  `npm run corpus:check` passes.
- [x] 2.3 Add `corpus/1.2.3/documents/resolution/rp-profile-chain-fails-manifest.json`, as
  decision 7 of [design.md](design.md#decisions) states. Confirm with a one-off `evaluate` call,
  not committed, that it conforms to the schema and fails
  `oscal-profile-modify-alter-prop-name-values`. Add the case
  `resolve-profile/chain-target-fails-manifest` to `corpus/1.2.3/cases.json`, after
  `resolve-profile/chain`, with the `requirements` `["PRR-003.03"]`. Run `npm run corpus:write`.
  Verify that `expected/resolve-profile-chain-target-fails-manifest.json` is a resolved catalog
  and that `npm run corpus:check` passes. Reason for the case: the user amended the #215 decision
  after review.
- [x] 2.4 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a check for
  `PRR-003.03`, `PRR-051.01` and `PRR-051.02`, and that `npm run coverage:check` passes.
- [x] 2.5 Add `corpus/1.2.3/documents/resolution/rp-profile-set-then-remove.json` and the case
  `resolve-profile/set-then-remove` with the `requirements` `["PRR-051.02"]`, as decision 4 of
  [design.md](design.md#decisions) states. Verify that the expected catalog holds no prop `foo`.

## 3. Version and checks

- [x] 3.1 Set `VERSION` to `0.13.0+oscal.1.2.3`, a minor increment. Verify that
  `npm run version:check` and `npm run releases:check` pass.
- [x] 3.2 Run `npm run check` with the pinned `openspec` binary, on an idle machine, because one
  check measures time. It must pass.

## Workflow follow-up

- Archive the change in the same pull request with `openspec archive --skip-specs`, because task
  1.1 syncs the specs by hand.
- After the merge, push the tag `v0.13.0+oscal.1.2.3` and publish the release. Record the archive
  `sha256` in the release notes.
- Close issues #203, #207 and #215 with the merge. Close issue #223 when all three are closed.
- Each binding gets a pin-move issue. No binding changes its behavior.
