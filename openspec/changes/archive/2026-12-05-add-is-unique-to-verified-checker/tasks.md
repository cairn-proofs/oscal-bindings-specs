# Tasks

Group 1 and group 2 need only the files in `formal/dafny/`. Group 3 needs group 2. Group 4 needs
groups 2 and 3. Decisions 1 to 8 of `design.md` define the work.

## 1. Specification

- [x] 1.1 Check that `npm run formal:check` passes before any edit. Check whether #142 is on `main`.
  If a requirement of #142 on `main` says how the requirements cite the Dafny definitions, cite
  `UniqFailures` as it states. The deltas add scenarios only, so `next` of `STO` in
  `openspec/spec-ids.yaml` does not change. Check that it is above the identifiers of the deltas.
- [x] 1.2 Add to `formal/dafny/Spec.dfy` the types `KeyField` and `UniqEntry`, `UniqAsEntry` and the
  keys of a target node, as decisions 1 and 2 of `design.md` state. Make `UniqAsEntry` a compiled
  `function`. Update the header comment of the file, which names the kinds and the functions that
  a program runs. Check that `dafny verify formal/dafny/Spec.dfy` passes. If the definition needs a
  choice that [CNS-012] does not make, other than the three choices of `proposal.md`, stop and
  report (risk 3 of `design.md`).
- [x] 1.3 Add to `formal/dafny/Spec.dfy` `PathLess` and `UniqFailures`, as decision 3 of
  `design.md` states. Check that `dafny verify formal/dafny/Spec.dfy` passes. Apply the stop rule of
  task 1.2 to [CNS-013] and [CNS-026].
- [x] 1.4 Add to `formal/dafny/SpecProps.dfy` the lemmas of decision 5 of `design.md`. Check that
  `dafny verify formal/dafny/SpecProps.dfy` passes.

## 2. Checker

- [x] 2.1 Add `Impl.CheckIsUnique` to `formal/dafny/Impl.dfy`, as decision 4 of `design.md` states.
  It ensures `out == UniqFailures(es, doc)`. Do not change an existing method or `Data.dfy`. Check
  that `formal/build.sh` passes with the Z3 build that `scripts/formal-check.ts` names (`Z3_BUILD`),
  and that the verification time of the existing methods does not grow.
- [x] 2.2 Add `Parser.BuildKeyField` and `Parser.BuildUniqEntry` to `formal/dafny/Parser.dfy`, and
  `Api.CheckIsUnique` to `formal/dafny/Api.dfy` with the `ensures` line
  `out == Spec.UniqFailures(entries, doc)`. Update the comment of `Api.dfy` that lists the entry
  points and what the theorem does not cover. Check that `formal/build.sh` passes. Check that this
  command finds nothing:
  `grep -nE '^\s*assume\b|\{:axiom\}|\{:verify false\}|\{:extern' formal/dafny/*.dfy`.

## 3. Harness and check

- [x] 3.1 Extend `formal/harness/run.js` and `formal/harness/run.py` as decision 6 of `design.md`
  states. Build the `is-unique` entries with their key fields, and call `CheckIsUnique`. Compare
  the failures of the three kinds with the corpus. A prefix that the manifest omits is
  `Option.None`. Check that both harnesses report no disagreement. Check that they report as
  exercised each `is-unique` entry that a corpus `parse` case expects.
- [x] 3.2 Add the directed documents of decision 6 to `formal/harness/extra-cases.json`. Check that
  each document conforms to the schema, and that `node formal/harness/run.js` and
  `python3 formal/harness/run.py` report no disagreement for them. Check that the expected failures
  of each document follow from [CNS-013] and the key fields of its entry.
- [x] 3.3 Change `scripts/formal-check.ts` so that its comments and the message of step 4 name the
  three kinds. Give the `STUB` of the file the functions `BuildKeyField`, `BuildUniqEntry` and
  `CheckIsUnique`. Each entry point of the stub returns only the recorded pairs of its own kind.
  Add a self-test whose name starts with `STO-070.05`. As the self-test of `STO-070.04` does, it
  runs the harness with the stub. The stub moves the failure of an `is-unique` entry from the second
  node with a key to the first. The self-test checks that the harness exits with 1 and names the
  case. Check that the self-tests of `STO-070.03` and `STO-070.04` still pass. Check that
  `npm run formal:self-test` and `npm run formal:check` pass.
