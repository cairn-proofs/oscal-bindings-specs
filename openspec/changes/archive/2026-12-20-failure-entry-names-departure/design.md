# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. The current state that shapes the
approach:

1. `scripts/departures.ts` reads the ledger `openspec/oscal-departures.yaml`. Its function
   `exclusionsFrom` turns the constraint items of each `open` entry into the lists `excluded`,
   `corrected` and `cannot-fail` that the manifest generator reads.
2. `scripts/requirements.ts` (`buildIndex`) writes `openspec/requirements.json`. Each entry holds
   `id`, `capability`, `title`, and `conditional` for a requirement of
   `openspec/conditional-requirements.yaml`. The index has the format 1.
3. `scripts/constraints.ts` writes `manifest/1.2.3/constraints.json` (format 1). Its JSON Schema
   `manifest/constraints.schema.json` gives each entry kind `additionalProperties: false`.
4. `scripts/check-constraint-exclusions.ts` (`identifyCorrected`, `checkCorrectedItem`) accepts a
   `corrected` item only when it identifies exactly one `index-has-key` constraint with a key field
   without a pattern. The ledger schema allows the `kind` of a `corrected` item only as
   `index-has-key`, and requires an issue of `usnistgov/OSCAL` as the `upstream` of an entry with
   such an item.
5. `scripts/metaschema.ts` (`datatypePattern`) corrects the leap-year branch of the patterns of the
   datatypes `date`, `date-time` and `date-time-with-timezone` for each `matches` constraint with
   one of them ([STO-107]). The correction is by datatype, and no ledger item names those
   constraints. Four constraints of the vendored metaschema have such a datatype, with three `id`
   values: `oscal-component-release-date-value-datatype` (two modules),
   `oscal-component-prop-isa-date-value-datatype` and
   `oscal-back-matter-resource-prop-published-datatype`.
6. `scripts/check-corpus.ts` (`loadSchema`) validates with the vendored schema after
   `correctDatePatterns` and with the four formats of `scripts/datatype-rules.ts`, plus the
   `oscal-version` fault of [PRS-026]. `schemaFaults` gives the location of each fault.
   `expectedConstraintsProblem` accepts only the keys `id` and `location` in an object of
   `expected-constraints`.
7. Of the 35 `parse` cases with `expected-locations`, the vendored schema as NIST writes it, with
   no `format` check, accepts the input of 18. The other 17 fail it. A check with Ajv
   (`validateFormats: false`, no date correction) gives this split.

The ledger follows the contract and can lag it. The departure of an entry is only as accurate as
the ledger, and this design depends on no more than that. It makes no claim that the ledger is
complete, and no code path or check names a current ledger `id` or counts the entries.

## Goals / Non-Goals

**Goals:**

1. Each generator copies the departure `id` from the ledger by rule: an `open` entry that names a
   requirement or identifies a constraint. A ledger edit and a regeneration are enough to change
   the departure that a binding reports and that the corpus check expects.
2. The corpus check derives the expected departure of each parse case from the committed index,
   the committed manifest and the vendored schema, and fails when the case states another one.
3. The effect `corrected` covers each constraint that the contract corrects.

**Non-Goals:**

1. A check that the ledger is complete. That is the audit of #284.
2. A departure for the result of element validation, a builder or `check-remote-constraints`.
   [ERR-003] covers the entries of a parse error only.
3. A change to the verified evaluator in `evaluator/` or to `formal/dafny/`.

## Decisions

### D1. Two generated members, one per source of a failure

The departure of a constraint failure comes from the member `departure` of its manifest entry
([STO-111]). The departure of a schema fault comes from the member `departures` of the index entry
of the requirement whose rule rejects the value ([STO-110]). A binding reads both files from the
pinned archive and keeps no table of its own.

Alternative: one table in the index that maps a constraint `id` to a departure. Rejected, because
an `index` and an `index-has-key` constraint can share an `id` with different departures, and the
manifest entry already identifies one constraint.

The member names differ: the manifest entry identifies one constraint, and [STO-098] allows one
constraint item for it, so it holds one `id` (`departure`). A requirement can be named by several
ledger entries, for example `CNS-017` by each entry that excludes a constraint, so the index holds
a list (`departures`).

