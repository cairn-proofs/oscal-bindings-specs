# Tasks

Group 1 needs only the pilot in `formal/`. Groups 2 to 5 need the pins of #143. Task 1.1 checks
this.

## 1. Linear-time checker

- [x] 1.1 Check that `formal/build.sh` passes before any edit. Check whether #143 is on `main`. If
  it is not, groups 2 to 5 wait for it. Compare `next` of `STO` and `SRF` in
  `openspec/spec-ids.yaml` with the identifiers of the deltas, and renumber the deltas, the tasks
  and the self-test names if the numbers moved. If a requirement of #142 or #143 on `main` says that
  the archive holds no implementation, add a MODIFIED delta for it.
- [x] 1.2 Add `scripts/evaluator-large-document.ts`. It builds the document of [STO-075]. The
  document is a catalog made from the controls and groups of a corpus catalog. It contains nested
  controls and a known list of planted failures. The size is a parameter, and the default is at
  least 10 MB. Add the npm script `evaluator:document:self-test`. It runs a `--self-test` that
  checks the size and the determinism of the output. It also checks that the TypeScript manifest
  evaluator reports exactly the planted failures. Check `npm run evaluator:document:self-test`
  passes.
- [x] 1.3 Add an option to `formal/harness/run.js` and `formal/harness/run.py` that runs one
  document from a path and prints its failures and its time. Check that both harnesses run the
  corpus SSP document with the same failures as before.
- [x] 1.4 Rewrite `formal/dafny/Impl.dfy` as decision 3 of `design.md` states. `Spec.dfy` and the
  `ensures` of `Api.Check` do not change. Check `formal/build.sh` passes, and that
  `grep -nE '^\s*assume\b|\{:axiom\}|\{:verify false\}|\{:extern' formal/dafny/*.dfy` finds nothing.
- [x] 1.5 Run the rewritten checker on the document at 5 MB and at 10 MB in JavaScript and Python.
  Check that the failures equal the planted ones. Check that the time at 10 MB is far below 60
  seconds and at most 2.5 times the time at 5 MB. Record the times in `formal/REPORT.md`. Task 3.2
  does the same for Go. If a language does not meet this, stop and report, as risk 2 of `design.md`
  states. The limit of [STO-075] stays 60 seconds.

## 2. Generation of the evaluator

- [x] 2.1 Pin Go 1.27.4, `goimports` 0.53.0 and Python 3.14 in `mise.toml`, and update `mise.lock`.
  Check
  `mise install --locked node "npm:@fission-ai/openspec" go "go:golang.org/x/tools/cmd/goimports" python`
  succeeds and CI installs them.
- [x] 2.2 Add `scripts/evaluator.ts` with `--write` and `--check`, and the npm scripts
  `evaluator:write`, `evaluator:check` and `evaluator:self-test`. It proves the source with Dafny
  and translates it for `js`, `py` and `go`. It uses the versions that #143 pins and
  `--unicode-char=true`. It applies the edits of decision 2 of `design.md`. It writes
  `evaluator/javascript/`, `evaluator/python/` and `evaluator/go/`. Check `npm run evaluator:write`
  twice gives no difference in `git status`.
- [x] 2.3 Add self-tests with names that start with `STO-072.02`, `STO-072.03`, `STO-072.04`,
  `STO-073.01`, `STO-073.02` and `STO-073.03`. They run one corpus case through the JavaScript and
  Python copies at another path. They build the Go copy at the path of `docs/evaluator.md` in a
  scratch module. They edit a shipped file. They change the source without a new generation. They
  add a file to `evaluator/go/`. Check `npm run evaluator:self-test` passes.
- [x] 2.4 Write `docs/evaluator.md`: the API (`Api.Check`), the layout and the path of each
  language, and how to vendor a directory. State what the proof does not cover (decision 5 of
  `design.md`) and the pinned toolchain. Check that the instructions for each language run as
  written in a scratch project.
- [x] 2.5 Add `evaluator:self-test` and `evaluator:check` to `npm run check` and to
  `check:parallel`. Check `npm run check:parallel:self-test` passes.

