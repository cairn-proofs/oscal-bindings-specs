## MODIFIED Requirements

### Requirement: ERR-017 A structured entry of a parse error can carry a departure

A structured entry of [PRS-006] SHALL carry a departure only when the contract states the
departure for its failure. A departure is the `id` of a departure of the contract from OSCAL: `D-`
and three digits. `docs/oscal-departures.json` of the spec artifact holds the entry of each such
`id`. A structured entry carries one departure or none. In each binding, a caller can read the
departure of an entry, or test that the entry has none.

#### Scenario: ERR-017.01 A failure that the vendored schema also gives carries no departure

- **WHEN** a catalog holds a member that the schema does not define, and has no other fault
- **THEN** the parse error carries one structured entry, and the entry carries no departure

#### Scenario: ERR-017.02 A failure of a rule with a departure

- **WHEN** the index entry of `PRS-019` in `openspec/requirements.json` holds `departures`, and a
  catalog has the `last-modified` `19-02-29T00:00:00Z` and no other fault
- **THEN** the parse error carries one structured entry, and a caller reads a departure from it
