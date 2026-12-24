# document-parsing Specification

## Purpose

Defines how an implementation reads an OSCAL document from text or bytes into a typed document value. Covers the typed
per-document-type parsers and the strict rejection of unknown and name-keyed input.

## Requirements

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

### Requirement: PRS-020 A JSON object has no two members with the same key

A parse operation of [PRS-001], or an operation that the contract defines through it, SHALL report a parse error when
one object in a JSON input has two members with the same key. Two keys are the same when their text is the same after
the JSON escapes in them are decoded. The operation MUST NOT keep one of the members and drop the other. The validity
check of [ERR-002] returns false for such an input.

Source: NIST sets no rule.

#### Scenario: PRS-020.01 Two members with the same key

- **WHEN** a JSON input holds an object with two members that both have the key `name`
- **THEN** the operation reports a parse error and does not return a document value

#### Scenario: PRS-020.02 Keys that differ only in an escape

- **WHEN** a JSON input holds an object with the key `name` and, in the same object, the key `\u006eame`
- **THEN** the operation reports a parse error and does not return a document value

#### Scenario: PRS-020.03 The validity check of a duplicate key

- **WHEN** the caller runs the validity check on a JSON input in which one object has two members with the same key,
  and the input is otherwise a conformant document
- **THEN** it returns false and does not surface an error

### Requirement: PRS-023 A JSON string has no lone surrogate escape

A parse operation of [PRS-001], or an operation that the contract defines through it, SHALL report
a parse error when a JSON string holds a lone surrogate escape. Such an escape is one of
these:

1. An escape of a high surrogate (U+D800 to U+DBFF) that no low surrogate escape follows
   immediately.
2. An escape of a low surrogate (U+DC00 to U+DFFF) that no high surrogate escape precedes
   immediately.

The validity check of [ERR-002] returns false for such an input.

Source: NIST sets no rule.

#### Scenario: PRS-023.01 A lone high surrogate escape

- **WHEN** a JSON input is a conformant document, except that one string value is the
  escape `\ud800` and nothing else
- **THEN** the operation reports a parse error and does not return a document value

#### Scenario: PRS-023.02 A lone low surrogate escape

- **WHEN** a JSON input is a conformant document, except that one string value is the
  escape `\udc00` and nothing else
- **THEN** the operation reports a parse error and does not return a document value

#### Scenario: PRS-023.03 A surrogate pair

- **WHEN** a JSON input is a conformant document in which one string value is the escape `\ud83d`
  and then the escape `\ude00`
- **THEN** the operation returns the document value, and that string is the one character U+1F600

#### Scenario: PRS-023.04 The validity check of a lone surrogate escape

- **WHEN** the caller runs the validity check on a JSON input that is a conformant document, except
  that one string value is the escape `\ud800` and nothing else
- **THEN** it returns false and does not surface an error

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

### Requirement: PRS-028 A date pattern accepts a leap day from 1904 to 1996 and each offset up to 14 hours

The patterns of `DateDatatype` and `DateTimeWithTimezoneDatatype` SHALL also accept a value that
they accept after these replacements:

1. 29 February of a year from 1904 to 1996 that 4 divides becomes 28 February.
2. An offset `+` or `-`, then `hh:mm` from `00:00` to `13:59` or `14:00`, becomes `Z`.

They SHALL reject `19-02-29` and `19-02-29T00:00:00Z`, and keep the result of each other value.

Source: NIST `DateDatatype` and `DateTimeWithTimezoneDatatype` in `metaschema-datatypes.xsd`.

#### Scenario: PRS-028.01 A date-time on a leap day of 1996

- **WHEN** the caller parses a catalog whose `last-modified` is `1996-02-29T00:00:00Z`
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-028.02 A date on a leap day of 1996

- **WHEN** the caller parses a system security plan whose `date-authorized` is `1996-02-29`
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-028.03 A date-time on 29 February of a year that is not a leap year

- **WHEN** the caller parses a catalog whose `last-modified` is `1997-02-29T00:00:00Z`
- **THEN** parsing reports a parse error

#### Scenario: PRS-028.04 A date with a two-digit year

- **WHEN** the caller parses a system security plan whose `date-authorized` is `19-02-29`
- **THEN** parsing reports a parse error

#### Scenario: PRS-028.05 A date on a leap day of 1904

