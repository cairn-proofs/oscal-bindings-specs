# binding-surface Specification

## Purpose

Defines which public operations a binding can expose, and how a binding records the requirement that covers each one.
A binding is an
implementation of the OSCAL bindings contract in one programming language. A public operation is a function, a type, or
a member of a type that the binding exports in its public API. The entry-point function of a command-line validator
is not a public operation ([CLI-002]). A contract requirement is a requirement in the main
specs of the contract store. The requirement index is the file
`openspec/requirements.json` of a spec artifact version. A binding-local requirement is a requirement
in the specs of one binding.

## Requirements

### Requirement: SRF-002 A binding-local operation adds no contract behavior

A public operation is binding-local only when all of these conditions are true:

1. It composes contract operations with language-specific adaptation only.
2. It makes no decision about which OSCAL input is accepted, what output is produced, or what errors are reported.
3. It gives no alternative behavior for an operation that a contract requirement defines.

A binding-local requirement of the binding SHALL define each binding-local operation.

#### Scenario: SRF-002.01 Language adaptation is binding-local

- **WHEN** a binding offers an asynchronous function that calls the contract parse operation and returns its result
  and its errors without change
- **THEN** the function is binding-local

#### Scenario: SRF-002.02 Input decision is not binding-local

- **WHEN** a function converts XML text to JSON before it calls the contract parse operation
- **THEN** the function is not binding-local, because it decides which OSCAL input is accepted

#### Scenario: SRF-002.03 Alternative behavior is not binding-local

- **WHEN** a function parses an OSCAL document and accepts unknown fields
- **THEN** the function is not binding-local, because it gives alternative behavior for [PRS-004]

### Requirement: SRF-010 A binding-local requirement does not use a contract store prefix

The identifier of a binding-local requirement MUST NOT start with a prefix that the contract store identifier ledger,
`openspec/spec-ids.yaml`, holds. The ledger is the one in the spec artifact version that the binding pins.

#### Scenario: SRF-010.01 Contract contract store prefix

- **WHEN** a binding defines a binding-local requirement with the identifier `PRS-101`
- **THEN** the binding does not conform, because `PRS` is a prefix in the contract store identifier ledger

#### Scenario: SRF-010.02 Prefix of the binding

- **WHEN** a binding defines a binding-local requirement with the identifier `PYB-001`, and the contract store
  identifier ledger has no prefix `PYB`
- **THEN** the identifier meets this rule

### Requirement: SRF-001 A binding exposes only operations that a requirement defines

A binding SHALL NOT expose a public operation unless one of these is true:

1. A contract requirement defines the operation.
2. The operation is binding-local, as [SRF-002] defines.

This rule does not apply to a generated model type or to its members. The generated-models capability and the naming
manifest govern them.

#### Scenario: SRF-001.01 Operation that the contract defines

- **WHEN** a binding exports a function that parses an OSCAL document from bytes
- **THEN** the binding can expose the function, because a requirement of the document-parsing capability defines it

#### Scenario: SRF-001.02 Operation with no requirement

- **WHEN** a binding exports a function that parses an XML document, and no contract requirement defines XML input
- **THEN** the binding does not conform, because the function is not binding-local under [SRF-002]

#### Scenario: SRF-001.03 Generated model type

- **WHEN** a binding exports the generated type of the Catalog document and its field accessors
- **THEN** this rule does not apply to that type or to its accessors

### Requirement: SRF-003 A binding records the requirement that covers each public operation

A binding SHALL keep one traceability record. The record SHALL hold one entry for each public operation, and each
operation name occurs in one entry only. The entry of a type covers the members of the type. Each entry holds one of
these:

1. The identifiers of the contract requirements that define it.
2. The identifier of the binding-local requirement that defines it.

A generated model type and its members have no entry. The generated-models capability and the naming manifest govern
them.

#### Scenario: SRF-003.01 Contract operation is recorded

- **WHEN** a binding exports a function that parses an OSCAL document from bytes
- **THEN** the record has an entry for the function that holds the identifier [PRS-001]

