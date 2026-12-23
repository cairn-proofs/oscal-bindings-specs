# Spec Delta

## MODIFIED Requirements

### Requirement: STO-059 The manifest selects nodes with RFC 9535 queries

Each entry of the constraint manifest SHALL select nodes with queries in the syntax of RFC 9535 (JSONPath). A query SHALL
use only the syntax and the functions of RFC 9535. Each regular expression in a query, and the pattern of each `matches`
entry, SHALL be an I-Regexp of RFC 9485. The generation SHALL fail for a `matches` constraint whose pattern or datatype
gives no pattern that it can write as an I-Regexp.

#### Scenario: STO-059.01 A pattern that is not an I-Regexp fails the contract store checks

- **WHEN** the pattern of an entry is `\d+`, which is not an I-Regexp
- **THEN** the contract store checks fail

#### Scenario: STO-059.02 Each query of the committed manifest meets RFC 9535

- **WHEN** the contract store checks the committed manifest
- **THEN** each query compiles under RFC 9535, and each pattern is an I-Regexp

### Requirement: STO-060 Each entry of the constraint manifest holds three groups of queries

Each entry SHALL hold these queries of [CNS-007], in the syntax of [STO-059]: the document context queries, the
element context queries for each element type whose element can hold a context node, except as [STO-068] states, and
the target queries. The element context queries of a type of kind `single-or-many` SHALL be those of its item type. A
target query SHALL select only the context node or nodes in it. A key field of an `is-unique` entry SHALL select one
value or none.

#### Scenario: STO-060.01 An entry without target queries fails the manifest JSON Schema

- **WHEN** an entry of the manifest has no `target` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

#### Scenario: STO-060.02 A target in another document

- **WHEN** the Metapath target of a constraint is a union of a path in the same document and a `doc()` path into
  another document
- **THEN** the target queries select only the nodes of that union in the same document

#### Scenario: STO-060.03 The element context queries of a single-or-many type

- **WHEN** an entry has element context queries for the type `mapping` or for the type
  `mapping-collection-mappings`
- **THEN** its element context queries for the two types are the same

#### Scenario: STO-060.04 A target query that selects the array fails the contract store checks

- **WHEN** a target query of an entry is `$`, which selects the array that holds the context node
- **THEN** the contract store checks fail

#### Scenario: STO-060.05 A key field of an is-unique constraint that can select several values

- **WHEN** a key field of an `is-unique` constraint can select several values
- **THEN** the generation fails

### Requirement: STO-069 A partial index entry holds the queries of its remote part

An `index` entry SHALL have `partial` true when its constraint also selects nodes in another
document, and `partial` false otherwise. An `index` entry whose index is partial SHALL hold the
member `remote` of [CNS-027], and no other entry SHALL hold it. The generation SHALL write the link
queries from the argument of the `doc()` call of the target, and the target queries from the path
after that call. The manifest JSON Schema SHALL require the member for such an entry.

#### Scenario: STO-069.01 The system security plan entry holds the remote queries

- **WHEN** the contract store generates the manifest for OSCAL 1.2.3
- **THEN** the entry `oscal-ssp-by-component-uuid-index` holds `remote`, and no other entry holds it

#### Scenario: STO-069.02 A partial entry without the member fails the manifest JSON Schema

- **WHEN** an `index` entry of the manifest has `partial` true and no `remote` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

#### Scenario: STO-069.03 An index with a part in another document

- **WHEN** the constraint of an `index` entry is a union of nodes in the same document and nodes
  that `doc()` selects in another document
- **THEN** the entry has `partial` true