- **WHEN** the caller parses a system security plan whose `date-authorized` is `1904-02-29`
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-028.06 A date on 29 February of a year that is not a leap year

- **WHEN** the caller parses a system security plan whose `date-authorized` is `1997-02-29`
- **THEN** parsing reports a parse error

#### Scenario: PRS-028.07 A date on 29 February of 1900

- **WHEN** the caller parses a system security plan whose `date-authorized` is `1900-02-29`
- **THEN** parsing reports a parse error

#### Scenario: PRS-028.08 A date-time on 29 February of 2100

- **WHEN** the caller parses a catalog whose `last-modified` is `2100-02-29T00:00:00Z`
- **THEN** parsing reports a parse error

#### Scenario: PRS-028.09 A date-time with the offset -02:30

- **WHEN** the caller parses a catalog whose `last-modified` is `2026-07-01T12:00:00-02:30`
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-028.10 A date with the offset +13:45

- **WHEN** the caller parses a system security plan whose `date-authorized` is `2026-07-01+13:45`
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-028.11 A date-time with the offset -14:00

- **WHEN** the caller parses a catalog whose `last-modified` is `2026-07-01T12:00:00-14:00`
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-028.12 A date-time with the offset +14:30

- **WHEN** the caller parses a catalog whose `last-modified` is `2026-07-01T12:00:00+14:30`
- **THEN** parsing reports a parse error

#### Scenario: PRS-028.13 A leap day of 1996 with the offset -02:30

- **WHEN** the caller parses a catalog whose `last-modified` is `1996-02-29T00:00:00-02:30`
- **THEN** parsing accepts the document, and serialization writes the same value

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

### Requirement: PRS-032 An object holds each flag that the metaschema requires

An object SHALL hold each of these members:

1. `type` of an assessment subject.
2. `id` of a parameter.
3. `uuid` and `type` of a party.
4. `href` of an import of a profile.
5. `param-id` of an item of the `set-parameters` of the `modify` of a profile.

An object without one of them does not conform to the schema. The fault has the location of the
object.

Source: NIST metaschema, `required` of these flags.

#### Scenario: PRS-032.01 A party without a uuid

- **WHEN** the caller parses a catalog whose metadata holds the party `{"type": "person"}`, and the
  catalog has no other fault
- **THEN** parsing reports a parse error with one structured entry, a schema failure at the party

#### Scenario: PRS-032.02 A party without a type

- **WHEN** the caller parses a catalog whose metadata holds a party with a `uuid` and no `type`,
  and the catalog has no other fault
- **THEN** parsing reports a parse error with one structured entry, a schema failure at the party

#### Scenario: PRS-032.03 A parameter without an id

- **WHEN** the caller parses a catalog in which a control holds a parameter with a `label` and no
  `id`, and the catalog has no other fault
- **THEN** parsing reports a parse error with one structured entry, a schema failure at the
  parameter

#### Scenario: PRS-032.04 An import without an href

- **WHEN** the caller parses a profile whose only import is `{"include-all": {}}`, and the profile
  has no other fault
- **THEN** parsing reports a parse error with one structured entry, a schema failure at the import

#### Scenario: PRS-032.05 A set-parameter without a param-id

- **WHEN** the caller parses a profile whose `modify` holds the item `{"values": ["x"]}` in
  `set-parameters`, and the profile has no other fault
- **THEN** parsing reports a parse error with one structured entry, a schema failure at the item

#### Scenario: PRS-032.06 An assessment subject without a type

- **WHEN** the caller parses an assessment plan whose only assessment subject is
  `{"include-all": {}}`, and the plan has no other fault
- **THEN** parsing reports a parse error with one structured entry, a schema failure at the subject

#### Scenario: PRS-032.07 Element validation of a parameter without an id

- **WHEN** the caller validates a parameter element with a `label` and no `id` against the element
  type `parameter`
- **THEN** the result reports invalid, with one failure at the parameter

### Requirement: PRS-007 A pattern gives the same result in each regex engine

A vendored `pattern` is an XML Schema regular expression:

1. `\s`: TAB, LF, CR, SPACE. `\S`: each other character.
2. `.`: each character except LF, CR.
3. `\p{L}`, `\p{N}`: Unicode categories L, N.
4. `^`, `$`: start and end of string only, never before a final LF.

