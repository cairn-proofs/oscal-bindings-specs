# Tasks

Groups 1 and 2 change only `formal/dafny/`. Group 3 needs group 2. Group 4 needs groups 2 and 3.
Group 5 integrates the completed work. Decisions 1 to 8 of `design.md` define the work.

## 1. Specification

- [x] 1.1 Run `npm run formal:check` before any edit. Read issue #193 and the current manifest.
  Check that the release has 24 `matches` entries, and that the table of item 5 of the Context of
  `design.md` gives the correct pattern and count for each row. Check that each of the 14
  supported reportable entries occurs in a corpus `expected-constraints` list. Stop and report a
  difference.
- [x] 1.2 Add `Range`, `CharClass`, `Item`, `Pattern`, `InClass`, `ItemsMatch`, the definitions of
  `PTrimmedLine` and `PFragment`, and `PatternMatches` to `Spec.dfy`, as decision 1 of `design.md`
  states. Update the header comment of `Spec.dfy`. Check that `dafny verify formal/dafny/Spec.dfy`
  passes.
- [x] 1.3 Add `MatchesEntry`, the compiled `MatchesAsEntry`, `MatchesEntryFailures` and
  `MatchesFailures` to `Spec.dfy`, as decision 3 of `design.md` states. Use `Targets` so that a
  target location gives at most one failure. Check that `dafny verify formal/dafny/Spec.dfy`
  passes. Stop and report if the definition needs a choice that [CNS-010] does not make.
- [x] 1.4 Add the lemmas of decision 5 of `design.md` to `SpecProps.dfy`. Check that
  `dafny verify formal/dafny/SpecProps.dfy` passes.

## 2. Checker and parser

- [x] 2.1 Add `InClassI`, `ItemsMatchI` and `FragmentI` to `Impl.dfy`, as decision
  4 of `design.md` states. Use a position, and make no copy of a part of the string. Prove each
  result equal to its definition in `Spec.dfy`. Check that `formal/build.sh` passes with the pinned
  Z3. Check the verification time and resource count of the existing methods, and report a
  material increase. If the proofs still fail after the mitigations of risk 5 of `design.md`, stop
  and report. Do not weaken a theorem.
- [x] 2.2 Add `MatchesEntryFailuresI` and `CheckMatchesI` to `Impl.dfy`. Use `TargetsFromI`. Prove
  the result equal to `MatchesEntryFailures` and `MatchesFailures`. Check that `formal/build.sh`
  passes.
- [x] 2.3 Add `Parser.ParsePattern` and `Parser.BuildMatchesEntry`, as decision 2 of `design.md`
  states. Do not change `PatternLiteral` or `ParseMatch`. Add `Api.CheckMatches` with the
  `ensures` line `out == Spec.MatchesFailures(entries, doc)`. Update the comments of `Parser.dfy`
  and `Api.dfy`. Check that `formal/build.sh` passes. Check that this command finds nothing:
  `grep -nE '^\s*assume\b|\{:axiom\}|\{:verify false\}|\{:extern' formal/dafny/*.dfy`.

## 3. Harness and formal checks

- [x] 3.1 Extend `formal/harness/run.js` and `run.py` as decision 6 of `design.md` states. Build
  the `matches` entries, call `CheckMatches`, add the built identifiers to `kindIds`, and report
  the three counts and `matchesRejected`. Hold no list of rejected identifiers in a harness. Update
  the comments and the counts of the entry points. Check that both harnesses build 18 entries,
  report six rejected entries with five identifiers, report no disagreement, exercise all 14
  supported reportable entries and give `uncoveredReportable` 0.
- [x] 3.2 Extend the parsed-filter check of both harnesses to the `matches` kind, with the
  expected polarity of each `match()` test, as decision 6 of `design.md` states. Check that the
  `startsWith` count is 13. Add the check of the parsed patterns to both harnesses. Add
  `formal/harness/pattern-cases.json` with at least the values of the table of decision 6 of
  `design.md`, and make both harnesses run it. Derive the expected result of each value with the
  TypeScript manifest evaluator on the same entry, and check each one against the table. Add the
  `matches` failures that the TypeScript manifest evaluator gives for the existing directed cases
  of `extra-cases.json`. Keep their documents. Check that both harnesses report no disagreement.
  Stop and report if a value of the table gets another result than the table states.
