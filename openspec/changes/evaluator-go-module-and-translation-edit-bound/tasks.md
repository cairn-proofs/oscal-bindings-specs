# Tasks

## 1. Specs and contract files

- [x] 1.1 Sync the delta specs into the main specs by hand (decision 17 of
  [design.md](design.md#decisions)). In `openspec/specs/contract-store/spec.md`, replace the blocks
  of `STO-072` and `STO-076` with the blocks of the delta. Insert `STO-113` and then `STO-114`
  directly below the last scenario of `STO-073`, and `STO-115` directly below the last scenario of
  `STO-076`. In `openspec/specs/binding-surface/spec.md`, replace the block of `SRF-020`, and insert
  `SRF-023` directly below it, above `SRF-022`. Write each citation as plain `[ID]`. In the same
  commit, set `next` of `STO` to 116 and `next` of `SRF` to 24 in `openspec/spec-ids.yaml`. Verify
  that `npm run spec-ids` and `npm run validate` (strict) pass.
- [x] 1.2 Add `SRF-023` to `openspec/conditional-requirements.yaml`, directly below `SRF-020`
  (decision 10). Run `npm run requirements:write`. Verify that `openspec/requirements.json` holds
  `SRF-023` with the capability `binding-surface`, the title of its heading and `"conditional":
  true`, and that `npm run requirements:check` passes.
- [x] 1.3 Add `SRF-023: false` to `openspec/oscal-classification.yaml`, directly below
  `SRF-022: false` (decision 10). Run `npm run departures:write`. Verify that `git diff --
  docs/oscal-departures.json docs/oscal-departures.md` is empty and that `npm run
  departures:check` passes.

## 2. Go module of the evaluator

- [x] 2.1 In `scripts/evaluator.ts`, replace `GO_MODULE` and `GO_PATH` with the exported
  `EVALUATOR_GO_MODULE` (decisions 1 and 2). Pass it to `--go-module-name`, and change `editGo` to
  write the tree and its `go.mod` at the root of the scratch module (decision 3). Add the exported
  `writeGoCheckModule(dir, lib)` (decision 4). Change the self-test `STO-072.04` to build and vet
  `${EVALUATOR_GO_MODULE}/...` in a module of `writeGoCheckModule` over a copy of
  `evaluator/go/`. Add the self-test `STO-072.05`, which reads the generated files and checks the
  `module` line of `go/go.mod` and the prefix of each import of a package of the directory. Update
  the header comment (item 3.3 and the self-test line). Run `npm run evaluator:write`. Verify that
  `git status --short evaluator/` lists only the six `.go` files of
  [Context](design.md#context) item 2 and the new `evaluator/go/go.mod`, that `git grep -n
  oscal-bindings-go -- evaluator/` gives no line, and that `npm run evaluator:self-test` and
  `npm run evaluator:check` pass.
- [x] 2.2 Change the imports of `scripts/evaluator-corpus/run.go` and of the 19 `.go` files of
  `scripts/evaluator-bench/` to `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/...`
  (decision 5). In `scripts/check-evaluator-corpus.ts` and `scripts/bench-evaluator.ts`, build the
  Go module with `writeGoCheckModule`, and update the header comment of
  `scripts/check-evaluator-corpus.ts`. In `scripts/bench-evaluator.ts`, change the prefix that the
  profile parser strips and the text of the `parsePprofTop` self-test. Verify that `git grep -n
  "oscal-bindings-go\|GO_MODULE\|GO_PATH" -- scripts/` gives only the lines of
  `scripts/check-binding-links.ts`, and that `npm run typecheck`, `npm run lint`, `npm run
  evaluator:corpus:self-test`, `npm run evaluator:corpus:check`, `npm run
  evaluator:bench:self-test`, `npm run evaluator:large:self-test` and, on an idle machine, `npm run evaluator:large:check` pass.
- [x] 2.3 In `docs/evaluator.md`, change the Go parts for the module (decisions 1, 4 and 6): the
  first paragraph and the Go row of "Layout and path of each language", item 3 of that section
  (the module path, the `go 1.27` directive, the tag `evaluator/go/v<MAJOR.MINOR.PATCH>`, the Go
  checksum database and the `LICENSE` that Go adds), a Go paragraph in "Vendor a directory"
  (`go get` of the module version, `go.mod` and `go.sum` committed, the member `evaluator` with
  `language` and `version`, a new `go get` at each pin move, no `replace`), and the Go example (a
  `go.mod` that requires the module and replaces it with `$STORE/evaluator/go`, the new import
  paths, and a sentence that a binding requires the published version with no `replace`). Cite
  contract-store requirements in parentheses only (decision 19). Verify that `git grep -n
  "oscal-bindings-go\|internal/evaluator" -- docs/evaluator.md` gives no line, that the Go
  example, run as written in an empty directory with `STORE` set to the checkout, prints the
  output that the section gives for `nested-control-part-name.json`, and that `npm run
  shipped:check` passes.

## 3. Bound on the edits of the translation

- [x] 3.1 Rewrite item 4 of "What the proof does not cover" in `docs/evaluator.md`: the packaging
  edits by kind, the two code edits as a list that names `js-spread-loop` and `go-vet-removal` in
  backticks with what each does, and the sentence that the checks fail when the list and the code
  edits differ (STO-113). Add the check to "Generation and checks". Verify that the section holds
  no other text in backticks that matches the identifier pattern of decision 12, and that `npm run
  shipped:check` passes.
- [x] 3.2 In `scripts/evaluator.ts`, add `EDITS` with the 13 edits of decision 11, and
  `applyEdit(ctx, id, fn)`. Make `editJavaScript`, `editPython` and `editGo` take the tree as a
  `ReadonlyMap`, change it only through `applyEdit` for each edit that they make, and return the
  tree and the log (decision 11). Make `generate` fail when the log of a language and the
  identifiers of `EDITS` for it differ. Add `EDIT_HEADING`, `documentedEdits(text)` and `checkEditDocument(text)`,
  and run `checkEditDocument` in `main` before `generate` for `--write` and `--check` (decision
  12). Add a self-test that `docs/evaluator.md` gives no message, and the self-tests `STO-113.01`
  (the document without `js-spread-loop` gives a message that names `js-spread-loop`),
  `STO-113.02` (the document with `js-main` added, and with `go-unknown` added, gives a message
  that names each) and `STO-113.03` (`applyEdit` with `js-unknown` throws, and the message names
  `js-unknown`) and `STO-113.04` (a log without `go-vet-removal` gives a message that names it). Make
  `go-vet-removal` and `js-spread-loop` log when they change nothing. Verify that `npm run typecheck`, `npm run lint`, `npm run evaluator:self-test`
  and `npm run evaluator:check` pass, and that `npm run evaluator:write` leaves `git diff --quiet
  -- evaluator/` true.

## 4. Record schema and binding checker

- [ ] 4.1 Change the member `evaluator` of `openspec/traceability.schema.json` to the `oneOf` of
  decision 7. In `scripts/traceability.ts`, change the self-tests `SRF-020.01` (a `python` member
  with `path` `src/oscal/evaluator`) and `SRF-020.02` (a `python` member without `path`). Add
  `SRF-023.01` (a `go` member with `version` `v0.14.0` passes), `SRF-023.02` (a `go` member with a
  `path` fails) and `SRF-023.03` (a `go` member without `version` fails), each with the needle
  `/evaluator`. Give the self-test of the language `java` the needle `/evaluator`, and give the
  self-test of `SRF-020` `not-offered` a `python` member. Verify that `npm run
  traceability:self-test` passes.
- [ ] 4.2 In `scripts/binding-check.ts`, add the Go branch of `checkEvaluator` (decision 8), with
  the `go.mod` and `go.sum` rules, and the failure for a pinned archive with no
  `evaluator/go/go.mod`. In `scripts/traceability.ts` (the place of the `record-requirements`
  rule, decision 9), limit the `SRF-020` `not-offered` rule to a member with `language`
  `javascript` or `python`, and add the failure for a Go member with `SRF-023` `not-offered`. In `scripts/templates.ts`, make
  `withEvaluator` copy `evaluator/python/` with `language` `python`, use the path
  `src/oscal/evaluator`, and use `_dafny/__init__.py` as the file in a subdirectory and `Api.py` as
  the file of `SRF-020.03`. Add a fixture with a Go member, a `go.mod` and a `go.sum`, and the self-tests
  `STO-115.01` to `STO-115.05`, `SRF-023.04`, `SRF-023.05` and `SRF-023.06`. In
  `scripts/traceability.ts`, add the self-tests that a Go member with `SRF-023` `not-offered` fails
  `record-requirements` and that a Go member with `SRF-020` `not-offered` passes it. Verify that
  `npm run traceability:self-test` and `npm run templates:self-test` pass.
- [ ] 4.3 Change the binding guide texts for the Go module: item 4 of the checker list and the
  section "Use the evaluator" in the README text of `scripts/templates.ts`, item 6 of the rules in
  `templates/binding/AGENTS.md`, and item 3 of the binding state list in `AGENTS.md`, with a link
  definition for `[SRF-023]`. Cite [SRF-020] and [SRF-023] only, and no contract-store requirement
  (decision 19). Run `npm run templates:write`. Verify that `npm run templates:check`, `npm run
  shipped:check` and `npm run binding-links:check` pass.

## 5. Check of the published module

- [ ] 5.1 Add `scripts/check-go-module.ts` with the license header of the other scripts, the
  commands `--check [tag...]` and `--self-test`, and the steps, messages and exit codes of
  decision 13 and of [Error handling](design.md#error-handling). Add the self-tests `STO-114.01`
  to `STO-114.06` with an injected runner. Add `go-module:check` and `go-module:self-test` to
  `package.json`, and put `npm run go-module:self-test` in `check:serial` directly after `npm run
  evaluator:check` (decision 15). Verify that `npm run go-module:self-test`, `npm run typecheck`,
  `npm run lint`, `npm run headers:check` and `npm run check:parallel:self-test` pass.
- [ ] 5.2 Add the job `go-module` to `.github/workflows/verify-release.yml` (decision 14), and
  update the header comment of the workflow. Verify that `node -e "require('yaml').parse(require('fs').readFileSync('.github/workflows/verify-release.yml', 'utf8'))"`
  exits with 0, that the job pins `actions/checkout` and `jdx/mise-action` at the commits that
  `.github/workflows/build.yml` uses, and that the job `verify` is unchanged.
- [ ] 5.3 In step 2 of "Release" in `DEVELOPING.md`, add the push of the tag
  `evaluator/go/v<MAJOR.MINOR.PATCH>` on the same commit, with the example
  `evaluator/go/v0.1.0`, and the sentence that the workflow "Verify releases" checks the module
  (decision 16). Verify that the step names both tags.

## 6. Integration

- [ ] 6.1 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a self-test to
  each of `STO-072.05`, `STO-113.01` to `STO-113.04`, `STO-114.01` to `STO-114.06`, `STO-115.01` to
  `STO-115.05` and `SRF-023.01` to `SRF-023.06`, that the self-test of `STO-072.04` has its new
  name, and that `npm run coverage:check` passes.

## Workflow follow-up

- Archive the change with `openspec archive evaluator-go-module-and-translation-edit-bound
  --skip-specs`, because task 1.1 syncs the specs by hand.
- Close issue #245 with the merge.
- At the next release, push `v<VERSION>` and `evaluator/go/v<MAJOR.MINOR.PATCH>` on the same
  commit, as `DEVELOPING.md` (Release) states. Check that the job `go-module` of "Verify releases"
  passes for the release.
- Each binding gets a pin-move issue. At the new pin, each binding gives [SRF-023] a status. A Go
  binding that runs the evaluator requires the module at the module version of the pin and
  records `language` `go` and `version` in its traceability record.

[SRF-020]: specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-023]: specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
