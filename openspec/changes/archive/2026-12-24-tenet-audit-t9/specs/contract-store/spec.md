## MODIFIED Requirements

### Requirement: STO-001 The shared spec artifact uses Semantic Versioning for its own compatibility

The shared spec artifact SHALL carry a version that follows
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). The version MUST NOT have a pre-release label. The
artifact is the files of the release archive. The artifact is the public API of the version. Each change to the
artifact is a break, an addition or a fix, and Semantic Versioning 2.0.0 gives the version increment for each kind.

#### Scenario: STO-001.01 Renamed canonical type is a break

- **WHEN** a canonical type is renamed in the naming manifest
- **THEN** the change is a break

#### Scenario: STO-001.02 Corpus fixture fix is a fix

- **WHEN** a conformance fixture is fixed without changing any required behavior
- **THEN** the change is a fix

#### Scenario: STO-001.03 Stricter parse rule or changed error category is a break

- **WHEN** the contract makes a parse rule stricter, or changes the error category of a situation
- **THEN** the change is a break

#### Scenario: STO-001.04 Addition to the contract is an addition

- **WHEN** the spec artifact adds a corpus case, an optional capability, or newly specified behavior, and changes no
  existing contract
- **THEN** the change is an addition

#### Scenario: STO-001.05 Prose clarification is a fix

- **WHEN** the prose of a requirement becomes clearer, and no required behavior changes
- **THEN** the change is a fix

#### Scenario: STO-001.06 Pre-release label fails the version check

- **WHEN** `VERSION` holds `1.0.0-rc.1+oscal.1.2.3`
- **THEN** the contract store checks fail

### Requirement: STO-002 The OSCAL release is recorded as Semantic Versioning build metadata

The spec artifact version SHALL carry the OSCAL release it describes as Semantic Versioning build metadata. A new
OSCAL release SHALL always update this build metadata. The kind of the change, as [STO-001] defines it, depends on how
the new OSCAL release changes the contract. A backward-compatible OSCAL release is an addition. A new OSCAL major
version is a break.

#### Scenario: STO-002.01 OSCAL release appears as build metadata

- **WHEN** the spec artifact describes OSCAL release 1.2.3
- **THEN** the version carries `+oscal.1.2.3` as build metadata

#### Scenario: STO-002.02 Compatible OSCAL release is an addition

- **WHEN** the spec moves to a backward-compatible OSCAL release that adds optional fields
- **THEN** the change is an addition, and the build metadata updates to the new OSCAL release

#### Scenario: STO-002.03 New OSCAL major version is a break

- **WHEN** the spec moves to a new OSCAL major version with breaking changes
- **THEN** the change is a break, and the build metadata updates to the new OSCAL release

#### Scenario: STO-002.04 Build metadata does not change precedence

- **WHEN** two versions are `2.4.1+oscal.1.2.3` and `2.4.1+oscal.1.2.4`
- **THEN** the two versions have the same precedence

### Requirement: STO-032 Canonical type names derive from OSCAL name scopes, not from generator ordinals

The canonical name of each type SHALL derive from the place in the complete OSCAL schema that defines the type, and
from the name scope that OSCAL gives that place. It MUST NOT derive from the order in which a code generator walks the
schema.

#### Scenario: STO-032.02 Schema reorder does not change names

- **WHEN** a later OSCAL release reorders the top-level document definitions
- **THEN** every canonical type name stays the same, because names derive from the definition identity and not from
  position

### Requirement: STO-054 The contract store publishes a JSON Schema for the traceability record

The contract store SHALL publish `openspec/traceability.schema.json`, the JSON Schema of the traceability record of
[SRF-003]. The spec artifact SHALL hold it.

#### Scenario: STO-054.01 Entry with both kinds of identifier is invalid

- **WHEN** a record entry holds a contract requirement identifier and a binding-local requirement identifier
- **THEN** the record does not conform to the JSON Schema

#### Scenario: STO-054.02 Scenario identifier is invalid

