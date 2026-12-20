# Proposal

## Why

[REF-008] tells a binding to check each `hash` of an `rlink` "whose algorithm it supports". A
binding skips a `hash` that it cannot check, so a document with a wrong `hash` of that algorithm
passes with no signal. A binding that supports the algorithm reports an integrity error for the same
document (#246). This breaks tenet 1 (same input, same result) and tenet 5 (proof).

The decision comment of #246 replaces the recommendation of the issue body. The contract names no
algorithm that a binding must check. It states one result for each `hash`: the binding checks it,
or the binding reports an integrity error. This change follows that comment.

## What Changes

1. **BREAKING.** A `hash` whose algorithm the binding does not support reports the integrity-error
   category of [ERR-001]. This covers an algorithm of the vendored list that the binding lacks, and
   an algorithm outside the list. A binding does not skip a `hash`.
2. One `hash` that differs, or that the binding cannot check, fails the `rlink`. A verified `hash`
   of the same `rlink` does not make it pass.
3. The contract states no minimum set of algorithms. Each binding decides which algorithms it
   supports. The scenarios [REF-008.01] to [REF-008.03] start with "a binding supports SHA-256",
   and they do not change.
4. [REF-008] gets two scenarios: a `hash` of an algorithm that the binding does not support, and an
   `rlink` with a verified `hash` and a `hash` that the binding cannot check.
5. [ERR-015] names the two situations of an integrity error, and its scenario uses a `hash` that the
   binding cannot check. [ERR-001] keeps eleven categories. The change adds no category.
6. The reference resolver of this store (`scripts/reference-resolver.ts`) checks SHA-256 only and
   skips the rest. It reports an integrity error for each other algorithm.
7. The corpus gets cases for an algorithm that no binding supports. The corpus states one result
   for every binding ([VER-007]), so the algorithm is `SHA-999`, which names no digest method.
8. The departure ledger gets a `fills-silence` entry for [REF-008], and [REF-008] gets its `Source:`
   line. `CONTRIBUTING.md`, "Find OSCAL facts", step 4, item 2, requires both for a NIST silence.

The change is a break. A document whose `rlink` has a `hash` outside the eight listed algorithms,
for example `SHA-1`, stops resolving in each known binding. `VERSION` is `0.14.0+oscal.1.2.3`, one
minor step above the latest release `v0.13.0+oscal.1.2.3`. A minor step is a breaking increment
while the major component is 0 ([STO-029]), so `VERSION` does not change.

### What the NIST sources say

1. The vendored metaschema `oscal-metadata`, the `hash` of an `rlink`, remarks: "The `hash` value
   can be used to confirm that the resource referenced by the `href` is the same resources that was
   hashed by retrieving the resource, calculating a hash, and comparing the result to this value."
2. The flag `algorithm` of the field `hash` has the allowed values
   `oscal-back-matter-resource-hash-algorithm-values` with `allow-other="yes"`: `SHA-224`,
   `SHA-256`, `SHA-384`, `SHA-512`, `SHA3-224`, `SHA3-256`, `SHA3-384` and `SHA3-512`.
3. The remarks of the flag: "Any other value used MUST be a value defined in the W3C XML Security
   Algorithm Cross-Reference Digest Methods (W3C, April 2013) or RFC 6931 Section 2.1.5 New SHA
   Functions."
4. No source states which algorithm a tool must check, or what a tool does with a `hash` that it
   cannot check. The rule closes that gap by the intent of a `hash`, which is an integrity check
   (tenet 4). It overrides nothing in OSCAL.
5. No upstream report exists. A search of the issues and discussions of `usnistgov/OSCAL` found
   none (#246). The ledger entry has `upstream: none` until the report of the workflow follow-up
   exists.

Out of scope:

1. A minimum set of algorithms. The decision comment of #246 rejects it.
2. The rule of item 3 of the NIST sources. The contract does not enforce it today: [BMB-001.04]
   builds a `hash` with the algorithm `SHA-999`, and the corpus case `round-trip/open-enum-off-list`
   uses `BLAKE3`. The audit of the ledger gaps is #284.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `reference-resolution`: [REF-008] reports an integrity error for a `hash` that the binding
   cannot check, fails the `rlink` on one such `hash`, and gets its `Source:` line and two
   scenarios.
2. `error-model`: [ERR-015] names both situations of an integrity error, and [ERR-015.01] uses a
   `hash` that the binding cannot check.

## Impact

1. Bindings: each known binding supports the eight listed algorithms and skips any other one
   (#246). Each must report an integrity error instead. Each binding gets a pin-move issue after
   the release.
2. Store tooling: `scripts/reference-resolver.ts` and its self-test.
3. Hand-edited files: `corpus/1.2.3/cases.json`,
   `corpus/1.2.3/documents/resolution/profile-fragments.json`, `corpus/1.2.3/README.md`,
   `openspec/oscal-departures.yaml` and `openspec/oscal-classification.yaml`.
4. Generated files: `openspec/requirements.json`, `openspec/coverage.json`,
   `docs/oscal-departures.json` and `docs/oscal-departures.md`.

[REF-008]: ../../specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink
[REF-008.01]: ../../specs/reference-resolution/spec.md#scenario-ref-00801-a-hash-that-matches
[REF-008.03]: ../../specs/reference-resolution/spec.md#scenario-ref-00803-uppercase-hexadecimal-digits
[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[ERR-015]: ../../specs/error-model/spec.md#requirement-err-015-an-integrity-error-has-no-parent-category
[ERR-015.01]: ../../specs/error-model/spec.md#scenario-err-01501-an-integrity-error-is-not-a-parse-error
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[STO-029]: ../../specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment
[BMB-001.04]: ../../specs/backmatter-builders/spec.md#scenario-bmb-00104-an-algorithm-that-is-not-a-named-algorithm-is-accepted
