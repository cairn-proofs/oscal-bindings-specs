# Spec Delta

## MODIFIED Requirements

### Requirement: SRF-004 Contract identifiers in a traceability record resolve in the requirement index

Each contract requirement identifier in a traceability record MUST name a requirement in the requirement index,
`openspec/requirements.json`, of the spec artifact version that the binding pins. A scenario identifier, a retired
requirement identifier, or the identifier of a requirement that the contract store implements does not meet this rule,
because the index has no entry for it.

#### Scenario: SRF-004.01 Live requirement resolves

- **WHEN** a record entry holds [PRS-001], and the index of the pinned version has an entry for [PRS-001]
- **THEN** the identifier resolves

#### Scenario: SRF-004.02 Retired requirement does not resolve

- **WHEN** a record entry holds the retired identifier [YML-011]
- **THEN** the record is invalid, because the index has no entry for that identifier

#### Scenario: SRF-004.03 Requirement that the contract store implements does not resolve

- **WHEN** a record entry holds `STO-053`, a requirement that the contract store implements
- **THEN** the record is invalid, because the index has no entry for that identifier

## REMOVED Requirements

### Requirement: SRF-008 The contract store publishes a README sticker for bindings

**Reason**: The sticker is one badge that reads the traceability record. [STO-062] replaces this requirement.

**Migration**: A binding replaces both badges with the badge in `docs/sticker.md`, and removes `spec-pin.json`.

### Requirement: SRF-009 A binding shows the sticker only when it meets the sticker conditions

**Reason**: The conditions no longer name a workflow or a pin file. [SRF-018] replaces this requirement.

**Migration**: A binding keeps the pin in its record, and states its corpus result in the record.

## ADDED Requirements

### Requirement: SRF-015 The traceability record holds the pin, the statuses, the badge and a corpus result

The traceability record SHALL conform to `openspec/traceability.schema.json` of the spec artifact version that the
binding pins. It SHALL have `format` 2, `pin`, `operations`, `requirements` and `badge`. The member `pin` holds
`archive` and `sha256`. It holds no version: `VERSION` of the archive that `sha256` fixes gives the version. The member `requirements` maps requirement identifiers to statuses. The record MAY
have `corpus`, which holds `cases`, `failed` and `expected`.

#### Scenario: SRF-015.01 Record without a pin is invalid

- **WHEN** a record has no `pin` member
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-015.02 Record without a corpus result is valid

- **WHEN** a record has `format`, `pin`, `operations`, `requirements` and `badge`, and has no `corpus` member
- **THEN** the record conforms to the JSON Schema

### Requirement: SRF-016 Each requirement that a binding implements has a status in the record

The member `requirements` SHALL hold one status for each requirement in the requirement index of the pinned version,
and for no other identifier. A status is `implemented` or `not-implemented`. A requirement that an
operation entry cites MUST have the status `implemented`.

#### Scenario: SRF-016.01 Every binding requirement has a status

- **WHEN** the index of the pinned version holds 100 requirements
- **THEN** `requirements` holds 100 statuses

#### Scenario: SRF-016.02 Requirement that the contract store implements has no status

- **WHEN** `requirements` holds a status for `STO-053`, which the index does not hold
- **THEN** the record is invalid

#### Scenario: SRF-016.03 Cited requirement is implemented

- **WHEN** an operation entry cites [PRS-001], and `requirements` gives `PRS-001` the status `not-implemented`
- **THEN** the record is invalid

### Requirement: SRF-017 The badge text states the version, the implemented share and the pass share

`badge` SHALL be `<V> | <I>% implemented`, where V is `VERSION` of the pinned spec artifact. With `corpus`, it SHALL
continue with ` | <P>% pass`, and with ` (<N> expected failures)` when `expected` is not empty. I is the share of
statuses that are `implemented`, and 0 with no status. P is `cases - failed - expected` over `cases - expected`, and 100
when that is 0. Each share rounds down to a whole percent.

#### Scenario: SRF-017.01 Badge with both shares

- **WHEN** a binding pins the spec artifact `0.8.0+oscal.1.2.3`, its record has 90 of 100 statuses `implemented`, and `corpus` with 200 cases, 2 failed
  and 0 expected
- **THEN** `badge` is `0.8.0+oscal.1.2.3 | 90% implemented | 99% pass`

#### Scenario: SRF-017.02 Badge without a corpus result

- **WHEN** a record has no `corpus` member
- **THEN** `badge` ends after `% implemented`

#### Scenario: SRF-017.03 Expected failures leave the pass share and stay visible

- **WHEN** `corpus` has 200 cases, 0 failed and 4 expected
- **THEN** the pass part of `badge` is `100% pass (4 expected failures)`

#### Scenario: SRF-017.04 Rounding down

- **WHEN** 99 of 100 statuses are `implemented`
- **THEN** I is 99, and `badge` never shows 100% for a record that has a `not-implemented` status

#### Scenario: SRF-017.05 Record without statuses

- **WHEN** a record has no status
- **THEN** I is 0, and the checker reports no division by zero

### Requirement: SRF-018 A binding shows the sticker only when it meets the sticker conditions

A binding that shows the sticker of `docs/sticker.md` MUST meet all of these conditions:

1. The record passes the binding checker.
2. If the record has `corpus`, `failed` lists each case that the binding fails in the pinned corpus and that is not an
   expected failure. `expected` lists each expected conformance failure of the binding ([VER-007]).

#### Scenario: SRF-018.01 Expected failure is listed

- **WHEN** a binding fails one corpus case that its own record of expected failures lists
- **THEN** `corpus.expected` holds the identifier of that case

#### Scenario: SRF-018.02 Binding without a corpus result

- **WHEN** a binding has no `corpus` member in its record
- **THEN** the binding can show the sticker, and the badge has no pass part

### Requirement: SRF-019 The corpus result names only cases of the pinned corpus

`corpus.cases` SHALL be the number of cases in the corpus of the pinned spec artifact. `failed` and `expected` SHALL
hold only identifiers of cases of that corpus, and no case more than once in the two arrays together.

#### Scenario: SRF-019.01 Count of another corpus

- **WHEN** `corpus.cases` is 360 and the pinned corpus has 370 cases
- **THEN** the record is invalid

#### Scenario: SRF-019.02 Identifier that is not a case

- **WHEN** `corpus.failed` holds an identifier that is not a case of the pinned corpus
- **THEN** the record is invalid

#### Scenario: SRF-019.03 Case listed twice

- **WHEN** a case is in `corpus.failed` and in `corpus.expected`
- **THEN** the record is invalid
