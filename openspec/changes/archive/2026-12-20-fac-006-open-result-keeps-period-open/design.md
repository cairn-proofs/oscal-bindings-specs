# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation (#247). These facts shape the approach:

1. `assessmentPeriod` of `scripts/check-corpus.ts` is the reference oracle of [FAC-005] to
   [FAC-007]. For Assessment Results, it collects the `start` and the `end` of each result that has
   them, and returns the earliest start and the latest end. It skips a result with no `end`, so it
   follows the rule that this change removes.
2. The `assessment-period` case of the corpus checker validates its input against the schema and
   the constraint manifest, and then compares `expected-period` with the result of
   `assessmentPeriod` through `periodMismatches`. A `null` bound in `expected-period` matches an
   empty bound only.
3. The only Assessment Results input of an `assessment-period` case is
   `documents/valid/assessment-results-seventh-fraction-digit.json` (case
   `assessment-period/seventh-fraction-digit`, which cites `FAC-006.01` and `FAC-007.03`). Each of
   its two results has an `end`, so its expected period does not change. Three inputs in
   `documents/invalid/constraints/` have a result with no `end`. They are inputs of `parse` cases,
   not of `assessment-period` cases.
4. `openspec/oscal-classification.yaml` gives `FAC-006` the value `true` and names it on the list
   `missing-source`.
5. The last entry of `openspec/oscal-departures.yaml` is `D-015`. `D-014` and `D-015` are the
   `fills-silence` entries. `D-014` names its NIST source with a `schema` pointer into
   `schemas/1.2.3/oscal_complete_schema.json`.
6. The verified evaluator and `formal/` do not hold the assessment period. No binding template and
   no file of `.agents/summary/` states the rule of FAC-006.

The OSCAL check, at release `1.2.3` (the vendored release):

1. Tier A, `metaschema/1.2.3/oscal_assessment-results_metaschema_RESOLVED.xml`, the assembly
   `result` (line 66). The field `start` has `min-occurs="1"` (line 93). The field `end` has no
   `min-occurs`, so it is optional (line 98). The description of `end` is "Date/time stamp
   identifying the end of the evidence collection reflected in these results. In a continuous
   motoring scenario, this may contain the same value as start if appropriate." The assembly holds
   three `is-unique` constraints, and none of them is on `start` or `end`.
2. Tier A, `schemas/1.2.3/oscal_assessment-results_schema.json`. The definition
   `oscal-ar-oscal-ar:result` requires `start` and does not require `end`. The definition
   `oscal-ar-oscal-ar:assessment-results` requires `results` with `minItems` 1.
3. Tiers B and C state no rule for a set of results. The continuous-monitoring sentence of item 1
   permits an `end` equal to `start`. It gives no meaning to an omitted `end`.
4. Tier F. Searches of the issues of `usnistgov/OSCAL` found no item on this point. The search
   terms were "result end", "result end omitted", "evidence collection end" and "assessment
   results end optional". A search of the issues of `usnistgov/metaschema` for "end date-time"
   also found no item.

5. Tier E (`usnistgov/oscal-content`, the NIST example documents) was not read. The decision does
   not depend on it: an example that omits `end`, or sets `end` equal to `start`, would show intent
   but would not create a rule, and #247 decides the contract rule by tenet 1. This omission is
   deliberate. Tier D (profile resolution) does not apply.

NIST is silent. Neither reading of #247 contradicts OSCAL, so the contract chooses
(`CONTRIBUTING.md`, "Find OSCAL facts", step 4 item 2).

## Goals / Non-Goals

**Goals:**

1. Each binding returns the same end of the assessment period for Assessment Results with a result
   that has no `end`.
2. The reference oracle of the store and the corpus prove the rule.

**Non-Goals:**

1. A change to the rule of the start, to [FAC-005] or to [FAC-007].
2. A change to the title of FAC-006.
3. A meaning of an omitted `end` (ongoing or not recorded). The rule gives the same result for
   both.

## Decisions

### D1. An open result keeps the period open

When one or more results have no `end`, the end of the assessment period is empty. When each
result has an `end`, the end is the latest of them. Decision of #247, by tenet 1: the document does
not establish when the evidence collection ends. The rule gives that result when the open result
is ongoing, and also when its end is not recorded.

