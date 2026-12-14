# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand. In
  `openspec/specs/profile-resolution/spec.md`, replace the descriptions of `PRR-029`, `PRR-032`,
  `PRR-033` and `PRR-046` with the text of the delta. Add the scenarios `PRR-029.05`,
  `PRR-032.03`, `PRR-033.05` and `PRR-046.03` to `PRR-046.05` after the last scenario of each
  requirement. Add the requirement `PRR-052` after `PRR-048`. Set the next `PRR` number of
  `openspec/spec-ids.yaml` to 53. Run `npm run requirements:write`. Verify that
  `npm run spec-ids`, `npm run requirements:check` and `npm run validate` pass.

## 2. Reference resolver

- [x] 2.1 Change `buildCustomGroup` in `scripts/profile-resolver.ts` to copy each included group
  with the `id` of the custom group, as decision 12 of [design.md](design.md#decisions) states.
  Add the self-test `PRR-032.03: two included groups with the id` with inline documents for the
  example of the scenario. Verify that `npm run profile-resolver:self-test` passes, also for
  `PRR-032.01` and `PRR-032.02`.
- [x] 2.2 Change `addToControl` to apply the `title` of an `add` with a `by-id` for `starting` and
  `ending` when `found.key` is `parts` or `controls`, as decision 12 states. Change the header to
  `PRR-001 to PRR-052`. Add the self-tests `PRR-052.01: a title inside a part`,
  `PRR-052.02: a title for a param` and `PRR-052.03: a title after a part`. Verify that
  `npm run profile-resolver:self-test` passes, also for the `PRR-023` and `PRR-048` self-tests.

## 3. Corpus

- [x] 3.1 Add the inputs and the cases `resolve-profile/custom-two-sources` and
  `resolve-profile/nested-order` to `corpus/1.2.3/`, as the table of decision 11 states. Put each
  case after the existing case of its requirement. Run `npm run corpus:write`. Verify the expected
  results of the table in the two expected catalogs, and that `npm run corpus:check` passes.
- [x] 3.2 Add the three profiles and the cases `resolve-profile/title-inside`,
  `resolve-profile/title-param` and `resolve-profile/title-after`, as decision 11 states. Run
  `npm run corpus:write`. Verify the expected results of the table, and that
  `npm run corpus:check` passes.
- [x] 3.3 Add the inputs and the case `resolve-profile/resources-in-place`, as decision 11 states.
  Run `npm run corpus:write`. Verify that the resources of the expected catalog are `R1-d` and
  then `R2`, and that `npm run corpus:check` passes.
- [x] 3.4 Add the inputs and the cases `resolve-profile/prune-ancestor`,
  `resolve-profile/prune-group` and `resolve-profile/prune-group-param`, as decision 11 states.
  Run `npm run corpus:write`. Verify the expected results of the table, and that
  `npm run corpus:check` passes.
- [x] 3.5 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a check for
  each of the nine new scenarios, and that `npm run coverage:check` passes.

## 4. Checks

- [ ] 4.1 Verify that `VERSION` is `0.13.0+oscal.1.2.3`, and that `npm run version:check` and
  `npm run releases:check` pass.
- [ ] 4.2 Run `npm run check` with the pinned `openspec` binary, on an idle machine, because one
  check measures time. It must pass.

## Workflow follow-up

- Archive the change in the same pull request with `openspec archive --skip-specs`, because task
  1.1 syncs the specs by hand.
- After the merge, push the tag `v0.13.0+oscal.1.2.3` and publish the release. Record the archive
  `sha256` in the release notes.
- Close issues #210, #211, #212, #213, #214 and #216 with the merge. Close issue #227 when all six
  are closed.
- Open an issue in the tracker of the TypeScript binding for its changes to `PRR-032`, `PRR-033`,
  `PRR-046` and `PRR-052`. Do not link it from this repository.
- Each binding gets a pin-move issue.
