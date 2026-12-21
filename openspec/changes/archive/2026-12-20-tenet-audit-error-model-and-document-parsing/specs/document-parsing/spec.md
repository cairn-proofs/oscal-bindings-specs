## MODIFIED Requirements

### Requirement: PRS-001 Parse an OSCAL document from text or bytes

The implementation SHALL provide a parse operation that accepts an OSCAL JSON document as either text or raw bytes. It
returns a typed document value whose concrete type is one of the eight OSCAL document types. The operation MUST accept
raw bytes directly, without the caller first decoding them to text. A document from a byte-source then parses without an
extra decode step. Such byte-sources include an HTTP response body, an object-store read, and a file read.

#### Scenario: PRS-001.01 Parse from text

- **WHEN** the caller passes a valid OSCAL document as text
- **THEN** the operation returns the typed document value

#### Scenario: PRS-001.02 Parse from bytes

- **WHEN** the caller passes the same valid OSCAL document as raw bytes
- **THEN** the operation returns an equivalent typed document value

#### Scenario: PRS-001.03 Invalid encoding is a parse error

- **WHEN** the caller passes bytes that are not valid UTF-8
- **THEN** the operation reports a parse error and does not surface a lower-level decoding error

#### Scenario: PRS-001.04 Input that is not valid JSON is a parse error

- **WHEN** the caller passes text or raw bytes that are not valid JSON
- **THEN** the operation reports a parse error

### Requirement: PRS-002 Parse an OSCAL document from a file path

The implementation SHALL provide a parse-from-file operation that reads a document from a path and
returns the typed document value. A missing file MUST report the not-found category of [ERR-001],
and the error MUST name the path. It is not a parse error.

#### Scenario: PRS-002.01 Parse an existing file

- **WHEN** the caller passes a path to a valid OSCAL file
- **THEN** the operation returns the typed document value

#### Scenario: PRS-002.02 Missing file reports not-found

- **WHEN** the caller passes a path that does not exist
- **THEN** the operation reports a not-found condition that includes the path

#### Scenario: PRS-002.03 Not-found is not a parse error

- **WHEN** the caller passes a path that does not exist
- **THEN** the operation does not report the parse-error category

### Requirement: PRS-003 Typed parsers return the matching document type or report a type mismatch

For each of the eight OSCAL document types, the implementation SHALL provide a typed parse
operation. The operation returns that document type on success. When the parsed document is a
different type, the operation MUST report the document-type mismatch category of [ERR-001], and the
error states that the document is not the requested type. The typed parsers return the document
wrapper, so the caller reaches the body through the wrapper.

#### Scenario: PRS-003.01 Typed parser returns its type

- **WHEN** the caller calls the Catalog parser on a Catalog document
- **THEN** the operation returns the Catalog document wrapper

#### Scenario: PRS-003.02 Typed parser rejects the wrong type

- **WHEN** the caller calls the Catalog parser on a Profile document
- **THEN** the operation reports the document-type mismatch category, and the error states that the
  document is not a Catalog

### Requirement: PRS-004 Input that does not conform to the schema is a parse error

A parse operation of [PRS-001], or an operation that the contract defines through it, SHALL report a
parse error of [ERR-001] for an input that does not conform to the vendored schema release of
[VER-002], with the correction of [PRS-028]. This includes a field that the schema does not define,
at any depth. An implementation MUST NOT ignore such a field.

Source: NIST `oscal_complete_schema.json`.

#### Scenario: PRS-004.01 Unknown field at the top level is rejected

- **WHEN** the document carries an undefined field next to a known one
- **THEN** parsing reports a parse error rather than ignoring the field

#### Scenario: PRS-004.02 Unknown nested field is rejected

- **WHEN** an undefined field appears inside a nested object
- **THEN** parsing reports a parse error

### Requirement: PRS-007 A pattern gives the same result in each regex engine

OSCAL writes some string patterns for an XSD-flavored regex engine, for example with the Unicode
property class `\p{L}`. An implementation that maps such a pattern to its own regex engine SHALL give
the mapped pattern the same match result as the OSCAL pattern for each string, with the correction of [PRS-028]. This
holds also when the regex engine of the implementation cannot express the pattern as written.

#### Scenario: PRS-007.01 Pattern constraint is preserved across engines

- **WHEN** an OSCAL field constrains its value with a Unicode-property pattern
- **THEN** the mapped pattern matches the same values and fails to match the same values as the OSCAL pattern defines

#### Scenario: PRS-007.02 Untranslatable pattern is documented, not dropped

- **WHEN** a target regex engine cannot express an OSCAL pattern as written
- **THEN** the binding translates it to an equivalent or documents the deviation, and does not silently remove the
  constraint

#### Scenario: PRS-007.03 Engine that needs a Unicode flag

- **WHEN** the regex engine of a binding matches `\p{L}` only with an explicit Unicode flag
- **THEN** the mapped pattern matches the same values and fails to match the same values as the OSCAL pattern defines

