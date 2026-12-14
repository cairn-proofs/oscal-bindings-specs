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

### Requirement: SRF-017 The badge text states the version, the implemented share and the pass share

`badge` SHALL be `<V> | <I>% implemented`, where V is `VERSION` of the pinned spec artifact. With
`corpus`, it SHALL continue with ` | <P>% pass`, and with ` (<N> expected failures)` when
`expected` is not empty. I is the number of `implemented` statuses over the number of statuses
that are not `not-offered`, and 0 when that number is 0. P is `cases - failed - expected` over
`cases - expected`, and 100 when that is 0. Each share rounds down to a whole percent.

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

#### Scenario: SRF-017.06 Not-offered statuses leave the implemented share

- **WHEN** a record has 100 statuses: 95 `implemented`, 3 `not-offered` and 2 `not-implemented`
- **THEN** I is 97, because 95 of the 97 statuses that count are `implemented`

#### Scenario: SRF-017.07 Binding that offers no optional feature

- **WHEN** a record gives `not-offered` to each conditional requirement and `implemented` to each
  other requirement
- **THEN** `badge` shows `100% implemented`

## ADDED Requirements

### Requirement: SRF-022 A binding publishes only artifacts that its own release pipeline built and checked

A binding SHALL publish an artifact only from its own release pipeline, and only after a conformance
run of the pinned corpus on the tagged commit of the artifact has run each case that applies to the
binding and had only expected failures ([VER-007]). Each published artifact SHALL carry a signature
or provenance statement, and the binding SHALL document the mechanism. With it, a consumer can check
that nobody changed the artifact, and read the repository and the tagged commit that built it.

#### Scenario: SRF-022.01 Package that a developer machine built

- **WHEN** a binding uploads to a package registry a package that a developer machine built
- **THEN** the binding does not conform

#### Scenario: SRF-022.02 Conformance run with an unexpected failure

- **WHEN** the conformance run for a release fails a case that is not an expected failure of the
  binding
- **THEN** the binding publishes no artifact of that release

#### Scenario: SRF-022.05 Run that did not cover the corpus

- **WHEN** a conformance run stopped before it ran each case that applies to the binding. The README
  of the pinned corpus states which cases a binding skips
- **THEN** the binding publishes no artifact of that release

#### Scenario: SRF-022.03 Consumer checks a published artifact

- **WHEN** a consumer checks a published artifact with the mechanism that the binding documents
- **THEN** the check gives the repository of the binding and the tagged commit. The check fails for
  a copy of the artifact with one changed byte

#### Scenario: SRF-022.04 Registry without signatures

- **WHEN** the package registry of the binding has no signature support, and the binding publishes
  a provenance statement that meets [SRF-022.03] for each artifact
- **THEN** the binding meets this rule
