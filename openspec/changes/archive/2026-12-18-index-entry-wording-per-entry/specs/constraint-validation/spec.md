## MODIFIED Requirements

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
