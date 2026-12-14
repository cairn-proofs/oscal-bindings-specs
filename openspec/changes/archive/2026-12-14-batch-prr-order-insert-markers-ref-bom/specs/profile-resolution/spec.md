## ADDED Requirements

### Requirement: PRR-053 A markup value

A markup value SHALL be a string of a member whose OSCAL type is `MarkupLine` or `MarkupMultiline`.
A string of a member of another type, such as the `value` of a `prop`, SHALL NOT be a markup value.

Source: NIST `cleanup`.

#### Scenario: PRR-053.01 A markup member and a non-markup member

- **WHEN** a control holds the `prose` `A` and a `prop` with the `value` `B`
- **THEN** `A` is a markup value, and `B` is not

## MODIFIED Requirements

### Requirement: PRR-033 The order of insert-controls

The `order` of an `insert-controls` SHALL be `keep` (the depth-first order of the imports),
`ascending` or `descending` by `id`. `ascending` and `descending` SHALL order the controls of all
the imports together, and the selected controls nested in each selected control. They SHALL
compare the `id` values by Unicode code point. Controls with equal `id` values SHALL keep their
`keep` order. An absent `order` SHALL be `keep`.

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

#### Scenario: PRR-033.05 Nested controls in ascending order

- **WHEN** `insert-controls` has `include-all` and `order` `ascending`, and the included controls
  are `c2`, with the children `c2.b` and `c2.a` in that order, and then `c1`
- **THEN** the result holds `c1` and then `c2`, and `c2` holds `c2.a` and then `c2.b`

#### Scenario: PRR-033.06 Equal identifiers in descending order

- **WHEN** the first import includes `ac-1` with the `title` `First`, the second import includes
  `ac-1` with the `title` `Second` and then `ac-2`, and `insert-controls` has `include-all` and
  `order` `descending`
- **THEN** the result holds `ac-2`, then the `ac-1` with the `title` `First`, and then the `ac-1`
  with the `title` `Second`

### Requirement: PRR-038 A reference

A reference SHALL be a `#<id>` text in any string value of the result, or an insert marker in a
markup value ([PRR-053]). An insert marker is `{{`, then `insert`, then `:`, then `param`, then
`,`, then the `id`, then `}}`, with optional whitespace between the tokens and around the `id`.
A `#` reference names each object with the `id` or `uuid` that matches after the `#`. When two
identifiers match, the reference names the objects with the longest identifier.

Source: NIST `cleanup`.

#### Scenario: PRR-038.01 An insert marker keeps a loose param

- **WHEN** the result holds a loose param with the `id` `p1`, and the prose of a control holds
  `{{ insert: param, p1 }}`
- **THEN** the result holds that param

#### Scenario: PRR-038.02 A reference in a removed object

- **WHEN** an unused object holds a `#<id>` reference to a loose param, and no other reference
  names the param
- **THEN** the result does not hold that param

#### Scenario: PRR-038.03 The longest identifier

- **WHEN** the result holds controls with the `id` values `ac-1` and `ac-10`, and the prose of a
  control holds `#ac-10`
- **THEN** the reference names `ac-10`, and not `ac-1`

#### Scenario: PRR-038.04 An insert marker in a non-markup string

- **WHEN** the result holds a loose param with the `id` `p1`, the `value` of a `prop` of a control
  is `{{ insert: param, p1 }}`, and no other reference names `p1`
- **THEN** the result does not hold that param