- [x] 3.3 Change `scripts/formal-check.ts` as decision 6 of `design.md` states. Make its comments
  and step messages name the seven kinds. Export `UNSUPPORTED_MATCHES`. Compare it with
  `matchesRejected` and with the section of `docs/evaluator.md`. Write that section of
  `docs/evaluator.md` in this task, so that the check passes. Give the `STUB` the expected pattern
  forms and the functions `BuildMatchesEntry` and `CheckMatches`. Move `call++` from `CheckExpect`
  to `CheckMatches`. Add `STUB_MATCHES_DROP`, `STUB_MATCHES_REJECT_HASH`,
  `STUB_MATCHES_ACCEPT_ALL` and `STUB_MATCH_NOT_NEGATED`. Make the stub parser give the four URI
  target queries the negated form. Add these self-tests:
  1. A self-test whose name starts with `STO-070.09`. The stub drops the `matches` failure of the
     case `parse/constraint/oscal-check-hash-length-SHA2-3-224`. The self-test checks that the
     harness exits with 1 and names the case.
  2. A self-test whose name starts with `STO-077.01`. The stub builder rejects the pattern of
     `oscal-check-hash-length-SHA2-3-224`. The self-test checks that the check fails and names the
     entry.
  3. A self-test in which the stub parser gives the target query of
     `oscal-diagram-datatype-uri` no `!`. The self-test checks that the harness exits with 1 and
     names the entry.
  4. Two self-tests whose names start with `STO-077.02`. In the first, the stub builder rejects no
     pattern. In the second, a copy of `docs/evaluator.md` lacks one of the five identifiers. Each
     self-test checks that the check fails and names the entry.
  Check that `npm run formal:self-test` and `npm run formal:check` pass.
- [x] 3.4 Update `formal/REPORT.md` and `formal/README.md` as decision 8 of `design.md` states. In
  the table of kinds of `formal/README.md`, give `matches` the count of verified entries and the
  count of entries that are not supported. Check that `formal/count-lines.py` runs as the report
  describes.

## 4. Evaluator

- [x] 4.1 Run `npm run evaluator:write`. Check that the output of
  `git status --short -- . ':!evaluator'` is the same before and after the run. Check that a
  second run changes nothing. Check that `npm run evaluator:check` and
  `npm run evaluator:self-test` pass.
- [x] 4.2 Extend `scripts/evaluator-corpus/run.cjs`, `run.py` and `run.go` as decision 7 of
  `design.md` states. Update their header comments and the timing comment of
  `scripts/check-evaluator-large.ts` to six calls. Change `inputSet` in
  `scripts/check-evaluator-corpus.ts` to select the expected failures of the supported entries.
  Import `UNSUPPORTED_MATCHES`, and compare it with the rejected identifiers that each runner
  reports. Add a self-test whose name starts with `STO-074.09`, which drops a `matches` failure.
  Add a self-test whose name starts with `STO-077.03`, in which the runner of one language rejects
  the hash pattern. Check that
  `npm run evaluator:corpus:self-test` and `npm run evaluator:corpus:check` pass.
- [x] 4.3 Change `scripts/evaluator-large-document.ts` as decision 7 of `design.md` states. Add
  `MATCHES_ENTRY`, and give each back-matter resource the `rlinks` item with the `SHA-256` hash.
  Give the second control of each group the link with a scheme in its `href`.
  Check with the TypeScript manifest evaluator that the new members give no failure other than the
  planted ones. Update the test programs that `scripts/check-evaluator-large.ts` runs so that they
  call the six entry points. Check that `npm run evaluator:document:self-test` passes. Measure
  Python first. Stop before the full three-language run if Python exceeds 60 seconds. Check that
  `npm run evaluator:large:self-test` and `npm run evaluator:large:check` pass. Record the time of
  each language at 5 MB and at 10 MB in `formal/REPORT.md`. Stop if a language exceeds 60 seconds
  or if the 10 MB time is more than 2.5 times the 5 MB time. Do not raise either limit.
