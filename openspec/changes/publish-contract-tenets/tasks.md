# Tasks

## 1. Tenets

- [x] 1.1 Add the section `## Contract tenets` to `README.md` after `## Why this exists`, with the
  text of decision 1 of [design.md](design.md#decisions), and the place of decision 2. Break lines
  at 100 columns. Verify that each word of the five tenets and their bold names equals the text in
  decision 1.
- [x] 1.2 Add the same section at the end of `context` in `openspec/config.yaml`, with the
  indentation of decision 3. Keep each other line of `context`, including the uncommitted edit in
  the working tree. Verify that `git diff openspec/config.yaml` shows only added lines after the
  user's edit, and that `npm run validate` passes.
- [x] 1.3 Add the line of decision 8 at the top of `## Custom Instructions` in `AGENTS.md`, after
  the comment. The line links to the tenets and does not copy them (user decision: `AGENTS.md`
  points to rule sources and does not copy them). Verify that the link anchor is
  `README.md#contract-tenets` and that `npm run binding-links:check` passes.

## 2. Check

- [x] 2.1 Add `scripts/check-tenets.ts` as decisions 4 to 6 and
  [Error handling and validation](design.md#error-handling-and-validation) state, with the
  self-tests of [Testability](design.md#testability). Verify that `npm run typecheck` passes.
- [x] 2.2 Add `tenets:check` and `tenets:self-test` to `package.json`, and add both to
  `check:serial` after `binding-links:check` (decision 7). Verify that `npm run tenets:self-test`
  and `npm run tenets:check` pass, and that `npm run check:parallel:self-test` passes.
- [x] 2.3 Add the item of decision 9 to the list of checks in `DEVELOPING.md`. Verify that the list
  numbers run from 1 without a gap.

## 3. Specs

- [x] 3.1 Sync the delta into the main spec by hand: add `STO-088` with its three scenarios at the
  end of the requirements of `openspec/specs/contract-store/spec.md`. In the same commit, set
  `next` for `STO` to 89 in `openspec/spec-ids.yaml`. Verify that `npm run spec-ids` and
  `npm run validate` pass.
- [x] 3.2 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a self-test of
  `scripts/check-tenets.ts` for `STO-088.01` to `STO-088.03`, and that `npm run coverage:check`
  passes.
- [x] 3.3 Verify that `VERSION` is `0.13.0+oscal.1.2.3` (decision 10), and that
  `npm run version:check`, `npm run archive:self-test` and `npm run releases:check` pass.
  `releases:check` needs git tags and fails in a shallow clone.

## Workflow follow-up

- Close issue #176 with the merge. Issue #238 holds the audit of the specs against the tenets.
- The release that carries this change gets the normal pin-move issues, because the sync changes
  `openspec/spec-ids.yaml`, a file of the release archive. This change does not open them.
