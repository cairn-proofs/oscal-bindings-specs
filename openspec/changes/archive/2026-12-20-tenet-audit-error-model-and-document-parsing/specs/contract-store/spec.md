## MODIFIED Requirements

### Requirement: STO-044 Each enum site is a named type, marked open or closed

Each enum site SHALL produce a canonical enum type, also for a closed enum. The kinds of enum are:

1. An enum in an `anyOf` with its base datatype is open, as [PRS-009] states.
2. An enum in an `allOf` with its base datatype is closed.

The naming manifest SHALL record whether each enum is open or closed. It does not record the enum values or member
names.

#### Scenario: STO-044.02 Closed enum gets a type

- **WHEN** the `parameter-selection` definition holds the values `one` and `one-or-more` in an `allOf` with a token
  datatype, in its `how-many` property
- **THEN** the derivation produces a closed enum type named `ParameterSelectionHowMany`

#### Scenario: STO-044.03 Open enum is marked open

- **WHEN** the `hash` definition holds the `algorithm` enum in an `anyOf` with a string datatype
- **THEN** the naming manifest marks `HashAlgorithm` as open
