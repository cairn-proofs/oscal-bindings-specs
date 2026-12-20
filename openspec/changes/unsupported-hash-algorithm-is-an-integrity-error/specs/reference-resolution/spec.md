# Spec Delta

## MODIFIED Requirements

### Requirement: REF-008 The binding checks each hash of an rlink

Before it parses the bytes of an `rlink`, the binding SHALL check each `hash` of the `rlink`. For an
algorithm that it supports, it SHALL compare the digest of the bytes with the value, as the vendored
metaschema describes. A digest that differs, or an algorithm that it does not support, SHALL fail
the `rlink` with the integrity-error category of [ERR-001]. The message names an algorithm that it
does not support.

Source: NIST metaschema, `hash` of `rlink`. NIST sets no rule for an algorithm.

#### Scenario: REF-008.01 A hash that matches

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash of the bytes
  that the resolver gives
- **THEN** the resolution returns the target

#### Scenario: REF-008.02 A hash that differs

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash, and the
  resolver gives other bytes
- **THEN** the resolution reports the integrity-error category

#### Scenario: REF-008.03 Uppercase hexadecimal digits

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash of the bytes in
  uppercase hexadecimal digits
- **THEN** the resolution returns the target

#### Scenario: REF-008.04 A hash of an algorithm that the binding does not support

- **WHEN** the candidate `rlink` has one `hash`, and the binding does not support its algorithm
- **THEN** the binding gives the URI of the `rlink` to the resolver, and the resolution reports the
  integrity-error category with a message that names the algorithm

#### Scenario: REF-008.05 A hash that matches and a hash that the binding cannot check

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash of the bytes
  that the resolver gives, and then a `hash` of an algorithm that the binding does not support
- **THEN** the resolution reports the integrity-error category
