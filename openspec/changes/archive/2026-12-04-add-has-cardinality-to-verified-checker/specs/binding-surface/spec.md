# Spec Delta

## MODIFIED Requirements

### Requirement: SRF-020 A binding that runs the shipped evaluator keeps its files unchanged and records them

A binding MAY check a document with the evaluator in `evaluator/<language>/` of the spec artifact
that it pins. The evaluator checks the entries of the kinds that `docs/evaluator.md` lists. Such a
binding SHALL hold the files of that directory with no change. It SHALL give the `language` and the
`path` of its copy in the member `evaluator` of its traceability record. The `path` is relative to
the root of the repository of the binding.

#### Scenario: SRF-020.01 Record names the copy

- **WHEN** a binding copies `evaluator/go/` to `internal/evaluator/` and its record has `evaluator`
  with `language` `go` and `path` `internal/evaluator`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-020.02 Member without a path is invalid

- **WHEN** the member `evaluator` of a record has no `path`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-020.03 A copy that differs from the pinned directory

- **WHEN** a file of the copy differs from the same file of `evaluator/<language>/` in the pinned
  spec artifact
- **THEN** the record is invalid
