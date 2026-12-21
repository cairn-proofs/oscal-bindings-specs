## MODIFIED Requirements

### Requirement: PRR-002 The resolved catalog is schema-valid

The catalog that the operation returns SHALL conform to the schema of the active release, with the
correction of [PRS-028]. The catalog that an imported profile resolves to SHALL conform too, even when the returned catalog
would not hold the invalid object. Each of these catalogs can fail the constraint manifest. A
catalog that would not conform to the schema SHALL report the resolution-error category of
[ERR-001].

#### Scenario: PRR-002.01 Two controls with one id

- **WHEN** a profile imports one catalog twice, and the two selections both include the control
  `ac-1`
- **THEN** the operation returns a catalog that holds two controls with the `id` `ac-1`

#### Scenario: PRR-002.02 A set-parameter that gives a schema-invalid param

- **WHEN** a `set-parameter` adds `values` to a param that has `select`
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-002.03 An invalid object that the import excludes

- **WHEN** profile A imports profile B, a `set-parameter` of profile B gives a schema-invalid
  param, and the import of profile A excludes the control that holds the param
- **THEN** the operation reports the resolution-error category

### Requirement: PRR-042 A tracked URI of the chain

The URI of an import can be a tracked URI of a profile on the chain. The operation SHALL then
report the resolution-error category of [ERR-001]. It SHALL NOT call the resolver.

Source: NIST `req-circular-error`.

#### Scenario: PRR-042.01 A profile imports itself

- **WHEN** the `href` of an import of a profile resolves to the base URI of the profile
- **THEN** the operation reports the resolution-error category, and it does not call the resolver
  for that import

#### Scenario: PRR-042.02 A tracked URI from an rlink

- **WHEN** the `href` of an import is `#` and the `uuid` of a resource, and the `href` of its
  `rlink` resolves to the base URI of the profile
- **THEN** the operation reports the resolution-error category, and it does not call the resolver

### Requirement: PRR-040 A profile that the chain already holds

The `uuid` or the retrieval URI of a target profile can already be tracked on the chain. The
operation SHALL then report the resolution-error category of [ERR-001] and stop.

Source: NIST `req-circular-error`.

#### Scenario: PRR-040.01 The same profile from another URI

- **WHEN** profile B imports a URI that the resolver reads, and the retrieval URI gives a profile
  with the `uuid` of profile A
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-040.02 An embedded profile

- **WHEN** the caller gives a base URI, and an import of the profile reads another profile from a
  `base64` object
- **THEN** the operation returns the resolved catalog

### Requirement: PRR-004 A circular import is a resolution error

A profile that imports itself, directly or through a chain of profiles, SHALL report the
resolution-error category of [ERR-001], as [PRR-031] states.

Source: NIST `req-circular-error`.

#### Scenario: PRR-004.01 A chain that comes back

- **WHEN** profile A imports profile B, and profile B imports profile A
- **THEN** the operation reports the resolution-error category

### Requirement: PRR-041 A major version that differs

The major number of [PRS-025] of the `oscal-version` of the profile or of an imported document
can differ from the major number of the active release. The operation SHALL then report the
resolution-error category of [ERR-001]. This holds also when the parse of the imported document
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
