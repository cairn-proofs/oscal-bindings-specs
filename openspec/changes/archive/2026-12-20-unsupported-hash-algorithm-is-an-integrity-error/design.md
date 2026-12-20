# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. The current state that shapes the
approach:

1. `scripts/reference-resolver.ts` is the reference oracle that `scripts/check-corpus.ts` and
   `scripts/profile-resolver.ts` call for each resolve case. Its function `hashesMatch(bytes,
   hashes)` checks a `SHA-256` hash and returns `true` for each other algorithm. `fetchTarget`
   calls the resolver, then `hashesMatch`, then the parse, and reports `integrity-error` with the
   message `the bytes of <uri> differ from the hash of the rlink`. The header comment, item 3,
   states "The reference supports the hash algorithm SHA-256 only (REF-008)".
2. The self-test of `scripts/reference-resolver.ts` has six `REF-008` checks. The last one,
   `REF-008: a hash of an algorithm other than SHA-256 is not checked`, expects `true` for a
   `SHA-512` hash with the value `00`.
3. The corpus has three `hash` cases. Each uses
   `corpus/1.2.3/documents/resolution/profile-fragments.json`, which has 17 imports (index 0 to
   16). The last resource has the `uuid` `00000000-0000-4000-8000-000000000026`:
   1. `resolve-import/hash-matches` (import 13, [REF-008.01]).
   2. `resolve-import/hash-differs` (import 13, [REF-008.02] and [ERR-015.01]).
   3. `resolve-import/hash-uppercase` (import 14, [REF-008.03]).
4. `corpus/1.2.3/README.md`, operation 16 (`resolve-import`), states: "A case expects the category
   `integrity-error` only for a SHA-256 hash: a binding checks the algorithms that it supports
   ([REF-008]), and every binding supports SHA-256."
5. No other corpus document with a `hash` is a resolve input. The other files with a `hash` are
   `parse` inputs (`constraints/oscal-check-hash-length-*`) and the round-trip input
   `documents/valid/open-enum-off-list.json`, so the change cannot alter their results.
6. `openspec/oscal-classification.yaml` gives [REF-008] the value `true` and lists it on
   `missing-source`. [ERR-015] has the value `false`. `scripts/departures.ts` fails when a
   requirement on `missing-source` has a `Source:` line in a main spec.
7. The ledger `openspec/oscal-departures.yaml` ends with D-014, a `fills-silence` entry with
   `upstream: none`.

## Goals / Non-Goals

**Goals:**

1. Each `hash` of an `rlink` has one result in a binding: checked, or an integrity error.
2. The reference resolver gives the result of [REF-008] for every algorithm, so the corpus check
   proves the new cases without a binding.

**Non-Goals:**

1. A change to the verified evaluator in `evaluator/` or to `formal/dafny/`. The evaluator does not
   resolve references.
2. A message rule for a digest that differs. The decision comment of #246 asks only that the error
   for an algorithm says that the binding cannot check it.
