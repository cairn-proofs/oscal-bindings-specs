## ADDED Requirements

### Requirement: PRS-031 A report form of a parse operation returns the document and its constraint failures

The implementation SHALL provide a report form of each parse operation of [PRS-001], [PRS-002]
and [PRS-003]. It SHALL apply the rules of its parse operation, except [PRS-015], and the limits of
[PRS-010] documented for it. When [PRS-015] alone rejects an input, it SHALL return the typed
document and one [PRS-015] entry for each failure. The document SHALL equal the value that the
parse operation returns when the input meets the constraint manifest. An accepted document has no
entries.

#### Scenario: PRS-031.01 A document that fails only the constraint manifest

- **WHEN** the caller passes to the report form of [PRS-001] a catalog that conforms to the
  schema, in which the controls `ac-1` and `ac-2` have no `statement` part and no `status`
  property, and the property `published` of a back-matter resource has the value `zz-invalid`
- **THEN** the report form returns the catalog and three structured entries: two with the `id`
  `oscal-catalog-control-require-statement-when-appropriate` and the locations
  `$['catalog']['controls'][0]` and `$['catalog']['controls'][1]`, and one with the `id`
  `oscal-back-matter-resource-prop-published-datatype` and the location
  `$['catalog']['back-matter']['resources'][0]['props'][0]['value']`

#### Scenario: PRS-031.02 A failure of a manifest entry with a departure

- **WHEN** the caller passes the input of [PRS-031.01] to the report form of [PRS-001]
- **THEN** the structured entry with the `id` `oscal-back-matter-resource-prop-published-datatype`
  carries the departure of [PRS-029], and the other two entries carry no departure

#### Scenario: PRS-031.03 A conformant document

- **WHEN** the caller passes a conformant catalog to the report form of [PRS-001]
- **THEN** the report form returns the catalog and no structured entry

#### Scenario: PRS-031.04 Report from bytes

- **WHEN** the caller passes the input of [PRS-031.01] as raw bytes to the report form of
  [PRS-001]
- **THEN** the report form returns the catalog and the structured entries of [PRS-031.01]

#### Scenario: PRS-031.05 Report from a file path

- **WHEN** the caller passes the path of a file that holds the input of [PRS-031.01] to the
  report form of [PRS-002]
- **THEN** the report form returns the catalog and the structured entries of [PRS-031.01]

#### Scenario: PRS-031.06 Missing file reports not-found

- **WHEN** the caller passes a path that does not exist to the report form of [PRS-002]
- **THEN** the report form reports the not-found condition of [PRS-002], and returns no document

#### Scenario: PRS-031.07 A document that fails the schema

- **WHEN** the caller passes to a report form a catalog that holds a member that the schema does
  not define
- **THEN** the report form reports the parse error of the parse operation, and returns no
  document

#### Scenario: PRS-031.08 Input that is not JSON

- **WHEN** the caller passes text that is not valid JSON to the report form of [PRS-001]
- **THEN** the report form reports a parse error, and returns no document

#### Scenario: PRS-031.09 A document of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller passes to the report form
  of [PRS-001] a catalog that is valid, except that its `oscal-version` is `2.0.0`
- **THEN** the report form reports the parse error of [PRS-026], and returns no document

#### Scenario: PRS-031.10 Typed report form returns its type

- **WHEN** the caller passes the input of [PRS-031.01] to the report form of the Catalog parser
- **THEN** the report form returns the Catalog document wrapper and the structured entries of
  [PRS-031.01]

#### Scenario: PRS-031.11 Typed report form rejects the wrong type

- **WHEN** the caller passes a conformant Profile document to the report form of the Catalog
  parser
- **THEN** the report form reports the document-type mismatch category of [PRS-003], and returns
  no document

#### Scenario: PRS-031.12 An entry limit that applies only to the parse operation

- **WHEN** a binding documents a limit of 100 entries that applies to the parse operation of
  [PRS-001] and not to its report form, and a document that conforms to the schema gives 1000
  constraint failures
- **THEN** the report form returns the document and the 1000 structured entries

#### Scenario: PRS-031.13 The returned document holds the content of the input

- **WHEN** the caller passes the input of [PRS-031.01] to the report form of [PRS-001]
- **THEN** the canonical form of the serialized catalog that the report form returns equals the
  canonical form of the input
