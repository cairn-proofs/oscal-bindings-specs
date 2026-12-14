## MODIFIED Requirements

### Requirement: REF-009 The first byte selects JSON or YAML

The binding SHALL find the first byte of a target that is not a UTF-8 byte order mark, a space, a
tab, a line feed or a carriage return. When it is `{`, the binding SHALL parse the bytes as JSON, by
[PRS-001]. Otherwise it SHALL parse them as YAML, by [YML-005]. A binding that offers no YAML
([YML-001]) SHALL report the parse-error category of [ERR-001] for bytes that it parses as YAML.
The skip only selects the format. RFC 8259, Section 8.1, lets the JSON parse accept or reject the
mark.

#### Scenario: REF-009.01 A JSON target

- **WHEN** the bytes of a target start with a line feed and `{`
- **THEN** the binding parses them as JSON

#### Scenario: REF-009.02 A YAML target

- **WHEN** a binding offers YAML, and the bytes of a target start with `catalog:`
- **THEN** the binding parses them as YAML

#### Scenario: REF-009.03 An XML target

- **WHEN** the bytes of a target start with `<?xml`
- **THEN** the resolution reports the parse-error category

#### Scenario: REF-009.04 A YAML target in a binding without YAML

- **WHEN** a binding offers no YAML, and the bytes of a target start with `catalog:`
- **THEN** the resolution reports the parse-error category

#### Scenario: REF-009.05 A byte order mark before a JSON target

- **WHEN** the bytes of a target start with the bytes `EF BB BF` and then `{`
- **THEN** the binding selects the JSON parse of [PRS-001], and not the YAML parse