3. A change to the rule of the flag remarks for an algorithm outside the list. See
   the out-of-scope list of
   [proposal.md, What the NIST sources say](proposal.md#what-the-nist-sources-say).

## Decisions

### D1 The binding reads the bytes, then checks each hash

The binding calls the resolver for the candidate `rlink`, then checks each `hash` in document
order, and then parses the bytes. A `hash` of an algorithm that it does not support fails the
`rlink` after the resolver call, at the same step as a digest that differs. [REF-008.04] states the
resolver call, so `expected-requests` of a corpus case has one result for every binding.

Reason: [REF-008] checks the bytes that the resolver gives ([REF-007]), and the decision comment of
#246 replaces the skip of an unsupported algorithm with an integrity error at that same check.

Alternative: report the error before the resolver call. Rejected. It adds a second check point to
[REF-008], and the decision comment changes only the result of the `hash` that a binding skips.

The first `hash` that fails gives the message. A digest that differs and an algorithm that the
binding does not support have the same category, so the order changes only the message. Reason: the
decision comment of #246, item 5 of its reasons, states that no order of checks needs a rule.

### D2 The message names the algorithm

The error for an algorithm that the binding does not support has a message that names the
algorithm. The contract does not fix the words. Reason: the decision comment of #246 states that
the consumer can see why the result differs between bindings, "because the error says the binding
cannot check the algorithm". [REF-004] and [ERR-005] set the same kind of rule: the message names a
value, and the words are free.

The corpus does not compare messages. The self-test of the reference resolver checks the message
of the reference resolver.

### D3 The wording of ERR-015 and ERR-015.01

[ERR-015] names both situations of an integrity error. [ERR-015.01] keeps its heading, because a
scenario cannot be renamed in place. Its WHEN uses a `hash` of an algorithm that the binding does
not support. Reason: the decision comment of #246 asks for the wording "the binding cannot check
the digest" in [ERR-015] and its scenario. The new WHEN also applies to every binding, while the
old WHEN applied only to a binding that supports SHA-256.

The case `resolve-import/hash-differs` then cites [REF-008.02] only. [REF-008.02] still states that
a digest that differs is an integrity error.

[REF-008] does not state that the contract names no minimum set of algorithms. The requirement
names none, so a sentence that says so adds no rule. The limit of 500 characters for the text of a
requirement also leaves no room for it.

### D4 The reference resolver

In `scripts/reference-resolver.ts`:

1. Replace `hashesMatch(bytes, hashes): boolean` with `hashFailure(bytes, hashes): string |
   undefined`. It returns `undefined` when `hashes` is not an array. Otherwise it checks each item
   in order and returns a message for the first item that fails:
   1. `algorithm` is `"SHA-256"`: the value, in lowercase, differs from the SHA-256 digest of the
      bytes, or the value is not a string. Message: `the bytes differ from the SHA-256 hash of the
      rlink`.
   2. Any other `algorithm`, also one that is not a string: message `the reference resolver does
      not support the hash algorithm <JSON of the algorithm>`.
2. In `fetchTarget`, report `integrity-error` with the message `<message> (<uri>)` when
   `hashFailure` returns a message. The resolver call and the parse do not move.
3. Item 3 of the header comment states: "The reference supports the hash algorithm SHA-256 only. It
   reports an integrity error for a hash of each other algorithm (REF-008)." The doc comment of
   `hashFailure` cites [REF-008] and says that a corpus case expects an integrity error for
   `SHA-999`, which no binding supports.
4. The self-test:
   1. The three checks that call `hashesMatch` directly (`a SHA-256 hash in lowercase digits`, `in
      uppercase digits` and `that differs`) call `hashFailure`. They expect `undefined` for a match
      and a string for a digest that differs. The two checks `an rlink hash that matches` and `an
      rlink hash that differs` do not change.
   2. Remove the check `REF-008: a hash of an algorithm other than SHA-256 is not checked`.
   3. Add `REF-008.04: a hash of an algorithm that the reference does not support`. It resolves an
      import by fragment with one `SHA-999` hash, and expects `integrity-error`, the requests
      `["https://example.org/c/catalog.json"]` and a message that holds `"SHA-999"`.
   4. Add `REF-008.05: a hash that matches and a hash of SHA-999`. It expects `integrity-error`.
   5. Add `REF-008: a SHA-512 hash is an integrity error in the reference`. It expects a string
      from `hashFailure` for a `SHA-512` hash, so the reference result for a listed algorithm is
      fixed.

A self-test name that starts with a scenario identifier counts as a check of that scenario (note 9
of `AGENTS.md`), so [REF-008.04] and [REF-008.05] get a self-test check and a corpus check.

Alternative: support all eight listed algorithms in the reference resolver. Rejected. The corpus
cannot state one result for an algorithm that a binding can lack, so the reference needs only
SHA-256. The decision comment of #246 asks for an error for each other algorithm.

### D5 The corpus cases

The algorithm of the new cases is `SHA-999`. Reason: the corpus states one result for every
binding ([VER-007]). An algorithm that some binding can support, such as `SHA-1`, has no single
result. `SHA-999` names no digest method, so no binding supports it. [BMB-001.04] already uses
`SHA-999` as an algorithm outside the list. The JSON Schema and the constraint manifest accept it.
The type of the flag is `StringDatatype`, and no `oscal-check-hash-length-*` constraint targets
it. The value of each `SHA-999` hash is the SHA-256 value of the existing hash cases, so only the
algorithm decides the result.

In `corpus/1.2.3/documents/resolution/profile-fragments.json`:

1. Add the resource `00000000-0000-4000-8000-000000000027` with one `rlink` to
   `https://example.org/c/catalog.json` and the hash `{ "algorithm": "SHA-999", "value":
   "2b74b56389e1cbb0ecd402805f4988af46b51761b64c6da05b9894264815d37d" }`.
2. Add the resource `00000000-0000-4000-8000-000000000028` with one `rlink` to the same `href`,
   with the SHA-256 hash of the existing cases and then the `SHA-999` hash of item 1.
3. Add the imports 17 and 18, with the `href` `#` and the `uuid` of each new resource, and
   `include-all: {}`, as import 16 has.

In `corpus/1.2.3/cases.json`, after `resolve-import/hash-uppercase`:

1. `resolve-import/hash-algorithm-unsupported`: import 17, the base URI and resolver table of
   `resolve-import/hash-matches`, `expected-category` `integrity-error`, `expected-requests`
   `["https://example.org/c/catalog.json"]`, requirements `REF-008.04` and `ERR-015.01`.
2. `resolve-import/hash-matches-and-unsupported`: import 18, the same table,
   `expected-category` `integrity-error`, the same requests, requirement `REF-008.05`.
3. In `resolve-import/hash-differs`, remove `ERR-015.01` from `requirements`, and remove the
   reference to [ERR-015] from its notes.

Each new case has notes that name the reason for `SHA-999`.

In `corpus/1.2.3/README.md`, operation 16, the sentence on `integrity-error` changes. The new text
states that a case expects the category `integrity-error` for a SHA-256 hash that differs. A case
also expects it for a hash of the algorithm `SHA-999`, which names no digest method. A case with a SHA-256 hash
that matches expects a binding that supports SHA-256. A binding that does not support it records
the case as an expected failure ([VER-007]).

### D6 The ledger entry and the Source line

`CONTRIBUTING.md`, "Find OSCAL facts", step 4, item 2, requires a `Source:` line and a
`fills-silence` entry for a NIST silence. The entry D-015:

```yaml
  - id: D-015
    requirements: [REF-008]
    kind: fills-silence
    oscal-release: 1.2.3
    nist-source:
      - metaschema:
          module: oscal-metadata
          definition: field:hash
    follows: []
    difference: >-
      NIST describes the check of a `hash` and lists eight algorithms with `allow-other`. It states no
      algorithm that a tool must check, and no result for a `hash` that a tool cannot check. REF-008
      reports an integrity error for a `hash` of an algorithm that the binding does not support.
    reason: >-
      A binding that skips a `hash` that it cannot check accepts a document with a wrong `hash` that
      another binding rejects.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema states which hash algorithms a
      tool must check.
    status: open
```

The `Source:` line of [REF-008] is in the delta spec. After the sync, `REF-008` leaves
`missing-source` in `openspec/oscal-classification.yaml`, because `scripts/departures.ts` fails for
a requirement on the list with a `Source:` line. [REF-008] keeps the value `true`, and [ERR-015]
keeps `false`: the classification of each requirement does not change.

`npm run requirements:write` then adds `departures: ["D-015"]` to the index entry of `REF-008`
([STO-110]), and `npm run departures:write` adds D-015 to the report in `docs/`.

## Risks / Trade-offs

1. [A binding that supports SHA-256 gives another result than a binding that does not, for a
   correct SHA-256 hash] → The decision comment of #246 accepts this difference. The message names
   the algorithm, and the binding records the cases [REF-008.01] and [REF-008.03] as expected
   failures ([VER-007]).
2. [A document with a `hash` outside the eight listed algorithms, for example `SHA-1`, stops
   resolving] → The change is a break, and it lands before v1.0. The pin-move issue of each binding
   names the break.
3. [The corpus input with `SHA-999` does not meet the remark of the flag `algorithm`, which
   restricts another value to the W3C and RFC 6931 digest methods] → The contract does not enforce
   the remark. [BMB-001.04] and `round-trip/open-enum-off-list` already use such values. The
   audit of the ledger gaps (#284) owns the remark.

## Migration Plan

Each known binding moves its pin to the release that holds this change. Then it replaces its skip
of an unsupported algorithm with an integrity error. A binding that wants to keep a correct hash of
an algorithm working adds support for that algorithm.

[REF-004]: ../../specs/reference-resolution/spec.md#requirement-ref-004-each-import-reference-allows-document-types
[REF-007]: ../../specs/reference-resolution/spec.md#requirement-ref-007-the-bytes-of-a-candidate-are-its-content
[REF-008]: ../../specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink
[REF-008.01]: ../../specs/reference-resolution/spec.md#scenario-ref-00801-a-hash-that-matches
[REF-008.02]: ../../specs/reference-resolution/spec.md#scenario-ref-00802-a-hash-that-differs
[REF-008.03]: ../../specs/reference-resolution/spec.md#scenario-ref-00803-uppercase-hexadecimal-digits
[REF-008.04]: specs/reference-resolution/spec.md#scenario-ref-00804-a-hash-of-an-algorithm-that-the-binding-does-not-support
[REF-008.05]: specs/reference-resolution/spec.md#scenario-ref-00805-a-hash-that-matches-and-a-hash-that-the-binding-cannot-check
[ERR-005]: ../../specs/error-model/spec.md#requirement-err-005-a-document-of-another-type-is-a-document-type-mismatch
[ERR-015]: ../../specs/error-model/spec.md#requirement-err-015-an-integrity-error-has-no-parent-category
[ERR-015.01]: ../../specs/error-model/spec.md#scenario-err-01501-an-integrity-error-is-not-a-parse-error
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[BMB-001.04]: ../../specs/backmatter-builders/spec.md#scenario-bmb-00104-an-algorithm-that-is-not-a-named-algorithm-is-accepted
[STO-110]: ../../specs/contract-store/spec.md#requirement-sto-110-the-requirement-index-names-the-open-departures-of-each-requirement
