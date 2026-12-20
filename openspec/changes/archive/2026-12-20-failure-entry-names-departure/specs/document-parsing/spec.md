# Spec Delta

## ADDED Requirements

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

A structured entry of [PRS-022] for a value SHALL carry the departure of [ERR-017] when the
vendored schema as NIST writes it, without the `format` keyword, accepts the value, and the index
entry of a requirement whose rule rejects the value holds `departures` in
`openspec/requirements.json`. The departure is the first `id`, in `id` order, of the union of the
`departures` of every requirement whose rule rejects the value. Another entry of [PRS-022] SHALL
NOT carry a departure.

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
