# Tasks

## 1. Spec

- [x] 1.1 Sync the delta spec into `openspec/specs/contract-store/spec.md` by hand (decision 14 of
  [design.md](design.md#decisions)). Insert [STO-108] and then [STO-109], with their scenarios,
  directly above the heading of `STO-062`. Replace the blocks of `STO-062`, `STO-063` and `STO-064`
  with the blocks of the delta. Write the citations as plain `[STO-108]`, as the main spec does.
  In the same commit, set `next` of `STO` to 110 in `openspec/spec-ids.yaml`. Verify that
  `npm run spec-ids` and `npm run validate` pass.

## 2. Record schema and report text

- [x] 2.1 Add the optional member `report` to `openspec/traceability.schema.json`: a string with
  the pattern of decision 4 of [design.md](design.md#decisions). Add "the report path" to its
  `description`. Keep `format` 2 and `additionalProperties: false`. Add the self-tests
  `STO-108.02`, `STO-108.03` and `STO-108.04` to `scripts/traceability.ts`, with `checkRecord()`
  and the committed schema. Verify that `npm run traceability:self-test` passes and runs the three
  tests.
- [x] 2.2 Add `capability` and `title` to `RequirementIndex` in `scripts/traceability.ts`, and add
  `reportText(record, index, version)` with the exact form of decision 8 of
  [design.md](design.md#decisions). Add the self-tests `STO-109.01` to `STO-109.07`, and the test
  that each anchor of `reportText()` for the committed index is in `anchors()` of the committed
  spec of its capability. Verify that `npm run traceability:self-test` and `npm run typecheck`
  pass.

## 3. Binding checker

- [x] 3.1 In `scripts/binding-check.ts`, add `checkReport()` with the rule `[report]`, the path
  rules of decisions 5 and 6, the CRLF rule of decision 10 and the messages of the error table in
  [design.md](design.md#error-handling). In `main()`, resolve the report path before the first write, and write
  nothing when it fails (decisions 6 and 9). Then write the report after the record, under the same
  shape gate, and create its parent directories. The resolver uses `fs.lstatSync` and the
  inside-or-equal rule of decision 6. Run `checkReport()` after
  `checkEvaluator()`. Update the usage comment at the top of the file for the report. Verify that
  `npm run typecheck` and `npm run lint` pass.
- [x] 3.2 In the self-test of `scripts/templates.ts`, first run
  `npm run templates:self-test` with the check in place, and list each failure that the report
  check causes. Then make `fixture()` write `docs/conformance.md` with `reportText()` after it
  runs `mutate`, from the final record. It skips the write for an invalid record and takes a
  `noReport` option, which `STO-063.04` and `STO-064.06` use. `hookDir()` needs no change of its
  own then. Add `docs/conformance.md` to
  `installed` in the first-install test. Add the bundle tests, among them a dangling-link test and a test that a missing
  `docs/conformance.md` passes before `docs/` exists, with `STO-108.01`, `STO-108.05` (snapshot the repository, no file changed),
  `STO-063.04`, `STO-063.05`, `STO-064.06`, `STO-064.07` and `STO-064.08`. Run
  `npm run templates:write`. Verify that `npm run templates:self-test` and `npm run templates:check`
  pass, and that `git diff templates/binding/bin/check-binding.mjs` holds the report code.

## 4. Binding documents and sticker

- [x] 4.1 State the report in the binding templates. In `templates/binding/AGENTS.md`, the
  checks paragraph and pin-move step 5 say that `--write` and the install script also write the
  report, and that the binding commits it. In `templates/binding/bin/install.sh`, comment item 9,
  the comment of step 5 and the `Next:` text say the same. In `generateReadme()` of
  `scripts/templates.ts`, the section "Run the checker" states the report path, the write and the
  check. Run `npm run templates:write`. Verify that `npm run templates:self-test` and
  `npm run templates:check` pass, and that `templates/binding/README.md` names
  `docs/conformance.md`.
- [x] 4.2 In `docs/sticker.md`, link the badge to
  `https://github.com/<owner>/<repo>/blob/<branch>/docs/conformance.md` in place of the contract
  store (decision 13). Say that `--write` writes `badge` and the report, that the binding commits
  the report, and how to name another path with `report`. Say that the binding percent-encodes each segment of the path
  (`report.split("/").map(encodeURIComponent).join("/")`), with the example
  `docs/claims#2026/conformance.md` to `docs/claims%232026/conformance.md`. Say that the report, as
  the badge, does not prove that the binding ran the corpus. Add the self-test `STO-062.03` to
  `scripts/build-archive.ts`, next to `STO-062.02`. Verify that `npm run archive:self-test` and
  `npm run binding-links:check` pass.

## 5. Coverage

- [x] 5.1 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a test for each
  scenario of [STO-108] and [STO-109], and for `STO-062.03`, `STO-063.04`, `STO-063.05` and
  `STO-064.06` to `STO-064.08`, and that `npm run coverage:check` passes.

## Workflow follow-up

- After the merge, push the tag `v0.14.0+oscal.1.2.3` and publish the release, as DEVELOPING.md
  (Release) states. Record the archive `sha256` in the release notes.
- Close issue #263 with the merge.
- Each binding gets a pin-move issue. At the new pin, each binding runs the binding checker with
  `--write` once, commits its report, and replaces the badge link of its README with the link of
  the new `docs/sticker.md`.

[STO-108]: specs/contract-store/spec.md#requirement-sto-108-the-traceability-record-names-the-path-of-the-conformance-report
[STO-109]: specs/contract-store/spec.md#requirement-sto-109-the-conformance-report-restates-the-claims-of-the-record