### D2. The index member

`buildIndex` reads `openspec/oscal-departures.yaml` as a third extra file of `readRepository`,
next to the identifier ledger and the list of conditional requirements. It parses the text with
`YAML.parse` and reads only `id`, `status` and `requirements` of each entry. It does not import
`parseLedger` of `scripts/departures.ts`, because `scripts/departures.ts` imports `buildIndex`, and
the import cycle is not needed: `departures:check` validates the ledger against its schema. Each
caller of `buildIndex` passes the ledger text, also `scripts/departures.ts` for [STO-103]. For each
entry with the status `open`, `buildIndex` adds the `id` to the list of each requirement in
`requirements`. It sorts each list by `id` and writes it as `departures` after `title` and
`conditional`. An entry with no list has no member, as for `conditional`.

1. A missing ledger, text that is not YAML, or an entry without a string `id`, a string `status`
   or a list of strings `requirements`: `buildIndex` returns no output and one failure for each
   fault, with the prefix `[departures]` and the `id` of the entry when it has one.
   `requirements:write` and `requirements:check` exit with 1 and write nothing. This is fatal,
   because an index without the departures would be wrong.
2. A ledger entry that names a requirement that the index does not hold: `buildIndex` ignores it.
   [STO-103] in `departures:check` already fails for an `open` entry, and an ended entry gives no
   departure.
3. The index keeps the format 1. The member is optional and adds no meaning to the other members,
   as `conditional` did ([STO-087]).

### D3. The manifest member

`exclusionsFrom` keeps the `id` of the ledger entry on each item (`departure`), for the three
effects. `Generator.select()` keeps the map from each selected constraint to the `departure` of
the item that identifies it. The entry writer of `scripts/constraints.ts` writes `departure` as
the last member of each entry whose constraint is in the map. An item of the exclusion list has no
`departure`, so its constraint gets none ([STO-111.05]). An `excluded` constraint has no entry.

