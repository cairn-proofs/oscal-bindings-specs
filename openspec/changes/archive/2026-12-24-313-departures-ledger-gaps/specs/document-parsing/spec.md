## MODIFIED Requirements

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

## ADDED Requirements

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

## RENAMED Requirements

- FROM: `### Requirement: PRS-028 A leap day from 1904 to 1996 is a valid date`
- TO: `### Requirement: PRS-028 A date pattern accepts a leap day from 1904 to 1996 and each offset up to 14 hours`
