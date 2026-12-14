# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand. In
  `openspec/specs/profile-resolution/spec.md`, replace the description of `PRR-033` with the text
  of the delta, and add the scenarios `PRR-033.06` and `PRR-038.04` after the last scenario of
  each requirement. Add the requirement `PRR-053` with its scenario `PRR-053.01` to the end of the
  requirements. In `openspec/specs/reference-resolution/spec.md`, replace the description of
  `REF-009` with the text of the delta, and add `REF-009.05` after `REF-009.04`. In the same commit, set
  `next` for `PRR` in `openspec/spec-ids.yaml` to 54 (decision 13 of
  [design.md](design.md#decisions)). Run
  `npm run requirements:write`. Verify that `npm run spec-ids`, `npm run requirements:check` and
  `npm run validate` pass.

## 2. Reference resolvers

- [ ] 2.1 Add `markupMembersOf(schema)` and `markupMembers()` to `scripts/profile-resolver.ts`, as decisions 4 and 5 state.
  Change `stringsOf` to give each string with its `markup` flag, and change `prune` to match
  `INSERT_MARKER` only in markup strings, as decision 6 states. Add the self-test
  `PRR-038.04: an insert marker in a non-markup string`, as decision 12 states. Add three
  self-tests for `markupMembersOf`, as Testability item 4 of [design.md](design.md#testability)
  states, with names that start with `PRR-038:`, except that the name of the vendored-schema test
  starts with `PRR-053.01:`, so the coverage report counts it for that scenario. Verify that
  `npm run profile-resolver:self-test` passes, also for `PRR-038.01` to `PRR-038.03`.
- [ ] 2.2 In `scripts/reference-resolver.ts`, rename the self-test
  `REF-009: a byte order mark before `{`` to `REF-009.05: a byte order mark before `{``, as
  decision 8 states. Verify that `npm run reference-resolver:self-test` passes.

## 3. Corpus

- [ ] 3.1 Add the inputs and the case `resolve-profile/descending-equal-id` to `corpus/1.2.3/`,
  as the table and decision 10 state. Run `npm run corpus:write`. Verify that the expected
  catalog holds `ac-2`, then `ac-1` with `title` `First`, then `ac-1` with `title` `Second`, and
  that `npm run corpus:check` passes.
- [ ] 3.2 Add the inputs and the case `resolve-profile/marker-prop`, as the table and decisions 10
  and 11 state. Run `npm run corpus:write`. Verify that the expected catalog holds `ac-1` with its
  `prop` and no `params`, that `git diff --stat corpus/1.2.3/expected/` shows no change to an
  existing expected file (error case 6 of [design.md](design.md#error-handling-and-validation)),
  and that `npm run corpus:check` passes.
- [ ] 3.3 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a corpus case
  for `PRR-033.06` and `PRR-038.04`, a self-test for `PRR-053.01`, and the renamed self-test for `REF-009.05`, and that
  `npm run coverage:check` passes.

## 4. Checks

- [ ] 4.1 Verify that `VERSION` is `0.13.0+oscal.1.2.3`, and that `npm run version:check` and
  `npm run releases:check` pass.
- [ ] 4.2 Run `npm run check` with the pinned `openspec` binary, on an idle machine, because one
  check measures time. It must pass.

## Workflow follow-up

- Archive the change in the same pull request with `openspec archive --skip-specs`, because task
  1.1 syncs the specs by hand.
- After the merge, push the tag `v0.13.0+oscal.1.2.3` and publish the release, as DEVELOPING.md
  (Release) states. Record the archive `sha256` in the release notes.
- Close issues #229, #230 and #221 with the merge. Close issue #232 when all three are closed.
- Each binding gets a pin-move issue.
