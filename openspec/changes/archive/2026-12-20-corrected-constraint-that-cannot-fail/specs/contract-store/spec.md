# Spec Delta

## MODIFIED Requirements

### Requirement: STO-090 The departure ledger names each corrected constraint with its issue

A corrected constraint is one whose manifest entry has another rule than the constraint as
written. An item with the effect `corrected` SHALL name each corrected constraint that no item with
the effect `cannot-fail` names, and no other. An item identifies each constraint with its `id`, and
its `kind` if any, or, with no `id`, as [STO-008] states. The checks SHALL fail for an item that
does not. The `upstream` of the entry SHALL be an issue of `usnistgov/OSCAL` or
`usnistgov/metaschema`.

#### Scenario: STO-090.01 An item that the list excluded also names

- **WHEN** an item with the effect `corrected` identifies a constraint that an item with the effect
  `excluded` also identifies
- **THEN** the contract store checks fail

#### Scenario: STO-090.02 An item with no key field to correct

- **WHEN** an item with the effect `corrected` identifies an `index-has-key` constraint whose key
  fields all have a pattern
- **THEN** the contract store checks fail

#### Scenario: STO-090.03 A corrected constraint that no item names

- **WHEN** the contract store generates the manifest entry of a `matches` constraint with the
  datatype `date-time` with a corrected pattern, and no item with the effect `corrected` names the
  constraint
- **THEN** the contract store checks fail and name the constraint

#### Scenario: STO-090.04 An item for a constraint that the contract does not correct

- **WHEN** an item with the effect `corrected` identifies a `matches` constraint whose manifest
  entry has the pattern of the constraint as written
- **THEN** the contract store checks fail and name the constraint

#### Scenario: STO-090.05 An item of an entry with a metaschema issue

- **WHEN** an entry with the `upstream` `https://github.com/usnistgov/metaschema/issues/849` has an
  item with the effect `corrected` for a constraint that the contract corrects
- **THEN** the item passes the contract store checks

#### Scenario: STO-090.06 A corrected constraint that cannot fail

- **WHEN** the contract store generates the manifest entry of a `matches` constraint with a
  corrected pattern, an item with the effect `cannot-fail` names the constraint, and no item with
  the effect `corrected` names it
- **THEN** the contract store checks do not fail for the constraint
