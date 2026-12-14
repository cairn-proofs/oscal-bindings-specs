# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand (decision 20 of
  [design.md](design.md#decisions)). In `openspec/specs/binding-surface/spec.md`, replace the
  description of `SRF-016` and of `SRF-017` with the text of the delta. Add `SRF-016.04` to
  `SRF-016.06` after `SRF-016.03`, and `SRF-017.06` and `SRF-017.07` after `SRF-017.05`. Add
  `SRF-022` with its five scenarios at the end of the requirements. In
  `openspec/specs/contract-store/spec.md`, add `STO-064.05` after `STO-064.04`, and add `STO-087`
  with its three scenarios after the last scenario of `STO-053`. In the same commit, set `next`
  for `SRF` to 23 and for `STO` to 88 in `openspec/spec-ids.yaml`. Verify that `npm run spec-ids`
  and `npm run validate` pass.
- [x] 1.2 Add `SRF-016.06` and `SRF-022.01` to `SRF-022.05` to `by-design` in `openspec/scenario-checks.yaml`, each
  with the reason of decision 5. The reason of `SRF-016.06` is "The rule applies to the features of
  a binding, which no store script can observe." Verify that the file parses and that each key is a scenario
  heading of the main specs.

## 2. Requirement index

- [x] 2.1 Add `openspec/conditional-requirements.yaml` with a comment header and the identifiers
  of decision 11, in identifier order: `REF-012`, `SRF-020`, `YML-002` to `YML-010`. Verify that
  the file holds 11 identifiers and no `YML-001`.
- [x] 2.2 In `scripts/requirements.ts`, add the constant `CONDITIONAL`, read the list in
  `buildIndex`, and write `"conditional": true` after `title` for each listed entry (decisions 12
  and 15). Add the four `[conditional]` failures of error items 1 to 4 of
  [design.md](design.md#error-handling-and-validation). Pass the path to `readRepository` in
  `main`. Add the self-tests of Testability item 1, and add the list to the self-test fixture.
  Verify that `npm run requirements:self-test` passes.
- [x] 2.3 In `recordSchemaSelfTest` of `scripts/requirements.ts`, add a case where `not-offered`
  conforms, and keep the case where another status does not (Testability item 3). Change
  `openspec/traceability.schema.json` so that a status is `implemented`, `not-implemented` or
  `not-offered` (decision 13). Verify that `npm run requirements:self-test` passes.
- [x] 2.4 Run `npm run requirements:write`. Verify that `git diff openspec/requirements.json`
  shows `"conditional": true` on the 11 listed entries, the new entry `SRF-022`, and no other
  change, and that `npm run requirements:check` passes.
- [x] 2.5 Add the row of decision 19 to the "Find your way" table of `AGENTS.md`. Verify that
  `npm run binding-links:check` passes.

## 3. Binding checker

- [x] 3.1 In `scripts/traceability.ts`, apply decision 14: the `conditional` member of
  `RequirementIndex`, the `not-offered` rule, the cited-status rule for each status other than
  `implemented`, and the share of `badgeText`. Add the self-tests of Testability item 2. Verify
  that `npm run traceability:self-test` passes, also for the existing `SRF-016` and `SRF-017`
  tests.
- [x] 3.2 Run `npm run templates:write`. Verify that `templates/binding/bin/check-binding.mjs`
  changed and that `npm run templates:self-test` and `npm run templates:check` pass.
- [x] 3.3 In `docs/sticker.md`, replace the sentence of decision 18. Verify that
  `npm run shipped:check` passes.
- [x] 3.4 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a self-test for
  `SRF-016.04`, `SRF-016.05`, `SRF-017.06`, `SRF-017.07`, `STO-064.05` and `STO-087.01` to
  `STO-087.03`, and `by-design` for `SRF-016.06` and `SRF-022.01` to `SRF-022.05`, and that
  `npm run coverage:check` passes.

## 4. Version

- [x] 4.1 Verify that `VERSION` is `0.13.0+oscal.1.2.3` (decision 21), and that
  `npm run version:check` and `npm run releases:check` pass.

## Workflow follow-up

- After the merge, push the tag `v0.13.0+oscal.1.2.3` and publish the release, as DEVELOPING.md
  (Release) states. Record the archive `sha256` in the release notes.
- Close issues #151 and #218 with the merge. Close issue #235 when both are closed.
- Each binding gets a pin-move issue. At the new pin, each binding gives `SRF-022` a status and
  documents its publishing mechanism. `oscal-bindings-python` moves `REF-012` and `SRF-020` to
  `not-offered`. `oscal-bindings-typescript` moves `REF-012`, `SRF-020` and `YML-007` to
  `not-offered`.
