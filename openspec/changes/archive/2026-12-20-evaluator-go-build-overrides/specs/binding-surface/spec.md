# Spec Delta

## ADDED Requirements

### Requirement: SRF-024 A Go binding keeps no other source of the evaluator module

The repository of a Go binding that runs the evaluator of [SRF-020] SHALL NOT hold these at its
root:

1. A `go.work` file.
2. A directory `vendor/<module path>`, where the module path is the path of [SRF-023].

#### Scenario: SRF-024.01 A workspace file makes the binding not conform

- **WHEN** a binding meets [SRF-023], and a `go.work` file is at the root of its repository
- **THEN** the binding does not conform

#### Scenario: SRF-024.02 A vendored module makes the binding not conform

- **WHEN** a binding meets [SRF-023], and the directory `vendor/<module path>` is at the root of its
  repository
- **THEN** the binding does not conform
