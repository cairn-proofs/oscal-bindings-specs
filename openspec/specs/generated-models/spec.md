# generated-models Specification

## Purpose
Defines the name and the form of each type that a binding generates from the naming manifest,
`names.json`.

## Requirements

### Requirement: GEN-005 A binding gives each type the canonical name that the manifest records

A binding SHALL give each type that it generates from the schema the canonical name that
`names.json` in `manifest/<release>/` records for that type.

#### Scenario: GEN-005.01 Two bindings agree on a collision name

- **WHEN** a Go binding and a Rust binding both generate from the same schema and manifest
- **THEN** both resolve the colliding `control-implementation` definitions to the same two canonical names

### Requirement: GEN-006 Scalar root wrappers collapse to plain aliased types

A binding SHALL expose a schema definition that wraps a single scalar value as a plain typed value
with its constraints attached, in the idiom of its language, not as a wrapper object. An example is
a constrained string such as a UUID. Two kinds of root wrapper types are the documented exception
and MUST stay a type with the name that `names.json` records. They are the top-level document union
and each type of kind `single-or-many` in `names.json`.

#### Scenario: GEN-006.01 Scalar wrapper becomes a constrained value

- **WHEN** a definition wraps a single constrained string value
- **THEN** the binding exposes a constrained string type, not an object with one field

#### Scenario: GEN-006.02 Preserved wrappers stay wrappers

- **WHEN** the definition is the top-level document union or a type of kind `single-or-many`
- **THEN** it remains a type with the name that `names.json` records, and is not collapsed
