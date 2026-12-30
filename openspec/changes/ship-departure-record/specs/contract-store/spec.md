## MODIFIED Requirements

### Requirement: STO-110 The requirement index names the open departures of each requirement

In the requirement index of [STO-053], the entry of each requirement that the `requirements` of a
ledger entry with the `status` `open` names SHALL hold `departures`. Its value is the `id` of each
such ledger entry, in `id` order. `docs/oscal-departures.json` holds the entry of each such `id`.
No other entry SHALL hold `departures`. The contract store checks SHALL fail when the committed
index differs from the generator output.

#### Scenario: STO-110.01 A requirement that one open entry names

- **WHEN** the ledger entry `D-901` has the status `open` and names `PRS-017`, and no other open
  entry names `PRS-017`
- **THEN** the index entry of `PRS-017` holds `departures` with the value `["D-901"]`

#### Scenario: STO-110.02 A requirement that two open entries name

- **WHEN** the ledger entries `D-901` and `D-902` have the status `open`, and each names `PRS-017`
- **THEN** the index entry of `PRS-017` holds `departures` with the value `["D-901", "D-902"]`

#### Scenario: STO-110.03 A requirement that only an ended entry names

- **WHEN** the only ledger entry that names `PRS-018` has the status `retired`
- **THEN** the index entry of `PRS-018` has no `departures` member

#### Scenario: STO-110.04 A ledger edit without a new index

- **WHEN** a person adds `PRS-019` to the `requirements` of an open ledger entry, and does not
  regenerate the index
- **THEN** the contract store checks fail

#### Scenario: STO-110.05 A ledger entry that a later change adds

- **WHEN** a person adds an open ledger entry `D-901` that names `PRS-016`, changes no other file,
  and regenerates the index
- **THEN** the index entry of `PRS-016` holds `departures` with the value `["D-901"]`, and the
  contract store checks pass for the index

### Requirement: STO-104 The contract store generates the departure report from the ledger

The contract store SHALL generate `docs/oscal-departures.json` from the ledger, and
`docs/oscal-departures.md` from the JSON file. The report SHALL hold each ledger entry and no
other entry. The member `description` of the JSON file SHALL state what the file holds and name
the Markdown file. The contract store checks SHALL fail when a committed file differs from the
generator output. The spec artifact SHALL hold both files, and the target of each relative link
of the Markdown file.

#### Scenario: STO-104.01 A ledger edit without a new report

- **WHEN** a person changes the `reason` of an entry and does not regenerate the report
- **THEN** the contract store checks fail and name `docs/oscal-departures.json`

#### Scenario: STO-104.02 A report edit by hand

- **WHEN** a person edits `docs/oscal-departures.md` by hand
- **THEN** the contract store checks fail and name `docs/oscal-departures.md`

#### Scenario: STO-104.03 The spec artifact holds the report

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds each file of `docs/`, with `docs/oscal-departures.json` and
  `docs/oscal-departures.md`, and the target of each relative link of `docs/oscal-departures.md`

#### Scenario: STO-104.04 The JSON report describes itself

- **WHEN** the contract store generates `docs/oscal-departures.json`
- **THEN** its top-level member `description` states that each entry comes from the ledger, and
  names `docs/oscal-departures.md`

#### Scenario: STO-104.05 A link to a file that the spec artifact does not hold

- **WHEN** `docs/oscal-departures.md` links `../openspec/oscal-departures.yaml`, and the spec
  artifact does not hold the ledger
- **THEN** the contract store checks fail and name the link

#### Scenario: STO-104.06 A reference definition to a file that the spec artifact does not hold

- **WHEN** `docs/oscal-departures.md` holds the reference definition
  `[ledger]: ../openspec/oscal-departures.yaml`, and the spec artifact does not hold the ledger
- **THEN** the contract store checks fail and name the link

## ADDED Requirements

### Requirement: STO-128 The JSON departure report has a JSON Schema and a format version

The contract store SHALL publish `docs/oscal-departures.schema.json`, the JSON Schema of
`docs/oscal-departures.json`, in the spec artifact. The report SHALL hold its format version in
`format`, conform to the schema, and the schema `title` SHALL end with that version. The checks
SHALL fail otherwise, and when a property is gone or `required` gains a member against the schema
at the base ref while the `const` of `format` is unchanged.

#### Scenario: STO-128.01 A report entry with a member that the JSON Schema does not define

- **WHEN** the generator gives the entry `D-901` a member that `docs/oscal-departures.schema.json`
  does not define
- **THEN** the contract store checks fail and name `docs/oscal-departures.json` and `D-901`

#### Scenario: STO-128.02 A report of another format version

- **WHEN** the JSON Schema accepts only the `format` 2, and the generator writes the `format` 1
- **THEN** the contract store checks fail and name `docs/oscal-departures.json`

#### Scenario: STO-128.03 The spec artifact holds the JSON Schema

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `docs/oscal-departures.schema.json`

#### Scenario: STO-128.04 A format version that the title of the JSON Schema does not follow

- **WHEN** the JSON Schema has the `const` 2 for `format` and the `title`
  `OSCAL departure report, format 1`
- **THEN** the contract store checks fail and name `docs/oscal-departures.schema.json`

#### Scenario: STO-128.05 A removed member without a new format version

- **WHEN** the JSON Schema at the base ref defines the property `reason` of `entry`, the JSON
  Schema of the change does not, and both have the `const` 1 for `format`
- **THEN** the contract store checks fail and name `docs/oscal-departures.schema.json` and `reason`
