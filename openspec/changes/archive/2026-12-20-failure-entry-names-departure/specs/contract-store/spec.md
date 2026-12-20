# Spec Delta

## ADDED Requirements

### Requirement: STO-110 The requirement index names the open departures of each requirement

In the requirement index of [STO-053], the entry of each requirement that the `requirements` of a
ledger entry with the `status` `open` names SHALL hold `departures`. Its value is the `id` of each
such ledger entry, in `id` order. No other entry SHALL hold `departures`. The contract store
checks SHALL fail when the committed index differs from the generator output.

#### Scenario: STO-110.01 A requirement that one open entry names

- **WHEN** the ledger entry `D-901` has the status `open` and names `PRS-017`, and no other open
  entry names `PRS-017`
- **THEN** the index entry of `PRS-017` holds `departures` with the value `["D-901"]`

#### Scenario: STO-110.02 A requirement that two open entries name

- **WHEN** the ledger entries `D-901` and `D-902` have the status `open`, and each names `PRS-017`
- **THEN** the index entry of `PRS-017` holds `departures` with the value `["D-901", "D-902"]`

#### Scenario: STO-110.03 A requirement that only an ended entry names

- **WHEN** the only ledger entry that names `PRS-018` has the status `retired`
- **THEN** the index entry of `PRS-018` has no `departures` member

#### Scenario: STO-110.04 A ledger edit without a new index

- **WHEN** a person adds `PRS-019` to the `requirements` of an open ledger entry, and does not
  regenerate the index
- **THEN** the contract store checks fail

#### Scenario: STO-110.05 A ledger entry that a later change adds

- **WHEN** a person adds an open ledger entry `D-901` that names `PRS-016`, changes no other file,
  and regenerates the index
- **THEN** the index entry of `PRS-016` holds `departures` with the value `["D-901"]`, and the
  contract store checks pass for the index

### Requirement: STO-111 The manifest entry of a constraint that an open departure names holds it

Each entry of the constraint manifest of [STO-009] whose constraint a constraint item of a ledger
entry with the `status` `open` identifies SHALL hold `departure`. Its value is the `id` of that
ledger entry. No other entry SHALL hold `departure`. [STO-098] makes the value unique.

#### Scenario: STO-111.01 A corrected constraint

- **WHEN** the open ledger entry `D-901` has an item with the effect `corrected` for the constraint
  of a manifest entry
- **THEN** that manifest entry holds `departure` with the value `D-901`

#### Scenario: STO-111.02 An item with a kind and two constraints with one id

- **WHEN** an `index` constraint and an `index-has-key` constraint have the same `id`, and the open
  ledger entry `D-901` has an item with the effect `corrected` for that `id` and the `kind`
  `index-has-key`
- **THEN** the `index-has-key` entry holds `departure` with the value `D-901`, and the `index`
  entry has no `departure` member

#### Scenario: STO-111.03 An item without a kind and two constraints with one id

- **WHEN** two `matches` constraints of two modules have the same `id`, and the open ledger entry
  `D-901` has an item with the effect `corrected` for that `id` and no `kind`
- **THEN** each of the two manifest entries holds `departure` with the value `D-901`

#### Scenario: STO-111.04 A constraint that an ended entry names

- **WHEN** a ledger entry with the status `retired` has an item for the constraint of a manifest
  entry
- **THEN** that manifest entry has no `departure` member

#### Scenario: STO-111.05 A constraint that only the exclusion list names

- **WHEN** the list `cannot-fail` of `manifest/1.2.3/constraint-exclusions.json` names a
  constraint, and no ledger entry names it
- **THEN** the manifest entry of that constraint has no `departure` member

#### Scenario: STO-111.06 A constraint item that a later change adds

- **WHEN** a person adds an item with the effect `cannot-fail` for a constraint of the manifest to
  an open ledger entry `D-901`, changes no other file, and regenerates the manifest
- **THEN** the manifest entry of that constraint holds `departure` with the value `D-901`

#### Scenario: STO-111.07 Two corrected items for an id that two constraints share

- **WHEN** two open items with the effect `corrected` and no `kind` have the `id` of two
  constraints of two modules
- **THEN** the contract store checks fail with `[duplicate]`, and no manifest entry takes its
  `departure` from the order of the ledger

### Requirement: STO-112 Each corpus parse case states the departure of each failure

For each `parse` case, the corpus SHALL state the departure of each structured entry that carries
one: in `expected-constraints` for a constraint failure, and in `expected-departures` for a fault
of the schema. The contract store checks SHALL fail when a case states another departure than the
manifest, the requirement index and the vendored schema give, or states none where they give one.

#### Scenario: STO-112.01 A schema fault without its departure

- **WHEN** the index entry of `PRS-017` holds `departures`, and a parse case whose input has the
  `href` `a b` in an rlink has no `expected-departures`
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-112.02 A departure for a value that the vendored schema also rejects

- **WHEN** a parse case whose input has the `last-modified` `1997-02-29T00:00:00Z` states a
  departure for that fault
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-112.03 A constraint failure without its departure

- **WHEN** a manifest entry holds `departure`, and an object of `expected-constraints` for a
  failure of that entry has no `departure`
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-112.04 A ledger entry that a later change adds

- **WHEN** a person adds an open ledger entry that names `PRS-018`, regenerates the index, and does
  not add the departure to the parse cases of `PRS-018`
- **THEN** the contract store checks fail and name each such case

## MODIFIED Requirements

### Requirement: STO-090 The departure ledger names each corrected constraint with its issue

A constraint that the contract corrects is one whose manifest entry the contract store generates
by another rule than the constraint as written. The ledger SHALL name each such constraint, and no
other, in an item with the effect `corrected`. An item identifies each constraint with its `id`,
and its `kind` if any, or, with no `id`, as [STO-008] states. The checks SHALL fail for an item
that does not. The `upstream` of the entry SHALL be an issue of `usnistgov/OSCAL` or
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

### Requirement: STO-091 The manifest entry of a corrected constraint removes the fragment prefix

The manifest entry of each constraint of [STO-089] SHALL give the prefix `#` of [CNS-012] to each
key field without a pattern. The entry keeps each other member that the constraint as written
gives it. The reference evaluator of the contract store checks SHALL apply the same prefix to that
constraint.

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