#### Scenario: SRF-003.02 Binding-local operation is recorded

- **WHEN** a binding exports a binding-local operation
- **THEN** the record has an entry for the operation that holds the identifier of its binding-local requirement

#### Scenario: SRF-003.03 Members of a type are covered by the type

- **WHEN** a binding exports the document facade type, and the type has an accessor for the assessment period
- **THEN** the entry of the facade type holds [FAC-004], and the accessor has no entry of its own

#### Scenario: SRF-003.04 Public operation without an entry

- **WHEN** a binding exports a public operation that has no entry in the record
- **THEN** the binding does not conform

#### Scenario: SRF-003.05 Generated model type

- **WHEN** a binding exports the generated type of the Catalog document
- **THEN** the record has no entry for the type, and the binding conforms

### Requirement: SRF-005 A binding-local operation that the contract defines conforms or is deprecated

A contract requirement can define an operation that a binding declares binding-local. Then the binding SHALL do one of
these in its first release that pins a spec artifact version with that requirement:

1. Make the operation conform to the contract requirement, and cite that requirement in the traceability record.
2. Deprecate the operation in its public API.

Condition 3 of [SRF-002] does not apply to a deprecated operation until the binding removes it.

#### Scenario: SRF-005.01 Promoted operation conforms

- **WHEN** a binding pins a spec artifact version that defines an operation the binding declared binding-local, and the
  operation conforms to that definition
- **THEN** the record entry of the operation holds the contract requirement identifier

#### Scenario: SRF-005.02 Promoted operation that does not conform is deprecated

- **WHEN** a binding pins a spec artifact version that defines an operation the binding declared binding-local, and the
  operation does not conform to that definition
- **THEN** the binding deprecates the operation in the same release

### Requirement: SRF-015 The traceability record conforms to the traceability schema

The traceability record SHALL conform to `openspec/traceability.schema.json` of the spec artifact
version that the binding pins. `VERSION` of the archive that `pin.sha256` fixes gives the version
that the binding pins. The member `pin.sha256`, and not the URL in `pin.archive`, fixes the content
that the binding pins.

#### Scenario: SRF-015.01 Record without a pin is invalid

- **WHEN** a record has no `pin` member
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-015.02 Record without a corpus result is valid

- **WHEN** a record has `format`, `pin`, `operations`, `requirements` and `badge`, and has no `corpus` member
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-015.03 Record with an https URL is valid

