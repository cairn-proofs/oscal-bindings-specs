## ADDED Requirements

### Requirement: CNS-027 An index entry that reads another document holds the queries of that part

An `index` entry whose index is partial SHALL hold a member `remote` in the manifest. The member
holds link queries and target queries. A binding runs the link queries on an array that holds only
the context node. They select the document links of [REF-015]. A binding runs the target queries
on an array that holds only the value of the root key of a resolved target. They select the remote
target nodes of the entry.

#### Scenario: CNS-027.01 The link queries of the system security plan entry

- **WHEN** a system security plan holds a leveraged authorization with a `link` that has the `rel`
  `system-security-plan`, and a binding runs the link queries of the entry
  `oscal-ssp-by-component-uuid-index` on the plan
- **THEN** the queries select that `link`, and no other node

#### Scenario: CNS-027.02 The target queries of the system security plan entry

- **WHEN** a binding runs the target queries of the entry `oscal-ssp-by-component-uuid-index` on the
  value of `system-security-plan` of a leveraged SSP, and the SSP holds a `by-component` in an
  implemented requirement and a `by-component` in a statement of that requirement
- **THEN** the queries select both `by-component` objects

### Requirement: CNS-028 Check the entries that read another document

The binding SHALL provide an operation that takes a document that conforms to the schema, a base
URI or none, a resolver, and a strict flag. For each entry of [CNS-027], it resolves each document
link that the link queries select, as [REF-016] states, and adds the keys of the remote target
nodes to the index of the entry. It returns the failures of the `index-has-key` entries of that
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

### Requirement: CNS-029 A remote node adds a key and gives no other result

The operation of [CNS-028] SHALL add the key of each remote target node to the index, and give no
other result for that node. It SHALL NOT read a document link of a resolved target.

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

## MODIFIED Requirements

### Requirement: CNS-014 An index holds the keys of each index entry with the same name

The index of a name holds the keys of the target nodes of each `index` entry with that name, over
the whole document. A target node is in the index once ([CNS-024]). A node without a key is not in
it. Its nodes with the same key SHALL be in the order of their locations ([CNS-026]).
The first gives no failure, and each other node gives one. An `index` entry SHALL state when its
constraint also selects nodes in another document. The index is then partial, and keys of that document can complete it.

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

### Requirement: CNS-015 An index-has-key entry fails for a key that is not in the index

For an `index-has-key` entry, a target node SHALL fail when its key is not in the index of [CNS-014]
with the name of the entry. When a key field selects several values, each value gives one key,
and each of these keys that is not in the index gives one failure. A target node without a key
gives no failure. An entry whose index is partial gives no failure, except in an operation that a
later requirement defines, after it adds the remote target nodes of each document link of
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
  system security plan holds, and the operation has added the remote target nodes of each document
  link to the index
- **THEN** the entry gives no failure