### Requirement: PRS-008 Parsing keeps the instant, the offset and the fraction digits of a datetime

Parsing SHALL keep the instant, the timezone offset, and each fraction digit of a datetime value.

Source: NIST `DateTimeWithTimezoneDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-008.01 Datetime without timezone is rejected

- **WHEN** a field that OSCAL requires to be timezone-qualified carries a datetime with no timezone
- **THEN** parsing reports a parse error

#### Scenario: PRS-008.02 A datetime keeps seven fraction digits

- **WHEN** the caller parses a catalog whose `last-modified` is `2024-01-02T03:04:05.1234567Z`
- **THEN** the `last-modified` of the document value has the same instant, a zero offset and the
  seven fraction digits `1234567`

### Requirement: PRS-009 Parsing keeps a value of an open enum that is not in the enum

For an enum that `names.json` records as open, parsing SHALL keep a value that is not in the enum
unchanged for serialization. This applies at every depth.

Source: NIST `allow-other` of `allowed-values`.

#### Scenario: PRS-009.01 Out-of-set value of a closed enum is rejected

- **WHEN** the `how-many` property of a parameter selection carries `seven`, and the closed enum allows only `one` and
  `one-or-more`
- **THEN** parsing reports a parse error

#### Scenario: PRS-009.02 Off-list value of an open enum is accepted

- **WHEN** the `algorithm` property of a hash carries a valid string that is not in the open enum
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-009.03 Element validation rejects an out-of-set closed value

- **WHEN** the caller validates a parameter-selection element whose `how-many` property carries `seven`
- **THEN** the result reports invalid

### Requirement: PRS-012 A parse error carries each entry or 100 entries or more

A parse error that carries structured entries of [PRS-006] for only some of the failures SHALL meet
each of these conditions:

1. It carries 100 entries or more.
2. It identifies a limit of [PRS-010].
3. It states that the list of entries is incomplete.

A parse error that identifies no limit SHALL NOT state that the list is incomplete. Over a limit
that counts the entries, a parse error SHALL carry as many entries as the limit. Over another limit,
it can carry no entries.

#### Scenario: PRS-012.01 Document with 101 failing locations

- **WHEN** a document fails schema validation at 101 locations, and each failure gives one structured entry or more
- **THEN** the parse error carries 100 structured entries or more

#### Scenario: PRS-012.02 Short list from a limit

- **WHEN** a binding documents a limit on validation time, the limit stops a parse after 10 entries, and the failures
  of the document give 200 entries
- **THEN** the parse error identifies the limit and carries no structured entries, or carries 100 entries or more and
  states that the list is incomplete

#### Scenario: PRS-012.03 Byte limit on an invalid document

- **WHEN** a binding documents a limit on the bytes of a JSON input, and an invalid document with 200 failing locations
  is larger than the limit
- **THEN** parsing reports a parse error that identifies the limit and carries no structured entries

#### Scenario: PRS-012.04 Failures over a documented entry limit

- **WHEN** a binding documents a limit of 100 entries, and the failures of a document give 1000 entries
- **THEN** the parse error carries 100 structured entries, states that the list is incomplete, and identifies the limit

#### Scenario: PRS-012.05 Failures within the entry limit

- **WHEN** a binding documents a limit of 100 entries, and the failures of a document give 99 entries
- **THEN** the parse error carries the 99 entries, and does not state that the list is incomplete

#### Scenario: PRS-012.06 Failures at the entry limit

- **WHEN** a binding documents a limit of 100 entries, and the failures of a document give exactly 100 entries
- **THEN** the parse error carries the 100 entries, and it can identify the limit and state that the list is
  incomplete

### Requirement: PRS-014 A distinguishing property selects the nested-union branch of parse failures

A parse error of [PRS-001], or of an operation that the contract defines through it, SHALL meet
these conditions when its document root names exactly one document type:

1. An object with the distinguishing property that `names.json` records for exactly one nested-union
   branch (the `property` of a variant of a `union` entry) selects that branch. Each structured
   entry for a failure of the object is a failure of that branch.
2. An object with no distinguishing property selects no branch.

#### Scenario: PRS-014.01 Invalid closed enum in a selected parameter branch

- **WHEN** the caller parses a catalog in which the selection of the first parameter sets `how-many` to
  `seven`
- **THEN** the parse error carries exactly one structured entry, and its location is
  `$['catalog']['params'][0]['select']['how-many']`

#### Scenario: PRS-014.02 Group without a distinguishing property

- **WHEN** each branch of the catalog group union defines its distinguishing property as optional, and a group object
  holds `title` and neither `groups` nor `controls`
- **THEN** the object conforms to both `CatalogGroupWithGroups` and `CatalogGroupWithControls`, and parsing reports no
  failure for it

### Requirement: PRS-015 A constraint failure is a parse failure that names its constraint

A parse operation SHALL report a parse error for a document that conforms to the schema and fails
the constraint manifest of [CNS-017]. The parse error SHALL carry one structured entry of [PRS-006]
for each failure of [CNS-017], with the `id` and the location of that failure. A parse error for a
document that fails the schema SHALL carry no constraint failure entry.

#### Scenario: PRS-015.01 A document that fails one constraint

- **WHEN** the caller parses a catalog that conforms to the schema, and a control in it holds a
  property of the OSCAL namespace with the name `priority`
- **THEN** the parse operation reports a parse error, and each structured entry identifies the
  `name` of the property and carries the `id` of a manifest entry that fails

#### Scenario: PRS-015.02 A document that fails the schema

- **WHEN** the caller parses a catalog that does not conform to the schema, and that also holds a
  property that a manifest entry rejects
- **THEN** each structured entry of the parse error is a schema failure

#### Scenario: PRS-015.03 The validity check of a document that fails a constraint

- **WHEN** the caller runs the validity check on a document that conforms to the schema and does
  not meet the constraint manifest
- **THEN** it returns false and does not surface an error

#### Scenario: PRS-015.04 The location of a constraint failure

- **WHEN** the caller parses a catalog that conforms to the schema, and the first property of the
  first control in it has a name that the manifest entry `oscal-control-prop-name` rejects
- **THEN** the structured entry with the `id` `oscal-control-prop-name` carries the location
  `$['catalog']['controls'][0]['props'][0]['name']`

### Requirement: PRS-026 A document of another OSCAL major version is a parse error

The declared version of [PRS-025] can have a major number that is not the major number of the active
release of [VER-002]. A parse operation of [PRS-001], or an operation that the contract defines
through it, SHALL then report a parse error. The parse error SHALL carry a structured entry of
[PRS-022] for the declared version. Its location is the Normalized Path of [CNS-024] of the declared version.
A declared version with no major number is not a fault.

Source: NIST sets no rule.

#### Scenario: PRS-026.01 Another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `2.0.0`
- **THEN** the parse error carries exactly one structured entry, and its location is
  `$['catalog']['metadata']['oscal-version']`

#### Scenario: PRS-026.02 Other major numbers

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `0.9.0`, `10.0.0`, `2.0.0-rc1` or `2`
- **THEN** each parse reports a parse error

#### Scenario: PRS-026.03 The same major number

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a valid catalog
  whose `oscal-version` is `1.0.0`, `1.1.3`, `1.3.0`, `1.0.0-rc2`, `1.0.0-milestone1` or `1.2`
- **THEN** each parse returns the typed document value

#### Scenario: PRS-026.04 No major number

- **WHEN** the caller parses a valid catalog whose `oscal-version` is `abc`
- **THEN** the operation returns the typed document value

#### Scenario: PRS-026.05 The validity check of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller runs the validity check on
  a catalog that is valid, except that its `oscal-version` is `2.0.0`
- **THEN** it returns false and does not surface an error

#### Scenario: PRS-026.06 A revision of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a valid catalog whose
  `oscal-version` is `1.2.3`, and a `revisions` entry of its `metadata` has the `oscal-version`
  `2.0.0`
- **THEN** the operation returns the typed document value

## RENAMED Requirements

- FROM: `### Requirement: PRS-004 Unknown fields are rejected during parsing`
- TO: `### Requirement: PRS-004 Input that does not conform to the schema is a parse error`

