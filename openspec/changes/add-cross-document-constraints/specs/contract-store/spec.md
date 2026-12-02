## ADDED Requirements

### Requirement: STO-069 A partial index entry holds the queries of its remote part

An `index` entry whose index is partial SHALL hold the member `remote` of [CNS-027], and no other
entry SHALL hold it. The generation SHALL write the link queries from the argument of the `doc()`
call of the target, and the target queries from the path after that call. The manifest JSON Schema
SHALL require the member for such an entry.

#### Scenario: STO-069.01 The system security plan entry holds the remote queries

- **WHEN** the contract store generates the manifest for OSCAL 1.2.3
- **THEN** the entry `oscal-ssp-by-component-uuid-index` holds `remote`, and no other entry holds it

#### Scenario: STO-069.02 A partial entry without the member fails the manifest JSON Schema

- **WHEN** an `index` entry of the manifest has `partial` true and no `remote` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

## MODIFIED Requirements

### Requirement: STO-011 An entry is reportable unless it cannot fail

Each entry SHALL state whether it is reportable. It is reportable unless:

1. It is an `allowed-values` entry with `allow-other` true.
2. It is an `allowed-values` entry, and the JSON Schema allows only values that it lists.
3. It is an `index-has-key` entry whose index is partial, so that no check without a resolver fails it.
4. The list `cannot-fail` of the exclusion list names it as [STO-008] states, with the reason.

The generation SHALL fail for a reportable entry without an `id`.

#### Scenario: STO-011.01 An open entry is not reportable

- **WHEN** an `allowed-values` entry has `allow-other` true
- **THEN** the entry is not reportable

#### Scenario: STO-011.02 A test that the schema makes always true

- **WHEN** the schema allows no node for which the test of an `expect` entry is false, and the
  list `cannot-fail` names the entry with that reason
- **THEN** the entry is not reportable
