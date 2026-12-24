## ADDED Requirements

### Requirement: STO-125 Each release of the spec artifact is a tagged archive

The contract store SHALL distribute each release of the spec artifact as a tagged archive. The tag
is `v` followed by the artifact version, for example `v0.14.0+oscal.1.2.3`.

#### Scenario: STO-125.01 The release tag names the version

- **WHEN** the contract store releases the artifact version `0.14.0+oscal.1.2.3`
- **THEN** the tag of the release is `v0.14.0+oscal.1.2.3`, and the release holds the archive of
  that version

#### Scenario: STO-125.02 A tag that differs from the version makes no release

- **WHEN** the tag `v0.15.0+oscal.1.2.3` names a commit whose `VERSION` holds `0.14.0+oscal.1.2.3`
- **THEN** the contract store makes no release for that tag

## MODIFIED Requirements

### Requirement: STO-003 Dependencies run from bindings to the contract store, never back

The contract store SHALL NOT hold content whose correctness depends on the state of a binding. It
includes:

1. The known defects, expected failures, or conformance results of a binding.
2. The versions that a binding supports.
3. A link to an individual issue or pull request in a binding repository.

The corpus states one expected result for every binding. The contract store MAY link the repository
and issue tracker of each known implementation. An OpenSpec change MAY name a binding issue.

#### Scenario: STO-003.01 A corpus case carries no binding-specific data

- **WHEN** `npm run corpus:check` reads a case that has a `known-defects` field, or a corpus that has a `defect-twins`
  field
- **THEN** the check fails

#### Scenario: STO-003.02 Contract contract store content links no individual binding issue

- **WHEN** a tracked file outside `openspec/changes/` contains a link to an individual issue or pull request in a
  binding repository
- **THEN** the contract store checks fail

#### Scenario: STO-003.03 A listed implementation links only its repository and tracker

- **WHEN** the contract store lists a known implementation with a link to its repository and a link to its issue tracker
- **THEN** the contract store checks pass

### Requirement: STO-004 The version is the latest release or one step above it

The contract store checks SHALL compare the version in `VERSION` with the latest release. The latest release is the
release tag of [STO-125] on the main branch with the highest precedence, for all OSCAL releases. The checks MUST fail
unless the version is one of these:

1. The version of the latest release, with the same build metadata.
2. The next patch, minor or major version after the latest release.

The checks MUST fail when they cannot find the latest release.

#### Scenario: STO-004.01 One step above the latest release passes

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.8.1+oscal.1.2.3`, `0.9.0+oscal.1.2.3`
  or `1.0.0+oscal.1.2.3`
- **THEN** the version meets this requirement

#### Scenario: STO-004.02 The latest release passes

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.8.0+oscal.1.2.3`
- **THEN** the version meets this requirement

#### Scenario: STO-004.03 Two steps above the latest release fail

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.10.0+oscal.1.2.3` or
  `0.9.1+oscal.1.2.3`
- **THEN** the contract store checks fail and name the latest release

#### Scenario: STO-004.04 A version below the latest release fails

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.7.0+oscal.1.2.3`
- **THEN** the contract store checks fail and name the latest release

#### Scenario: STO-004.05 The latest version with other build metadata fails

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.8.0+oscal.1.2.4`
- **THEN** the contract store checks fail and name the latest release

#### Scenario: STO-004.06 A release for another OSCAL release is the latest release

- **WHEN** the only release tag on the main branch is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.9.0+oscal.1.2.4`
- **THEN** the version meets this requirement

#### Scenario: STO-004.07 No release on the main branch fails the check

- **WHEN** the clone has release tags, and no release tag is on the main branch
- **THEN** the contract store checks fail

### Requirement: STO-057 The binding checker checks the traceability record

The binding checker SHALL check the traceability record of a binding against the spec artifact that the binding pins.
It SHALL fail when:

1. The record does not conform to the JSON Schema of [STO-054].
2. A contract requirement identifier is not in the index of [SRF-016].
3. A binding-local requirement identifier names no requirement in the main specs of the binding, or starts with a
   prefix of the contract store, as [SRF-010] states.
4. An operation name occurs in more than one entry.

#### Scenario: STO-057.01 Record that does not conform fails

- **WHEN** a record entry holds a contract requirement identifier and a binding-local requirement identifier
- **THEN** the binding checker fails

#### Scenario: STO-057.02 Retired contract identifier fails

- **WHEN** a record entry holds the retired identifier [MDL-004]
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-057.03 Unknown binding-local identifier fails

- **WHEN** a record entry holds the binding-local identifier `PYB-009`, and the main specs of the binding have no
  requirement `PYB-009`
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-057.04 Operation name in two entries fails

- **WHEN** two record entries have the same operation name
- **THEN** the binding checker fails and names the operation

#### Scenario: STO-057.05 Valid record passes

- **WHEN** one record entry holds [PRS-001], and one entry holds the binding-local identifier `PYB-001` of a
  requirement in the main specs of the binding
- **THEN** the binding checker reports no failure for the record
