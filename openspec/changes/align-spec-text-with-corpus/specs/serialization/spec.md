## MODIFIED Requirements

### Requirement: SER-005 A datetime keeps its instant and offset

Serialization of a datetime SHALL write the value that [PRS-008] keeps. It SHALL NOT convert the
datetime to another offset, and SHALL NOT remove or round a significant fraction digit. A binding
MAY write a zero offset as `Z` or as `+00:00`, and MAY add or remove trailing zeros of the
fractional seconds. The canonical form in
[Canonical JSON for conformance comparison](../../../docs/canonical-json.md#datetimes) treats these
forms as the same.

#### Scenario: SER-005.01 Offset is kept

- **WHEN** a document with the datetime `2024-01-02T03:04:05-05:00` is parsed and serialized
- **THEN** the serialized datetime has the offset `-05:00` and the same instant

#### Scenario: SER-005.02 Zero offset and trailing zeros are equivalent

- **WHEN** a binding serializes `2024-01-02T03:04:05.120+00:00` as `2024-01-02T03:04:05.12Z`
- **THEN** the output is equivalent to the input

#### Scenario: SER-005.03 Significant fraction digits are kept

- **WHEN** a document with the datetime `2024-01-02T03:04:05.1234567Z` is parsed and serialized
- **THEN** the serialized datetime keeps all seven fraction digits
