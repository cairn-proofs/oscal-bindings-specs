# generated-models Specification

## Purpose
Defines what a binding does when it generates types from the naming manifest. A consumer is a program that reads the
manifest, for example the code generator of a binding.

## Requirements

### Requirement: GEN-004 A consumer rejects an invalid naming manifest

The naming manifest, `names.json`, is valid only when all of these rules are true:

1. It is a JSON object, and it conforms to `manifest/names.schema.json`.
2. Each canonical name is unique and matches the name pattern `^[A-Z][A-Za-z0-9]*$` over the full string.
3. Each type reference names an entry and matches the name pattern. A branch type, an item type and a member of the
   document union are type references.

A consumer MUST reject an invalid manifest and MUST NOT generate code from it.

#### Scenario: GEN-004.01 Name with a non-identifier character is invalid

- **WHEN** a manifest entry has the name `Bad-Name` or a name that holds a space or a quote character
- **THEN** the manifest is invalid, and a consumer generates no code from it

#### Scenario: GEN-004.02 Duplicate name is invalid

- **WHEN** two manifest entries have the same name
- **THEN** the manifest is invalid

#### Scenario: GEN-004.03 Name with a final newline is invalid

- **WHEN** a manifest entry has a name that ends with a newline character after valid letters
- **THEN** the manifest is invalid, and a consumer generates no code from it

#### Scenario: GEN-004.04 Reference to a missing entry is invalid

- **WHEN** a union entry lists a branch type that is not the name of an entry
- **THEN** the manifest is invalid

#### Scenario: GEN-004.05 Manifest without a format version is invalid

- **WHEN** a consumer reads a manifest that is not a JSON object, or a manifest that has no `format` member
- **THEN** the consumer rejects the manifest

### Requirement: GEN-001 The manifest matches the format version and the OSCAL release of the consumer

The manifest SHALL also meet these rules to be valid under [GEN-004]:

1. The format version is a version that the consumer supports.
2. The OSCAL release is the release of the schema that the consumer uses.
3. The SHA-256 hash that the manifest records is the hash of the complete schema that the consumer uses.

#### Scenario: GEN-001.01 Unknown format version is rejected

- **WHEN** a consumer reads a manifest whose format version it does not support
- **THEN** the consumer rejects the manifest

#### Scenario: GEN-001.02 Manifest of another OSCAL release is rejected

- **WHEN** a consumer uses the complete schema of OSCAL 1.2.3 and reads a manifest that describes another OSCAL
  release
- **THEN** the consumer rejects the manifest

#### Scenario: GEN-001.03 Manifest of another schema is rejected

- **WHEN** a consumer reads a manifest whose recorded schema hash differs from the hash of the schema it uses
- **THEN** the consumer rejects the manifest

### Requirement: GEN-002 A consumer writes a manifest string into code only as a name or an escaped literal

A consumer MUST write a string from the manifest into generated code only as a name that matches the name pattern of
[GEN-004] or as an escaped string literal.

#### Scenario: GEN-002.01 Body field is written as an escaped literal

- **WHEN** a consumer writes the body field `system-security-plan` into generated code as a string
- **THEN** the generated code holds the value as an escaped string literal

### Requirement: GEN-003 A consumer checks the format version before the other checks of the manifest

A consumer MUST read `format` before it checks the manifest against `manifest/names.schema.json`. When the consumer
does not support the value, it MUST reject the manifest and state that the format version is not supported. A consumer
MUST apply the other checks of [GEN-004] and [GEN-001] only to a manifest whose format version it supports.

#### Scenario: GEN-003.01 Consumer states the unsupported format version

- **WHEN** a consumer supports only format 1, and it reads a manifest that holds `format` 2
- **THEN** the consumer rejects the manifest and states that format 2 is not supported

#### Scenario: GEN-003.02 Format version is the first check

- **WHEN** a consumer supports only format 1, and it reads a manifest that holds `format` 2 and an unknown member
- **THEN** the consumer states that format 2 is not supported, and it reports no JSON Schema failure

### Requirement: GEN-005 A consumer takes each canonical name from the manifest

A consumer SHALL take the canonical name of each type from `names.json` in `manifest/<release>/`. It finds the entry of
a schema definition by its `sites`. A site is `#` and a JSON pointer (RFC 6901), with the escapes `~0` and `~1` and no
percent-encoding. A consumer MUST NOT apply the naming rules itself. It takes field names, enum values and enum member
names from the schema, and applies its own casing rules.

#### Scenario: GEN-005.01 Two bindings agree on a collision name

- **WHEN** a Go binding and a Rust binding both generate from the same schema and manifest
- **THEN** both resolve the colliding `control-implementation` definitions to the same two canonical names

#### Scenario: GEN-005.02 A binding does not re-derive names

- **WHEN** a binding generates its types from the schema and the naming manifest
- **THEN** it takes every canonical type name from the manifest, and it does not apply the naming rules itself

#### Scenario: GEN-005.03 Enum values come from the schema

- **WHEN** a binding generates the `HashAlgorithm` enum
- **THEN** it takes the enum values from the schema, because the manifest holds none, and it applies its own casing
  rules to the member names

#### Scenario: GEN-005.04 A site with an escape

- **WHEN** a site holds the escape `~1` in a segment
- **THEN** a consumer reads the segment with `/` in place of `~1`, and finds the same definition in the schema

### Requirement: GEN-006 Scalar root wrappers collapse to plain aliased types

A schema definition that wraps a single scalar value SHALL become a plain typed value with its constraints attached,
not a wrapper object. An example is a constrained string such as a UUID. Two kinds of root wrapper types are the
documented exception and MUST stay as root-model wrappers. They are the top-level document union and each type of kind
`single-or-many` in the naming manifest.

#### Scenario: GEN-006.01 Scalar wrapper becomes a constrained value

- **WHEN** a definition wraps a single constrained string value
- **THEN** the binding exposes a constrained string type, not an object with one field

#### Scenario: GEN-006.02 Preserved wrappers stay wrappers

- **WHEN** the definition is the top-level document union or a type of kind `single-or-many`
- **THEN** it remains a root-model wrapper and is not collapsed
