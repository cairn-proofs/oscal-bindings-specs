# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into `openspec/specs/contract-store/spec.md` by hand, as decision 12
  of [design.md](design.md#decisions) states. Add `STO-089` with its scenarios after `STO-007`.
  Replace the description of `STO-008` with the text of the delta. Add `STO-090` and `STO-091`
  with their scenarios after `STO-008`. In the same commit, set `next` for `STO` in
  `openspec/spec-ids.yaml` to 92. Run `npm run requirements:write`. Verify that `npm run spec-ids`,
  `npm run requirements:check` and `npm run validate` pass, and that each new or changed
  requirement has 500 characters or fewer.

## 2. Exclusion list and its check

- [x] 2.1 In `manifest/constraint-exclusions.schema.json`, add the required list `corrected` of
  `corrected-item`, as decision 8 states. In `manifest/1.2.3/constraint-exclusions.json`, add
  `corrected` with the three items of decision 1, and remove
  `oscal-system-implementation-validation-index` from `excluded`. Verify that the file conforms
  to the schema with `npm run exclusions:check` after task 2.2.
- [x] 2.2 In `scripts/check-constraint-exclusions.ts`, add `corrected` to `Exclusions`,
  `hasOpenKeyField` to `Row` and `rows`, the exported function `identifyCorrected`, and the three
  failures of decision 7 to `checkItems`. Update the header comment to name the list. Add the
  self-tests of decision 11 item 2. Verify that `npm run exclusions:self-test` and
  `npm run exclusions:check` pass, and that each failure message has the form of decision 7.

## 3. Generation

- [x] 3.1 In `scripts/constraints-lib.ts`, make `Generator.select()` identify each item of
  `corrected` with `identifyCorrected`, and add the failures of decision 7. Replace each corrected
  constraint in `selected` and in the `cannot-fail` set with a copy. In the copy, each key field
  without a pattern has the pattern `#(.*)` (decision 6). Do not change the model. Verify that
  `npm run typecheck` passes.
- [x] 3.2 Run `npm run constraints:write`. Verify that `git diff manifest/1.2.3/constraints.json`
  shows only the key field `{"prefix": "#", "target": ["$[0]['href']"]}` in the entries
  `oscal-system-implementation-component-depends-on-link-index` and the `index-has-key` entry
  `oscal-index-system-implementation-component-uuid-service`, and one new entry
  `oscal-system-implementation-validation-index` with that key field. In `scripts/constraints.ts`,
  change the counts of the self-test "D5" from 319 and 233 to 320 and 234.
- [x] 3.3 In `scripts/constraint-reference.ts`, add the self-tests `STO-089.01` and `STO-089.02`
  of decision 11 item 1. Verify that `npm run reference:self-test` passes, and that `STO-089.01`
  fails when the test reads a corrected copy instead of the constraint as written.
- [x] 3.4 Verify that `npm run constraints:check` passes, so the STO-012 and STO-013 checks agree
  for the three corrected entries.

## 4. Corpus

- [x] 4.1 Add `corpus/1.2.3/documents/valid/system-security-plan-fragment-links.json` and the case
  `round-trip/system-security-plan-fragment-links` of decision 9 to `corpus/1.2.3/cases.json`.
  Run `npm run corpus:write`. Verify that the new file
  `corpus/1.2.3/expected/system-security-plan-fragment-links.json` is the only new expected file.
- [x] 4.2 Run `npm run corpus:cases`. Verify that the failing inputs of the two corrected entries
  have an `href` that starts with `#`. Verify that the case and the input for
  `oscal-system-implementation-validation-index` are new, and that no other constraint case
  changes (decision 10).
- [x] 4.3 In `scripts/constraints.ts`, add the self-tests `STO-091.01` to `STO-091.05` and the
  entry test of decision 11 item 3. They read the document of task 4.1. Verify that
  `npm run constraints:self-test`, `npm run constraints:check`, `npm run corpus:check` and
  `npm run evaluator:corpus:check` pass.
- [x] 4.4 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a self-test for
  each scenario of `STO-089`, `STO-090` and `STO-091`, and that `npm run coverage:check` passes.

## 5. Documents

- [x] 5.1 Change `docs/constraint-manifest.md`, `manifest/1.2.3/README.md`, `DEVELOPING.md` and
  `README.md` (line 91, "314 of 320" and the new percentage) as decision 15 states. Verify that each changed sentence names the list `corrected`, and that
  each link in the changed text resolves to a file or a heading.

## 6. Version

- [x] 6.1 Verify that `VERSION` is `0.13.0+oscal.1.2.3` (decision 14), and that
  `npm run version:check` and `npm run releases:check` pass.
- [ ] 6.2 Run `npm run check -- --formal`. Verify that it passes. If the Dafny and Z3 tools are not
  available, say so in the pull request and let CI on `main` run it.

## Workflow follow-up

- After the merge, push the release tag and publish the release, as DEVELOPING.md (Release)
  states. Record the archive `sha256` in the release notes.
- Close issue #258 with the merge.
- Each binding gets a pin-move issue. It names the corrected entries
  `oscal-system-implementation-component-depends-on-link-index`,
  `oscal-index-system-implementation-component-uuid-service` and
  `oscal-system-implementation-validation-index`, the new corpus case and the regenerated
  constraint cases.