- **WHEN** `pin.archive` of a record is
  `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-015.04 Record with a file path is invalid

- **WHEN** `pin.archive` of a record is `vendor/specs.tar.gz`
- **THEN** the record does not conform to the JSON Schema

### Requirement: SRF-016 Each requirement that a binding implements has a status in the record

The member `requirements` SHALL hold one status for each requirement in the index of the pinned
version, and no other. A requirement is conditional when its index entry has `conditional` `true`. A
binding SHALL give `not-offered` to each conditional requirement for a feature that its text or
[YML-001] names and that the binding does not offer, and to no other. An identifier that an
operation entry cites MUST name a requirement in the index and MUST have the status `implemented`.

#### Scenario: SRF-016.01 Every binding requirement has a status

- **WHEN** the index of the pinned version holds 100 requirements
- **THEN** `requirements` holds 100 statuses

#### Scenario: SRF-016.02 Requirement that the contract store implements has no status

- **WHEN** `requirements` holds a status for `STO-053`, which the index does not hold
- **THEN** the record is invalid

#### Scenario: SRF-016.03 Cited requirement is implemented

- **WHEN** an operation entry cites [PRS-001], and `requirements` gives `PRS-001` the status `not-implemented`
- **THEN** the record is invalid

#### Scenario: SRF-016.04 Conditional requirement that the binding does not offer

- **WHEN** the index entry of [REF-012] has `conditional` `true`, the binding offers no resolver,
  and `requirements` gives `REF-012` the status `not-offered`
- **THEN** the record is valid

#### Scenario: SRF-016.05 Requirement that is not conditional cannot be not offered

- **WHEN** the index entry of [PRS-001] has no `conditional`, and `requirements` gives `PRS-001`
  the status `not-offered`
- **THEN** the record is invalid

#### Scenario: SRF-016.06 Binding that offers a feature gives its requirements a status of use

- **WHEN** a binding offers a resolver, and `requirements` gives [REF-012] the status `not-offered`
- **THEN** the binding does not conform

#### Scenario: SRF-016.07 Binding that does not offer a feature gives its requirements not offered

- **WHEN** the index entry of [REF-012] has `conditional` `true`, the binding offers no resolver,
  and `requirements` gives `REF-012` the status `not-implemented`
- **THEN** the binding does not conform

#### Scenario: SRF-016.08 Retired requirement is not in the index

- **WHEN** a record entry holds the retired identifier [YML-011]
- **THEN** the record is invalid, because the index has no entry for that identifier

### Requirement: SRF-017 The badge text states the version, the implemented share and the pass share

`badge` SHALL be `<V> | <I>% implemented`, where V is `VERSION` of the pinned spec artifact. With
`corpus`, it SHALL continue with ` | <P>% pass`, and with ` (<N> expected failures)` when
`expected` is not empty. I is the number of `implemented` statuses over the number of statuses
that are not `not-offered`, and 0 when that number is 0. P is `cases - failed - expected` over
`cases - expected`, and 100 when that is 0. Each share rounds down to a whole percent.

#### Scenario: SRF-017.01 Badge with both shares

- **WHEN** a binding pins the spec artifact `0.8.0+oscal.1.2.3`, its record has 90 of 100 statuses `implemented`, and `corpus` with 200 cases, 2 failed
  and 0 expected
- **THEN** `badge` is `0.8.0+oscal.1.2.3 | 90% implemented | 99% pass`

#### Scenario: SRF-017.02 Badge without a corpus result

- **WHEN** a record has no `corpus` member
- **THEN** `badge` ends after `% implemented`

#### Scenario: SRF-017.03 Expected failures leave the pass share and stay visible

- **WHEN** `corpus` has 200 cases, 0 failed and 4 expected
- **THEN** the pass part of `badge` is `100% pass (4 expected failures)`

#### Scenario: SRF-017.04 Rounding down

- **WHEN** 99 of 100 statuses are `implemented`
- **THEN** I is 99, and `badge` never shows 100% for a record that has a `not-implemented` status

#### Scenario: SRF-017.05 Record without statuses

- **WHEN** a record has no status
- **THEN** I is 0, and the checker reports no division by zero

#### Scenario: SRF-017.06 Not-offered statuses leave the implemented share

- **WHEN** a record has 100 statuses: 95 `implemented`, 3 `not-offered` and 2 `not-implemented`
- **THEN** I is 97, because 95 of the 97 statuses that count are `implemented`

#### Scenario: SRF-017.07 Binding that offers no optional feature

- **WHEN** a record gives `not-offered` to each conditional requirement and `implemented` to each
  other requirement
- **THEN** `badge` shows `100% implemented`

### Requirement: SRF-025 A binding keeps its conformance report at the report path of its record

The report path of a binding is the member `report` of its traceability record, or
`docs/conformance.md` when the record has no `report`. The path is relative to the root of the
repository of the binding, and its file name is `conformance.md`. A binding SHALL keep at the report
path the conformance report that the binding checker of the pinned spec artifact writes with
`--write` for the record. The file SHALL equal that report, other than in line endings.

#### Scenario: SRF-025.01 Report at the default path

- **WHEN** a record has no `report`, and `docs/conformance.md` holds the report that the binding
  checker writes for the record
- **THEN** the binding meets this rule

#### Scenario: SRF-025.02 Report at the path of the record

- **WHEN** `report` of the record is `doc/conformance.md`, `doc/conformance.md` holds the report that
  the binding checker writes for the record, and the repository has no `docs/conformance.md`
- **THEN** the binding meets this rule

#### Scenario: SRF-025.03 Missing report

- **WHEN** a record has no `report`, and the repository has no `docs/conformance.md`
- **THEN** the binding does not conform

#### Scenario: SRF-025.04 Report of an earlier record

- **WHEN** a status in the record changes, and the file at the report path is the report of the
  record before the change
- **THEN** the binding does not conform

#### Scenario: SRF-025.05 Report with other line endings

- **WHEN** the file at the report path is the report of the record with CRLF line endings
- **THEN** the binding meets this rule

### Requirement: SRF-018 A binding shows the sticker only when it meets the sticker conditions

A binding that shows the sticker of `docs/sticker.md` MUST meet all of these conditions:

1. The record passes the binding checker.
2. If the record has `corpus`, `failed` lists each case that the binding fails in the pinned corpus and that is not an
   expected failure. `expected` lists each expected conformance failure of the binding ([VER-007]).
3. Each sticker reads `badge` from the record, and links to the report at the report path of
   [SRF-025], in the URL forms of `docs/sticker.md`.

#### Scenario: SRF-018.01 Expected failure is listed

- **WHEN** a binding fails one corpus case that its own record of expected failures lists
- **THEN** `corpus.expected` holds the identifier of that case

#### Scenario: SRF-018.02 Binding without a corpus result

- **WHEN** a binding has no `corpus` member in its record
- **THEN** the binding can show the sticker, and the badge has no pass part

#### Scenario: SRF-018.03 Badge links to the report of the binding

- **WHEN** a record at `openspec/traceability.json` has no `report`, and the README of the binding
  shows the sticker of `docs/sticker.md` with the owner `example`, the repository `oscal-py` and the
  branch `main`
- **THEN** the sticker links to `https://github.com/example/oscal-py/blob/main/docs/conformance.md`,
  and it meets condition 3

