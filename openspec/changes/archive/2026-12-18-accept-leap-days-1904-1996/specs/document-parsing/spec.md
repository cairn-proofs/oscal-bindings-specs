# Spec Delta

## ADDED Requirements

### Requirement: PRS-028 A leap day from 1904 to 1996 is a valid date

The pattern of `DateDatatype` and of `DateTimeWithTimezoneDatatype` SHALL also accept a value when
both conditions are true:

1. Its date is 29 February of a year from 1904 to 1996 that 4 divides.
2. The pattern accepts the value with the day `28` in place of `29`.

The pattern SHALL reject `19-02-29`. It SHALL treat each other value as the schema writes it.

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

## MODIFIED Requirements

### Requirement: PRS-007 Regex patterns follow a defined portability rule

OSCAL writes some string patterns for an XSD-flavored regex engine, for example with the Unicode property class
`\p{L}`. The implementation SHALL define and document how it maps each OSCAL pattern to its own regex engine. The
mapping MUST preserve the set of accepted and rejected values, with the correction of [PRS-028]. When its engine
cannot express a pattern as written, a binding MUST translate the pattern or document the deviation. It MUST NOT drop
the pattern constraint silently.

#### Scenario: PRS-007.01 Pattern constraint is preserved across engines

- **WHEN** an OSCAL field constrains its value with a Unicode-property pattern
- **THEN** the binding accepts the same values and rejects the same values as the OSCAL pattern defines

#### Scenario: PRS-007.02 Untranslatable pattern is documented, not dropped

- **WHEN** a target regex engine cannot express an OSCAL pattern as written
- **THEN** the binding translates it to an equivalent or documents the deviation, and does not silently remove the
  constraint

#### Scenario: PRS-007.03 Engine that needs a Unicode flag

- **WHEN** the regex engine of a binding matches `\p{L}` only with an explicit Unicode flag
- **THEN** the mapped pattern accepts the same values and rejects the same values as the OSCAL pattern defines

### Requirement: PRS-016 The patterns of the schema decide a value, not its format keyword

The implementation SHALL decide the validity of a value with the patterns of the schema and the
correction of [PRS-028]. It MUST NOT accept or reject a value because of the `format` keyword of
the schema alone. Other requirements of this capability add rules for the datatypes
`DateTimeWithTimezoneDatatype`, `URIDatatype`, `URIReferenceDatatype` and `EmailAddressDatatype`.
A value that fails such a rule does not conform to the schema. Element validation and the builders
apply the same rules.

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

#### Scenario: PRS-019.01 A date-time with a two-digit year

- **WHEN** the caller parses a catalog whose `last-modified` is `19-02-29T00:00:00Z`
- **THEN** parsing reports a parse error

[PRS-028]: ../../specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
