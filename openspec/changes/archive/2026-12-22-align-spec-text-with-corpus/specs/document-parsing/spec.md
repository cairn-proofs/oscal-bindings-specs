## MODIFIED Requirements

### Requirement: PRS-008 Parsing keeps the instant, the offset and the fraction digits of a datetime

Parsing SHALL keep the instant, the timezone offset, and each significant fraction digit of a
datetime value. A fraction digit is significant when it or a later fraction digit is not zero.

Source: NIST `DateTimeWithTimezoneDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-008.02 A datetime keeps seven fraction digits

- **WHEN** the caller parses a catalog whose `last-modified` is `2024-01-02T03:04:05.1234567Z`
- **THEN** the `last-modified` of the document value has the same instant, a zero offset and the
  seven fraction digits `1234567`

### Requirement: PRS-026 A document of another OSCAL major version is a parse error

The declared version of [PRS-025] can have a major number that is not the major number of the active
release of [VER-002]. A parse operation of [PRS-001], or an operation that the contract defines
through it, SHALL then report a parse error. The parse error SHALL carry a structured entry of
[PRS-022] for the declared version. Its location is the Normalized Path of [CNS-024] of the declared version.
A declared version with no major number is not a fault.

Source: NIST sets no rule.

#### Scenario: PRS-026.01 Another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `2.0.0`
- **THEN** the parse error carries exactly one structured entry, and its location is
  `$['catalog']['metadata']['oscal-version']`

#### Scenario: PRS-026.02 Other major numbers

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `0.9.0`, `10.0.0`, `2.0.0-rc1` or `2`
- **THEN** each parse reports a parse error

#### Scenario: PRS-026.03 The same major number

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a valid catalog
  whose `oscal-version` is `1.0.0`, `1.1.3`, `1.3.0`, `1.0.0-rc2`, `1.0.0-milestone1` or `1.2`
- **THEN** each parse returns the typed document value

#### Scenario: PRS-026.04 No major number

- **WHEN** the caller parses a valid catalog whose `oscal-version` is `abc`
- **THEN** the operation returns the typed document value

#### Scenario: PRS-026.05 The validity check of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller runs the validity check on
  a catalog that is valid, except that its `oscal-version` is `2.0.0`
- **THEN** it returns false and does not surface an error

#### Scenario: PRS-026.06 A revision of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a valid catalog whose
  `oscal-version` is `1.2.3`, and a `revisions` entry of its `metadata` has the `oscal-version`
  `2.0.0`
- **THEN** the operation returns the typed document value

#### Scenario: PRS-026.07 The validity check of no major number

- **WHEN** the caller runs the validity check on a valid catalog whose `oscal-version` is `abc`
- **THEN** it returns true
