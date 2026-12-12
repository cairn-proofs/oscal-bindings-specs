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

### Requirement: PRR-018 set-parameter finds its target

A `set-parameter` SHALL find the param whose `id` equals its `param-id` among the loose params and
the params of the included controls and groups. It SHALL use these params as they exist before the
`alters` apply, so a param that an `alter` adds is not a target. When no param matches, the
operation SHALL continue.

Source: NIST `param-setting`.

#### Scenario: PRR-018.01 A param of a control

- **WHEN** `param-id` is `ac-1_prm_1`, and the control `ac-1` holds that param
- **THEN** the operation applies the `set-parameter` to that param

#### Scenario: PRR-018.02 No param with the id

- **WHEN** no param has the `param-id` of a `set-parameter`
- **THEN** the operation continues, and it reports no error

#### Scenario: PRR-018.03 Two params with one id

- **WHEN** two included controls each hold a param with the `id` `p1`, and a `set-parameter` has
  the `param-id` `p1`
- **THEN** the operation applies the `set-parameter` to the param of the first control only

#### Scenario: PRR-018.04 A param that an alter adds

- **WHEN** the control `c1` holds no param `p1`, an `alter` adds to `c1` the param `p1` with the
  `label` `added`, and a `set-parameter` has the `param-id` `p1` and the `values` `v`
- **THEN** the result holds the param `p1` with the `label` `added` and no `values`, and the
  operation reports no error
