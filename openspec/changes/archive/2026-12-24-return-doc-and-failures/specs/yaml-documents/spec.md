## ADDED Requirements

### Requirement: YML-012 Each YAML parse operation has a report form

The implementation SHALL provide a report form of each YAML parse operation of [YML-005],
[YML-006] and [YML-007] that it offers. A report form SHALL parse its input as its YAML parse
operation does, with the report form of [PRS-031] in place of each JSON parse operation.

#### Scenario: YML-012.01 A YAML document that fails only the constraint manifest

- **WHEN** a YAML input reads as the same JSON value as the input of [PRS-031.01], and the caller
  passes it to the report form of [YML-005]
- **THEN** the report form returns the catalog and the structured entries of [PRS-031.01], with
  the departures of [PRS-031.02]

#### Scenario: YML-012.02 Report from bytes

- **WHEN** the caller passes the input of [YML-012.01] as raw bytes to the report form of
  [YML-005]
- **THEN** the report form returns the catalog and the structured entries of [YML-012.01]

#### Scenario: YML-012.03 A YAML document that fails the schema

- **WHEN** the caller passes to the report form of [YML-005] a YAML input that carries a field
  that the vendored schema does not define
- **THEN** the report form reports a parse error, and returns no document

#### Scenario: YML-012.04 Report from a YAML file path

- **WHEN** the caller passes the path of a file that holds the input of [YML-012.01] to the
  report form of [YML-006]
- **THEN** the report form returns the catalog and the structured entries of [YML-012.01]

#### Scenario: YML-012.05 Missing file reports not-found

- **WHEN** the caller passes a path that does not exist to the report form of [YML-006]
- **THEN** the report form reports the not-found condition of [PRS-002], and returns no document

#### Scenario: YML-012.06 Typed YAML report form returns its type

- **WHEN** the caller passes the input of [YML-012.01] to the report form of the typed Catalog
  YAML parser
- **THEN** the report form returns the Catalog document wrapper and the structured entries of
  [YML-012.01]

#### Scenario: YML-012.07 Typed YAML report form rejects the wrong type

- **WHEN** the caller passes a conformant Profile YAML document to the report form of the typed
  Catalog YAML parser
- **THEN** the report form reports the document-type mismatch category of [PRS-003], and returns
  no document

#### Scenario: YML-012.08 Typed YAML report forms come with the typed YAML parsers

- **WHEN** a binding offers the typed YAML parsers of [YML-007]
- **THEN** the binding also offers the report form of each of the eight typed YAML parsers
