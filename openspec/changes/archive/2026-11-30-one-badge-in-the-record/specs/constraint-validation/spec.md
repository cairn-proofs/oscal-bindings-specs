# Spec Delta

## MODIFIED Requirements

### Requirement: CNS-006 A binding evaluates the queries of the manifest as RFC 9535 defines

A binding SHALL evaluate each query of the constraint manifest, `constraints.json` in `manifest/<release>/`, as RFC 9535
defines. When several queries of one entry select nodes for the same purpose, the result is the union of their nodes,
each node once.

#### Scenario: CNS-006.01 Two queries select the same node

- **WHEN** two queries of one entry select the same node for the same purpose
- **THEN** the result holds that node once

### Requirement: CNS-007 A binding runs each query of an entry on its own input

Each entry of the constraint manifest holds document context queries, element context queries for element types, and
target queries. A binding SHALL run them as follows. It runs the document context queries on the document, and they
select the context nodes. It runs the element context queries of a type on an array that holds only an element of that
type. It runs the target queries on an array that holds only one context node, and they select the target nodes of
that context node.

#### Scenario: CNS-007.02 Element context queries of a type

- **WHEN** an element of the type `hash` is the only input
- **THEN** the element context queries of the type `hash` select the context nodes of the
  `matches` entries for hash lengths from it

### Requirement: CNS-017 A document meets the manifest when no entry fails for it

A document meets the constraint manifest when no entry gives a failure for it, with the document
context queries of [CNS-007]. The requirement for the kind of an entry states when the entry
gives a failure. Each failure SHALL have a location and the `id` of its entry. The location is the
location of [CNS-024] of the target node, or of the context node for a `has-cardinality` entry.
An entry SHALL give at most one failure for one location, or for one location and one key of
[CNS-012].

#### Scenario: CNS-017.01 A document with one failure

- **WHEN** a document conforms to the schema, and one entry gives one failure for it
- **THEN** the document does not meet the constraint manifest

#### Scenario: CNS-017.02 A document with no failure

- **WHEN** a document conforms to the schema, and no entry gives a failure for it
- **THEN** the document meets the constraint manifest

#### Scenario: CNS-017.03 A target node of two context nodes

- **WHEN** a control holds a control enhancement, the enhancement holds a part with a name that
  `oscal-control-statement-part-name` does not allow, and the target queries of the entry select
  the part from both controls
- **THEN** the entry gives one failure for the part

### Requirement: CNS-018 An element meets the manifest when no entry that it can decide fails

An element of an element type meets the constraint manifest when no entry other than an `index`
or `index-has-key` entry gives a failure for it, with the element context queries of that type.
An entry that has no element context queries for that type gives no failure for the element.
Each failure SHALL have a location and an identifier, as [CNS-017] states for a document.

#### Scenario: CNS-018.01 A reference in an element

- **WHEN** an element holds a reference to a party, and the element holds no party
- **THEN** the element meets the constraint manifest, if no other entry fails for it

#### Scenario: CNS-018.02 A hash element with the wrong length

- **WHEN** an element of the type `hash` has the algorithm `SHA-256` and a value of 63
  hexadecimal digits
- **THEN** the element does not meet the constraint manifest

#### Scenario: CNS-018.03 A property name that a parent entry allows

- **WHEN** a standalone property has the name `sort-id`, the entry on `property` lists only the name
  `marking`, and that entry has no element context queries for the type `property`
- **THEN** the element meets the constraint manifest, if no other entry fails for it

## REMOVED Requirements

### Requirement: CNS-009 An element decides an allowed-values entry only with its applicable set

**Reason**: The rule states which element context queries the contract store writes into the manifest, so the contract
store implements it. [STO-068] replaces this requirement. [CNS-018] keeps the result that a binding observes.

**Migration**: A binding cites [CNS-018] where it cited this requirement.
