# Spec Delta

## MODIFIED Requirements

### Requirement: STO-072 The spec artifact holds the verified constraint evaluator for each language

The spec artifact SHALL hold `evaluator/<language>/` for each of `javascript`, `python` and `go`. A
directory SHALL hold the translation of the Dafny checker into that language, with the runtime that
it needs and no other dependency. The checker gives the failures of the entries that
`docs/evaluator.md` lists, as [CNS-017] states. A JavaScript or Python copy SHALL work,
with no edit, at the path that `docs/evaluator.md` gives. `evaluator/go/` SHALL be a Go module that
names no binding.

#### Scenario: STO-072.01 Spec artifact holds one directory for each language

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `evaluator/javascript/`, `evaluator/python/` and `evaluator/go/`

#### Scenario: STO-072.02 A JavaScript copy at another path works

- **WHEN** a test copies `evaluator/javascript/` to another path, in a project with no other package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-072.03 A Python copy at another path works

- **WHEN** a test copies `evaluator/python/` to another path, in an environment with no other
  package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-072.04 A Go copy in a module builds

- **WHEN** a test copies `evaluator/go/` to a directory, and creates a module that requires the
  module path of `evaluator/go/go.mod` and replaces it with that directory
- **THEN** `go build` and `go vet` of the module succeed

#### Scenario: STO-072.05 The Go module names no binding

- **WHEN** the contract store generates `evaluator/go/`
- **THEN** `evaluator/go/go.mod` gives the module path
  `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go`, and each import of a package of the
  directory starts with that module path

### Requirement: STO-076 The binding checker checks the copy of the evaluator of a binding

The binding checker SHALL check the member `evaluator` of the traceability record, as [SRF-020]
states, when the member has a `path`. It SHALL fail when:

1. The directory that `path` names is outside the repository of the binding, or does not exist.
2. A file under the directory, at any depth, differs from the file of `evaluator/<language>/` in the
   pinned spec artifact.
3. The pinned directory has a file that the directory lacks.
4. The directory has a file that the pinned directory lacks.

#### Scenario: STO-076.01 An identical copy passes

- **WHEN** a record names `evaluator/python/` copied with no edit
- **THEN** the binding checker reports no failure for the member

#### Scenario: STO-076.02 An edited file fails

- **WHEN** a binding changes one file of its copy, in a subdirectory
- **THEN** the binding checker fails and names the file

#### Scenario: STO-076.03 An extra file fails

- **WHEN** the copy holds a file that the pinned directory does not hold
- **THEN** the binding checker fails and names the file

#### Scenario: STO-076.04 A record without the member

- **WHEN** a record has no `evaluator` member
- **THEN** the binding checker checks no copy

#### Scenario: STO-076.05 A path outside the repository fails

- **WHEN** `path` is `../evaluator`
- **THEN** the binding checker fails and names the path

## ADDED Requirements

### Requirement: STO-113 Each edit of the translation changes packaging or the document names it

Each edit that [STO-073] makes to a translation SHALL have an identifier and a kind. A `packaging` edit SHALL change only import paths, the entry point, the bundled runtime, the
module and package files, or formatting. Each other edit is a `code` edit. `docs/evaluator.md`
SHALL name each `code` edit by identifier, under "What the proof does not cover". The checks MUST
fail when the names and the `code` edits differ, or when a generation records other edits than the
list gives.

#### Scenario: STO-113.01 A code edit that the document does not name

- **WHEN** the generation has a `code` edit whose identifier the section of `docs/evaluator.md`
  does not name
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-113.02 The document names an identifier that is not a code edit

- **WHEN** the section of `docs/evaluator.md` names the identifier of a `packaging` edit, or an
  identifier that no edit has
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-113.03 An edit with an unknown identifier

- **WHEN** the generation applies an edit whose identifier is not in the list of edits
- **THEN** the generation fails and names the identifier

#### Scenario: STO-113.04 A listed edit that the generation did not apply

