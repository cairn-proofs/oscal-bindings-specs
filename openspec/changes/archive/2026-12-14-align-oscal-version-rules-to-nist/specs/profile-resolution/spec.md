## MODIFIED Requirements

### Requirement: PRR-027 The oscal-version of the result

The `oscal-version` SHALL be the highest comparable `oscal-version` of the profile and the
imported documents, by major, minor, and patch. A comparable value is three integers of ASCII
digits, separated by `.`, none with a leading zero. Another value takes no part, and this
requirement reports no error for it. When no value is comparable, or the highest is more recent
than the active release of the binding, the `oscal-version` SHALL be the active release.

Source: NIST `req-meta-oscal-version`.

#### Scenario: PRR-027.01 The most recent minor version

- **WHEN** the profile has `oscal-version` `1.2.3`, and an imported catalog has `1.1.0`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.02 A version that is more recent than the binding

- **WHEN** the active release of the binding is `1.2.3`, and an imported document has
  `oscal-version` `1.3.0`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.03 A later patch version

- **WHEN** the profile has `oscal-version` `1.2.0`, and an imported catalog has `1.2.3`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.04 A version that is not numeric

- **WHEN** the profile has `oscal-version` `1.2.3`, and an imported document has `1.0.0-rc2`
- **THEN** the operation returns the resolved catalog, and its `oscal-version` is `1.2.3`

#### Scenario: PRR-027.05 No comparable value

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `abc`, and
  an imported catalog has `1.0.0-rc2`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.06 A leading zero

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.1.0`,
  and an imported catalog has `1.02.0`
- **THEN** the `oscal-version` of the result is `1.1.0`

#### Scenario: PRR-027.07 Numeric order

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.1.9`,
  and an imported catalog has `1.1.10`
- **THEN** the `oscal-version` of the result is `1.1.10`

### Requirement: PRR-041 A major version that differs

The major number of [PRS-025] of the `oscal-version` of the profile or of an imported document
can differ from the major number of the active release. The operation SHALL then report the
resolution-error category of [ERR-016]. This holds also when the parse of the imported document
fails for another reason than [PRS-010], [PRS-020] or [PRS-023]. The operation SHALL NOT report the parse
error.

Source: NIST `req-meta-oscalversion-error`, which says SHOULD. The contract makes it a SHALL.

#### Scenario: PRR-041.01 Another major version

- **WHEN** the profile and each imported document have `oscal-version` `2.0.0`, and the active
  release of the binding is `1.2.3`
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-041.02 An imported document of another major version

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.2.3`,
  and an imported catalog has `2.0.0`
- **THEN** the operation reports the resolution-error category, and a test for the parse-error
  category is false

#### Scenario: PRR-041.03 A value that is not comparable

- **WHEN** the active release of the binding is `1.2.3`, and the profile has `oscal-version`
  `2.0.0-rc1`
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-041.04 An imported document that fails the schema

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.2.3`,
  and an imported catalog has `2.0.0` and a member that the schema does not define
- **THEN** the operation reports the resolution-error category, and a test for the parse-error
  category is false

#### Scenario: PRR-041.05 An imported document that a limit stops

- **WHEN** a binding documents a limit of [PRS-010], and the limit stops the parse of an imported
  document of another major version
- **THEN** the operation reports the parse error that identifies the limit
