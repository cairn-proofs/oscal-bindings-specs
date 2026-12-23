## MODIFIED Requirements

### Requirement: YML-008 Serialize an OSCAL document to YAML

The implementation SHALL provide a YAML serialize operation. Its output SHALL be a YAML input that [YML-002] accepts.
The JSON value that [YML-003] reads from the output MUST be equivalent to the document, as [SER-004] defines.
[SER-001] and [SER-005] apply to that JSON value. The binding chooses these properties of the output:

1. The YAML style.
2. The quoting.
3. The indentation.
4. The key order.

#### Scenario: YML-008.01 Parse then serialize yields an equivalent document

- **WHEN** a valid OSCAL YAML document is parsed and then serialized to YAML
- **THEN** the JSON value of the output has the same canonical form as the JSON value of the input

#### Scenario: YML-008.02 Number form of a string is kept

- **WHEN** a document whose metadata `version` is the string `"1.0"` is serialized to YAML and parsed again
- **THEN** the `version` is the string `"1.0"`

#### Scenario: YML-008.03 Output holds no null

- **WHEN** a document with absent optional fields is serialized to YAML
- **THEN** the output holds none of those fields
