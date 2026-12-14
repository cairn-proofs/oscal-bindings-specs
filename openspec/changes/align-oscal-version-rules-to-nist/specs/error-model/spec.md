## MODIFIED Requirements

### Requirement: ERR-002 A non-raising validity check is available

The implementation SHALL offer a validity check that returns a boolean and never reports an error for invalid input. A
binding can apply a documented limit of [PRS-010] to the check, and the documentation then names the check. The check
returns true for a conformant document that is within each limit that applies to the check. It returns false for any
other input. A conformant document conforms to the schema, meets [PRS-026], and meets the constraint manifest of
[CNS-017].

#### Scenario: ERR-002.01 Valid document returns true

- **WHEN** the caller runs the validity check on a conformant document that is within each documented limit that
  applies to the validity check
- **THEN** it returns true

#### Scenario: ERR-002.02 Invalid document returns false without raising

- **WHEN** the caller runs the validity check on malformed input
- **THEN** it returns false and does not surface an error

#### Scenario: ERR-002.03 Valid document over a documented limit returns false

- **WHEN** a binding documents a limit of [PRS-010] for the validity check, and the caller runs the check on a
  conformant document over that limit
- **THEN** it returns false and does not surface an error

### Requirement: ERR-010 An error can carry portable properties

A property of an error SHALL be independent of its category. An error SHALL carry each property that
the contract defines for its situation, and no other property. In each binding, a caller can test
whether an error carries a property. The properties are:

1. Limit: a documented limit of the binding stopped the operation. The property identifies the
   limit, in a binding-defined form. An error identifies a limit only when it carries this property.
2. Version, which [PRS-027] states.

#### Scenario: ERR-010.01 Same property test in each surfacing style

- **WHEN** one binding raises an exception and another binding returns an error value for a parse of
  a valid document over a documented limit
- **THEN** in both bindings, a test for the limit property is true

#### Scenario: ERR-010.02 An error within each limit carries no limit property

- **WHEN** a document fails schema validation, and no documented limit stops the parse
- **THEN** the parse error does not carry the limit property
