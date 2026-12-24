## MODIFIED Requirements

### Requirement: VER-001 Bindings are namespaced by OSCAL major version

A binding SHALL scope its namespace to the OSCAL major version, with no minor or patch component. For example, a `v1`
namespace covers the whole OSCAL 1.x line. A new OSCAL major version, such as OSCAL 2.0, is the trigger for a second
version namespace. A routine minor or patch refresh MUST NOT create a new namespace. OSCAL increments the MAJOR
version for an incompatible model change
([OSCAL versioning](https://github.com/usnistgov/OSCAL/blob/v1.2.3/versioning-and-branching.md)).

#### Scenario: VER-001.01 Minor refresh keeps the namespace

- **WHEN** the binding refreshes from OSCAL 1.2.3 to a later 1.x release
- **THEN** the namespace stays the same major-version namespace

#### Scenario: VER-001.02 New major version adds a namespace

- **WHEN** OSCAL releases a new major version with breaking changes
- **THEN** a second version namespace is introduced for it

### Requirement: VER-002 A binding has exactly one active OSCAL release

A binding SHALL have exactly one active OSCAL release at a time. The binding MUST record that exact
release, and a consumer MUST be able to read it from the binding.

#### Scenario: VER-002.01 Active release is explicit

- **WHEN** more than one OSCAL release is vendored
- **THEN** the active release is the one named by the explicit identifier, not the newest directory present

#### Scenario: VER-002.02 Recorded release is discoverable

- **WHEN** a consumer inspects a binding
- **THEN** the exact OSCAL release the binding was generated from is readable

### Requirement: VER-005 A binding pins the spec artifact by its content hash

A binding SHALL pin the archive of the spec artifact by a recorded content hash, and SHALL verify
the hash before use. A build then stays reproducible even if a tag moves. The pinned,
hash-verified artifact version is the contract that a consumer builds against.

#### Scenario: VER-005.01 Consumer pins by content hash

- **WHEN** a language binding fetches the spec artifact for a given tag
- **THEN** it verifies the recorded content hash before use

#### Scenario: VER-005.02 Moved tag does not change the pinned content

- **WHEN** a tag is moved to a different commit
- **THEN** a consumer that pinned the content hash still resolves the original artifact or fails the hash check

### Requirement: VER-007 Each binding keeps its own expected conformance failures

A binding that fails a corpus case SHALL record the expected failure in its own repository. A change to that record
MUST NOT need a change or a release of the contract store.

#### Scenario: VER-007.01 A binding fix needs no contract store change

- **WHEN** a binding fixes a defect that a corpus case exercises
- **THEN** the binding removes its own expected-failure entry, and the contract store does not change

## RENAMED Requirements

- FROM: `### Requirement: VER-002 A binding is generated from exactly one active OSCAL release`
- TO: `### Requirement: VER-002 A binding has exactly one active OSCAL release`

- FROM: `### Requirement: VER-005 Spec artifacts are distributed pinned and hash-verified`
- TO: `### Requirement: VER-005 A binding pins the spec artifact by its content hash`
