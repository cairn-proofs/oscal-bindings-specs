## MODIFIED Requirements

### Requirement: PRR-002 The resolved catalog is schema-valid

The catalog that the operation returns SHALL conform to the schema of the active release. The
catalog that an imported profile resolves to SHALL conform too, even when the returned catalog
would not hold the invalid object. Each of these catalogs can fail the constraint manifest. A
catalog that would not conform to the schema SHALL report the resolution-error category of
[ERR-016].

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

[ERR-016]: ../../specs/error-model/spec.md#requirement-err-016-a-resolution-error-has-no-parent-category
