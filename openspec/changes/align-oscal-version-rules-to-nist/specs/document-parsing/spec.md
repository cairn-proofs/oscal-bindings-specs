## ADDED Requirements

### Requirement: PRS-025 The declared version and its major number

The declared version of an input SHALL be the `oscal-version` of the `metadata` of its document.
This applies when the root keys of the input name exactly one document type ([PRS-013]), and when
that value is a string. The `oscal-version` of a `revisions` entry is not the declared version. The
major number of a value SHALL be the integer that its leading ASCII digits give. A value that does
not start with an ASCII digit has no major number.

#### Scenario: PRS-025.01 The major number of a value

- **WHEN** the values are `1.0.0-rc2`, `1.2`, `2`, `2.0.0-rc1`, `10.0.0` and `0.9.0`
- **THEN** their major numbers are 1, 1, 2, 2, 10 and 0

#### Scenario: PRS-025.02 A value with no major number

- **WHEN** the value is `abc`
- **THEN** the value has no major number

#### Scenario: PRS-025.03 The declared version of a document with revisions

- **WHEN** the `metadata` of a catalog has the `oscal-version` `1.2.3`, and a `revisions` entry of
  that `metadata` has the `oscal-version` `2.0.0`
- **THEN** the declared version is `1.2.3`

### Requirement: PRS-026 A document of another OSCAL major version is a parse error

The declared version of [PRS-025] can have a major number that is not the major number of the
active release of [VER-002]. A parse operation of [PRS-001], or an operation that the contract
defines through it, SHALL then report a parse error. Such a document does not conform to the
schema, and its declared version is a fault of [PRS-021] item 1. A declared version with no major
number is not a fault. NIST sets no parse rule for `oscal-version`. The contract sets this rule.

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

### Requirement: PRS-027 A parse error carries the version property of another release

A parse error SHALL carry the version property of [ERR-010] when all of these conditions are true:

1. The input is a JSON text with no fault of [PRS-020] or [PRS-023].
2. The input has a declared version of [PRS-025], and it is not the same text as the active
   release of [VER-002].
3. The parse error identifies no limit of [PRS-010].

The property holds the declared version and the active release. Another parse error SHALL NOT
carry it.

#### Scenario: PRS-027.01 A document of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `2.0.0`
- **THEN** the parse error carries the version property, with the declared version `2.0.0` and the
  active release `1.2.3`

#### Scenario: PRS-027.02 A document of an earlier release that fails the schema

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog whose
  `oscal-version` is `1.2.2` and that holds a member that the schema does not define
- **THEN** the parse error carries the version property, with the declared version `1.2.2` and the
  active release `1.2.3`

#### Scenario: PRS-027.03 A document of the active release

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog whose
  `oscal-version` is `1.2.3` and that holds a member that the schema does not define
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.04 An input that is not JSON

- **WHEN** the caller parses an input that is not valid JSON
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.05 A document with no declared version

- **WHEN** the caller parses a catalog whose `metadata` has no `oscal-version`
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.06 A parse error that identifies a limit

- **WHEN** a binding documents a limit of [PRS-010], and the caller parses a document of another
  major version that the limit stops
- **THEN** the parse error carries the limit property and does not carry the version property