`manifest/constraints.schema.json` gets the optional member `departure`, with the pattern
`^D-[0-9]{3}$`, in each branch of `entry`. The manifest keeps the format 1, as in
[D2](#d2-the-index-member).
`docs/constraint-manifest.md` describes the member.

### D4. The effect corrected for each constraint that the contract corrects

A constraint that the contract corrects is one whose manifest entry a correction rule of the
generator changes. Two rules exist: the prefix of [STO-091] for a constraint of [STO-089], and the
corrected date pattern of [STO-107]. The check of [STO-090] is generic over the rules:

1. `rows(constraints, release)` gives each row the boolean `corrected`. It is true for an
   `index-has-key` constraint of the level ERROR or CRITICAL with a key field without a pattern.
   It is also true for a `matches` constraint whose `datatypePattern` differs from the pattern of
   its datatype as `metaschema-datatypes.xsd` writes it. `scripts/metaschema.ts` exports
   `datatypePatternAsWritten` for that comparison, and `datatypePattern` calls it.
2. `identifyCorrected(item, all)` gives each constraint with the `id` of the item, and with its
   `kind` when the item has one. It gives one or more constraints. An item with no `kind` that
   identifies an `index` and an `index-has-key` constraint fails item 3, because the `index`
   constraint is not `corrected`. The ledger item gives the `kind` in that case (D-007, [D7]).
3. `checkCorrectedItem` fails when the item identifies no constraint, a constraint that is not
   `corrected`, or a constraint that an `excluded` item also identifies.
4. The duplicate loop of `checkItems` ([STO-098]) runs over each constraint that a `corrected`
   item identifies, and `Generator.select()` records the departure for each of them. The skip
   `if (found.length !== 1) continue;` in `checkItems` and the same skip in `select()` of
   `scripts/constraints-lib.ts` go. Two `corrected` items for one `id` that two constraints share
   fail with `[duplicate]` ([STO-111.07]).
5. `checkItems` also fails for each row of a `matches` constraint that is `corrected` and that no
   `corrected` item identifies, and names it ([STO-090.03]). An `index-has-key` row needs no such
   check, because its correction applies only to the constraints that an item names.
6. `Generator.select()` applies the prefix `#(.*)` only to the `index-has-key` constraints that a
   `corrected` item identifies. A `matches` constraint keeps its object, because `datatypePattern`
   already corrects its pattern.

The ledger schema gets these changes in `openspec/oscal-departures.schema.json`:

1. A `corrected` item with an `id` can have any `kind` of `constraint-kind`. The rule that an
   `excluded` or `cannot-fail` item with an `id` has no `kind` stays.
2. An entry with an `excluded` item keeps the `upstream` of an issue of `usnistgov/OSCAL`
   ([STO-008]). An entry with a `corrected` item has the `upstream` of an issue of
   `usnistgov/OSCAL` or `usnistgov/metaschema` ([STO-090]). A defect of a date pattern is in
   `metaschema-datatypes.xsd`, which `usnistgov/metaschema` owns.

Reason for the generic rule: the decision comment of #283 states that a constraint that the
contract corrected is a contract rule, and D-007 uses the effect `corrected` for its
`index-has-key` constraints. A later correction rule of the generator needs code, but its ledger
item and its departure need no spec change.

[STO-090] keeps its requirement that the ledger names each corrected constraint and no other.
[STO-091] keeps the `index-has-key` prefix and now cites [STO-089] for its constraints, so that it
does not apply to a `matches` item. The 500-character limit of a requirement text sets the
wording of [STO-090].

### D5. The departure of a schema fault in the corpus check

`loadSchema` also returns `validateAsWritten`: an Ajv instance with `validateFormats: false`,
`allErrors`, `verbose` and the vendored schema with no call of `correctDatePatterns`. The function
`schemaDepartures(errors, nistErrors, data, index)` gives the expected departures of a parse input
whose root keys name one document type:

1. The candidates are the locations of `schemaFaults` of the contract validator, minus the
   locations of `schemaFaults` of `validateAsWritten`, as multisets. A fault that the vendored
   schema also gives has no departure (condition 1 of [PRS-030]).
2. For each candidate, the requirements are the rows of the table `CONTRACT_RULES` that match an
   error at its instance path:
   1. `format` `uri` or `uri-reference`: `PRS-017`.
   2. `format` `email`: `PRS-018`.
   3. `format` `date-time`: `PRS-019`.
   4. `pattern` with a `schemaPath` under `#/definitions/DateDatatype` or
      `#/definitions/DateTimeWithTimezoneDatatype`: `PRS-028`.
   5. `oscal-version`: `PRS-026`.
3. The departure is the first `id`, in `id` order, of the union of the `departures` of those
   requirements in the committed index, or none.
4. A candidate that no row explains fails the case with
   `the fault at <location> fails a rule of the contract that CONTRACT_RULES does not name`.
   This guard finds a new contract rule that the table lacks.

The table maps a rule to a requirement. It holds no departure `id`. A ledger edit changes the
expected departures through the index alone ([STO-112.04]).

### D6. The case fields

1. `expected-departures`: a list of objects with the strings `location` and `departure`, on a
   `parse` case with `expected-locations` only. Each `location` is an item of `expected-locations`.
   Absent means that no fault of the schema carries a departure. The check compares the list with
   `schemaDepartures` as multisets.
2. `departure` in an object of `expected-constraints`: only in a `parse` case. The check compares
   the triples of `id`, `location` and `departure` with the failures of `CorpusConstraints`, where
   the departure of a failure is the `departure` of the manifest entry at `entry`. A
   `validate-element`, builder or `check-remote-constraints` case has no `departure` member.
3. `corpus:cases` writes `departure` from the manifest entry, and adds `PRS-029.01` to the
   `requirements` of each generated case whose failures carry a departure.
4. A runner compares the departure of each structured entry of a `parse` case. An entry of a
   location that `expected-departures` does not list carries no departure. `corpus/1.2.3/README.md`
   states the two fields and the runner rule. A runner that does not support `expected-departures`
   reports the case as not run, as the README states for each `expected` field.

Alternative: derive the departure from the `requirements` of a case. Rejected: several cases cite
a departing requirement for a value that the vendored schema also rejects, and one id can belong to
two manifest entries. The corpus thus holds the `id`. The check keeps the ledger the source of
truth.

### D7. The ledger edits

0. D-007: give the second `corrected` item (`oscal-index-system-implementation-component-uuid-service`)
   the `kind` `index-has-key`. An `index` and an `index-has-key` constraint share that `id`, and
   only the `index-has-key` one is `corrected` and gets `departure` ([STO-111.02]).
1. D-008: add `schema: "#/definitions/URIDatatype"` to `nist-source`. The `difference` names the
   pattern of `URIDatatype` too, which accepts a value with a space such as `http://a b`, and
   [PRS-017] requires the production `URI`. The `upstream-reason` covers both datatypes.
2. D-012: add `PRS-019` to `requirements`. Add a `constraints` block with one item for each of the
   three `id` values of [Context](#context) item 5, each with the effect `corrected` and no `kind`.
3. D-013, new: `requirements: [PRS-018]`, `kind: restricts`, `oscal-release: 1.2.3`, `nist-source`
   `schema: "#/definitions/EmailAddressDatatype"`, `follows: []`, `upstream: none` with an
   `upstream-reason`, `status: open`. The `difference` states that the pattern `^.+@.+$` accepts a
   value with an ASCII control character, and [PRS-018] rejects it. The `reason` states that
   bindings that apply only the pattern give another result for the same value.
4. D-014, new: `requirements: [PRS-026]`, `kind: fills-silence`, `oscal-release: 1.2.3`,
   `nist-source` `schema: "#/definitions/oscal-catalog-oscal-metadata:oscal-version"`,
   `follows: []`, `upstream: none` with an `upstream-reason`, `status: open`. The `difference`
   states that NIST sets no rule for the value of `oscal-version` beyond `StringDatatype`, and
   [PRS-026] rejects another major version. The `reason` states that a binding that applies only
   the schema accepts `2.0.0`.
5. `npm run departures:write` regenerates `docs/oscal-departures.json` and
   `docs/oscal-departures.md`.

[PRS-018] and [PRS-019] have the value `true` in `openspec/oscal-classification.yaml`, so
[STO-103] passes.

### D8. The new requirements and their checks

| Scenarios | Check |
|---|---|
| ERR-017.01, ERR-017.02, PRS-030.01, PRS-030.02, PRS-030.04 | Existing corpus cases cite them: `parse/unknown-field-top`, `parse/datetime-two-digit-year`, `parse/uri-reference-space`, `parse/datetime-leap-day-1997` |
| PRS-030.05 | New case `parse/departures-three-faults` |
| PRS-029.01 | The generated cases whose failures carry a departure |
| PRS-029.02, PRS-029.03, PRS-030.03, PRS-030.06, PRS-030.07, STO-112.01 to STO-112.04 | Self-tests of `scripts/check-corpus.ts` with fixture manifests, indexes and cases |
| STO-110.01 to STO-110.05 | Self-tests of `scripts/requirements.ts` with fixture ledgers |
| STO-111.01 to STO-111.07 | Self-tests of `scripts/constraints.ts` with fixture ledger entries |
| STO-090.03, STO-090.04 | Self-tests of `scripts/check-constraint-exclusions.ts` |
| STO-090.05 | Self-test of `scripts/departures.ts` |
| CLI-008.01, CLI-008.02 | `by-design` in `openspec/scenario-checks.yaml`, as for CLI-005 |

The self-tests use synthetic ledger ids from `D-900` up, so they prove the rule and not the
current ledger. The new requirements get the value `false` in the classification, as [ERR-003],
[PRS-015] and [CLI-005] have. CLI-008 goes in `openspec/conditional-requirements.yaml`, which the
self-test `extra: STO-087` of `scripts/requirements.ts` requires.

## Risks / Trade-offs

1. [Risk] The ledger lags the contract, and a failure of a contract rule carries no departure. →
   The member is only as accurate as the ledger. A ledger edit fixes it with no code change, and
   the corpus check then expects the new departure. #284 audits the known gaps.
2. [Risk] A binding uses the evaluator of `evaluator/` and gets a failure with an `id` that an
   `index` and an `index-has-key` entry share. → The binding gives the departure from the entry
   that gave the failure. The evaluator returns no entry position, so the binding can run
   `CheckIndexes` with the `index` entries alone to tell them apart. This is a binding concern,
   and the corpus cases of both entries test the result.
3. [Trade-off] Each failure of a corrected constraint carries the departure, also for a value that
   the constraint as written also rejects, for example `zz-invalid` for a date. A schema fault
   uses the other rule of [PRS-030]. → A constraint that the contract corrected is a contract rule
   as a whole. A per-value rule would need a second pattern in each corrected entry.
4. [Trade-off] A value can fail two requirements with other departures. → The entry carries the
   first `id` in `id` order ([PRS-030.06]), so each binding gives the same result.
5. [Risk] `CONTRACT_RULES` lacks a new contract rule. → The guard of item 4 of
   [D5](#d5-the-departure-of-a-schema-fault-in-the-corpus-check) fails the corpus check.

## Migration Plan

The change adds optional members. A binding that reads only `location` and `id` keeps working. Each
binding adds the departure after it moves its pin. `VERSION` stays `0.14.0+oscal.1.2.3`, one minor
step above the latest release `v0.13.0+oscal.1.2.3`.

[ERR-003]: ../../specs/error-model/spec.md#requirement-err-003-parse-errors-expose-structured-validation-detail
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-017]: ../../specs/document-parsing/spec.md#requirement-prs-017-a-uri-value-matches-the-grammar-of-rfc-3986
[PRS-018]: ../../specs/document-parsing/spec.md#requirement-prs-018-an-email-address-holds-no-control-character
[PRS-019]: ../../specs/document-parsing/spec.md#requirement-prs-019-a-date-time-value-matches-the-grammar-of-rfc-3339
[PRS-026]: ../../specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-030]: specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure
[PRS-030.06]: specs/document-parsing/spec.md#scenario-prs-03006-two-requirements-with-other-departures
[CLI-005]: ../../specs/command-line-validator/spec.md#requirement-cli-005-each-failure-of-the-report-holds-one-structured-entry
[STO-008]: ../../specs/contract-store/spec.md#requirement-sto-008-the-departure-ledger-names-each-defective-constraint-with-its-issue
[STO-087]: ../../specs/contract-store/spec.md#requirement-sto-087-the-requirement-index-marks-each-conditional-requirement
[STO-089]: ../../specs/contract-store/spec.md#requirement-sto-089-an-index-has-key-constraint-whose-key-keeps-the-fragment-prefix-is-defective
[STO-090]: specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-090.03]: specs/contract-store/spec.md#scenario-sto-09003-a-corrected-constraint-that-no-item-names
[STO-091]: specs/contract-store/spec.md#requirement-sto-091-the-manifest-entry-of-a-corrected-constraint-removes-the-fragment-prefix
[STO-098]: ../../specs/contract-store/spec.md#requirement-sto-098-no-two-constraint-items-name-the-same-constraint
[STO-103]: ../../specs/contract-store/spec.md#requirement-sto-103-an-open-ledger-entry-names-only-requirements-that-oscal-defines
[STO-107]: ../../specs/contract-store/spec.md#requirement-sto-107-the-manifest-entry-of-a-date-constraint-accepts-a-leap-day-from-1904-to-1996
[STO-110]: specs/contract-store/spec.md#requirement-sto-110-the-requirement-index-names-the-open-departures-of-each-requirement
[STO-111]: specs/contract-store/spec.md#requirement-sto-111-the-manifest-entry-of-a-constraint-that-an-open-departure-names-holds-it
[STO-111.07]: specs/contract-store/spec.md#scenario-sto-11107-two-corrected-items-for-an-id-that-two-constraints-share
[STO-111.02]: specs/contract-store/spec.md#scenario-sto-11102-an-item-with-a-kind-and-two-constraints-with-one-id
[STO-111.05]: specs/contract-store/spec.md#scenario-sto-11105-a-constraint-that-only-the-exclusion-list-names
[STO-112.04]: specs/contract-store/spec.md#scenario-sto-11204-a-ledger-entry-that-a-later-change-adds