- **WHEN** a record entry holds the scenario identifier `PRS-001.01`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: STO-054.03 Spec artifact holds the JSON Schema

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `openspec/traceability.schema.json`

### Requirement: STO-055 The spec artifact holds the binding templates

The spec artifact SHALL hold `templates/binding/`: the files that a binding installs to check its
record and its specs before each commit. They include:

1. The binding checker.
2. A POSIX shell pre-commit hook that runs the binding checker. When the staged files hold
   `openspec/spec-ids.yaml`, it also runs `openspec validate --all --strict`.
3. An install script.
4. An agent guide, `AGENTS.md`.

#### Scenario: STO-055.01 Spec artifact holds the templates

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `templates/binding/`

#### Scenario: STO-055.02 Stale binding checker fails the contract store checks

- **WHEN** a pull request changes the identifier checks of the contract store and does not
  regenerate the binding checker
- **THEN** the contract store checks fail

#### Scenario: STO-055.03 Binding checker needs no installed package

- **WHEN** a binding runs the binding checker with Node.js 22 or later and git, in a repository that
  has no `node_modules` directory
- **THEN** the checker runs and reports its result

#### Scenario: STO-055.04 Archive with another hash fails the hook

- **WHEN** the archive file differs from the hash that the hook pins
- **THEN** the hook fails before it runs the binding checker, and checks no staged file

#### Scenario: STO-055.05 Agent guide cites an unknown contract store identifier

- **WHEN** the agent guide cites a contract store identifier that is neither live nor retired in the
  contract store
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-055.06 Hook of a binding with no ledger needs no OpenSpec

- **WHEN** the staged files hold no `openspec/spec-ids.yaml`, `openspec` is not on the PATH, and the
  staged record passes the binding checker
- **THEN** the hook passes, and does not run `openspec validate`

#### Scenario: STO-055.07 Hook of a binding with a ledger runs OpenSpec

- **WHEN** the staged files hold `openspec/spec-ids.yaml`, and `openspec` is not on the PATH
- **THEN** the hook fails, and its message names `openspec`

### Requirement: STO-068 Each entry of the constraint manifest holds three groups of queries

Each entry SHALL hold the [CNS-007] queries, with element context queries for each element type
that can hold a context node. An `allowed-values` entry has them instead for a type when, and only
when, its element holds the context node of each entry in the applicable set of [CNS-008] of each
target node in it. A single-or-many type SHALL have those of its item type. A target query SHALL
select only the context node or its descendants. An `is-unique` key field SHALL select at most one
value.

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

### Requirement: STO-070 The contract store checks the Dafny files

The contract store checks SHALL run `dafny verify` on every Dafny file of `formal/dafny/`. They
SHALL fail when:

1. Dafny rejects a proof.
2. a Dafny file holds `assume`, `{:axiom}`, `{:verify false}` or an `{:extern` attribute.

#### Scenario: STO-070.01 A Dafny file with an assume statement

- **WHEN** a Dafny file of `formal/dafny/` holds the statement `assume false;`
- **THEN** the contract store checks fail and name that file

#### Scenario: STO-070.02 A proof that Dafny rejects

- **WHEN** Dafny reports a verification error in a file that `Api.dfy` includes
- **THEN** the contract store checks fail

## REMOVED Requirements

### Requirement: STO-060 Each entry of the constraint manifest holds three groups of queries

**Reason**: [STO-068] holds the rules of the queries of each entry of the constraint manifest.

**Migration**: [STO-068.02] to [STO-068.06] hold the scenarios [STO-060.01] to [STO-060.05].

## RENAMED Requirements

- FROM: `### Requirement: STO-068 An allowed-values entry has element context queries only where an element decides it`
- TO: `### Requirement: STO-068 Each entry of the constraint manifest holds three groups of queries`
- FROM: `### Requirement: STO-070 The contract store checks the Dafny files and the checker on the corpus`
- TO: `### Requirement: STO-070 The contract store checks the Dafny files`
