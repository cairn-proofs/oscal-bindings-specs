## MODIFIED Requirements

### Requirement: PRR-042 A tracked URI of the chain

The URI of an import can be a tracked URI of a profile on the chain. The operation SHALL then
report the resolution-error category of [ERR-016]. It SHALL NOT call the resolver.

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
operation SHALL then report the resolution-error category of [ERR-016] and stop.

Source: NIST `req-circular-error`.

#### Scenario: PRR-040.01 The same profile from another URI

- **WHEN** profile B imports a URI that the resolver reads, and the retrieval URI gives a profile
  with the `uuid` of profile A
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-040.02 An embedded profile

- **WHEN** the caller gives a base URI, and an import of the profile reads another profile from a
  `base64` object
- **THEN** the operation returns the resolved catalog

### Requirement: PRR-014 as-is structuring

An `as-is` of `true` SHALL keep the groups and nested controls of the imports. The value `false`
SHALL act as `flat`. A group SHALL appear if, and only if, it holds an included control or a group
that appears, or it has a `prop` of name `keep` and value `always`. Such a group SHALL
hold its `title`, `param`, `prop`, `link` and `part` objects. Pruning can remove its params. An
included control with an excluded parent SHALL move up to `catalog` or an included control.

Source: NIST `merge-as-is`.

#### Scenario: PRR-014.01 Groups stay

- **WHEN** the imported catalog holds a group with an included control, and the `merge` is `as-is`
- **THEN** the result holds the group with its `title` and each non-control child

#### Scenario: PRR-014.02 A control moves up

- **WHEN** `with-ids` holds `ac-2.1`, an `exclude-controls` holds `ac-2`, and the `merge` is `as-is`
- **THEN** the result holds `ac-2.1` directly under `catalog`

#### Scenario: PRR-014.03 as-is false

- **WHEN** the `merge` is `as-is` with the value `false`
- **THEN** the result is the same as for `flat`

#### Scenario: PRR-014.04 A group with no included control

- **WHEN** an import has `include-all`, an `exclude-controls` excludes each control of one group,
  and the `merge` is `as-is`
- **THEN** the result does not hold that group

#### Scenario: PRR-014.05 An empty subgroup

- **WHEN** a group holds an included control and an empty subgroup, and the `merge` is `as-is`
- **THEN** the result holds the group, and it does not hold the empty subgroup

#### Scenario: PRR-014.06 A subgroup that is kept

- **WHEN** a group holds only a subgroup with a `prop` of name `keep` and value `always`, and the
  `merge` is `as-is`
- **THEN** the result holds the group, and the subgroup inside it

### Requirement: PRR-033 The order of insert-controls

The `order` of an `insert-controls` SHALL be `keep` (the depth-first order of the imports),
`ascending` or `descending` by `id`. `ascending` and `descending` SHALL order the controls of all
the imports together, and SHALL compare the `id` values by Unicode code point. An absent `order` SHALL be `keep`.

Source: NIST `req-custom-select`.

#### Scenario: PRR-033.01 Ascending order

- **WHEN** `insert-controls` has `include-all` and `order` `ascending`, and the included controls
  are `ac-2` and `ac-1`, in that order
- **THEN** the result holds `ac-1` and then `ac-2`

#### Scenario: PRR-033.02 Code point order

- **WHEN** the included controls are `ac-1` and `AC-1`, and the `order` is `ascending`
- **THEN** the result holds `AC-1` and then `ac-1`

#### Scenario: PRR-033.03 Ascending order across imports

- **WHEN** the first import includes `ac-2`, the second import includes `ac-1`, and
  `insert-controls` has `include-all` and `order` `ascending`
- **THEN** the result holds `ac-1` and then `ac-2`

#### Scenario: PRR-033.04 A character above U+FFFF

- **WHEN** one control `id` is the character U+1D400, another is the character U+FF21, and the
  `order` is `ascending`
- **THEN** the result holds the control U+FF21 first

### Requirement: PRR-025 remove

A `remove` SHALL remove each object at any depth in the control, including its parts, and
excluding its nested controls, that meets each criterion of [PRR-049]. A `remove` with no
criterion SHALL remove no object.

Source: NIST `remove-directive`.

#### Scenario: PRR-025.01 All props

- **WHEN** a `remove` has `by-item-name` `prop`
- **THEN** the operation removes each `prop` of the control, and the control has no `props` member

#### Scenario: PRR-025.02 No criterion

- **WHEN** a `remove` has no criterion
- **THEN** the operation removes no object

#### Scenario: PRR-025.03 A nested control

- **WHEN** the control `ac-2` holds a `part` with a `prop`, and holds the control `ac-2.1` with a
  `prop`, and a `remove` of `ac-2` has `by-item-name` `prop`
- **THEN** the operation removes the `prop` of the `part`, and it does not remove the `prop` of
  `ac-2.1`

#### Scenario: PRR-025.04 A param of a control

- **WHEN** a param of a control holds a `prop`, and a `remove` of the control has `by-item-name`
  `prop`
- **THEN** the operation removes the `prop` of the param

[ERR-016]: ../../specs/error-model/spec.md#requirement-err-016-a-resolution-error-has-no-parent-category
