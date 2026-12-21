# Spec Delta

## MODIFIED Requirements

### Requirement: PRS-004 Unknown fields are rejected during parsing

Parsing SHALL reject any field that the vendored schema release does not define, at any depth. An implementation MUST
NOT silently ignore unknown fields. This ties the accepted input to the vendored release, as [VER-002] states.

Source: NIST `additionalProperties` of each object definition in `oscal_complete_schema.json`.

#### Scenario: PRS-004.01 Unknown field at the top level is rejected

- **WHEN** the document carries an undefined field next to a known one
- **THEN** parsing reports a parse error rather than ignoring the field

#### Scenario: PRS-004.02 Unknown nested field is rejected

- **WHEN** an undefined field appears inside a nested object
- **THEN** parsing reports a parse error

### Requirement: PRS-005 Input uses OSCAL property keys, not internal field names

OSCAL input SHALL use the OSCAL property keys, for example `media-type` and `document-ids`. A key that matches an
implementation's internal field name, but not the OSCAL property key, MUST be rejected as an unknown field. This holds
in every input mode and at every depth.

Source: NIST `additionalProperties` of each object definition in `oscal_complete_schema.json`.

#### Scenario: PRS-005.01 OSCAL property key is accepted

- **WHEN** the document uses the OSCAL key `media-type`
- **THEN** parsing accepts it

#### Scenario: PRS-005.02 Internal field name key is rejected

- **WHEN** the document uses an internal field name in place of the OSCAL property key
- **THEN** parsing reports a parse error and does not populate the field

### Requirement: PRS-008 Timezone-aware datetimes are enforced where OSCAL requires them

Where OSCAL requires a timezone-qualified datetime, the implementation SHALL reject a datetime that has no timezone.
Parsing MUST keep the instant, the timezone offset, and each fraction digit of a datetime, so that serialization can
write them as the serialization capability requires.

Source: NIST `DateTimeWithTimezoneDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-008.01 Datetime without timezone is rejected

- **WHEN** a field that OSCAL requires to be timezone-qualified carries a datetime with no timezone
- **THEN** parsing reports a parse error

### Requirement: PRS-009 Enum values are checked by the kind of the enum

Parsing SHALL check each enum value by the kind of its enum, open or closed, as `names.json` records it. The rules
apply at every depth and in element validation.

1. For a closed enum, parsing MUST reject a value that is not in the enum, with a parse error of [ERR-001].
2. For an open enum, parsing MUST accept a value that is not in the enum when the value is valid for the base datatype.
   Parsing MUST keep the value unchanged for serialization.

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

### Requirement: PRS-016 The patterns of the schema decide a value, not its format keyword

The implementation SHALL decide the validity of a value with the patterns of the schema and the
correction of [PRS-028]. It MUST NOT accept or reject a value because of the `format` keyword of
the schema alone. Other requirements of this capability add rules for the four datatypes with a
`format`. A value that fails such a rule does not conform to the schema. Element validation and the
builders apply the same rules.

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

### Requirement: PRS-019 A date-time value matches the grammar of RFC 3339

A value of `DateTimeWithTimezoneDatatype` SHALL match the production `date-time` of RFC 3339. The
pattern of the schema also applies, with the correction of [PRS-028]. Parsing MUST reject a value
that does not match, with a parse error of [ERR-001]. The implementation MUST NOT change a value so
that the value matches.

Source: NIST `DateTimeWithTimezoneDatatype` in `oscal_complete_schema.json`.

#### Scenario: PRS-019.01 A date-time with a two-digit year

- **WHEN** the caller parses a catalog whose `last-modified` is `19-02-29T00:00:00Z`
- **THEN** parsing reports a parse error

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

### Requirement: PRS-024 An object without an optional distinguishing property conforms to each branch

An object of a nested union conforms to a branch when it meets the schema of that branch. When each branch defines its
distinguishing property as optional, an object that holds none of them conforms to each branch. Parsing SHALL accept
such an object when it meets the other rules of the schema, and SHALL NOT select a branch for it ([PRS-014]).

Source: NIST `anyOf` of each nested union in `oscal_complete_schema.json`.

#### Scenario: PRS-024.01 Group without a distinguishing property

- **WHEN** each branch of the catalog group union defines its distinguishing property as optional, and a group object
  holds `title` and neither `groups` nor `controls`
- **THEN** the object conforms to both `CatalogGroupWithGroups` and `CatalogGroupWithControls`, and parsing reports no
  failure for it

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

The declared version of [PRS-025] can have a major number that is not the major number of the
active release of [VER-002]. A parse operation of [PRS-001], or an operation that the contract
defines through it, SHALL then report a parse error. Such a document does not conform to the
schema, and its declared version is a fault of [PRS-021] item 1. A declared version with no major
number is not a fault.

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