- FROM: `### Requirement: PRS-007 Regex patterns follow a defined portability rule`
- TO: `### Requirement: PRS-007 A pattern gives the same result in each regex engine`

- FROM: `### Requirement: PRS-008 Timezone-aware datetimes are enforced where OSCAL requires them`
- TO: `### Requirement: PRS-008 Parsing keeps the instant, the offset and the fraction digits of a datetime`

- FROM: `### Requirement: PRS-009 Enum values are checked by the kind of the enum`
- TO: `### Requirement: PRS-009 Parsing keeps a value of an open enum that is not in the enum`

## REMOVED Requirements

### Requirement: PRS-005 Input uses OSCAL property keys, not internal field names

**Reason**: [PRS-004] states the same rule. A key that is not an OSCAL property key is a field that
the schema does not define.

**Migration**: Cite [PRS-004].

### Requirement: PRS-011 A binding can limit the structured entries of a parse error

**Reason**: [PRS-012] holds the rule for a limit that counts the structured entries of a parse
error.

**Migration**: Cite [PRS-012]. Its scenarios [PRS-012.04], [PRS-012.05] and [PRS-012.06] hold the
scenarios of this requirement.

### Requirement: PRS-024 An object without an optional distinguishing property conforms to each branch

**Reason**: [PRS-014] states that an object with no distinguishing property selects no branch.
[PRS-004] states that the schema decides if the object conforms.

**Migration**: Cite [PRS-014]. Its scenario [PRS-014.02] holds the scenario of this requirement.
