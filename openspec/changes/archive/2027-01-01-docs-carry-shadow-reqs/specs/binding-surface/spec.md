# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
