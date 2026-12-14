## MODIFIED Requirements

### Requirement: STO-064 The binding checker checks the derived members of the record

The binding checker SHALL fail when:

1. `badge` differs from the text that [SRF-017] defines.
2. `corpus` breaks [SRF-019].
3. `requirements` breaks [SRF-016].

#### Scenario: STO-064.01 Stale badge fails

- **WHEN** a status changes and `badge` is not regenerated
- **THEN** the binding checker fails and names `badge`

#### Scenario: STO-064.02 Corpus count of another corpus fails

- **WHEN** `corpus.cases` is 360 and the pinned corpus has 370 cases
- **THEN** the binding checker fails and names `corpus.cases`

#### Scenario: STO-064.03 Identifier that is not a case fails

- **WHEN** `corpus.failed` holds an identifier that is not a case of the pinned corpus
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-064.04 Missing status fails

- **WHEN** the index of the pinned version holds [PRS-001], and `requirements` has no status for it
- **THEN** the binding checker fails and names `PRS-001`

#### Scenario: STO-064.05 Not-offered status of a requirement that is not conditional fails

- **WHEN** the index entry of [PRS-001] has no `conditional`, and `requirements` gives `PRS-001`
  the status `not-offered`
- **THEN** the binding checker fails and names `PRS-001`

## ADDED Requirements

### Requirement: STO-087 The requirement index marks each conditional requirement

The contract store SHALL keep `openspec/conditional-requirements.yaml`, the list of the
identifiers of the conditional requirements of [SRF-016]. In the requirement index, the entry of
each listed requirement SHALL hold `conditional` with the value `true`, and no other entry SHALL
hold `conditional`. The contract store checks MUST fail when the list names an identifier that the
index does not hold, or names one identifier more than once.

#### Scenario: STO-087.01 Listed requirement is marked

- **WHEN** the list holds `REF-012`
- **THEN** the index entry of `REF-012` holds `conditional` with the value `true`

#### Scenario: STO-087.02 Requirement that is not listed has no marker

- **WHEN** the list does not hold `PRS-001`
- **THEN** the index entry of `PRS-001` has no `conditional` member

#### Scenario: STO-087.03 Listed identifier that the index does not hold fails

- **WHEN** the list holds `STO-053`, a requirement that the contract store implements
- **THEN** the contract store checks fail and name `STO-053`
