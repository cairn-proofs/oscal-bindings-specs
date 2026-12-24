# Spec Delta

## MODIFIED Requirements

### Requirement: STO-068 Each entry of the constraint manifest holds three groups of queries

Each entry SHALL hold the [CNS-007] queries, with element context queries for each element type
that can hold a context node. A later requirement states the exceptions for `allowed-values`
entries and for `index` and `index-has-key` entries. A single-or-many type SHALL have those of its
item type. A target query SHALL select only the context node or its descendants. An `is-unique`
key field SHALL select at most one value.

#### Scenario: STO-068.01 The property entry has no element context queries for the type property

- **WHEN** the entry on `property` lists only the name `marking`, and an entry declared on a control lists more names
  for the properties of the control
- **THEN** the entry on `property` has no element context queries for the type `property`

#### Scenario: STO-068.02 An entry without target queries fails the manifest JSON Schema

- **WHEN** an entry of the manifest has no `target` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

#### Scenario: STO-068.03 A target in another document

- **WHEN** the Metapath target of a constraint is a union of a path in the same document and a `doc()` path into
  another document
- **THEN** the target queries select only the nodes of that union in the same document

#### Scenario: STO-068.04 The element context queries of a single-or-many type

- **WHEN** an entry has element context queries for the type `mapping` or for the type
  `mapping-collection-mappings`
- **THEN** its element context queries for the two types are the same

#### Scenario: STO-068.05 A target query that selects the array fails the contract store checks

- **WHEN** a target query of an entry is `$`, which selects the array that holds the context node
- **THEN** the contract store checks fail

#### Scenario: STO-068.06 A key field of an is-unique constraint that can select several values

- **WHEN** a key field of an `is-unique` constraint can select several values
- **THEN** the generation fails

## ADDED Requirements

### Requirement: STO-127 An allowed-values or index entry has element context queries only for a type that holds what it reads

An `allowed-values`, `index` or `index-has-key` entry SHALL have the element context queries of
[STO-068] only for these types:

1. `allowed-values`: a type whose element holds the context node of each entry in the applicable
   set of [CNS-008] of each target node in it.
2. `index` or `index-has-key`: a type that can hold a context node of the entry and of each
   `index` entry with its name, if its index of [CNS-014] is not partial.

#### Scenario: STO-127.01 The entries of the component identifiers of a system implementation

- **WHEN** the `index` entry `oscal-system-implementation-component-uuid-index` is the only
  `index` entry of its name, it is not partial, and its context node is a `system-implementation`
- **THEN** that entry and the `index-has-key` entry
  `oscal-system-implementation-component-depends-on-link-index` have element context queries for
  the type `system-implementation`

#### Scenario: STO-127.02 A reference to a role that the element type cannot hold

- **WHEN** the `index` entry of the index `index-metadata-role-id` has its context node in
  `metadata`, and an element of the type `system-implementation` cannot hold a `metadata`
- **THEN** the `index-has-key` entry `oscal-index-metadata-role-id` has no element context
  queries for the type `system-implementation`

#### Scenario: STO-127.03 The entries of a partial index

- **WHEN** the index `by-component-uuid` is partial
- **THEN** its `index` entry and its `index-has-key` entry have no element context queries for
  any type
