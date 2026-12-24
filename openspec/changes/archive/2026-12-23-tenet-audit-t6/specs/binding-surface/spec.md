## MODIFIED Requirements

### Requirement: SRF-015 The traceability record conforms to the traceability schema

The traceability record SHALL conform to `openspec/traceability.schema.json` of the spec artifact
version that the binding pins. `VERSION` of the archive that `pin.sha256` fixes gives the version
that the binding pins. The member `pin.sha256`, and not the URL in `pin.archive`, fixes the content
that the binding pins.

#### Scenario: SRF-015.01 Record without a pin is invalid

- **WHEN** a record has no `pin` member
- **THEN** the record does not conform to the JSON Schema

#### Scenario: SRF-015.02 Record without a corpus result is valid

- **WHEN** a record has `format`, `pin`, `operations`, `requirements` and `badge`, and has no `corpus` member
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-015.03 Record with an https URL is valid

- **WHEN** `pin.archive` of a record is
  `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-015.04 Record with a file path is invalid

- **WHEN** `pin.archive` of a record is `vendor/specs.tar.gz`
- **THEN** the record does not conform to the JSON Schema

### Requirement: SRF-016 Each requirement that a binding implements has a status in the record

The member `requirements` SHALL hold one status for each requirement in the index of the pinned
version, and no other. A requirement is conditional when its index entry has `conditional` `true`. A
binding SHALL give `not-offered` to each conditional requirement for a feature that its text or
[YML-001] names and that the binding does not offer, and to no other. An identifier that an
operation entry cites MUST name a requirement in the index and MUST have the status `implemented`.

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

#### Scenario: SRF-016.08 Retired requirement is not in the index

- **WHEN** a record entry holds the retired identifier [YML-011]
- **THEN** the record is invalid, because the index has no entry for that identifier

## REMOVED Requirements

### Requirement: SRF-004 Contract identifiers in a traceability record resolve in the requirement index

**Reason**: [SRF-016] states the rule: an identifier that an operation entry cites names a
requirement in the index and has the status `implemented`. So SRF-004 adds no rule. SRF-004.01 and
SRF-004.03 retire with it on purpose: SRF-016.02 and SRF-016.08 hold the same rule for the
identifiers of the `requirements` map and of an operation entry.

**Migration**: Cite [SRF-016] in place of SRF-004. SRF-016.08 holds the case of SRF-004.02.

### Requirement: SRF-021 The pin names the archive by the URL of its release asset

**Reason**: The traceability schema requires an `https` URL in `pin.archive`, and [SRF-015] states
that `pin.sha256`, not the URL, fixes the content.

**Migration**: Cite [SRF-015] in place of SRF-021. SRF-015.03 and SRF-015.04 hold the cases of
SRF-021.01 and SRF-021.02.

## RENAMED Requirements

- FROM: `### Requirement: SRF-015 The traceability record holds the pin, the statuses, the badge and a corpus result`
- TO: `### Requirement: SRF-015 The traceability record conforms to the traceability schema`
