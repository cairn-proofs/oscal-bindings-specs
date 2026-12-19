# Spec Delta

## ADDED Requirements

### Requirement: STO-107 The manifest entry of a date constraint accepts a leap day from 1904 to 1996

A `matches` entry whose constraint has the datatype `date`, `date-time` or `date-time-with-timezone`
SHALL use the pattern of that datatype in `metaschema-datatypes.xsd`. It SHALL also accept a value whose date is
29 February of a year from 1904 to 1996 that 4 divides, when the pattern accepts the value with the day `28`. The
reference evaluator of the contract store checks SHALL apply the same rule.

#### Scenario: STO-107.01 A published date on a leap day of 1996

- **WHEN** a back-matter resource has a property `published` with the value
  `1996-02-29T00:00:00Z`
- **THEN** the entry `oscal-back-matter-resource-prop-published-datatype` gives no failure

#### Scenario: STO-107.02 A release date on 29 February of a year that is not a leap year

- **WHEN** a component has a property `release-date` with the value `1997-02-29`
- **THEN** the entry `oscal-component-release-date-value-datatype` gives one failure, at the
  location of the value
