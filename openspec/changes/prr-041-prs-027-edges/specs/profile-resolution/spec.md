## MODIFIED Requirements

### Requirement: PRR-041 A major version that differs

The major number of [PRS-025] of the `oscal-version` of the profile or of an import can differ
from that of the active release. The operation SHALL report the resolution-error category of
[ERR-001], not a parse error. A differing major number of the profile keeps this result when an
import fails to parse. Otherwise, the declared version is the one in the version property of
[PRS-027]. With no such property, the operation SHALL report the parse error.

Source: NIST `req-meta-oscalversion-error`.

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

#### Scenario: PRR-041.06 An imported document that is not well-formed YAML

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.2.3`,
  and the bytes of an imported catalog start with `catalog:`, hold the `oscal-version` `2.0.0`,
  and are not well-formed YAML
- **THEN** the operation reports the parse-error category, and a test for the resolution-error
  category is false

#### Scenario: PRR-041.07 An imported YAML document of another major version

- **WHEN** a binding offers YAML, the active release of the binding is `1.2.3`, the profile has
  `oscal-version` `1.2.3`, and an imported catalog is valid YAML, except that its `oscal-version`
  is `2.0.0`
- **THEN** the operation reports the resolution-error category, and a test for the parse-error
  category is false