An implementation that maps a pattern to its regex engine SHALL keep its match result for each
string, also when the engine cannot express it as written, with the correction of [PRS-028].

Source: NIST `metaschema-datatypes.xsd`.

#### Scenario: PRS-007.01 Pattern constraint is preserved across engines

- **WHEN** an OSCAL field constrains its value with a Unicode-property pattern
- **THEN** the mapped pattern matches the same values and fails to match the same values as the OSCAL pattern defines

#### Scenario: PRS-007.03 Engine that needs a Unicode flag

- **WHEN** the regex engine of a binding matches `\p{L}` only with an explicit Unicode flag
- **THEN** the mapped pattern matches the same values and fails to match the same values as the OSCAL pattern defines

#### Scenario: PRS-007.04 A leading character that is not XML Schema white space

- **WHEN** the caller parses a catalog in which the `value` of each of four properties is one of
  U+00A0, U+FEFF, U+3000 and U+000B, followed by `a`
- **THEN** parsing accepts the document, and serialization writes the same values

#### Scenario: PRS-007.05 A line separator inside a value

- **WHEN** the caller parses a catalog in which the `value` of a property is `a`, U+2028, `b`, and
  an email address is `a`, U+2028, `b@example.org`
- **THEN** parsing accepts the document, and serialization writes the same values

#### Scenario: PRS-007.06 A carriage return inside a value

- **WHEN** the caller parses a catalog in which the `version` of the metadata holds U+000D between
  two other characters, and the catalog has no other fault
- **THEN** parsing reports a parse error at that value

### Requirement: PRS-008 Parsing keeps the instant, the offset and the fraction digits of a datetime

Parsing SHALL keep the instant, the timezone offset, and each significant fraction digit of a
datetime value. A fraction digit is significant when it or a later fraction digit is not zero.

Source: NIST `DateTimeWithTimezoneDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-008.02 A datetime keeps seven fraction digits

- **WHEN** the caller parses a catalog whose `last-modified` is `2024-01-02T03:04:05.1234567Z`
- **THEN** the `last-modified` of the document value has the same instant, a zero offset and the
  seven fraction digits `1234567`

### Requirement: PRS-009 Parsing keeps a value of an open enum that is not in the enum

For an enum that `names.json` records as open, parsing SHALL keep a value that is not in the enum
unchanged for serialization. This applies at every depth.

Source: NIST `allow-other` of `allowed-values`.

#### Scenario: PRS-009.02 Off-list value of an open enum is accepted

- **WHEN** the `algorithm` property of a hash carries a valid string that is not in the open enum
- **THEN** parsing accepts the document, and serialization writes the same value

### Requirement: PRS-010 A binding can limit the resources that a parse uses

A binding SHALL document each resource limit that it applies to a parse operation, with what the limit measures and
the operations that it applies to. A parse operation is one of these:

1. An operation of this capability.
2. An operation that the contract defines through a parse operation.

An input over a documented limit SHALL be a parse error that identifies the limit, also when the input conforms to the
schema. A binding MUST NOT reject an input for a limit that it does not document.

#### Scenario: PRS-010.01 Valid input over a documented size limit

- **WHEN** a binding documents a limit on the bytes of a JSON input, and the caller passes a valid document larger
  than the limit
- **THEN** parsing reports a parse error that identifies the limit

#### Scenario: PRS-010.02 Nesting over a documented depth limit

- **WHEN** a binding documents a limit on the nesting depth of a JSON input, and the input nests arrays deeper than the
  limit
- **THEN** parsing reports a parse error that identifies the limit

#### Scenario: PRS-010.03 Alias expansion over a documented limit

- **WHEN** aliases in a YAML input expand to more nodes than the documented limit of the binding
- **THEN** the YAML parse operation reports a parse error that identifies the limit

#### Scenario: PRS-010.04 No undocumented limit

- **WHEN** a binding documents no limit that a valid document of 50 MiB exceeds, and the caller passes that document
- **THEN** the operation returns the typed document value

### Requirement: PRS-006 Schema validation failures carry structured error detail

When a document fails the schema or the constraint manifest of [CNS-017], the parse error SHALL carry structured detail about the failures. The detail SHALL cover each failure, unless
the parse error identifies a limit of [PRS-010]. A caller can then report which locations failed and why. The detail
format is language-specific, but each entry MUST identify the failing location. Later requirements state which
location an entry identifies, and when several entries identify the same location.

#### Scenario: PRS-006.01 Validation failure lists failing locations

- **WHEN** a document fails schema validation with two faults
- **THEN** the parse error carries one structured entry for each fault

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

### Requirement: PRS-013 The root key selects the document type of the parse failures

The root key of a document type is the `body-field` of its `document` entry in `names.json`. A parse error of [PRS-001], or of an operation defined through it, SHALL meet these
conditions:

1. For an object whose root keys name exactly one document type, each structured entry is a failure of that type.
2. For an input that is not an object or has no root key, the error states that the input names no OSCAL document
   type. It carries no failure of any document type.

#### Scenario: PRS-013.01 One fault gives one entry

- **WHEN** the caller parses a catalog in which the first resource link of the first resource of the back matter
  carries `media_type` in place of `media-type`
- **THEN** the parse error carries exactly one structured entry, and its location is
  `$['catalog']['back-matter']['resources'][0]['rlinks'][0]`

#### Scenario: PRS-013.02 An object with no root key

- **WHEN** the caller parses an object whose only key is `not-an-oscal-document`
- **THEN** the parse error states that the input names no OSCAL document type, and it carries no failure of any
  document type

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

### Requirement: PRS-021 A fault of the schema has the location of its failing node

A fault of the schema SHALL have one failing node. The location of the fault is the Normalized Path
of [CNS-024] of that node. The faults and their failing nodes are:

1. A value that the schema rejects: the value. A value is one fault, also when it fails several
   keywords.
2. A member that the schema does not define: the object that holds it.
3. A required member that is absent: the object that lacks it.
4. Any other fault of one node, for example an array with too few items: that node.

#### Scenario: PRS-021.01 A value that the schema rejects

- **WHEN** the caller parses a catalog whose `last-modified` is `2026-01-01T00:00:00z`
- **THEN** the location of the fault is `$['catalog']['metadata']['last-modified']`

#### Scenario: PRS-021.02 A member that the schema does not define

- **WHEN** the caller parses a catalog that holds an undefined member next to a known member of the
  catalog
- **THEN** the location of the fault is `$['catalog']`

#### Scenario: PRS-021.03 A required member that is absent

- **WHEN** the caller parses a catalog whose metadata has no `title`
- **THEN** the location of the fault is `$['catalog']['metadata']`

#### Scenario: PRS-021.04 A value that fails two keywords

- **WHEN** the caller parses a catalog whose `last-modified` is `2024-01-02T03:04:05`, with no
  timezone
- **THEN** the value is one fault, and its location is `$['catalog']['metadata']['last-modified']`

### Requirement: PRS-022 Each fault of the selected failures gives one structured entry

A parse error SHALL carry one structured entry of [PRS-006] for each fault of [PRS-021] in the
failures that [PRS-013] and [PRS-014] select. The location of the entry is the location of the
fault. [PRS-010] and [PRS-012] state when the error carries fewer entries. Several entries can
have the same location.

#### Scenario: PRS-022.01 Two faults of one object

- **WHEN** the caller parses a catalog whose metadata has no `title` and no `version`
- **THEN** the parse error carries two structured entries, and the location of each entry is
  `$['catalog']['metadata']`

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

### Requirement: PRS-029 A constraint failure carries the departure of its manifest entry

A structured entry of [PRS-015] SHALL carry the departure of [ERR-017] when its manifest entry
holds `departure`. The departure is the value of that member. Another entry of [PRS-015] SHALL NOT
carry a departure.

#### Scenario: PRS-029.01 A failure of a manifest entry with a departure

- **WHEN** the entry of `manifest/1.2.3/constraints.json` for
  `oscal-system-implementation-component-depends-on-link-index` holds `departure`, and the caller
  parses a system security plan that conforms to the schema, in which the first component has a
  `depends-on` link to a component that does not exist
- **THEN** the structured entry with that `id` carries the value of `departure`

#### Scenario: PRS-029.02 A failure of a manifest entry without a departure

- **WHEN** the manifest entry `oscal-control-prop-name` has no `departure`, and the caller parses a
  catalog that conforms to the schema, in which the first property of the first control has a name
  that the entry rejects
- **THEN** the structured entry with the `id` `oscal-control-prop-name` carries no departure

#### Scenario: PRS-029.03 A value that the pattern of the constraint as written also rejects

- **WHEN** the entry of `oscal-component-release-date-value-datatype` holds `departure`, and the
  caller parses a component definition that conforms to the schema, in which a property
  `release-date` of a component has the value `zz-invalid`
- **THEN** the structured entry with that `id` carries the value of `departure`

### Requirement: PRS-030 A schema fault of a rule that departs from OSCAL carries its departure

A structured entry of [PRS-022] SHALL carry the departure of [ERR-017] when the vendored schema
as NIST writes it, without `format` and with each pattern read as [PRS-007] states, accepts the
value, and the index entry of a requirement whose rule rejects it holds `departures` in
`openspec/requirements.json`. The departure is the first `id` in `id` order of the union of the
`departures` of the requirements that reject the value. Another entry of [PRS-022] SHALL NOT carry
a departure.

#### Scenario: PRS-030.01 A date-time with a two-digit year

- **WHEN** the index entry of `PRS-019` holds `departures`, and the caller parses a catalog whose
  `last-modified` is `19-02-29T00:00:00Z`, and the catalog has no other fault
- **THEN** the structured entry carries the first `id`, in `id` order, of the `departures` of
  `PRS-019` and `PRS-028`, whose rules both reject the value

#### Scenario: PRS-030.02 A reference with a space

- **WHEN** the index entry of `PRS-017` holds `departures`, and the caller parses a catalog in which
  the `href` of an rlink is `a b`, and the catalog has no other fault
- **THEN** the structured entry carries the first `id` of those `departures`

#### Scenario: PRS-030.03 A requirement without departures

- **WHEN** the index entry of `PRS-018` has no `departures`, and the caller parses a catalog in
  which a party has the email address `a@b`, the character U+0001 and `.org`, in this order
- **THEN** the structured entry carries no departure

#### Scenario: PRS-030.04 A value that the vendored schema also rejects

- **WHEN** the index entries of `PRS-019` and `PRS-028` hold `departures`, and the caller parses a
  catalog whose `last-modified` is `1997-02-29T00:00:00Z`, and the catalog has no other fault
- **THEN** the structured entry carries no departure

#### Scenario: PRS-030.05 Three faults of one catalog

- **WHEN** the index entries of `PRS-017` and `PRS-019` hold `departures`, and the caller parses a
  catalog whose `last-modified` is `19-02-29T00:00:00Z`, in which the `href` of the first link of
  the metadata is `a b`, and that holds a member that the schema does not define
- **THEN** the parse error carries three structured entries: the entries at the `last-modified` and
  at the `href` carry a departure, and the entry at `$['catalog']` carries none

#### Scenario: PRS-030.06 Two requirements with other departures

- **WHEN** the index entry of `PRS-019` holds `departures` with the value `["D-902"]`, the index
  entry of `PRS-028` holds `["D-901"]`, and the caller parses a catalog whose `last-modified` is
  `19-02-29T00:00:00Z`
- **THEN** the structured entry carries the departure `D-901`

#### Scenario: PRS-030.07 One requirement with two departures

- **WHEN** the index entry of `PRS-019` holds `["D-903", "D-904"]`, the index entry of `PRS-028`
  holds `["D-905"]`, and the caller parses a catalog whose `last-modified` is
  `19-02-29T00:00:00Z`
- **THEN** the structured entry carries the departure `D-903`

#### Scenario: PRS-030.08 A carriage return that the XSD reading rejects

- **WHEN** the index entry of `PRS-007` holds `departures`, and the caller parses a catalog whose
  `version` of the metadata is `a`, U+000D, `b`, and the catalog has no other fault
- **THEN** the structured entry carries no departure

### Requirement: PRS-016 The patterns of the schema decide a value, not its format keyword

The implementation SHALL decide the validity of a value with the patterns of the schema and the
correction of [PRS-028]. It MUST NOT accept or reject a value because of the `format` keyword of
the schema alone. Other requirements add rules for the four datatypes with a `format`, and for
`Base64Datatype`. A value that fails such a rule does not conform to the schema.
Element validation and the builders apply the same rules.

Source: NIST `format` in `oscal_complete_schema.json`.

#### Scenario: PRS-016.01 A value that the pattern accepts and a format check rejects

- **WHEN** the caller parses a catalog in which a party has the email address `a@b`
- **THEN** parsing accepts the document

#### Scenario: PRS-016.02 A date-time value that the pattern rejects

- **WHEN** the caller parses a catalog whose `last-modified` is `2026-01-01T00:00:00z`
- **THEN** parsing reports a parse error

#### Scenario: PRS-016.03 A datatype fault and a constraint fault

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `a b`, and a property of
  the OSCAL namespace in the metadata has the name `priority`
- **THEN** each structured entry of the parse error is a schema failure, and none carries the `id`
  of a manifest entry

### Requirement: PRS-019 A date-time value matches the grammar of RFC 3339

A value of `DateTimeWithTimezoneDatatype` SHALL match the production `date-time` of RFC 3339. The
pattern of the schema also applies, with the correction of [PRS-028]. Parsing MUST reject a value
that does not match, with a parse error of [ERR-001]. The implementation MUST NOT change a value so
that the value matches.

Source: NIST `DateTimeWithTimezoneDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-019.01 A date-time with a two-digit year

