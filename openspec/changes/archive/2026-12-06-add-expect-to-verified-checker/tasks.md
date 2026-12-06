# Tasks

Groups 1 and 2 change only `formal/dafny/`. Group 3 needs group 2. Group 4 needs groups 2 and 3.
Group 5 integrates the completed work. Decisions 1 to 8 of `design.md` define the
work.

## 1. Specification

- [x] 1.1 Run `npm run formal:check` before any edit. Read issue #192 and the current
  manifest. Check that the release has five `expect` entries and that each reportable entry occurs
  in a corpus `expected-constraints` list.
- [x] 1.2 Add `HasChild` to `Spec.Form` and define its meaning in `Spec.MemberTest`. Make `EvalLog`
  and `MemberTest` structurally recursive, as decision 2 of `design.md` states. Update the header
  comment of `Spec.dfy`. Check that `dafny verify formal/dafny/Spec.dfy` passes.
- [x] 1.3 Add `ExpectEntry`, the compiled `ExpectAsEntry`, `TestPasses`, `ExpectEntryFailures` and
  `ExpectFailures` to `Spec.dfy`, as decision 1 of `design.md` states. Use `Targets` so that a
  target location gives at most one failure. Check that `dafny verify formal/dafny/Spec.dfy`
  passes. Stop and report if the definition needs a choice that [CNS-016] does not make.
- [x] 1.4 Add the lemmas of decision 5 of `design.md` to `SpecProps.dfy`. Check that
  `dafny verify formal/dafny/SpecProps.dfy` passes and that the lemmas cover [CNS-017].

## 2. Checker and parser

- [x] 2.1 Change `Impl.MemberTestI` to a method that handles `HasChild`, and call it from
  `Impl.EvalLogI`, as decision 2 of `design.md` states. Use `ChildrenI` and `EvalLogI`. Check that
  `formal/build.sh` passes with the pinned Z3. Check the verification time and resource count of
  the existing methods, and report a material increase. If the proofs still fail after the
  mitigations of risk 1 of `design.md`, stop and report. Do not weaken a theorem.
- [x] 2.2 Add `ExpectEntryFailuresI` and `CheckExpectI` to `Impl.dfy`, as decision 3 of `design.md`
  states. Use `TargetsFromI` and `RunQueryI`. Prove the result equal to `ExpectEntryFailures` and
  `ExpectFailures`. Check that `formal/build.sh` passes.
- [x] 2.3 Add the `[?filter]` member-child form to `Parser.ParseBasic`, and add
  `Parser.BuildExpectEntry`, as decision 4 of `design.md` states. Add `Api.CheckExpect` with the
  `ensures` line `out == Spec.ExpectFailures(entries, doc)`. Update the comments of `Parser.dfy` and
  `Api.dfy`. Check that `formal/build.sh` passes. Check that this command finds nothing:
  `grep -nE '^\s*assume\b|\{:axiom\}|\{:verify false\}|\{:extern' formal/dafny/*.dfy`.

## 3. Harness and formal checks

- [x] 3.1 Extend `formal/harness/run.js` and `run.py` as decision 6 of `design.md` states. Build the
  five `expect` entries, call `CheckExpect`, add their identifiers to `kindIds`, and report
  `expectEntries`, `expectExercised` and `expectReportable`. Update the comments and the counts of
  the entry points. Check that both harnesses parse all five entries, report no disagreement,
  exercise all four reportable entries and give `uncoveredReportable` 0.
- [x] 3.2 Add the structural check of the complex test to both harnesses, as decision 6 of
  `design.md` states. Compare the complete parsed filter with the expected `LogExpr` value. Do
  not use only the existing leaf list, because it stops at `HasChild`. Handle `HasChild` in the
  diagnostic text. Include the `expect` target query that uses `match()` in the parsed-filter
  check. Add the four directed documents of decision 6 to
  `formal/harness/extra-cases.json`. Add the `expect` failures of the ten existing directed cases
  that decision 6 names, with the locations that the TypeScript manifest evaluator gives. Keep
  their documents. Derive the complete expected failures of the four new documents with the
  TypeScript manifest evaluator. Check that both harnesses report no disagreement, and that the
  parsed filter count has five `StartsWith` tests and three `HasItem` tests.
- [x] 3.3 Change `scripts/formal-check.ts` so that its comments and step messages name the six
  kinds. Give the `STUB` the expected `HasChild` tree for the complex test, and the functions
  `BuildExpectEntry` and `CheckExpect`. Move `call++` from `CheckIndexes` to `CheckExpect`, because
  the harness calls `CheckExpect` last. Add `STUB_EXPECT_DROP` and `STUB_HASCHILD_FLAT`. Add these
  self-tests:
  1. A self-test whose name starts with `STO-070.08`. The stub drops the `expect` failure of the
     case `parse/constraint/oscal-catalog-control-require-statement-when-appropriate`. The
     self-test checks that the harness exits with 1 and names the case.
  2. A self-test for a parser that gives the complex test a flat `HasChild` tree. The self-test
     checks that the harness exits with 1 and names the entry.
  Check that `npm run formal:self-test` passes. Check that `npm run formal:check` passes.
