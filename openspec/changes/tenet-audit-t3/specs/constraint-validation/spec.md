# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: CNS-006 A binding evaluates the queries of the manifest as RFC 9535 defines`
- TO: `### Requirement: CNS-006 A query of the manifest selects the nodes that RFC 9535 defines`
- FROM: `### Requirement: CNS-007 A binding runs each query of an entry on its own input`
- TO: `### Requirement: CNS-007 Each query of an entry selects nodes from its own input`
- FROM: `### Requirement: CNS-023 The element queries of a single-or-many type are those of its item type`
- TO: `### Requirement: CNS-023 The context nodes of a list of items are those of each item`
- FROM: `### Requirement: CNS-027 An index entry that reads another document holds the queries of that part`
- TO: `### Requirement: CNS-027 The remote queries of a partial index select its document links and remote nodes`

## MODIFIED Requirements

### Requirement: CNS-006 A query of the manifest selects the nodes that RFC 9535 defines

The nodes that a query of the constraint manifest, `constraints.json` in `manifest/<release>/`,
selects SHALL be the nodes that RFC 9535 defines for the query. When several queries of one entry
select nodes for the same purpose, the selected nodes SHALL be the union of their nodes, each node
once.

#### Scenario: CNS-006.01 Two queries select the same node

- **WHEN** two queries of one entry select the same node for the same purpose
- **THEN** the result holds that node once

### Requirement: CNS-007 Each query of an entry selects nodes from its own input

An entry of the manifest holds document context queries, element context queries and target
queries. In a document, the context nodes of an entry SHALL be the nodes that its document context
queries select. In an element of a type, they SHALL be the nodes that its element context queries
of the type select from an array that holds only the element. The target nodes of a context node
SHALL be the nodes that the target queries select from an array that holds only the context node.

#### Scenario: CNS-007.02 Element context queries of a type

- **WHEN** an element of the type `hash` is the only input
- **THEN** the element context queries of the type `hash` select the context nodes of the
  `matches` entries for hash lengths from it

### Requirement: CNS-024 The location of a node says when two selections are the same node

The input is the document, or the array that holds only the element. The location of a node of the
input is its RFC 9535 Normalized Path in the input. A query that runs on an array that holds only
one node of the input selects nodes of the input. The location of a selected node is that of the
one node, followed by the part of its Normalized Path after `$[0]`. Two selections SHALL be the
same node when they have the same location.

#### Scenario: CNS-024.01 A node that two context nodes select

- **WHEN** the target queries of an entry select one part from two context nodes, a control and a
  control enhancement in it
- **THEN** the two selections are one node

### Requirement: CNS-023 The context nodes of a list of items are those of each item

The element of an element type of kind `single-or-many` is one item or a list of items. For a list,
the context nodes SHALL be the nodes that the element context queries of the type select from an
array that holds only one item, for each item of the list. The location of a failure in an item of
a list SHALL be the location of the item in the input, followed by the part of the location in that
array after `$[0]` ([CNS-024]).

#### Scenario: CNS-023.01 A list of items

- **WHEN** an element of the type `mapping-collection-mappings` is a list of two mappings
- **THEN** the context nodes are the nodes that the element context queries of the type
  `mapping-collection-mappings` select from each of the two mappings, on an array that holds only
  that mapping

#### Scenario: CNS-023.02 A failure in the second item of a list

- **WHEN** an element of the type `mapping-collection-mappings` is a list of two mappings, and the
  second mapping holds a property with the name `bogus`
- **THEN** the failure of the entry `oscal-metadata-prop-name-values` has the location
  `$[0][1]['props'][0]['name']`

### Requirement: CNS-010 A matches entry checks the full value against its pattern

Each target node of a `matches` entry SHALL hold a string that the pattern of the entry matches in
full, as RFC 9485 defines the match of an I-Regexp. Each other target node gives one failure.

#### Scenario: CNS-010.01 A hash value with the wrong length

- **WHEN** a hash has the algorithm `SHA-256` and a value of 63 hexadecimal digits
- **THEN** the entry `oscal-check-hash-length-SHA2-3-256` gives one failure for the value

### Requirement: CNS-013 An is-unique entry fails for target nodes with the same key

For an `is-unique` entry, the target nodes of one context node that have the same key SHALL be in
the order of their locations ([CNS-026]). The first of these nodes gives no failure, and each other
of these nodes gives one failure. A target node without a key gives no failure.

#### Scenario: CNS-013.01 Three nodes with the same key

- **WHEN** three target nodes of one context node have the same key
- **THEN** the entry gives two failures

### Requirement: CNS-014 An index holds the keys of each index entry with the same name

The index of a name holds the keys of the target nodes of each `index` entry with that name, over
the whole document. A target node is in the index once ([CNS-024]). A node without a key is not in
it. Its nodes with the same key SHALL be in the order of their locations ([CNS-026]). The first
gives no failure, and each other node gives one. The index of a name is partial when an `index`
entry with that name has `partial` true. Keys of another document can complete a partial index.

#### Scenario: CNS-014.01 Two parties with the same identifier

- **WHEN** two parties of a document have the same `uuid`
- **THEN** the index entry for party identifiers gives one failure

#### Scenario: CNS-014.02 An index with a part in another document

- **WHEN** the constraint of an `index` entry is a union of nodes in the same document and nodes
  that `doc()` selects in another document
- **THEN** the entry states it, and the index of its name is partial

#### Scenario: CNS-014.03 Two nodes in different members of an object

- **WHEN** two target nodes of an index have the same key, they are in the members `b` and `a` of an
  object, and the member `b` comes first in the document
- **THEN** the index gives one failure, at the node in the member `b`

#### Scenario: CNS-014.04 A node inside an earlier node

- **WHEN** a catalog holds two controls, and the first control holds a control with the same `id`
  as the second control
- **THEN** the index of the control identifiers gives one failure, at the second control

### Requirement: CNS-027 The remote queries of a partial index select its document links and remote nodes

An `index` entry whose index is partial holds link queries and target queries in its member
`remote`. The document links of a context node of the entry SHALL be the nodes that the link
queries select from an array that holds only the context node. They are document links of
[REF-015]. The remote target nodes of the entry in a resolved target SHALL be the nodes that the
target queries of `remote` select. Their input is an array that holds only the value of the root
key of the target.

#### Scenario: CNS-027.01 The link queries of the system security plan entry

- **WHEN** a system security plan holds a leveraged authorization with a `link` that has the `rel`
  `system-security-plan`
- **THEN** the document links of the plan for the entry `oscal-ssp-by-component-uuid-index` are
  that `link`, and no other node

#### Scenario: CNS-027.02 The target queries of the system security plan entry

- **WHEN** the value of `system-security-plan` of a resolved leveraged SSP holds a `by-component`
  in an implemented requirement and a `by-component` in a statement of that requirement
- **THEN** the remote target nodes of the entry `oscal-ssp-by-component-uuid-index` in that SSP
  are both `by-component` objects

### Requirement: CNS-016 An expect entry fails for a target node that its test does not select

A target node of an `expect` entry SHALL pass when the test query of the entry, in its member
`test`, selects one node or more from an array that holds only the target node. Each other target
node gives one failure.

#### Scenario: CNS-016.01 A deprecated flag

- **WHEN** a parameter has the flag `depends-on`
- **THEN** the entry `oscal-parameter-depends-on-deprecated` gives one failure for the parameter
