## MODIFIED Requirements

### Requirement: CNS-010 A matches entry checks the full value against its pattern

Each target node of a `matches` entry SHALL hold a string that the pattern of the entry matches in
full, as RFC 9485 defines the match of an I-Regexp. Each other target node gives one failure.

Source: NIST metaschema, `matches` constraints. NIST sets no rule for a pattern that matches a part of the value.

#### Scenario: CNS-010.01 A hash value with the wrong length

- **WHEN** a hash has the algorithm `SHA-256` and a value of 63 hexadecimal digits
- **THEN** the entry `oscal-check-hash-length-SHA2-3-256` gives one failure for the value
