# Proposal

## Why

A structured entry of a parse error identifies the failing location ([ERR-003]). It does not
identify who wrote the rule that rejected the value (#283). The contract departs from NIST in
recorded places, for example D-008 for the RFC 3986 grammar of `uri-reference` and D-012 for
29 February in the date patterns. A caller cannot tell a failure by a rule of NIST from a failure
by a rule that the contract adds or changes. The MCP server for OSCAL needs this information to
label each validation result with the author of its rule (dfkunstler/mcp-server-for-oscal#64).
Without it, each consumer must keep its own table of datatype fields and grammars, and that table
goes stale at each binding release.

The decision comment of #283 supersedes the wording of the Proposal of the issue where they differ.
This change follows that comment, except for the last bullet of its decision 5 ("The corpus does not
repeat the id"), which the user overrode (item 10).

## What Changes

1. A structured entry of a parse error can carry a departure: the `id` of a ledger entry of
   `openspec/oscal-departures.yaml`, and nothing else. A failure by a plain NIST rule carries no
   departure. A caller reads an entry without a departure as a failure by a rule of NIST. A new
   requirement of error-model states this, next to [ERR-003].
2. The `id` of a constraint failure ([PRS-015]) does not change. It stays the constraint `id`.
   One member cannot hold both a constraint `id` and a departure `id`.
3. A constraint failure gets its departure from its manifest entry. `constraints:write` copies
   the `id` of an `open` ledger entry into the manifest entry of each constraint that a constraint
   item of that ledger entry identifies.
4. A failure of the schema or of a datatype rule carries a departure only when the vendored JSON
   Schema, with its patterns as NIST writes them, accepts the value. Then NIST alone gives no
   failure, which is the definition of a departure in the ledger. The departure comes from the
   requirement index: `requirements:write` copies the `id` of each `open` ledger entry into the
   index entry of each requirement that the ledger entry names.
5. The ledger is the only file where a person writes a departure `id`. A binding keeps no table of
   its own. The contract store checks fail when a committed manifest or index differs from the
   generator output, as they do now.
6. The ledger follows the contract and can lag it. A departure is only as accurate as the ledger,
   and nothing in this change depends on more than that. A ledger gap is a normal fix. A person
   adds or corrects a ledger entry and runs the generators. The manifest, the index and the corpus
   check then follow, with no change to code or specs.
7. The effect `corrected` applies to each constraint that the contract corrects, not only to an
   `index-has-key` constraint. The three date `matches` constraints with the corrected pattern of
   the date datatypes are such constraints, so D-012 names them with the effect `corrected`.
   Reason: the decision comment of #283 states that a constraint that the contract corrected is a
   contract rule, and the `index-has-key` constraints of D-007 already use the effect `corrected`.
8. The ledger gets four known gaps closed, as decision 7 of #283 requires. This does not make the
   ledger complete. The audit for other gaps is #284.
   1. A new entry for [PRS-018]. The NIST pattern of `EmailAddressDatatype` (`^.+@.+$`) accepts
      `a@b`, U+0001 and `.org`, and [PRS-018] rejects it.
   2. D-008 also covers `URIDatatype`. The NIST pattern of `URIDatatype` accepts `http://a b`, and
      [PRS-017] rejects it. D-008 describes only `uri-reference` now.
   3. D-012 also names [PRS-019], because [PRS-019] and [PRS-028] both reject
      `19-02-29T00:00:00Z`.
   4. A new entry for [PRS-026]. The NIST schema gives `oscal-version` the type `StringDatatype`
      and accepts `2.0.0`, and [PRS-026] rejects it.
9. The JSON report of the command-line validator ([CLI-005]) gets the optional member
   `departure` in each failure object.
10. Each corpus parse case states the departure of each failure entry that carries one: a member
    `departure` in an object of `expected-constraints`, which `corpus:cases` generates, and a new
    field `expected-departures` for the faults of the schema. A runner fails a binding that
    reports a failure without the departure that applies, or with a departure where none applies.
    `corpus:check` fails when a case states other departures than the manifest, the index and the
    vendored schema give. The corpus thus repeats the `id`, which the last bullet of decision 5 of
    the decision comment of #283 wanted to avoid. The user approved this departure from the
    comment. Reason: a runner needs the expected result in the case, and the check keeps the ledger
    the source of truth.

The change is an addition. A caller that reads only `location` and `id` sees no difference.
`VERSION` is `0.14.0+oscal.1.2.3`, one minor step above the latest release
`v0.13.0+oscal.1.2.3`, so it does not change.

Out of scope:

1. The audit for other departures that the ledger does not record is #284. This change closes
   only the known gaps of item 8.
2. A runtime contract version (#282). The decision comment of #283 keeps it out, because it has
   no technical dependency on this change.
3. The result of element validation. [ERR-003] and #283 cover the entries of a parse error.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `error-model`: a new requirement for the departure of a structured entry of [ERR-003].
2. `document-parsing`: two new requirements, for the departure of a constraint failure and of a
   schema fault.
3. `command-line-validator`: a new requirement for the member `departure` of a failure object.
   [CLI-005] states that a later requirement adds a member.
4. `contract-store`: the requirement index names the open departures of each requirement, the
   manifest entry of a constraint that an open departure names holds the departure, and the corpus
   check compares the departures of each parse case. [STO-090] states the effect `corrected` for
   each constraint that the contract corrects. [STO-091] keeps the `index-has-key` correction.

## Impact

1. Bindings: each binding adds the member to each structured entry of a parse error. It reads the
   value from `openspec/requirements.json` and `manifest/1.2.3/constraints.json` of the pinned
   archive. A binding with a command-line validator adds the member to its JSON report. Each
   binding gets a pin-move issue after the release.
2. Store tooling: `scripts/requirements.ts`, `scripts/constraints.ts`, `scripts/constraints-lib.ts`,
   `scripts/check-constraint-exclusions.ts`, `scripts/metaschema.ts`, `scripts/departures.ts`,
   `scripts/constraint-reference.ts`, `scripts/check-corpus.ts` and
   `scripts/corpus-constraint-cases.ts`.
3. Generated files: `openspec/requirements.json`, `manifest/1.2.3/constraints.json`, the generated
   constraint cases of the corpus, `openspec/coverage.json` and the departure report in `docs/`.
4. Hand-edited files: `openspec/oscal-departures.yaml`, `openspec/oscal-departures.schema.json`,
   `manifest/constraints.schema.json`, `openspec/conditional-requirements.yaml`,
   `openspec/oscal-classification.yaml`,
   `corpus/1.2.3/cases.json`, `corpus/1.2.3/README.md`, `docs/constraint-manifest.md` and
   `openspec/scenario-checks.yaml` when a scenario needs a `by-design` reason.

[ERR-003]: ../../specs/error-model/spec.md#requirement-err-003-parse-errors-expose-structured-validation-detail
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-017]: ../../specs/document-parsing/spec.md#requirement-prs-017-a-uri-value-matches-the-grammar-of-rfc-3986
[PRS-018]: ../../specs/document-parsing/spec.md#requirement-prs-018-an-email-address-holds-no-control-character
[PRS-019]: ../../specs/document-parsing/spec.md#requirement-prs-019-a-date-time-value-matches-the-grammar-of-rfc-3339
[PRS-026]: ../../specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-028]: ../../specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
[STO-090]: ../../specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-091]: ../../specs/contract-store/spec.md#requirement-sto-091-the-manifest-entry-of-a-corrected-constraint-removes-the-fragment-prefix
[CLI-005]: ../../specs/command-line-validator/spec.md#requirement-cli-005-each-failure-of-the-report-holds-one-structured-entry
