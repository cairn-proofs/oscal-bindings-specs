## MODIFIED Requirements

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
