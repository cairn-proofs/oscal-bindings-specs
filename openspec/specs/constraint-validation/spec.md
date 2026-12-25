# constraint-validation Specification

## Purpose

Defines the constraints of the OSCAL metaschema that decide whether a document or an element is
valid. Covers the rule for each kind of entry of the constraint manifest, and the location of a
failure.

## Requirements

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

### Requirement: CNS-026 Locations are in a fixed order

Two locations of [CNS-024] SHALL compare segment by segment, from the start. The first pair of
segments that differ decides the order:

1. Two index segments compare as numbers.
2. Two name segments compare as the member names that they give, by Unicode code point.
3. A location that is a prefix of the other location comes first.

#### Scenario: CNS-026.01 Two index segments

- **WHEN** two locations differ at an index segment, with the values 2 and 10
- **THEN** the location with the index 2 comes first

#### Scenario: CNS-026.02 Two names

- **WHEN** two locations differ at a name segment, with the names `a` and `B`
- **THEN** the location with the name `B` comes first, because U+0042 is less than U+0061

#### Scenario: CNS-026.03 Two names outside the Basic Multilingual Plane

- **WHEN** two locations differ at a name segment, with the names U+FF5E and U+1F600
- **THEN** the location with the name U+FF5E comes first

#### Scenario: CNS-026.04 A location that is a prefix

- **WHEN** one location is `$['a']` and the other location is `$['a']['b']`
- **THEN** the location `$['a']` comes first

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

### Requirement: CNS-008 An allowed-values entry checks the value against its applicable set

For an `allowed-values` entry, the value of a target node is the string at the node. The
applicable set of a node is each `allowed-values` entry whose target queries select the node from
a context node of the entry. [CNS-024] states when two selections are the same node. The node
SHALL fail when an entry of its applicable set has `allow-other` false and no entry of the set
lists the value. The node then gives one failure for each entry of the set that has `allow-other`
false.

#### Scenario: CNS-008.01 A value that another entry of the set lists

- **WHEN** a closed entry does not list the value `objective`, and an open entry that selects the
  same node lists it
- **THEN** the node gives no failure

#### Scenario: CNS-008.02 A value that no entry of the set lists

- **WHEN** a property of the OSCAL namespace on a control has a name that no entry of its
  applicable set lists, and two entries of the set are closed
- **THEN** the node gives two failures

### Requirement: CNS-025 An allowed-values entry compares values character for character

An implementation SHALL compare the value of a target node of [CNS-008] with a listed value
character for character. An entry lists the value only when one of its listed values is equal to
the value in this comparison.

#### Scenario: CNS-025.01 A value that differs from a listed value only in case

- **WHEN** the only entry of the applicable set of a node is closed and lists `TEST`, and the value
  of the node is `test`
- **THEN** the node gives one failure

### Requirement: CNS-010 A matches entry checks the full value against its pattern

Each target node of a `matches` entry SHALL hold a string that the pattern of the entry matches in
full, as RFC 9485 defines the match of an I-Regexp. Each other target node gives one failure.

Source: NIST metaschema, `matches` constraints. NIST sets no rule for a pattern that matches a part of the value.

#### Scenario: CNS-010.01 A hash value with the wrong length

- **WHEN** a hash has the algorithm `SHA-256` and a value of 63 hexadecimal digits
- **THEN** the entry `oscal-check-hash-length-SHA2-3-256` gives one failure for the value

### Requirement: CNS-011 A has-cardinality entry counts the target nodes of each context node

For a `has-cardinality` entry, the count of a context node is the number of its target nodes. A
context node with no target node has the count 0. A context node SHALL fail when its count is
below the minimum or above the maximum of the entry. An entry can omit either bound.

#### Scenario: CNS-011.01 No target node

- **WHEN** an entry has the minimum 1, and a context node has no target node
- **THEN** the context node gives one failure

### Requirement: CNS-012 A key is the list of the values of the key fields

For an `is-unique`, `index` or `index-has-key` entry, the key of a target node SHALL be the list
of the values of the key fields of the entry. A key field is a query that runs on an array that
holds only the target node. It gives null when it selects no value. When a key field has a
prefix, its value is the rest of the string after the prefix, or null when the string does not
start with the prefix. A key whose values are all null is no key. Keys compare value by value,
character for character.

#### Scenario: CNS-012.01 A key field that selects nothing