- **WHEN** the caller parses a catalog whose `last-modified` is `19-02-29T00:00:00Z`
- **THEN** parsing reports a parse error

### Requirement: PRS-017 A URI value matches the grammar of RFC 3986

A value of `URIDatatype` SHALL match the production `URI` of RFC 3986. A value of
`URIReferenceDatatype` SHALL match the production `URI-reference`. The pattern of the schema also
applies. Parsing MUST reject a value that does not match, with a parse error of [ERR-001]. The
implementation MUST NOT change a value so that the value matches.

Source: NIST `URIDatatype` and `URIReferenceDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-017.01 A reference with a space

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `a b`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.02 A reference with an invalid escape

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `%zz`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.03 A reference with an unclosed host bracket

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `http://[x`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.04 A reference with a trailing space

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `#a` followed by a space
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.05 A reference with a control character

- **WHEN** the caller parses a catalog in which the `href` of an rlink is the text `java`, a tab
  character and the text `script:alert(1)`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.06 A URI with a space

- **WHEN** the caller parses a catalog in which the `ns` of a property is `http://exa mple.org`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.07 A valid reference is accepted and kept

- **WHEN** the `href` values of the rlinks of a catalog are `#a`, `../x`, `a%20b`, `./a:b`, `//h/p`,
  `?q`, `https://example.org/a`, `ftp://u:pw@h:21/x`, `http://[::1]/` and the empty string, and the
  `ns` values of two properties are `https://example.org/ns` and `urn:example:ns`