- [x] 3.4 Update `formal/REPORT.md` as decision 8 of `design.md` states. Record the entry point,
  the failure rule, the proof size and the verification time. Record the corpus runs, the
  exercised entries and the directed cases. Add the member-child filter to the trusted base of the
  parser. Record the non-reportable entry and why no schema-conforming harness input can fail it.
  Check that `formal/count-lines.py` runs as the report describes.

## 4. Evaluator

- [x] 4.1 Run `npm run evaluator:write`. Check that the output of
  `git status --short -- . ':!evaluator'` is the same before and after the run. Check that a
  second run changes nothing. Check that `npm run evaluator:check` and
  `npm run evaluator:self-test` pass.
- [x] 4.2 Extend `scripts/evaluator-corpus/run.cjs`, `run.py` and `run.go` to build the `expect`
  entries and call `CheckExpect`. Update their header comments and the timing comment of
  `scripts/check-evaluator-large.ts` to five calls. Change `inputSet` in
  `scripts/check-evaluator-corpus.ts` to select the expected failures of the six kinds. Add a
  self-test whose name starts with `STO-074.08`, which drops an `expect` failure. Check that
  `npm run evaluator:corpus:self-test` and `npm run evaluator:corpus:check` pass.
- [x] 4.3 Change `scripts/evaluator-large-document.ts` as decision 7 of `design.md` states. Add
  `EXPECT_ENTRY` and a `media-type` member to the first reference link of each group. Update the
  test programs that `scripts/check-evaluator-large.ts` runs so that they call the five entry
  points. Check that `npm run evaluator:document:self-test` passes. Measure Python first. Stop
  before the full three-language run if Python exceeds 60 seconds. Check that
  `npm run evaluator:large:self-test` and `npm run evaluator:large:check` pass. Record the time of
  each language at 5 MB and at 10 MB in `formal/REPORT.md`. Stop if a language exceeds 60 seconds
  or if the 10 MB time is more than 2.5 times the 5 MB time. Do not raise either limit.
- [x] 4.4 Update `docs/evaluator.md` as decision 7 of `design.md` states. List the six kinds, the
  five functions and the `ExpectEntry` builder. Update the JavaScript, Python and Go examples.
  Run each example on `documents/invalid/nested-control-part-name.json`, and check the expected
  failures. Run each example on the documents `expect-withdrawn-status` and
  `expect-no-statement`, and check the expected failures.

## 5. Documents, specs and release

- [x] 5.1 Make `README.md`, `AGENTS.md` and `generateReadme` in `scripts/templates.ts` name the six
  kinds and the five entry points. Run `npm run templates:write`. Check that
  `npm run templates:check` passes, and that no text in these files names the old set of kinds or
  four entry points.
- [x] 5.2 Sync the new scenarios `STO-070.08` and `STO-074.08` into
  `openspec/specs/contract-store/spec.md` by hand. Add the `by-design` or `gap` entries that
  `openspec/scenario-checks.yaml` needs. Run `npm run requirements:write`,
  `npm run coverage:write`, `npm run spec-ids` and `npm run coverage:check`. Check that the
  self-tests of tasks 3.3 and 4.2 are the checks of the two scenarios in
  `openspec/coverage.json`.
- [x] 5.3 Keep `VERSION` at `0.11.0+oscal.1.2.3` while no tag `v0.11.0+oscal.1.2.3` exists. Check
  that `npm run releases:check` and `npm run version:check` pass.
- [x] 5.4 Set `OS=$(mise which openspec)`. Archive the change with
  `$OS archive add-expect-to-verified-checker --yes --skip-specs --store oscal-bindings-specs`,
  because task 5.2 synced the deltas. Run `npm run check` with the pinned `openspec` first in
  `PATH`. When the check passes, tick this task in the archived `tasks.md`.

## Workflow follow-up

1. After the merge, close #192. Tag and release as `README.md`, Release states. Write the release
   notes with the changed scenarios [STO-070] and [STO-074], and the new evaluator entry point.
2. After the release, give each binding a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets the issue from that workflow.
3. Each of `oscal-bindings-python`, `oscal-bindings-typescript` and `oscal-bindings-go` decides in
   its own tracker whether to call `CheckExpect`.

[CNS-016]: ../../specs/constraint-validation/spec.md#requirement-cns-016-an-expect-entry-fails-for-a-target-node-that-its-test-does-not-select
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[STO-070]: ../../specs/contract-store/spec.md#requirement-sto-070-the-contract-store-checks-the-dafny-files-and-the-checker-on-the-corpus
[STO-074]: ../../specs/contract-store/spec.md#requirement-sto-074-each-shipped-evaluator-gives-the-expected-failures-of-the-corpus
