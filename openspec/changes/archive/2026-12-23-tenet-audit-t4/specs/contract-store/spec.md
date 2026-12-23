## ADDED Requirements

### Requirement: STO-122 The contract store checks the names of each naming manifest

The contract store checks MUST fail for a naming manifest, `names.json`, unless all of these rules
are true:

1. It is a JSON object, and it conforms to `manifest/names.schema.json`.
2. Each canonical name is unique and matches the name pattern `^[A-Z][A-Za-z0-9]*$` over the full
   string.
3. Each type reference names an entry and matches the name pattern. A branch type, an item type and
   a member of the document union are type references.

#### Scenario: STO-122.01 Name with a non-identifier character fails

- **WHEN** an entry of `names.json` has the name `Bad-Name` or a name that holds a space or a quote
  character
- **THEN** the contract store checks fail

#### Scenario: STO-122.02 Duplicate name fails

- **WHEN** two entries of `names.json` have the same name
- **THEN** the contract store checks fail

#### Scenario: STO-122.03 Name with a final newline fails

- **WHEN** an entry of `names.json` has a name that ends with a newline character after valid
  letters
- **THEN** the contract store checks fail

#### Scenario: STO-122.04 Reference to a missing entry fails

- **WHEN** a union entry of `names.json` lists a branch type that is not the name of an entry
- **THEN** the contract store checks fail

#### Scenario: STO-122.05 Manifest without a format version fails

- **WHEN** `names.json` is not a JSON object, or it has no `format` member
- **THEN** the contract store checks fail

### Requirement: STO-123 The contract store checks the format version, the release and the schema hash of each naming manifest

The contract store checks MUST fail for the naming manifest of `manifest/<release>/` unless all of
these rules are true:

1. The format version is a version that the contract store checks support.
2. The OSCAL release that the manifest records is `<release>`.
3. The SHA-256 hash that the manifest records is the hash of the complete schema in
   `schemas/<release>/`.

#### Scenario: STO-123.01 Unknown format version fails

- **WHEN** `names.json` holds a format version that the contract store checks do not support
- **THEN** the contract store checks fail

#### Scenario: STO-123.02 Manifest of another OSCAL release fails

- **WHEN** the `names.json` of `manifest/1.2.3/` records another OSCAL release
- **THEN** the contract store checks fail

#### Scenario: STO-123.03 Manifest of another schema fails

- **WHEN** the schema hash that `names.json` records differs from the hash of the complete schema of
  its release
- **THEN** the contract store checks fail

### Requirement: STO-124 The contract store checks read the format version of a naming manifest first

The contract store checks MUST read `format` of a naming manifest before they check the manifest
against `manifest/names.schema.json`. When the checks do not support the value, they MUST fail and
state that the format version is not supported. They MUST apply the other checks of [STO-122] and
[STO-123] only to a manifest whose format version they support.

#### Scenario: STO-124.01 The checks state the unsupported format version

- **WHEN** the contract store checks support only format 1, and `names.json` holds `format` 2
- **THEN** the contract store checks fail and state that format 2 is not supported

#### Scenario: STO-124.02 Format version is the first check

- **WHEN** the contract store checks support only format 1, and `names.json` holds `format` 2 and
  an unknown member
- **THEN** the contract store checks state that format 2 is not supported, and they report no JSON
  Schema failure

## MODIFIED Requirements

### Requirement: STO-015 A type is identified by JSON pointers into the complete schema

The naming manifest SHALL identify each canonical type by the set of places in the schema that
define it. Each place is a site. A site is `#` and a JSON pointer (RFC 6901), with the escapes `~0`
and `~1` and no percent-encoding. Each site is relative to the complete OSCAL schema of the release
that the manifest describes.

#### Scenario: STO-015.01 Definition identified by its definition pointer

- **WHEN** the manifest records the `hash` definition
- **THEN** its entry holds the pointer `#/definitions/oscal-complete-oscal-metadata:hash`

#### Scenario: STO-015.02 A site with an escape

- **WHEN** a site holds the escape `~1` in a segment
- **THEN** the contract store checks resolve the segment to the key with `/` in place of `~1`

### Requirement: STO-018 The manifest records no field names, enum values, or enum member names

An entry of [STO-017] SHALL NOT record field names, enum values, or enum member names.

#### Scenario: STO-018.01 Enum entry holds no enum value

- **WHEN** the manifest records the `HashAlgorithm` enum
- **THEN** the entry holds no enum value and no enum member name

#### Scenario: STO-018.02 Object entry holds no field name

- **WHEN** the manifest records the `hash` definition
- **THEN** the entry holds no field name, for example no `algorithm`

### Requirement: STO-022 The JSON Schemas of the manifest files constrain every string

The JSON Schemas of [STO-021] SHALL constrain every string in the files, not only the names:

1. Names and type references match the name pattern of [STO-122].
2. Pointers use a fixed set of characters.
3. Property names and body fields match the pattern of OSCAL property keys.
4. The schema file name is a bare file name, with no directory part.
5. No object holds a member that the JSON Schema does not define.

#### Scenario: STO-022.01 Schema file name with a path fails the contract store checks

- **WHEN** the schema file name in `names.json` holds a directory part, for example `../schema.json`
- **THEN** the contract store checks fail

#### Scenario: STO-022.02 Unknown member fails the contract store checks

- **WHEN** an entry of `names.json` holds a member that the JSON Schema does not define
- **THEN** the contract store checks fail

### Requirement: STO-026 The generation checks the manifest of the previous release before use

Before the generation of [STO-025] uses the manifest of the previous OSCAL release, it MUST check that manifest against
[STO-122], [STO-123], [STO-021], [STO-022], and the hash of the previous schema.

#### Scenario: STO-026.01 Previous manifest with a wrong schema hash

- **WHEN** the schema hash that the previous manifest records differs from the hash of the previous schema
- **THEN** the check of the previous manifest fails
