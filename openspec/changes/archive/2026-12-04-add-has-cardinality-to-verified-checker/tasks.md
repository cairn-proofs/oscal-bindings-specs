# Tasks

Group 1 and group 2 need only the files in `formal/dafny/`. Group 3 needs group 2. Group 4 needs
groups 2 and 3. Decisions 1 to 5 of `design.md` define the work.

## 1. Specification

- [x] 1.1 Check that `npm run formal:check` passes before any edit. Check whether #142 is on `main`.
  If a requirement of #142 on `main` says how the requirements cite the Dafny definitions, cite
  `CardFailures` as it states. Compare `next` of `STO` in `openspec/spec-ids.yaml` with the
  identifiers of the deltas. The deltas add scenarios only, so `next` does not change.
- [x] 1.2 Add to `formal/dafny/Spec.dfy`: the type `CardEntry`, `AsEntry`, `Count`, the failure of
  one context node, and `CardFailures`, as decision 2 of `design.md` states. Make `AsEntry` a
  compiled `function`. Update the header comment of the file, which says that the file covers
  `allowed-values` only and computes nothing at run time. Check
  `dafny verify formal/dafny/Spec.dfy` passes. If the definition needs a choice that [CNS-011] does
  not make, stop and report (risk 3 of `design.md`).
- [x] 1.3 Add to `formal/dafny/SpecProps.dfy` the lemma that an entry of `CardFailures` gives at
  most one failure for one location. Check `dafny verify formal/dafny/SpecProps.dfy` passes.

## 2. Checker

- [x] 2.1 Add `Impl.CheckHasCardinality` to `formal/dafny/Impl.dfy`. It calls `BuildQIndexI`,
  `ContextNodesI` and `TargetsOfI` on `AsEntry` of each entry, and it ensures
  `out == CardFailures(es, doc)`. Do not change an existing method. Check `formal/build.sh` passes
  with the Z3 build that `scripts/formal-check.ts` names (`Z3_BUILD`), and that the verification
  time of the existing methods does not grow.
- [x] 2.2 Add `Parser.BuildCardEntry` to `formal/dafny/Parser.dfy`, and `Api.CheckCardinality` to
  `formal/dafny/Api.dfy` with the `ensures` line `out == Spec.CardFailures(entries, doc)`. Update
  the comment of `Api.dfy` that lists what the theorem does not cover. Check `formal/build.sh`
  passes. Check that this command finds nothing:
  `grep -nE '^\s*assume\b|\{:axiom\}|\{:verify false\}|\{:extern' formal/dafny/*.dfy`.

## 3. Harness and check

- [x] 3.1 Extend `formal/harness/run.js` and `formal/harness/run.py` as decision 3 of `design.md`
  states: build the `has-cardinality` entries, call `CheckCardinality`, and compare the failures of
  both kinds with the corpus. A bound that the manifest omits is `Option.None`. Check that both
  harnesses report no disagreement and report each of the 7 entries as exercised.
- [x] 3.2 Add the directed documents of decision 3 to `formal/harness/extra-cases.json`. Check
  `node formal/harness/run.js` reports no disagreement for them. Check that the expected failures
  of each document follow from the counts in the document and the bounds of its entry.
- [x] 3.3 Change `scripts/formal-check.ts` so that its comments and the message of step 4 name both
  kinds. Give the `STUB` of the file the functions `BuildCardEntry` and `CheckCardinality`. Each
  entry point of the stub returns only the recorded pairs of its own kind, selected by the
  identifiers of the manifest. Add a self-test whose name starts with `STO-070.04`. As the
  self-test of `STO-070.03` does, it runs the harness with the stub. The stub moves the failure of
  a `has-cardinality` entry from the context node to a target node of it. The self-test checks that
  the harness exits with 1 and names the case. Check that the self-tests of `STO-070.03` still
  pass. Check `npm run formal:self-test` and `npm run formal:check` pass.
- [x] 3.4 Update `formal/REPORT.md`: the scope sections that name the kinds left out, the size and
  the verification time of the proof, and decision 1 of `design.md`. State the number of Dafny
  lines that the kind added, and compare it with the estimate of section 8. Check that
  `formal/count-lines.py` runs as the report describes.

## 4. Evaluator