#### Scenario: SRF-018.04 Badge links to the contract store

- **WHEN** the sticker in the README of a binding links to
  `https://github.com/cairn-proofs/oscal-bindings-specs`
- **THEN** the binding does not conform

#### Scenario: SRF-018.05 Badge reads another file

- **WHEN** the record of a binding is `openspec/traceability.json`, and the image URL of its sticker
  reads `$.badge` from `spec-pin.json`
- **THEN** the binding does not conform

### Requirement: SRF-019 The corpus result names only cases of the pinned corpus

`corpus.cases` SHALL be the number of cases in the corpus of the pinned spec artifact. `failed` and `expected` SHALL
hold only identifiers of cases of that corpus, and no case more than once in the two arrays together.

#### Scenario: SRF-019.01 Count of another corpus

- **WHEN** `corpus.cases` is 360 and the pinned corpus has 370 cases
- **THEN** the record is invalid

#### Scenario: SRF-019.02 Identifier that is not a case

- **WHEN** `corpus.failed` holds an identifier that is not a case of the pinned corpus
- **THEN** the record is invalid

#### Scenario: SRF-019.03 Case listed twice

- **WHEN** a case is in `corpus.failed` and in `corpus.expected`
- **THEN** the record is invalid

### Requirement: SRF-020 A binding that runs the shipped evaluator keeps its files unchanged and records them

A binding MAY check a document with the evaluator in `evaluator/<language>/` of the spec artifact
that it pins. The evaluator checks the entries that `docs/evaluator.md` lists. A JavaScript or
Python binding that does so SHALL hold the files of that directory with no change. It SHALL give the
`language` and the `path` of its copy in the member `evaluator` of its traceability record. The
`path` is relative to the root of the repository of the binding. A Go binding uses a module, not a
copy.

#### Scenario: SRF-020.01 Record names the copy

- **WHEN** a binding copies `evaluator/python/` to `src/oscal/evaluator/` and its record has
  `evaluator` with `language` `python` and `path` `src/oscal/evaluator`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-020.02 Member without a path is invalid

- **WHEN** the member `evaluator` of a record has `language` `python` and no `path`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-020.03 A copy that differs from the pinned directory

- **WHEN** a file of the copy differs from the same file of `evaluator/<language>/` in the pinned
  spec artifact
- **THEN** the record is invalid

