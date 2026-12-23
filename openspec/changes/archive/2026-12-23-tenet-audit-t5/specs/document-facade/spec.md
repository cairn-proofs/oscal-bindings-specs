## MODIFIED Requirements

### Requirement: FAC-001 A uniform facade wraps any document type

The implementation SHALL provide a facade that wraps any of the eight document wrappers, or the
top-level document value. For each document type, the facade SHALL expose these items through one
shape, so that the caller does not branch on the document type:

1. The wrapper.
2. The body.
3. The metadata block.
4. The OSCAL version.
5. The body-level unique identifier.

For a validly parsed document, these accessors MUST NOT fail.

#### Scenario: FAC-001.01 Facade wraps a parsed document

- **WHEN** the caller wraps a parsed Catalog document in the facade
- **THEN** the facade exposes the wrapper and the Catalog body

#### Scenario: FAC-001.03 Metadata is read uniformly

- **WHEN** the caller reads the metadata through the facade on any document type
- **THEN** the facade returns that document's metadata block

#### Scenario: FAC-001.04 Identifier and version are read uniformly

- **WHEN** the caller reads the body identifier and the OSCAL version through the facade
- **THEN** the facade returns the body-level identifier and the metadata OSCAL version for any document type

### Requirement: FAC-003 The facade can be built from text, bytes, or a file

The facade SHALL offer construction from an OSCAL document given as text, as raw bytes, or as a
file path. Construction from text or bytes SHALL behave as the parse operation of [PRS-001].
Construction from a file path SHALL behave as the parse-from-file operation of [PRS-002]. Each
construction reports the errors of its parse operation.

#### Scenario: FAC-003.01 Build the facade from bytes

- **WHEN** the caller builds the facade from raw OSCAL bytes
- **THEN** the facade wraps the parsed document

#### Scenario: FAC-003.02 Build the facade from a file

- **WHEN** the caller builds the facade from a file path
- **THEN** the facade wraps the parsed document and surfaces the parsing capability's not-found behavior for a missing
  path

## REMOVED Requirements

### Requirement: FAC-002 The facade reads common fields without type branching

**Reason**: FAC-001 holds the rule. The sentences of FAC-002 that state the structure of each
document type restate the OSCAL JSON Schema. The two scenarios move to FAC-001.

**Migration**: A binding traceability record that cites FAC-002 cites FAC-001. The ledger gives
`replaced_by` FAC-001, and FAC-001.03 and FAC-001.04 for the two scenarios.
