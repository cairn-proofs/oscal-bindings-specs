## ADDED Requirements

### Requirement: STO-089 An index-has-key constraint whose key keeps the fragment prefix is defective

The contract store SHALL also treat an ERROR or CRITICAL `index-has-key` constraint as defective
when:

1. Each `index` constraint with the name of its index has the one key field `@uuid`, so that the
   index holds bare UUIDs.
2. A key field has no pattern, and its target is the `@href` of a `link` that can be `#` and a
   UUID in a schema-valid document.

Such a key keeps the `#` of a fragment reference, so it never matches a key of the index.

#### Scenario: STO-089.01 A depends-on link with a fragment reference

- **WHEN** an `index-has-key` constraint targets the `depends-on` links of components, its index
  holds the `uuid` of each component, and its key field `@href` has no pattern
- **THEN** the constraint is defective

#### Scenario: STO-089.02 A key field that removes the fragment prefix

- **WHEN** an `index-has-key` constraint has the key field `@href` with the pattern `#(.*)`
- **THEN** the constraint is not defective by this requirement

### Requirement: STO-090 The exclusion list names each corrected constraint with its issue

The contract store SHALL list each constraint of [STO-089] in the list `corrected` of the
exclusion list of [STO-008], and no other constraint. Each item SHALL identify one `index-has-key`
constraint with a key field without a pattern, as [STO-008] states for an item of `excluded`. The
contract store checks SHALL fail for an item that does not. Each item SHALL hold the URL of the
`usnistgov/OSCAL` issue that reports the defect.

#### Scenario: STO-090.01 An item that the list excluded also names

- **WHEN** an item of the list `corrected` identifies a constraint that an item of the list
  `excluded` also identifies
- **THEN** the contract store checks fail

#### Scenario: STO-090.02 An item with no key field to correct

- **WHEN** an item of the list `corrected` identifies an `index-has-key` constraint whose key
  fields all have a pattern
- **THEN** the contract store checks fail

### Requirement: STO-091 The manifest entry of a corrected constraint removes the fragment prefix

The manifest entry of each constraint that the list `corrected` of [STO-090] names SHALL give the
prefix `#` of [CNS-012] to each key field without a pattern. The entry keeps each other member that
the constraint as written gives it. The reference evaluator of the contract store checks SHALL
apply the same prefix to that constraint.

#### Scenario: STO-091.01 A depends-on link to a component that exists

- **WHEN** a `system-implementation` has the component `22222222-0000-4000-a000-000000000002`,
  and another component has a `depends-on` link with the `href`
  `#22222222-0000-4000-a000-000000000002`
- **THEN** the entry `oscal-system-implementation-component-depends-on-link-index` gives no
  failure

#### Scenario: STO-091.02 A depends-on link to a component that does not exist

- **WHEN** a component has a `depends-on` link with the `href`
  `#22222222-0000-4000-a000-000000000002`, and no component has that `uuid`
- **THEN** the entry `oscal-system-implementation-component-depends-on-link-index` gives one
  failure, at the location of the link

#### Scenario: STO-091.03 A uses-service link to a service that exists

- **WHEN** a `system-implementation` has a component of the `type` `service` with the `uuid`
  `22222222-0000-4000-a000-000000000002`, and another component has a `uses-service` link with
  the `href` `#22222222-0000-4000-a000-000000000002`
- **THEN** the `index-has-key` entry `oscal-index-system-implementation-component-uuid-service`
  gives no failure

#### Scenario: STO-091.04 A uses-service link to a service that does not exist

- **WHEN** a component has a `uses-service` link with the `href`
  `#22222222-0000-4000-a000-000000000002`, and no component of the `type` `service` has that
  `uuid`
- **THEN** the `index-has-key` entry `oscal-index-system-implementation-component-uuid-service`
  gives one failure, at the location of the link

#### Scenario: STO-091.05 A link without the fragment prefix

- **WHEN** a component has a `depends-on` link with the `href`
  `22222222-0000-4000-a000-000000000002`, and no component has that `uuid`
- **THEN** the link has no key, and the entry
  `oscal-system-implementation-component-depends-on-link-index` gives no failure

## MODIFIED Requirements

### Requirement: STO-008 The exclusion list names each defective constraint with its issue

The contract store SHALL list each defective constraint of [STO-007], except a constraint of
[STO-089], in the list `excluded` of `manifest/<release>/constraint-exclusions.json`, and no other
constraint. Each item SHALL identify one constraint by its `id`, or, for a constraint without an
`id`, by its module, declaring definition and kind. The contract store checks SHALL fail for an
item that does not. Each item SHALL hold the URL of the `usnistgov/OSCAL` issue that reports the
defect.

#### Scenario: STO-008.01 An item that identifies no constraint

- **WHEN** an item of the list `excluded` holds a constraint `id` that no vendored module holds
- **THEN** the contract store checks fail

#### Scenario: STO-008.02 Each item holds its issue

- **WHEN** a consumer reads an item of the list `excluded`
- **THEN** the item holds the URL of an issue of `usnistgov/OSCAL`