- **THEN** parsing accepts the document, and serialization writes the same values

#### Scenario: PRS-017.08 Element validation rejects a reference with a space

- **WHEN** the caller validates a back-matter element in which the `href` of an rlink is `a b`
- **THEN** the result reports invalid

#### Scenario: PRS-017.09 A builder rejects a reference with a space

- **WHEN** the caller builds an rlink with the `href` `a b`
- **THEN** the builder reports a validation error

#### Scenario: PRS-017.10 A reference with a non-ASCII character

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `http://é.example/`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.11 A reference with a backslash

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `/a\b`
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.12 A reference with a trailing line feed

- **WHEN** the caller parses a catalog in which the `href` of an rlink is `#a` followed by a line
  feed character
- **THEN** parsing reports a parse error

#### Scenario: PRS-017.13 A URI with nothing after the scheme

- **WHEN** the caller parses a catalog in which the `ns` of a property is `http:`
- **THEN** parsing reports a parse error

### Requirement: PRS-018 An email address holds no control character

A value of `EmailAddressDatatype` SHALL match the pattern of the schema. It MUST NOT hold an ASCII
control character, which is a character from U+0000 to U+001F or the character U+007F.
Parsing MUST reject a value that holds one, with a parse error of [ERR-001]. The implementation
MUST NOT apply another rule for the format of an email address.

