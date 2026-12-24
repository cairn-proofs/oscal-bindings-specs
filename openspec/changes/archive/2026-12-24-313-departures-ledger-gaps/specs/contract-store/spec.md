## MODIFIED Requirements

### Requirement: STO-107 The manifest entry of a date constraint accepts a leap day from 1904 to 1996 and each offset up to 14 hours

A `matches` entry whose constraint has the datatype `date`, `date-time` or `date-time-with-timezone`
SHALL use the pattern of that datatype in `metaschema-datatypes.xsd`. It SHALL also accept a value
when the pattern accepts the value after each replacement of [PRS-028] that applies. The reference
evaluator of the contract store checks SHALL apply the same rule.

#### Scenario: STO-107.01 A published date on a leap day of 1996

- **WHEN** a back-matter resource has a property `published` with the value
  `1996-02-29T00:00:00Z`
- **THEN** the entry `oscal-back-matter-resource-prop-published-datatype` gives no failure

#### Scenario: STO-107.02 A release date on 29 February of a year that is not a leap year

- **WHEN** a component has a property `release-date` with the value `1997-02-29`
- **THEN** the entry `oscal-component-release-date-value-datatype` gives one failure, at the
  location of the value

#### Scenario: STO-107.03 A release date with the offset -02:30

- **WHEN** a component has a property `release-date` with the value `2026-07-01-02:30`
- **THEN** the entry `oscal-component-release-date-value-datatype` gives no failure

#### Scenario: STO-107.04 A published date with the offset +14:30

- **WHEN** a back-matter resource has a property `published` with the value
  `2026-07-01T00:00:00+14:30`
- **THEN** the entry `oscal-back-matter-resource-prop-published-datatype` gives one failure, at
  the location of the value

## ADDED Requirements

### Requirement: STO-126 The closed prop-name lists of a component allow the names that its other constraints test

The manifest entry of the `allowed-values` constraint `oscal-component-prop-name` of
`defined-component` SHALL also list `implementation-point`, `inherited-uuid` and
`physical-location`. The manifest entry of `oscal-component-prop-name-values` of
`system-component` SHALL also list `physical-location`. Each entry keeps each other member that
the constraint as written gives it. The reference evaluator of the contract store checks SHALL
apply the same lists.

#### Scenario: STO-126.01 An implementation point with an allowed value

- **WHEN** a defined component has a property of the OSCAL namespace with the name
  `implementation-point` and the value `internal`
- **THEN** no entry of the manifest gives a failure for the property

#### Scenario: STO-126.02 An implementation point with another value

- **WHEN** a defined component has a property of the OSCAL namespace with the name
  `implementation-point` and the value `inside`
- **THEN** the entry `oscal-component-implementation-point-value` gives one failure, at the
  location of the value, and no `allowed-values` entry gives a failure for the name

#### Scenario: STO-126.03 A physical location of a defined component that does not exist

- **WHEN** a component definition has no location, and a defined component has a property of the
  OSCAL namespace with the name `physical-location` and the value
  `22222222-0000-4000-a000-000000000002`
- **THEN** the `index-has-key` entry `oscal-index-metadata-location-uuid` gives one failure, at the
  location of the property, and no `allowed-values` entry gives a failure for the name

#### Scenario: STO-126.04 An inherited UUID of a defined component that is not a UUID

- **WHEN** a defined component has a property of the OSCAL namespace with the name
  `inherited-uuid` and the value `x`
- **THEN** the entry `oscal-component-inherited-uuid-value-datatype` gives one failure, at the
  location of the value, and no `allowed-values` entry gives a failure for the name

#### Scenario: STO-126.05 A physical location of a system component that exists

- **WHEN** the metadata of a system security plan has the location
  `22222222-0000-4000-a000-000000000002`, and a system component has a property of the OSCAL
  namespace with the name `physical-location` and that value
- **THEN** no entry of the manifest gives a failure for the property

## RENAMED Requirements

- FROM: `### Requirement: STO-107 The manifest entry of a date constraint accepts a leap day from 1904 to 1996`
- TO: `### Requirement: STO-107 The manifest entry of a date constraint accepts a leap day from 1904 to 1996 and each offset up to 14 hours`
