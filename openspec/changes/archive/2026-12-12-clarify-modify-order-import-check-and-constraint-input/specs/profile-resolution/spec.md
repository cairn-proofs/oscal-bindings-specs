## MODIFIED Requirements

### Requirement: PRR-003 Each import resolves as REF-010 states

The operation SHALL resolve each `import`, in document order, as [REF-010] states, with the base
URI of the profile and the resolver. The target type SHALL be a catalog or a profile, as [REF-004]
states. A profile target SHALL first resolve to a catalog, with its base URI and the resolver. The
operation SHALL import that catalog. It SHALL NOT check a target against the constraint manifest,
so its constraint failures are not errors.

Source: NIST `req-circular-resolve` and `req-resolve-profile`.

#### Scenario: PRR-003.01 A catalog import

- **WHEN** the `href` of an import is `catalog.json`, and the resolver gives a catalog
- **THEN** the operation includes the controls of that catalog

#### Scenario: PRR-003.02 A profile imports a profile

- **WHEN** profile A imports profile B, and profile B imports a catalog
- **THEN** the operation resolves profile B first, and imports the catalog that B resolves to

#### Scenario: PRR-003.03 A target that fails the constraint manifest

- **WHEN** the target of an import conforms to the schema, and it fails the constraint manifest
- **THEN** the operation returns the resolved catalog, and it reports no error

## ADDED Requirements

### Requirement: PRR-051 set-parameters apply before alters

The operation SHALL apply all `set-parameters` before the `alters`.

Source: NIST `param-setting` and `remove-directive`.

#### Scenario: PRR-051.01 A param that an alter adds

- **WHEN** the control `c1` holds no param `p1`, an `alter` adds to `c1` the param `p1` with the
  `label` `added`, and a `set-parameter` has the `param-id` `p1` and the `values` `v`
- **THEN** the result holds the param `p1` with the `label` `added` and no `values`, and the
  operation reports no error

#### Scenario: PRR-051.02 A remove of a prop that a set-parameter adds

- **WHEN** a `set-parameter` adds the prop `foo` to a param of the control `ac-1`, and an `alter`
  of `ac-1` holds a `remove` with the `by-name` `foo`
- **THEN** the param of the result does not hold the prop `foo`