The alternative, to ignore a result with no `end`, returns an end that the document does not
establish for the open result. #247 rejects it.

### D2. The text of FAC-006

The requirement keeps its heading. Its text replaces the sentence "When no result gives a
datetime ..." with the two rules of the end, and adds `Source: NIST sets no rule.` above the first
scenario. Decision of #247. The sentence cannot apply: [Context](#context) items 1 and 2 of the
OSCAL check show that each valid document has a result with a `start`.

The scenario `FAC-006.01` keeps its heading. Its WHEN states that each result has an end, because
without that condition it contradicts rule 2. The new scenario `FAC-006.02` is the case of #247:
one result has a `start` and no `end`, and another result has both.

The new scenario `FAC-006.03` has the open result last, with the latest start. It catches a binding
that checks only the first result for a missing `end`, or that takes the end of the result that
supplies the earliest start. Both pass `FAC-006.02`.

In `FAC-006.02`, the open result comes first and has the earliest start. A binding that ignores
the open result then gives a wrong start and a wrong end. A binding that takes the end of the last
result gives a wrong end.

### D3. The reference oracle

In the Assessment Results branch of `assessmentPeriod` of `scripts/check-corpus.ts`, the function
records whether a result has no `end`. When one or more results have no `end`, it returns no end. It
still returns the earliest start by the rule of FAC-007. The Assessment Plan branch does not change.
The comment of the function names the rule of the open result.

`--self-test` gets a first test, named
`FAC-006: a result with no end gives an empty end, and closed results give the latest end`. It
calls `assessmentPeriod` with three synthetic documents:

1. A document with the two results of `FAC-006.02`. The expected result is the start
   `2026-03-01T09:00:00Z` and no end.
2. The document of `FAC-006.03`: the first result runs from `2026-03-01T09:00:00Z` to
   `2026-03-01T10:00:00Z`, and the second result starts at `2026-03-01T11:00:00Z` and has no `end`.
   The expected result is the start `2026-03-01T09:00:00Z` and no end.
3. The first document with the `end` `2026-03-01T09:30:00Z` on the first result. The expected result
   is the start `2026-03-01T09:00:00Z` and the end `2026-03-01T11:00:00Z`.