- [x] 4.4 Update `docs/evaluator.md` as decision 8 of `design.md` states. Update the JavaScript,
  Python and Go examples, and make each example skip an entry that the builder rejects. Run each
  example on `documents/invalid/constraints/oscal-check-hash-length-SHA2-3-224.json`, and check
  the expected failures.

- [x] 4.5 Add `CheckMatches` to `scripts/bench-evaluator.ts`, to the programs of
  `scripts/evaluator-bench/` and to `formal/BENCHMARK.md`, in the way that they hold
  `CheckExpect`. Check that `npm run evaluator:bench:self-test` passes.

## 5. Documents, specs and release

- [x] 5.1 Make `README.md`, `AGENTS.md`, `docs/constraint-manifest.md` and `generateReadme` in
  `scripts/templates.ts` name the seven kinds, the six entry points and the limit of the `matches`
  kind. Run `npm run templates:write`. Check that `npm run templates:check` passes, and that no
  text in these files names the old set of kinds, five entry points, or a `matches` kind with no
  proved checker.
- [x] 5.2 Sync the changed text of [STO-070], [STO-072] and [STO-074], the new scenarios
  `STO-070.09` and `STO-074.09`, and the new requirement `STO-077` into
  `openspec/specs/contract-store/spec.md` by hand. Put `STO-077` after [STO-074]. Sync the changed
  text of `SRF-020` into `openspec/specs/binding-surface/spec.md`. Set `next` of `STO` to 78 in
  `openspec/spec-ids.yaml`. Add the `by-design` or `gap` entries that
  `openspec/scenario-checks.yaml` needs. Run
  `npm run requirements:write`, `npm run coverage:write`, `npm run spec-ids` and
  `npm run coverage:check`. Check that the self-tests of tasks 3.3 and 4.2 are the checks of the
  five new scenarios in `openspec/coverage.json`.
- [x] 5.3 Keep `VERSION` at `0.11.0+oscal.1.2.3` while no tag `v0.11.0+oscal.1.2.3` exists. Check
  that `npm run releases:check` and `npm run version:check` pass.
- [x] 5.4 Set `OS=$(mise which openspec)`. Archive the change with
  `$OS archive add-matches-to-verified-checker --yes --skip-specs --store oscal-bindings-specs`,
  because task 5.2 synced the deltas. Run `npm run check` with the pinned `openspec` first in
  `PATH`. When the check passes, tick this task in the archived `tasks.md`.

## Workflow follow-up

1. After the merge, keep #193 open. Update its text to state the completed work and the remaining
   work. The completed work is the `matches` kind for ten patterns and 18 entries. The remaining
   work is the six entries of `UNSUPPORTED_MATCHES`: the date patterns, the date-time patterns, the
   IPv4 pattern and the IPv6 pattern. Tag and release as `DEVELOPING.md`, Release states. Write
   the release notes with the changed requirements [STO-070], [STO-072], [STO-074] and `SRF-020`,
   the new requirement `STO-077`, and the new
   evaluator entry point.
2. After the release, give each binding a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets the issue from that workflow.
3. Each binding decides in its own tracker whether to call `CheckMatches`.

[CNS-010]: ../../specs/constraint-validation/spec.md#requirement-cns-010-a-matches-entry-checks-the-full-value-against-its-pattern
[STO-070]: ../../specs/contract-store/spec.md#requirement-sto-070-the-contract-store-checks-the-dafny-files-and-the-checker-on-the-corpus
[STO-072]: ../../specs/contract-store/spec.md#requirement-sto-072-the-spec-artifact-holds-the-verified-constraint-evaluator-for-each-language
[STO-074]: ../../specs/contract-store/spec.md#requirement-sto-074-each-shipped-evaluator-gives-the-expected-failures-of-the-corpus
