# Proposal

## Why

[FAC-006] does not say what the latest end of the results is when a result has no `end` (#247). In
the schema, a result must have a `start`, and its `end` is optional. One binding can ignore the open
result, and another binding can return an empty end. Then two bindings give different results for
the same document (tenet 1). The second sentence of FAC-006 ("When no result gives a datetime ...")
cannot apply, because each valid document has at least one result, and each result has a `start`.

The decision of #247 is that an open result keeps the period open. NIST sets no rule for this
point, so the contract fills the silence.

## What Changes

1. **BREAKING** for a binding that ignores a result with no `end`. When one or more results of an
   Assessment Results document have no `end`, the assessment period has an empty end. When each
   result has an `end`, the end is the latest of them, as today. The start does not change: it is
   the earliest `start` of the results.
2. FAC-006 gets the line `Source: NIST sets no rule.` in place of the sentence that cannot apply.
   FAC-006 leaves the list `missing-source` of `openspec/oscal-classification.yaml`.
3. FAC-006 gets two new scenarios, and the corpus gets a case for each: one result has a `start`
   and no `end`, and another result has both. The open result comes first in one case and last in
   the other. The expected end is empty. The scenario FAC-006.01 states
   that each result has an `end`.
4. The departure ledger gets one entry of the kind `fills-silence` for FAC-006.
5. The reference oracle of the corpus checker applies the new rule.

The project is before version 1.0, so the break can land in the next release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-facade`: [FAC-006] states the end of the assessment period when a result has no
   `end`, and gets a `Source:` line and a scenario.

## Impact

1. Bindings: each binding returns an empty end of the assessment period for Assessment Results with
   a result that has no `end`. A binding that returns the latest end of the other results must
   change.
2. Store tooling: `assessmentPeriod` of `scripts/check-corpus.ts` and its self-tests.
3. Hand-edited files: `openspec/specs/document-facade/spec.md` (through the sync of this change),
   `openspec/oscal-classification.yaml`, `openspec/oscal-departures.yaml`,
   `corpus/1.2.3/cases.json` and a new input in `corpus/1.2.3/documents/valid/`.
4. Generated files: `openspec/requirements.json`, `openspec/coverage.json`,
   `docs/oscal-departures.json` and `docs/oscal-departures.md`.
5. Upstream: a report to NIST that the `end` of a result is optional and that its absence has no
   stated meaning.

[FAC-006]: ../../specs/document-facade/spec.md#requirement-fac-006-the-assessment-period-of-assessment-results-aggregates-result-dates
