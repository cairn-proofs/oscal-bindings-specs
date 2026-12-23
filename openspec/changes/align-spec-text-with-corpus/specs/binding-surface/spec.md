## MODIFIED Requirements

### Requirement: SRF-016 Each requirement that a binding implements has a status in the record

The member `requirements` SHALL hold one status for each requirement in the index of the pinned
version, and no other. A status is `implemented`, `not-implemented` or
`not-offered`. A requirement is conditional when its index entry has `conditional` `true`. A
binding SHALL give `not-offered` to each conditional requirement for a feature that its text or
[YML-001] names and that the binding does not offer, and to no other. A requirement that an
operation entry cites MUST be `implemented`.

#### Scenario: SRF-016.01 Every binding requirement has a status

- **WHEN** the index of the pinned version holds 100 requirements
- **THEN** `requirements` holds 100 statuses

#### Scenario: SRF-016.02 Requirement that the contract store implements has no status

- **WHEN** `requirements` holds a status for `STO-053`, which the index does not hold
- **THEN** the record is invalid

#### Scenario: SRF-016.03 Cited requirement is implemented

- **WHEN** an operation entry cites [PRS-001], and `requirements` gives `PRS-001` the status `not-implemented`
- **THEN** the record is invalid

#### Scenario: SRF-016.04 Conditional requirement that the binding does not offer

- **WHEN** the index entry of [REF-012] has `conditional` `true`, the binding offers no resolver,
  and `requirements` gives `REF-012` the status `not-offered`
- **THEN** the record is valid

#### Scenario: SRF-016.05 Requirement that is not conditional cannot be not offered

- **WHEN** the index entry of [PRS-001] has no `conditional`, and `requirements` gives `PRS-001`
  the status `not-offered`
- **THEN** the record is invalid

#### Scenario: SRF-016.06 Binding that offers a feature gives its requirements a status of use

- **WHEN** a binding offers a resolver, and `requirements` gives [REF-012] the status `not-offered`
- **THEN** the binding does not conform

#### Scenario: SRF-016.07 Binding that does not offer a feature gives its requirements not offered

- **WHEN** the index entry of [REF-012] has `conditional` `true`, the binding offers no resolver,
  and `requirements` gives `REF-012` the status `not-implemented`
- **THEN** the binding does not conform
