## MODIFIED Requirements

### Requirement: PRR-012 keep is the combination rule

The operation SHALL keep each included control, also when two included controls have the same
`id`, except a control that no `insert-controls` selects under `custom`. A `combine` object has
no member in OSCAL 1.2.3 and SHALL NOT change the result.

Source: NIST `req-merge-keep`.

#### Scenario: PRR-012.01 Two imports hold one control

- **WHEN** two imports of one catalog both include `ac-1`
- **THEN** the result holds two controls with the `id` `ac-1`

#### Scenario: PRR-012.02 A combine object

- **WHEN** the `merge` of a profile holds `combine` and `flat`
- **THEN** the result is the same as for `flat` without `combine`

### Requirement: PRR-013 flat structuring

A `flat` directive SHALL write each included control as a flat list directly under `catalog`.
Each control keeps its nested controls, in their order. The controls appear in the order of the
imports, depth-first. The directive SHALL discard each group, also a group with a `prop` of name
`keep` and value `always`.

Source: NIST `merge-flat`.

#### Scenario: PRR-013.01 A grouped catalog becomes flat

- **WHEN** the imported catalog holds a group with two controls, and the `merge` is `flat`
- **THEN** the result holds the two controls directly under `catalog`, and it holds no group

#### Scenario: PRR-013.02 A nested control stays nested

- **WHEN** the imported catalog holds the control `ac-2` with the nested control `ac-2.1`, and the
  `merge` is `flat`
- **THEN** the result holds `ac-2` with `ac-2.1` nested in it

### Requirement: PRR-041 A major version that differs

The major number of [PRS-025] of the `oscal-version` of the profile or of an imported document
can differ from the major number of the active release. The operation SHALL then report the
resolution-error category of [ERR-016]. This holds also when the parse of the imported document
fails for another reason than [PRS-010], [PRS-020] or [PRS-023]. The operation SHALL NOT report the parse
error.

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
