# Tasks

Group 1 and group 2 need only the files in `formal/dafny/`. Group 3 needs group 2. Group 4 needs
groups 2 and 3. Decisions 1 to 8 of `design.md` define the work.

## 1. Specification

- [x] 1.1 Check that `npm run formal:check` passes before any edit. Check whether #142 is on `main`.
  If a requirement of #142 on `main` says how the requirements cite the Dafny definitions, cite
  `IndexFailures` as it states. The deltas add scenarios only, so `next` of `STO` in
  `openspec/spec-ids.yaml` does not change.
- [x] 1.2 Add the type `Form` to `Spec.dfy`, give `LExists` a `form` member, and add `MemberTest`
  to `Spec.EvalLog`, as decision 4
  of `design.md` states. Check that `dafny verify formal/dafny/Spec.dfy` passes.
- [x] 1.3 Add to `formal/dafny/Spec.dfy` the types `IndexEntry` and `HasKeyEntry`, the members and
  the keys of the index of a name, and `IndexFailures`, as decisions 1 to 3 of `design.md` state.
  Make the functions that give the queries of an entry to `ContextNodes` and `TargetsOf` compiled
  functions, as `UniqAsEntry` is. Update the header comment of the file, which names the kinds,
  the limits of the query language and the functions that a program runs. Check that
  `dafny verify formal/dafny/Spec.dfy` passes. If the definition needs a choice that [CNS-014] or
  [CNS-015] does not make, other than the two choices of `proposal.md`, stop and report (risk 4
  of `design.md`).
- [x] 1.4 Add to `formal/dafny/SpecProps.dfy` the lemmas of decision 6 of `design.md`. Check that
  `dafny verify formal/dafny/SpecProps.dfy` passes.

## 2. Checker

- [x] 2.1 Add `Impl.MemberTestI`, as decision 4 of `design.md` states, and call it in `Impl.EvalLogI`. Check that
  `formal/build.sh` passes, and that the verification time of the existing methods does not grow.
- [x] 2.2 Add `Impl.CheckIndexes` to `formal/dafny/Impl.dfy`, as decision 5 of `design.md` states.
  It ensures `out == IndexFailures(ixs, hks, doc)`. Do not change `Data.dfy`, and do not change an
  existing method other than `EvalLogI`, except for the changes that keep the proofs of the other
  kinds stable (`formal/REPORT.md`, section 12.5). Check that `formal/build.sh` passes with the Z3 build that
  `scripts/formal-check.ts` names (`Z3_BUILD`), and that the verification time of the existing
  methods does not grow.
- [x] 2.3 Extend the filter parser of `formal/dafny/Parser.dfy` with the two forms of decision 4 of
  `design.md`. Add `Parser.BuildIndexEntry` and `Parser.BuildHasKeyEntry`. Add `Api.CheckIndexes`
  to `formal/dafny/Api.dfy` with the `ensures` line `out == Spec.IndexFailures(ixs, hks, doc)`.
  Update the comment of `Api.dfy` that lists the entry points and what the theorem does not cover,
  and name the meaning of the `match()` form there. Check that `formal/build.sh` passes. Check
  that this command finds nothing:
  `grep -nE '^\s*assume\b|\{:axiom\}|\{:verify false\}|\{:extern' formal/dafny/*.dfy`.

## 3. Harness and check

- [x] 3.1 Extend `formal/harness/run.js` and `formal/harness/run.py` as decision 7 of `design.md`
  states. Check that each of the 42 entries of the two kinds parses with no error. Add the check
  of the parsed filter tests of decision 7, and check that it exits with 1 when the parser maps
  `match()` to another test. Check that both
  harnesses report no disagreement, and that they report as exercised each reportable entry of the
  two kinds. Entries share an `id`, so count exercised entries by their position in the manifest,
  not by `id`.
- [x] 3.2 Add the directed documents of decision 7 of `design.md` to
  `formal/harness/extra-cases.json`. Check that each document conforms to the schema, and that
  `node formal/harness/run.js` and `python3 formal/harness/run.py` report no disagreement for them.
  Check that the expected failures of each document follow from [CNS-015], [CNS-017] and the
  entries of the manifest. Check that the TypeScript manifest evaluator gives the same failures.
- [x] 3.3 Change `scripts/formal-check.ts` so that its comments and the message of step 4 name the
  five kinds. Give the `STUB` of the file the functions `BuildIndexEntry`, `BuildHasKeyEntry` and
  `CheckIndexes`. Add two self-tests that run the harness with the stub, as the self-test of
  `STO-070.05` does:
  1. A self-test whose name starts with `STO-070.06`. The stub moves the failure of the case
     `parse/index-parts-in-two-members` to the part in `controls`.
  2. A self-test whose name starts with `STO-070.07`. The stub drops the `index-has-key` failures
     of one case.
  Each self-test checks that the harness exits with 1 and names the case. Check that the other
  self-tests still pass. Check that `npm run formal:self-test` and `npm run formal:check` pass.
