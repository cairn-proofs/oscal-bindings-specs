## MODIFIED Requirements

### Requirement: STO-096 The identifier of a ledger entry is permanent

The `status` of a ledger entry SHALL be one of:

1. `open`: the contract departs.
2. `resolved-upstream`: an upstream fix ended the departure.
3. `retired`: another cause ended the departure.

An entry stays in the ledger when its departure ends. The contract store checks SHALL fail when
the ledger at the base ref holds an `id` that the ledger does not hold. When the base ref has no
ledger, this check passes.

#### Scenario: STO-096.01 A removed entry

- **WHEN** the ledger at the base ref holds `D-003`, and the ledger does not
- **THEN** the contract store checks fail and name `D-003`

#### Scenario: STO-096.02 A changed status

- **WHEN** the ledger at the base ref holds `D-003` with the status `open`, and the ledger holds
  `D-003` with the status `retired`
- **THEN** the identifier check passes

### Requirement: STO-104 The contract store generates the departure report from the ledger

The contract store SHALL generate `docs/oscal-departures.json` from the ledger, and
`docs/oscal-departures.md` from that JSON file. The report SHALL hold each entry of the ledger
and no other entry. The JSON file SHALL hold the top-level member `description`, a text that
states what the file holds and names `docs/oscal-departures.md`. The contract store checks SHALL
fail when a committed file differs from the generator output. The spec artifact SHALL NOT hold the
two files.

#### Scenario: STO-104.01 A ledger edit without a new report

- **WHEN** a person changes the `reason` of an entry and does not regenerate the report
- **THEN** the contract store checks fail and name `docs/oscal-departures.json`

#### Scenario: STO-104.02 A report edit by hand

- **WHEN** a person edits `docs/oscal-departures.md` by hand
- **THEN** the contract store checks fail and name `docs/oscal-departures.md`

#### Scenario: STO-104.03 The spec artifact does not hold the report

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds the other files of `docs/`, and holds neither report file

#### Scenario: STO-104.04 The JSON report describes itself

- **WHEN** the contract store generates `docs/oscal-departures.json`
- **THEN** its top-level member `description` states that each entry comes from the ledger, and
  names `docs/oscal-departures.md`

### Requirement: STO-105 The departure report has an introduction, a summary, three indexes and the entries

The Markdown report SHALL hold, in this order:

1. An introduction, as [STO-121] states.
2. The count of entries of each kind, of each status and with the `upstream` `none`.
3. Tables by kind, by requirement and by capability that link each entry. An entry is in the row
   of each requirement that it names, and of the capability of each such requirement in the
   requirement index.
4. The body of each `open` entry, in `id` order.
5. A closing section with the body of each other entry, in `id` order.

#### Scenario: STO-105.01 An entry of two capabilities

- **WHEN** an entry names `CNS-017` and `ELV-001`
- **THEN** the table by capability links the entry in the row of `constraint-validation` and in the
  row of `element-validation`

#### Scenario: STO-105.02 A retired entry

- **WHEN** `D-002` has the status `retired`
- **THEN** the body of `D-002` is in the closing section, and the summary counts it under
  `retired`

#### Scenario: STO-105.03 A choice between sources

- **WHEN** an entry has the `kind` `chooses-between-sources`
- **THEN** its body names each source of `follows` as the source that the contract follows, and
  each source of `nist-source` as a source that gives another result

## ADDED Requirements

### Requirement: STO-121 The departure report starts with an introduction

The Markdown report SHALL start with an introduction that states:

1. What a departure is.
2. Who reads the report, and what a departure means for a binding.
3. The meaning of each member of an entry. Each kind and each status has the text of its item in
   [STO-093] or [STO-096].
4. When the data of the report changes.
5. Where to add or dispute an entry.

#### Scenario: STO-121.01 A kind with another definition

- **WHEN** the item `fills-silence` of [STO-093] has another text
- **THEN** the introduction holds that text for `fills-silence`, and the introduction comes before
  each other section of the report

## RENAMED Requirements

- FROM: `### Requirement: STO-105 The departure report has a summary, three indexes and the entries`
- TO: `### Requirement: STO-105 The departure report has an introduction, a summary, three indexes and the entries`