- **WHEN** an index entry has the one key field `@id`, and a part has no `id`
- **THEN** the part has no key

#### Scenario: CNS-012.02 A key field with a prefix

- **WHEN** a key field has the prefix `#`, and the value is `#a1b2`
- **THEN** the value of the key field is `a1b2`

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

### Requirement: CNS-015 An index-has-key entry fails for a key that is not in the index

For an `index-has-key` entry, a target node SHALL fail when its key is not in the index of [CNS-014]
with the name of the entry. When a key field selects several values, each value gives one key,
and each of these keys that is not in the index gives one failure. A target node without a key
gives no failure. An entry whose index is partial gives no failure, except in an operation that a
later requirement defines, after it adds the keys of the remote target nodes of each entry of
[CNS-027].

#### Scenario: CNS-015.01 A reference to a party that does not exist

- **WHEN** a responsible party holds two party identifiers, and the document defines a party for
  only one of them
- **THEN** the entry gives one failure

#### Scenario: CNS-015.02 A reference into a leveraged system

- **WHEN** a `provided-by` link of a component names a by-component that only the leveraged
  system security plan holds
- **THEN** the entry gives no failure, because its index is partial

#### Scenario: CNS-015.03 A reference into a leveraged system with the remote keys

- **WHEN** a `provided-by` link of a component names a by-component that only the leveraged
  system security plan holds, and the operation has added the keys of the remote target nodes of
  each entry
- **THEN** the entry gives no failure

### Requirement: CNS-028 Check the entries that read another document

The binding SHALL provide an operation that takes a document that conforms to the schema, a base
URI or none, a resolver, and a strict flag. For each entry of [CNS-027], it resolves each document
link that the link queries select, as [REF-016] states, and adds the keys of the remote target
nodes to the index of its name. It returns the failures of the `index-has-key` entries of that
index, as [CNS-015] states.

#### Scenario: CNS-028.01 A reference that the leveraged SSP satisfies

- **WHEN** a system security plan has a `provided-by` link with the `href` `#` and a `uuid`, only
  the leveraged SSP holds a `by-component` with that `uuid`, and the resolver gives that SSP
- **THEN** the operation returns no failure

#### Scenario: CNS-028.02 A reference that no document satisfies

- **WHEN** a system security plan has a `provided-by` link with the `href` `#` and a `uuid`, and
  neither the plan nor the leveraged SSP holds a `by-component` with that `uuid`
- **THEN** the operation returns one failure with the `id` `oscal-by-component-uuid-index`, at the
  location of that `link`

#### Scenario: CNS-028.03 A document with no document link

- **WHEN** a system security plan has no leveraged authorization, and a `provided-by` link names a
  `uuid` that no `by-component` of the plan holds
- **THEN** the operation returns one failure for that `link`, and it does not call the resolver

#### Scenario: CNS-028.04 A document link that two entries with different index names select

- **WHEN** two entries A and B of [CNS-027] have different `index-name` values, B follows A in the
  manifest, the link queries of both entries select the same document link, and the resolver gives
  a document for that link
- **AND** in that document, the target queries of B select a node with a key K that the target
  queries of A do not select, and no local target node has K
- **AND** one node `n` is a target node of an `index-has-key` entry of the index of A and of an
  `index-has-key` entry of the index of B, and the key fields of `n` give K
- **THEN** the operation returns one failure at `n` from the `index-has-key` entry of the index of
  A, and no failure from the `index-has-key` entry of the index of B

### Requirement: CNS-029 A remote node adds a key and gives no other result

The operation of [CNS-028] SHALL add the key of each remote target node to the index of the name
of the entry that selects the node, and give no other result for that node. It SHALL NOT read a
document link of a resolved target.

#### Scenario: CNS-029.01 A local node with the key of a remote node

- **WHEN** a `by-component` of the plan and a `by-component` of the leveraged SSP have the same
  `uuid`, and a `provided-by` link of the plan names that `uuid`
- **THEN** the operation returns no failure

#### Scenario: CNS-029.02 A leveraged SSP with a leveraged SSP

- **WHEN** the leveraged SSP has a leveraged authorization with a `link` that has the `rel`
  `system-security-plan`
- **THEN** the operation does not give the `href` of that `link` to the resolver

### Requirement: CNS-030 An unresolved document link gives no failure, or an error in strict mode