- [x] 3.4 Update the scope sections of `formal/REPORT.md` that name the kinds left out. Add the
  meaning of the `match()` form to its trusted base. Update the size and the verification time of
  the proof, and the decisions of `design.md`. Add the two choices of `proposal.md` to the list of
  choices that the specification makes and the prose does not. Record the two rules of the prose
  that `proposal.md` lists, with the difference from the TypeScript manifest evaluator. State that
  valid documents of release 1.2.3 reach the second rule. State the number of Dafny lines
  that the two kinds added, and compare it with the estimate of section 8. Check that
  `formal/count-lines.py` runs as the report describes.

## 4. Evaluator

- [x] 4.1 Run `npm run evaluator:write`. Check that the output of
  `git status --short -- . ':!evaluator'` is the same before and after the run. Check that a
  second run changes nothing. Check that `npm run evaluator:check` and
  `npm run evaluator:self-test` pass.
- [x] 4.2 Extend the three test programs in `scripts/evaluator-corpus/` (`run.cjs`, `run.py`,
  `run.go`) as decision 8 of `design.md` states. Their `ms` is the time of the four calls
  together. Change the header comments of the three programs and of
  `scripts/check-evaluator-large.ts` that name the calls that the time covers. Extend `inputSet` in
  `scripts/check-evaluator-corpus.ts` to select the expected failures of the five kinds. Add two
  self-tests, with names that start with `STO-074.06` and `STO-074.07`, with the faults of task
  3.3. Check that `npm run evaluator:corpus:self-test` and `npm run evaluator:corpus:check` pass.
- [x] 4.3 Change `scripts/evaluator-large-document.ts` as decision 8 of `design.md` states, and
  update `scripts/check-evaluator-large.ts` and the test programs that it runs so that they call
  the four entry points. Check that `npm run evaluator:document:self-test` passes, so the planted
  failures equal the failures of the TypeScript manifest evaluator. Check that
  `npm run evaluator:large:self-test` and `npm run evaluator:large:check` pass. Record the time of
  each language at 5 MB and at 10 MB in `formal/REPORT.md`. The time at 10 MB stays at most 2.5
  times the time at 5 MB, as task 1.5 of the change `ship-verified-constraint-evaluator` required.
  If a language does not meet this, stop and report. Do not raise the limit.
- [x] 4.4 Update `docs/evaluator.md` as decision 8 of `design.md` states. Change the list of the
  kinds that the evaluator checks, and the three examples. Add the API of `CheckIndexes`,
  `BuildIndexEntry` and `BuildHasKeyEntry`. Check that the examples run as written in a scratch
  project. Run them on `documents/invalid/index-parts-in-two-members.json` in the corpus, and check
  that the run prints the failures that its case expects. Run them on the document of directed
  case 4 of decision 7, and check that the run prints no `oscal-by-component-uuid-index` failure.

## 5. Documents, specs and release

- [x] 5.1 Make `README.md`, `AGENTS.md` and `generateReadme` in `scripts/templates.ts` name the
  five kinds. In `AGENTS.md`, change the text of section 1 that names the kinds of the evaluator,
  and the table rows and notes that name them. Run `npm run templates:write`. Check that
  `npm run templates:check` passes. Check that
  `grep -rn "is-unique" README.md AGENTS.md templates/binding/README.md` finds no place that names
  the kinds of the evaluator without `index` and `index-has-key`.
- [x] 5.2 Sync the deltas into `openspec/specs/` by hand: the new scenarios STO-070.06, STO-070.07,
  STO-074.06 and STO-074.07. Add the `by-design` or `gap` entries that
  `openspec/scenario-checks.yaml` needs. Run `npm run requirements:write` and
  `npm run coverage:write`. Check that `npm run spec-ids` and `npm run coverage:check` pass, and
  that the self-tests of tasks 3.3 and 4.2 are the checks of the four scenarios in
  `openspec/coverage.json`.
- [x] 5.3 Keep `VERSION` at `0.11.0+oscal.1.2.3` while no tag `v0.11.0+oscal.1.2.3` exists. Check
  that `npm run releases:check` and `npm run version:check` pass.
- [x] 5.4 Archive the change with
  `openspec archive add-index-kinds-to-verified-checker --yes --skip-specs`. Check that
  `npm run check` passes with the pinned `openspec`, and tick this task in the archived
  `tasks.md`.

## Workflow follow-up

1. After the merge, close #146 and #147. Tag and release as README.md, Release states. Write the
   release notes with the changed requirements STO-070 and STO-074, and the new evaluator entry
   point.
2. After the release, give each binding a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets it from that workflow.
3. Each of `oscal-bindings-python`, `oscal-bindings-typescript` and `oscal-bindings-go` decides in
   its own tracker whether to call `CheckIndexes`.

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
