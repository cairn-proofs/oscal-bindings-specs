## MODIFIED Requirements

### Requirement: SER-001 Serialization output conforms to the schema

When a binding serializes a document that conforms to the OSCAL JSON Schema in
`schemas/<release>/`, the output SHALL conform to that schema. This MUST hold on each serialization
path that the binding offers. This rule sets no duty to validate a document before serialization.

#### Scenario: SER-001.01 Output uses OSCAL keys

- **WHEN** a document is serialized
- **THEN** each property appears under its OSCAL key, such as `media-type`

#### Scenario: SER-001.02 All serialization paths agree

- **WHEN** the same document is serialized through two different paths the binding offers
- **THEN** both produce OSCAL property keys

#### Scenario: SER-001.03 Absent optional field is omitted

- **WHEN** an optional field has no value
- **THEN** the field does not appear in the output

#### Scenario: SER-001.04 No path writes null

- **WHEN** a document with absent optional fields is serialized through any path
- **THEN** the output contains no null values

### Requirement: SER-004 Round-trip equivalence uses the shared canonical form

A document that is parsed and then serialized SHALL be equivalent to the input document, as
[Canonical JSON for conformance comparison](../../../docs/canonical-json.md#rules) defines
equivalence.

#### Scenario: SER-004.01 Parse then serialize yields an equivalent document

- **WHEN** a valid OSCAL document is parsed and then serialized
- **THEN** the canonical form of the output is the same bytes as the canonical form of the input

#### Scenario: SER-004.02 Byte differences in key order do not fail equivalence

- **WHEN** two bindings serialize the same document with different physical key order
- **THEN** both outputs are equivalent after canonical key ordering

#### Scenario: SER-004.03 Whitespace differences do not fail equivalence

- **WHEN** two bindings serialize the same document, and the outputs differ only in insignificant whitespace
- **THEN** both outputs are equivalent, because the canonical form has no whitespace between tokens

### Requirement: SER-005 A datetime keeps its instant and offset

Serialization of a datetime SHALL write the value that [PRS-008] keeps. It SHALL NOT convert the
datetime to another offset, and SHALL NOT remove or round a significant fraction digit.
[Canonical JSON for conformance comparison](../../../docs/canonical-json.md#datetimes) states the
forms of one datetime that are equivalent.

#### Scenario: SER-005.01 Offset is kept

- **WHEN** a document with the datetime `2024-01-02T03:04:05-05:00` is parsed and serialized
- **THEN** the serialized datetime has the offset `-05:00` and the same instant

#### Scenario: SER-005.02 Zero offset and trailing zeros are equivalent

- **WHEN** a binding serializes `2024-01-02T03:04:05.120+00:00` as `2024-01-02T03:04:05.12Z`
- **THEN** the output is equivalent to the input

#### Scenario: SER-005.03 Significant fraction digits are kept

- **WHEN** a document with the datetime `2024-01-02T03:04:05.1234567Z` is parsed and serialized
- **THEN** the serialized datetime keeps all seven fraction digits

## REMOVED Requirements

### Requirement: SER-002 Serialization never emits null

**Reason**: The OSCAL JSON Schema does not allow a null value. SER-001 says that the output
conforms to the schema, so it states the rule. The two scenarios move to SER-001.

**Migration**: A binding traceability record that cites SER-002 cites SER-001. The ledger gives
`replaced_by` SER-001, and SER-001.03 and SER-001.04 for the two scenarios.

### Requirement: SER-003 Pretty output by default, compact output on request

**Reason**: A difference in whitespace does not change a conformance result, and the corpus
cannot observe it. Each binding chooses the whitespace of its output.

**Migration**: A binding traceability record that cites SER-003 removes the citation.

## RENAMED Requirements

- FROM: `### Requirement: SER-001 Serialization emits OSCAL property keys`
- TO: `### Requirement: SER-001 Serialization output conforms to the schema`