A base URI that [REF-002] rejects SHALL report the reference-error category of [ERR-001]. When a
document link does not resolve, the operation of [CNS-028] gives no failure of the
`index-has-key` entries of that index. With the strict flag set, the operation SHALL report
instead the error of the first such link, in the order of [CNS-026].

#### Scenario: CNS-030.01 A target that the resolver does not find

- **WHEN** the resolver reports the not-found category for the leveraged SSP, the strict flag is
  not set, and a `provided-by` link names a `uuid` that the plan does not hold
- **THEN** the operation returns no failure

#### Scenario: CNS-030.02 A target that the resolver does not find, in strict mode

- **WHEN** the resolver reports the not-found category for the leveraged SSP, and the strict flag
  is set
- **THEN** the operation reports the not-found category

#### Scenario: CNS-030.03 A target of another document type

- **WHEN** the resolver gives a catalog for the leveraged SSP, and the strict flag is set
- **THEN** the operation reports the document-type mismatch category

#### Scenario: CNS-030.04 A relative base URI

- **WHEN** the base URI is `p/ssp.json` and the strict flag is not set
- **THEN** the operation reports the reference-error category, and it does not call the resolver

#### Scenario: CNS-030.05 One document link resolves and one does not

- **WHEN** a plan has two document links, the resolver gives a leveraged SSP for the first link
  and reports the not-found category for the second, the strict flag is not set, and a
  `provided-by` link names a `uuid` that no resolved document holds
- **THEN** the operation returns no failure

#### Scenario: CNS-030.06 Two document links that do not resolve, in strict mode

- **WHEN** a plan has two document links, the resolver reports the not-found category for the first
  link and the read-error category for the second, and the strict flag is set
- **THEN** the operation reports the not-found category

### Requirement: CNS-016 An expect entry fails for a target node that its test does not select

A target node of an `expect` entry SHALL pass when the test query of the entry, in its member
`test`, selects one node or more from an array that holds only the target node. Each other target
node gives one failure.

#### Scenario: CNS-016.01 A deprecated flag

- **WHEN** a parameter has the flag `depends-on`
- **THEN** the entry `oscal-parameter-depends-on-deprecated` gives one failure for the parameter

### Requirement: CNS-017 A document meets the manifest when no entry fails for it

For a document, the entries give a result only if it conforms to the schema. Such a document meets
the constraint manifest when no entry fails for it, with the document context queries of [CNS-007].
The requirement of each kind states when an entry fails. Each failure SHALL have the `id` of its
entry and the [CNS-024] location of its target node, or of its context node for
`has-cardinality`. An entry SHALL give at most one failure for one location, or for one location
and one key of [CNS-012].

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

An element of an element type meets the constraint manifest when no entry gives a failure for it,
with the element context queries of that type. An entry that has no element context queries for
that type gives no failure for the element. For an element, the index of [CNS-014] holds the keys
of the target nodes in the element. Each failure SHALL have a location and an identifier, as
[CNS-017] states for a document.

#### Scenario: CNS-018.01 A reference in an element

- **WHEN** an element of the type `responsible-party` holds a reference to a party, and the
  element holds no party
- **THEN** the element meets the constraint manifest, if no other entry fails for it

#### Scenario: CNS-018.02 A hash element with the wrong length

- **WHEN** an element of the type `hash` has the algorithm `SHA-256` and a value of 63
  hexadecimal digits
- **THEN** the element does not meet the constraint manifest

#### Scenario: CNS-018.03 A property name that a parent entry allows

- **WHEN** a standalone property has the name `sort-id`, the entry on `property` lists only the name
  `marking`, and that entry has no element context queries for the type `property`
- **THEN** the element meets the constraint manifest, if no other entry fails for it

#### Scenario: CNS-018.04 Two components with the same identifier in a system implementation

- **WHEN** an element of the type `system-implementation` holds two components with the same
  `uuid`
- **THEN** the entry `oscal-system-implementation-component-uuid-index` gives one failure, at the
  second component

#### Scenario: CNS-018.05 A depends-on link to no component in a system implementation

- **WHEN** an element of the type `system-implementation` holds a component with a `link` that has
  the `rel` `depends-on` and the `href` `#` and a `uuid`, and no component of the element has that
  `uuid`
- **THEN** the entry `oscal-system-implementation-component-depends-on-link-index` gives one
  failure, at the `link`