- **WHEN** the list of edits holds an identifier for a language, and the generation of that
  language does not record that identifier
- **THEN** the generation fails and names the identifier

### Requirement: STO-114 The contract store publishes the Go evaluator as a module of each release

For each release whose archive holds `evaluator/go/go.mod`, the contract store SHALL push the tag
`evaluator/go/v<MAJOR.MINOR.PATCH>` of the release version on the commit of the release tag. The
checks of that release SHALL fail when:

1. That tag does not exist, or names another commit.
2. The files of the module at that version, as Go downloads and verifies it, differ from
   `evaluator/go/` of the archive. A `LICENSE` equal to the `LICENSE` of the archive is not a
   difference.

#### Scenario: STO-114.01 A module equal to the archive passes

- **WHEN** the module at the tag of release `0.14.0+oscal.1.2.3` holds the files of
  `evaluator/go/` of its archive
- **THEN** the checks report no failure for the module

#### Scenario: STO-114.02 A file that differs fails

- **WHEN** one file of the module differs from the same file of `evaluator/go/` of the archive
- **THEN** the checks fail and name the file

#### Scenario: STO-114.03 A missing tag fails

- **WHEN** the archive of release `0.14.0+oscal.1.2.3` holds `evaluator/go/go.mod`, and the tag
  `evaluator/go/v0.14.0` does not exist
- **THEN** the checks fail and name the tag

#### Scenario: STO-114.04 A tag on another commit fails

- **WHEN** the tag `evaluator/go/v0.14.0` names a commit other than the commit of the tag
  `v0.14.0+oscal.1.2.3`
- **THEN** the checks fail and name the tag

#### Scenario: STO-114.05 The LICENSE that Go adds passes

- **WHEN** `evaluator/go/` of the archive holds no `LICENSE`, and the module holds a `LICENSE` equal
  to the `LICENSE` of the archive
- **THEN** the checks report no failure for that file

#### Scenario: STO-114.06 A release without the module

- **WHEN** the archive of a release holds no `evaluator/go/go.mod`
- **THEN** the checks do not look for a module of that release

### Requirement: STO-115 The binding checker checks the Go module that a binding records

For a Go member of `evaluator`, the binding checker SHALL check the record, the `go.mod` and
`go.sum` of the binding, as [SRF-023] states. It SHALL fail when:

1. `version` is not `v` plus the `MAJOR.MINOR.PATCH` of the pinned `VERSION`.
2. The `go.mod` does not exist, does not require the module path of `evaluator/go/go.mod` at that
   version, or replaces it.
3. The `go.sum` does not exist, or lacks `<path> <version> h1:<hash>` or
   `<path> <version>/go.mod h1:<hash>`.

#### Scenario: STO-115.01 A Go record at the pinned version passes

- **WHEN** `VERSION` of the pinned spec artifact is `0.14.0+oscal.1.2.3`, the record has
  `evaluator` with `language` `go` and `version` `v0.14.0`, and the `go.mod` requires the module
  at `v0.14.0`
- **THEN** the binding checker reports no failure for the member

#### Scenario: STO-115.02 A version of another release fails

- **WHEN** `version` is `v0.13.0`, and `VERSION` of the pinned spec artifact is
  `0.14.0+oscal.1.2.3`
- **THEN** the binding checker fails and names the version

#### Scenario: STO-115.03 A go.mod without the requirement fails

- **WHEN** the `go.mod` requires the module at another version, or does not require it
- **THEN** the binding checker fails and names `go.mod`

#### Scenario: STO-115.04 A replace directive fails

- **WHEN** the `go.mod` replaces the module path with a directory
- **THEN** the binding checker fails and names `go.mod`

#### Scenario: STO-115.05 A go.sum without the hashes fails

- **WHEN** the `go.sum` lacks the line of the module at the pinned version with `h1:`, or the line
  of its `go.mod` with `h1:`
- **THEN** the binding checker fails and names `go.sum`
