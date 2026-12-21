## MODIFIED Requirements

### Requirement: ELV-004 A binding can limit the resources that element validation uses

A binding SHALL document each resource limit that it applies to element validation, as [PRS-010]
requires for a parse operation, and MUST NOT apply another limit. For an element over a documented
limit:

1. Over a limit that counts failures, the operation SHALL return an invalid result. [PRS-012]
   applies to its failures, with the result for the parse error and this limit for a limit of
   [PRS-010].
2. Over any other limit, the operation SHALL report an error, as [ERR-011] states.

#### Scenario: ELV-004.01 Failures over a documented failure limit

- **WHEN** a binding documents a limit of 100 failures for element validation, and the failures of
  an element give 1000 failures
- **THEN** the result reports invalid, lists 100 failures, states that the list is incomplete, and
  identifies the limit

#### Scenario: ELV-004.02 Element over a documented depth limit

- **WHEN** a binding documents a limit on the nesting depth of an element, and the caller validates
  an element that nests deeper than the limit
- **THEN** the operation reports the limit-exceeded error, and returns no valid or invalid result

#### Scenario: ELV-004.03 No undocumented limit

- **WHEN** a binding documents no limit for element validation, and the caller validates an element
  with 10,000 failures
- **THEN** the result reports invalid and lists each of the 10,000 failures
