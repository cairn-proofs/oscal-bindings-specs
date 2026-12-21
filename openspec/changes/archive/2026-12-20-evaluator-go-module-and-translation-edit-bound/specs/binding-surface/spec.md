# Spec Delta

## MODIFIED Requirements

### Requirement: SRF-020 A binding that runs the shipped evaluator keeps its files unchanged and records them

A binding MAY check a document with the evaluator in `evaluator/<language>/` of the spec artifact
that it pins. The evaluator checks the entries that `docs/evaluator.md` lists. A JavaScript or
Python binding that does so SHALL hold the files of that directory with no change. It SHALL give the
`language` and the `path` of its copy in the member `evaluator` of its traceability record. The
`path` is relative to the root of the repository of the binding. A Go binding uses a module, not a
copy.

#### Scenario: SRF-020.01 Record names the copy

- **WHEN** a binding copies `evaluator/python/` to `src/oscal/evaluator/` and its record has
  `evaluator` with `language` `python` and `path` `src/oscal/evaluator`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-020.02 Member without a path is invalid

- **WHEN** the member `evaluator` of a record has `language` `python` and no `path`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-020.03 A copy that differs from the pinned directory

- **WHEN** a file of the copy differs from the same file of `evaluator/<language>/` in the pinned
  spec artifact
- **THEN** the record is invalid

## ADDED Requirements

### Requirement: SRF-023 A Go binding requires the evaluator module at the pinned version

A Go binding that runs the evaluator of [SRF-020] SHALL require the module
`github.com/cairn-proofs/oscal-bindings-specs/evaluator/go` in the `go.mod` at the root of its
repository, with no `replace` directive for it. `go.sum` at that root SHALL hold the two hash lines
of that module version. The version SHALL be `v` followed by the `MAJOR.MINOR.PATCH` of `VERSION` of
the pinned spec artifact. The member `evaluator` of the record SHALL give `language` `go` and that
`version`, and no `path`.

#### Scenario: SRF-023.01 Record names the module version

- **WHEN** a binding pins the spec artifact whose `VERSION` is `0.14.0+oscal.1.2.3`, its `go.mod`
  requires the module at `v0.14.0`, and its record has `evaluator` with `language` `go` and
  `version` `v0.14.0`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-023.02 A Go member with a path is invalid

- **WHEN** the member `evaluator` of a record has `language` `go` and a `path`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-023.03 A Go member without a version is invalid

- **WHEN** the member `evaluator` of a record has `language` `go` and no `version`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-023.04 A version of another release

- **WHEN** the record gives `version` `v0.13.0`, and `VERSION` of the pinned spec artifact is
  `0.14.0+oscal.1.2.3`
- **THEN** the record is invalid

#### Scenario: SRF-023.05 A replace directive for the module

- **WHEN** the `go.mod` of a binding replaces the module with a directory
- **THEN** the binding does not conform

#### Scenario: SRF-023.06 A go.sum without the hashes

- **WHEN** the `go.sum` of a binding lacks a hash line of the module at the pinned version
- **THEN** the binding does not conform