Source: NIST `EmailAddressDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-018.01 An address with a control character

- **WHEN** the caller parses a catalog in which a party has the email address `a@b`, the character
  U+0001 and `.org`, in this order
- **THEN** parsing reports a parse error

#### Scenario: PRS-018.02 An address with international characters

- **WHEN** the caller parses a catalog in which a party has the email address `用户@例子.广告`
- **THEN** parsing accepts the document

#### Scenario: PRS-018.03 An address with the delete character

- **WHEN** the caller parses a catalog in which a party has the email address `a@b`, the character
  U+007F and `.org`, in this order
- **THEN** parsing reports a parse error

### Requirement: PRS-033 A base64 value is a valid encoding of RFC 4648

A value of `Base64Datatype` SHALL be a valid encoding of RFC 4648, Section 4, with its padding and
with pad bits of zero. The pattern of the schema also applies. Parsing MUST reject a value that is
not valid, with a parse error of [ERR-001]. The implementation MUST NOT change a value so that the
value is valid.

Source: NIST `Base64Datatype` in `metaschema-datatypes.xsd`.

#### Scenario: PRS-033.01 A base64 value without its padding

- **WHEN** the caller parses a catalog whose back matter holds a resource with a `base64` object
  whose value is `QQ`, and the catalog has no other fault
- **THEN** parsing reports a parse error at the value

#### Scenario: PRS-033.02 A base64 value with pad bits that are not zero

- **WHEN** the caller parses a catalog whose back matter holds a resource with a `base64` object
  whose value is `QR==`, and the catalog has no other fault
- **THEN** parsing reports a parse error at the value

#### Scenario: PRS-033.03 A valid base64 value

- **WHEN** the caller parses a catalog whose back matter holds a resource with a `base64` object
  whose value is `QQ==`
- **THEN** parsing accepts the document, and serialization writes the same value

### Requirement: PRS-025 The declared version and its major number

The declared version of an input SHALL be the `oscal-version` of the `metadata` of its document.
This applies when the root keys of the input name exactly one document type ([PRS-013]), and when
that value is a string. The `oscal-version` of a `revisions` entry is not the declared version. The
major number of a value SHALL be the integer that its leading ASCII digits give. A value that does
not start with an ASCII digit has no major number.

Source: NIST `oscal-version` in `oscal-metadata`.

#### Scenario: PRS-025.01 The major number of a value

- **WHEN** the values are `1.0.0-rc2`, `1.2`, `2`, `2.0.0-rc1`, `10.0.0` and `0.9.0`
- **THEN** their major numbers are 1, 1, 2, 2, 10 and 0

#### Scenario: PRS-025.02 A value with no major number

- **WHEN** the value is `abc`
- **THEN** the value has no major number

#### Scenario: PRS-025.03 The declared version of a document with revisions

- **WHEN** the `metadata` of a catalog has the `oscal-version` `1.2.3`, and a `revisions` entry of
  that `metadata` has the `oscal-version` `2.0.0`
- **THEN** the declared version is `1.2.3`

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

#### Scenario: PRS-026.07 The validity check of no major number

- **WHEN** the caller runs the validity check on a valid catalog whose `oscal-version` is `abc`
- **THEN** it returns true

### Requirement: PRS-027 A parse error carries the version property of another release

A parse error SHALL carry the version property of [ERR-010] when all of these conditions are true:

1. The input is a JSON text with no fault of [PRS-020] or [PRS-023]. For a YAML input, use the
   JSON text of [YML-005].
2. The input has a declared version of [PRS-025], and it is not the same text as the active
   release of [VER-002].
3. The parse error identifies no limit of [PRS-010].

The property holds the declared version and the active release. Another parse error SHALL NOT
carry it.

#### Scenario: PRS-027.01 A document of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `2.0.0`
- **THEN** the parse error carries the version property, with the declared version `2.0.0` and the
  active release `1.2.3`

#### Scenario: PRS-027.02 A document of an earlier release that fails the schema

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog whose
  `oscal-version` is `1.2.2` and that holds a member that the schema does not define
- **THEN** the parse error carries the version property, with the declared version `1.2.2` and the
  active release `1.2.3`

#### Scenario: PRS-027.03 A document of the active release

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog whose
  `oscal-version` is `1.2.3` and that holds a member that the schema does not define
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.04 An input that is not JSON

- **WHEN** the caller parses an input that is not valid JSON
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.05 A document with no declared version

- **WHEN** the caller parses a catalog whose `metadata` has no `oscal-version`
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.06 A parse error that identifies a limit

- **WHEN** a binding documents a limit of [PRS-010], and the caller parses a document of another
  major version that the limit stops
- **THEN** the parse error carries the limit property and does not carry the version property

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