- [x] 3.4 Update `formal/REPORT.md`: the scope sections that name the kinds left out, the size and
  the verification time of the proof, and the decisions of `design.md`. Add the three choices of
  `proposal.md` to the list of choices that the specification makes and the prose does not. State
  the number of Dafny lines that the kind added, and compare it with the estimate of section 8.
  Check that `formal/count-lines.py` runs as the report describes.

## 4. Evaluator

- [x] 4.1 Run `npm run evaluator:write`. Check that the output of
  `git status --short -- . ':!evaluator'` is the same before and after the run. Check that a
  second run changes nothing. Check that `npm run evaluator:check` and
  `npm run evaluator:self-test` pass.
- [x] 4.2 Extend the three test programs in `scripts/evaluator-corpus/` (`run.cjs`, `run.py`,
  `run.go`) as decision 7 of `design.md` states. Their `ms` is the time of the three calls
  together. Change the header comments of the three programs and of
  `scripts/check-evaluator-large.ts` that name the calls that the time covers. Extend `inputSet` in
  `scripts/check-evaluator-corpus.ts` to select the expected failures of the three kinds. Add a
  self-test whose name starts with `STO-074.05`: an evaluator that gives an `is-unique` failure at
  the first node with a key in place of the second. Check that `npm run evaluator:corpus:self-test`
  and `npm run evaluator:corpus:check` pass.
- [x] 4.3 Change `scripts/evaluator-large-document.ts` as decision 8 of `design.md` states, and
  update `scripts/check-evaluator-large.ts` and the test programs that it runs so that they call
  the three entry points. Check that `npm run evaluator:document:self-test` passes, so the planted
  failures equal the failures of the TypeScript manifest evaluator. Check that
  `npm run evaluator:large:self-test` and `npm run evaluator:large:check` pass. Record the time of
  each language at 5 MB and at 10 MB in `formal/REPORT.md`. The time at 10 MB stays at most 2.5
  times the time at 5 MB, as task 1.5 of the change `ship-verified-constraint-evaluator` required.
  If a language does not meet this, stop and report. Do not raise the limit.
- [x] 4.4 Update `docs/evaluator.md` as decision 7 of `design.md` states. Change the list of the
  kinds that the evaluator checks, and the three examples. Add the API of `CheckIsUnique`,
  `BuildUniqEntry` and `BuildKeyField`, with the prefix as `Option<string>`. Check that the
  examples run as written in a scratch project. Run them on
  `documents/invalid/constraints/oscal-unique-metadata-property.json` in the corpus, and check that
  the run prints the failures that its case expects.

## 5. Documents, specs and release

- [x] 5.1 Make `README.md`, `AGENTS.md` and `generateReadme` in `scripts/templates.ts` name the
  three kinds. In `AGENTS.md`, change the text of section 1 that names the kinds of the evaluator,
  and the table rows and notes that name them. Run `npm run templates:write`. Check that
  `npm run templates:check` passes. Check that
  `grep -rn "has-cardinality" README.md AGENTS.md templates/binding/README.md` finds no place that
  names the kinds of the evaluator without `is-unique`.
- [x] 5.2 Sync the deltas into `openspec/specs/` by hand: the changed text of STO-070, STO-072 and
  STO-074, and the new scenarios STO-070.05 and STO-074.05. Add the `by-design` or `gap` entries
  that `openspec/scenario-checks.yaml` needs. Run `npm run requirements:write` and
  `npm run coverage:write`. Check that `npm run spec-ids` and `npm run coverage:check` pass, and
  that the self-tests of tasks 3.3 and 4.2 are the checks of STO-070.05 and STO-074.05 in
  `openspec/coverage.json`.
- [x] 5.3 Keep `VERSION` at `0.11.0+oscal.1.2.3` while no tag `v0.11.0+oscal.1.2.3` exists. Check
  that `npm run releases:check` and `npm run version:check` pass.
- [x] 5.4 Archive the change with
  `openspec archive add-is-unique-to-verified-checker --yes --skip-specs`. Check that
  `npm run check` passes with the pinned `openspec`, and tick this task in the archived
  `tasks.md`.

## Workflow follow-up

1. After the merge, tag and release as README.md, Release states. Write the release notes with the
   changed requirements STO-070, STO-072 and STO-074, and the new evaluator entry point.
2. After the release, give each binding a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets it from that workflow.
3. Each of `oscal-bindings-python`, `oscal-bindings-typescript` and `oscal-bindings-go` decides in
   its own tracker whether to call `CheckIsUnique`.

[CNS-012]: ../../specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-013]: ../../specs/constraint-validation/spec.md#requirement-cns-013-an-is-unique-entry-fails-for-target-nodes-with-the-same-key
[CNS-026]: ../../specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