The name starts with the requirement identifier, not with a scenario identifier, so the test does
not count as the check of a scenario. Three more tests with names that start with `FAC-006:` cover each
position of an open result, open results without a closed result, and the `periodMismatches` result for an
open and a closed period. The corpus case of [D5](#d5-the-corpus-case) is the check of
`FAC-006.02`.

The checker validates each input against the schema before the oracle reads it. Thus `results`
is always an array with at least one item, and each item has a `start`. The function does not add a
check for these cases.

### D4. The ledger entry

`openspec/oscal-departures.yaml` gets the entry `D-016` after `D-015`:

1. `requirements: [FAC-006]`.
2. `kind: fills-silence`.
3. `oscal-release: 1.2.3`.
4. `nist-source`: the `schema` pointer
   `#/definitions/oscal-complete-oscal-ar:result/properties/end`. It resolves in
   `schemas/1.2.3/oscal_complete_schema.json`, which `scripts/departures.ts` reads for a `schema`
   source.
5. `follows: []`.
6. `difference`: "NIST sets no rule for the end of a set of results when a result has no `end`.
   FAC-006 gives an empty end of the assessment period when one or more results have no `end`."
7. `reason`: "For the same document, a binding that ignores a result with no `end` returns the
   latest `end` of the other results. A binding that keeps the period open returns an empty end."
8. `upstream: none`, with `upstream-reason`: "No issue or discussion of usnistgov/OSCAL or
   usnistgov/metaschema reports that the absence of the `end` of a result has no stated meaning."
   The report to NIST is a workflow follow-up. After the report, the follow-up sets `upstream` to
   its URL and removes `upstream-reason`. This is the procedure of D-013 and D-008.
9. `status: open`.

`openspec/oscal-classification.yaml` keeps `FAC-006: true` and removes `FAC-006` from
`missing-source`, because FAC-006 then has a `Source:` line ([STO-101]). Decision of #247.

### D5. The corpus case

A new input `corpus/1.2.3/documents/valid/assessment-results-open-result.json` has the form of
`assessment-results-seventh-fraction-digit.json`, with the `uuid` prefix `5c1d0006`, which no
corpus input uses, and the title "Open result". It has two results:

1. The first result has the `start` `2026-03-01T09:00:00Z` and no `end`.
2. The second result has the `start` `2026-03-01T10:00:00Z` and the `end`
   `2026-03-01T11:00:00Z`.

`corpus/1.2.3/cases.json` gets the case `assessment-period/open-result` directly after
`assessment-period/seventh-fraction-digit`:

1. `operation`: `assessment-period`.
2. `input`: the new input.
3. `expected-period`: `{ "start": "2026-03-01T09:00:00Z", "end": null }`.
4. `requirements`: `["FAC-006.02"]`.
5. `notes`: "The first result has no end, so the end is empty. A binding that ignores the open
   result gives the start 2026-03-01T10:00:00Z and the end 2026-03-01T11:00:00Z. The input is
   synthetic."

A second input `corpus/1.2.3/documents/valid/assessment-results-open-last-result.json` has the same
form, with the `uuid` prefix `5c1d0007` (no corpus input uses it) and the title "Open last result".
Its first result has the `start` `2026-03-01T09:00:00Z` and the `end` `2026-03-01T10:00:00Z`. Its
second result has the `start` `2026-03-01T11:00:00Z` and no `end`. The case
`assessment-period/open-last-result` follows `assessment-period/open-result`, with the input
above, `expected-period` `{ "start": "2026-03-01T09:00:00Z", "end": null }`, `requirements`
`["FAC-006.03"]` and `notes` "The last result has no end, so the end is empty. A binding that
checks only the first result for a missing end gives the end 2026-03-01T10:00:00Z. The input is
synthetic."

An `assessment-period` case has no expected file in `corpus/1.2.3/expected/`, so
`npm run corpus:write` changes no file for it. The verified evaluator reads only `parse` cases, so
`npm run evaluator:corpus:check` does not run the case.

### D6. Failure behavior of the checks

The change adds no runtime operation. The checks that it changes fail as they do today:

1. `npm run corpus:check` exits 1 and names the case when the input is not valid, or when
   `periodMismatches` finds a bound that differs. A fault in the input is fatal for the run, and
   the person fixes the input.
2. `npm run corpus:self-test` exits 1 and names the test when `assessmentPeriod` returns another
   result.
3. `npm run departures:check` exits 1 and names `D-016` when the `schema` pointer does not
   resolve, and names `FAC-006` when the classification and the `Source:` line disagree.

### D7. Tests

1. Unit: the self-test of [D3](#d3-the-reference-oracle) tests the oracle with synthetic documents.
2. Integration: `npm run corpus:check` runs the oracle on the cases of [D5](#d5-the-corpus-case) and
   on the existing period cases. `npm run coverage:check` shows the case as the check of
   `FAC-006.02` and `FAC-006.03`. `npm run departures:check` checks the entry and the classification.
3. Binding conformance: each binding runs the new cases with its own facade.

## Risks / Trade-offs

1. [A binding that ignores a result with no `end` fails the new case] → The proposal marks the
   change as breaking. After the release, each binding gets a pin-move issue.
2. [A consumer reads an empty end as "no data"] → FAC-006 gives one meaning of an empty end.
   The document does not establish when the evidence collection ends.

## Migration Plan

The project is before version 1.0. The next release holds the change, and each binding updates its
pin through the pin-move issue. A rollback is a revert of the pull request.

[FAC-005]: ../../specs/document-facade/spec.md#requirement-fac-005-the-assessment-period-of-an-assessment-plan-aggregates-task-timing
[FAC-006]: ../../specs/document-facade/spec.md#requirement-fac-006-the-assessment-period-of-assessment-results-aggregates-result-dates
[FAC-007]: ../../specs/document-facade/spec.md#requirement-fac-007-the-bounds-of-the-assessment-period-are-datetime-values-ordered-by-instant
[STO-101]: ../../specs/contract-store/spec.md#requirement-sto-101-each-requirement-that-oscal-defines-has-a-source-line