- [x] 4.1 Run `npm run evaluator:write`. Check that the output of
  `git status --short -- . ':!evaluator'` is the same before and after the run. Check that a
  second run changes nothing. Check `npm run evaluator:check` and `npm run evaluator:self-test`
  pass.
- [x] 4.2 Extend the three test programs in `scripts/evaluator-corpus/` (`run.cjs`, `run.py`,
  `run.go`) as decision 4 of `design.md` states. Their `ms` is the time of both calls together.
  Change the header comments of the three programs and of `scripts/check-evaluator-large.ts` that
  say the time is that of `Api.Check` alone. Extend `inputSet` in
  `scripts/check-evaluator-corpus.ts` to select the expected failures of both kinds. Add a
  self-test whose name starts with `STO-074.04`: an evaluator that gives no failure for a
  `has-cardinality` entry that a case expects. Check `npm run evaluator:corpus:self-test` and
  `npm run evaluator:corpus:check` pass.
- [x] 4.3 Change `scripts/evaluator-large-document.ts` as decision 5 of `design.md` states, and
  update `scripts/check-evaluator-large.ts` and the test programs that it runs so that they call
  both entry points. Check `npm run evaluator:document:self-test` passes, so the planted failures
  equal the failures of the TypeScript manifest evaluator. Check `npm run evaluator:large:self-test`
  and `npm run evaluator:large:check` pass, and record the time of each language at 5 MB and at
  10 MB in `formal/REPORT.md`. The time at 10 MB stays at most 2.5 times the time at 5 MB, as task
  1.5 of the change `ship-verified-constraint-evaluator` required. If a language does not meet
  this, stop and report. Do not raise the limit.
- [x] 4.4 Update `docs/evaluator.md` as decision 4 of `design.md` states: the API of
  `CheckCardinality` and `BuildCardEntry`, the bound as `Option<nat>`, the kinds that the evaluator
  checks, and the three examples. Check that the examples run as written in a scratch project. Run
  them on two documents of `documents/invalid/constraints/` in the corpus. Check that the run on
  `oscal-activity-type-cardinality.json` prints the failure of the entry
  `oscal-activity-type-cardinality`, which has a minimum. Check that the run on
  `oscal-assessment-objective-cardinality.json` prints the failure of the entry
  `oscal-assessment-objective-cardinality`, which has a maximum.

## 5. Documents, specs and release

- [x] 5.1 Make `README.md`, `AGENTS.md` and `generateReadme` in `scripts/templates.ts` name both
  kinds. In `README.md`, change the places that name `allowed-values` as the kind of the evaluator
  and of `formal/`. In `AGENTS.md`, change the table rows of `evaluator/` and `formal/`, and notes
  13 and 14.
  Run `npm run templates:write`. Check `npm run templates:check` passes. Check that
  `grep -rn "allowed-values" README.md AGENTS.md templates/binding/README.md` finds only places
  that name the kind on purpose.
- [x] 5.2 Sync the deltas into `openspec/specs/` by hand: the changed text of STO-070, STO-072,
  STO-074 and SRF-020, and the new scenarios STO-070.04 and STO-074.04. Add the `by-design` or
  `gap` entries that `openspec/scenario-checks.yaml` needs. Run `npm run requirements:write` and
  `npm run coverage:write`. Check `npm run spec-ids` and `npm run coverage:check` pass, and that
  the self-tests of tasks 3.3 and 4.2 are the checks of STO-070.04 and STO-074.04 in
  `openspec/coverage.json`.
- [x] 5.3 Keep `VERSION` at `0.11.0+oscal.1.2.3` while no tag `v0.11.0+oscal.1.2.3` exists. Check
  `npm run releases:check` and `npm run version:check` pass.
- [x] 5.4 Archive the change with
  `openspec archive add-has-cardinality-to-verified-checker --yes --skip-specs`. Check
  `npm run check` passes, with the pinned `openspec`, and tick this task in the archived
  `tasks.md`.

## Workflow follow-up

1. After the merge, tag and release as README.md, Release states. Write the release notes with the
   changed requirements STO-070, STO-072, STO-074 and SRF-020, and the new evaluator entry point.
2. After the release, give each binding a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets it from that workflow.
3. Each of `oscal-bindings-python`, `oscal-bindings-typescript` and `oscal-bindings-go` decides in
   its own tracker whether to call `CheckCardinality`.