## 3. Corpus and large-document checks

- [x] 3.1 Add the test programs of the three languages. They are store tooling and are not in the
  archive. Each program reads the corpus cases and prints failures as identifier and location. Add
  `scripts/check-evaluator-corpus.ts`, which runs them on the set of [STO-074] and compares them
  with the expected failures of the corpus. Add the npm script `evaluator:corpus:self-test` with
  self-tests that start with `STO-074.01`, `STO-074.02` and `STO-074.03`. Check
  `npm run evaluator:corpus:check` passes, and fails when a copy of an evaluator reports a failure
  at another location.
- [x] 3.2 Add `scripts/check-evaluator-large.ts`. It runs each evaluator on the document of task 1.2
  at 5 MB and at 10 MB, with the limit of [STO-075]. It reports the two times. Add the npm script
  `evaluator:large:self-test` with self-tests that start with `STO-075.01` and `STO-075.02`, with a
  fixture evaluator that sleeps and a fixture evaluator that misses a failure. Check
  `npm run evaluator:large:check` passes, and that the Go time at 10 MB meets the rule of task 1.5.
- [x] 3.3 Add the two checks and the three self-tests (`evaluator:document:self-test`,
  `evaluator:corpus:self-test`, `evaluator:large:self-test`) to `npm run check` and to
  `check:parallel`. Check `npm run check:parallel:self-test` passes and CI runs the checks.

## 4. Archive, record and binding checker

- [x] 4.1 Add `evaluator` to `CONTENTS` in `scripts/build-archive.ts`, with an archive self-test for
  `STO-072.01`. Check `npm run archive:self-test` passes after you commit the files.
- [x] 4.2 Add the optional member `evaluator` (`language`, `path`) to
  `openspec/traceability.schema.json`. `language` is one of the three directory names. Add
  self-tests that start with `SRF-020.01` and `SRF-020.02` to `scripts/traceability.ts`. Check
  `npm run traceability:self-test` passes.
- [x] 4.3 Add the comparison of [STO-076] to `scripts/binding-check.ts`. Add self-tests that start
  with `STO-076.01` to `STO-076.05`, with the edited file in a subdirectory for `STO-076.02`, and a
  test for `SRF-020.03`. Run `npm run templates:write`. Check `npm run templates:check` and
  `npm run check:parallel:self-test` pass.
- [x] 4.4 Update `templates/binding/AGENTS.md` and `generateReadme` in `scripts/templates.ts` for
  the member `evaluator`. Run `npm run templates:write`. Check `npm run templates:check` passes and
  `templates/binding/README.md` holds the new text.

## 5. Documents and specs

- [ ] 5.1 Change `AGENTS.md`, `README.md` and `CONTRIBUTING.md` as decision 8 of `design.md` states.
  In `AGENTS.md`, add `evaluator/`, `evaluator:write` and the order of regeneration to the table and
  the notes. Check that `grep -n "runtime code"` in these files finds only the reworded rule.
- [x] 5.2 Sync the deltas into `openspec/specs/` by hand. Place each new requirement so that it
  cites only requirements above it. Add the `by-design` or `gap` entries that
  `openspec/scenario-checks.yaml` needs. Update `openspec/spec-ids.yaml` (`STO` next 77, `SRF` next
  21). Run `npm run requirements:write` and `npm run coverage:write`. Check `npm run spec-ids`
  passes.
- [ ] 5.3 Set `VERSION` to the next minor version. Check `npm run version:check` passes.
- [ ] 5.4 Archive the change with
  `openspec archive ship-verified-constraint-evaluator --yes --skip-specs`. Check `npm run check`
  passes, with the pinned `openspec`, and tick this task in the archived `tasks.md`.

## Workflow follow-up

1. After the merge, tag and release as README.md, Release states. Write the release notes with the
   new requirements STO-072 to STO-076 and SRF-020.
2. After the release, give each binding a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets it from that workflow.
3. Each of `oscal-bindings-python`, `oscal-bindings-typescript` and `oscal-bindings-go` decides in
   its own tracker whether to run the evaluator for `allowed-values`.
