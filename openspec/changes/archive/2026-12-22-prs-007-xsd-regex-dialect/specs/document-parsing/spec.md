# Spec Delta

## MODIFIED Requirements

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
