# Spec Delta

## ADDED Requirements

### Requirement: STO-116 The binding checker fails another source of the Go module

For a Go member of `evaluator`, the binding checker SHALL fail when the root of the repository of
the binding holds a file or directory that [SRF-024] forbids.

#### Scenario: STO-116.01 A go.work file fails

- **WHEN** the record, the `go.mod` and the `go.sum` pass [STO-115], and a `go.work` file is at the
  root
- **THEN** the binding checker fails and names `go.work`

#### Scenario: STO-116.02 A vendored module fails

- **WHEN** the record, the `go.mod` and the `go.sum` pass [STO-115], and the directory
  `vendor/<module path>` is at the root
- **THEN** the binding checker fails and names the directory

#### Scenario: STO-116.03 A vendor directory without the module passes

- **WHEN** the record, the `go.mod` and the `go.sum` pass [STO-115], and `vendor/` holds only other
  modules
- **THEN** the binding checker reports no failure for the member