### Requirement: SRF-023 A Go binding requires the evaluator module at the pinned version

A Go binding that runs the evaluator of [SRF-020] SHALL require the module
`github.com/cairn-proofs/oscal-bindings-specs/evaluator/go` in the `go.mod` at the root of its
repository, with no `replace` directive for it. `go.sum` at that root SHALL hold the two hash lines
of that module version. The version SHALL be `v` followed by the `MAJOR.MINOR.PATCH` of `VERSION` of
the pinned spec artifact. The member `evaluator` of the record SHALL give `language` `go` and that
`version`, and no `path`.

#### Scenario: SRF-023.01 Record names the module version

- **WHEN** a binding pins the spec artifact whose `VERSION` is `0.14.0+oscal.1.2.3`, its `go.mod`
  requires the module at `v0.14.0`, and its record has `evaluator` with `language` `go` and
  `version` `v0.14.0`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-023.02 A Go member with a path is invalid

- **WHEN** the member `evaluator` of a record has `language` `go` and a `path`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-023.03 A Go member without a version is invalid

- **WHEN** the member `evaluator` of a record has `language` `go` and no `version`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-023.04 A version of another release

- **WHEN** the record gives `version` `v0.13.0`, and `VERSION` of the pinned spec artifact is
  `0.14.0+oscal.1.2.3`
- **THEN** the record is invalid

#### Scenario: SRF-023.05 A replace directive for the module

- **WHEN** the `go.mod` of a binding replaces the module with a directory
- **THEN** the binding does not conform

#### Scenario: SRF-023.06 A go.sum without the hashes

- **WHEN** the `go.sum` of a binding lacks a hash line of the module at the pinned version
- **THEN** the binding does not conform

### Requirement: SRF-024 A Go binding keeps no other source of the evaluator module

The repository of a Go binding that runs the evaluator of [SRF-020] SHALL NOT hold these at its
root:

1. A `go.work` file.
2. A directory `vendor/<module path>`, where the module path is the path of [SRF-023].

#### Scenario: SRF-024.01 A workspace file makes the binding not conform

- **WHEN** a binding meets [SRF-023], and a `go.work` file is at the root of its repository
- **THEN** the binding does not conform

#### Scenario: SRF-024.02 A vendored module makes the binding not conform

- **WHEN** a binding meets [SRF-023], and the directory `vendor/<module path>` is at the root of its
  repository
- **THEN** the binding does not conform

### Requirement: SRF-022 A binding publishes only artifacts that its own release pipeline built and checked

A binding SHALL publish an artifact only from its own release pipeline, and only after a conformance
run of the pinned corpus on the tagged commit of the artifact has run each case that applies to the
binding and had only expected failures ([VER-007]). Each published artifact SHALL carry a signature
or provenance statement, and the binding SHALL document the mechanism. With it, a consumer can check
that nobody changed the artifact, and read the repository and the tagged commit that built it.

#### Scenario: SRF-022.01 Package that a developer machine built

- **WHEN** a binding uploads to a package registry a package that a developer machine built
- **THEN** the binding does not conform

#### Scenario: SRF-022.02 Conformance run with an unexpected failure

- **WHEN** the conformance run for a release fails a case that is not an expected failure of the
  binding
- **THEN** the binding publishes no artifact of that release

#### Scenario: SRF-022.05 Run that did not cover the corpus

- **WHEN** a conformance run stopped before it ran each case that applies to the binding. The README
  of the pinned corpus states which cases a binding skips
- **THEN** the binding publishes no artifact of that release

#### Scenario: SRF-022.03 Consumer checks a published artifact

- **WHEN** a consumer checks a published artifact with the mechanism that the binding documents
- **THEN** the check gives the repository of the binding and the tagged commit. The check fails for
  a copy of the artifact with one changed byte

#### Scenario: SRF-022.04 Registry without signatures

- **WHEN** the package registry of the binding has no signature support, and the binding publishes
  a provenance statement that meets [SRF-022.03] for each artifact
- **THEN** the binding meets this rule
