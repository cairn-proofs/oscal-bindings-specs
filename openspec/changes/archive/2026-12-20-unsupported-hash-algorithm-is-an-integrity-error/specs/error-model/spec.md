# Spec Delta

## MODIFIED Requirements

### Requirement: ERR-015 An integrity error has no parent category

The integrity-error category of [ERR-001] SHALL have no parent category. It applies to a `hash` of
an `rlink` whose digest differs, or that the binding cannot check. The reference-resolution
capability states each situation that reports it. An integrity error is not a parse error and not a
reference error.

#### Scenario: ERR-015.01 An integrity error is not a parse error

- **WHEN** the caller resolves an import whose candidate `rlink` has a `hash` of an algorithm that
  the binding does not support
- **THEN** the binding reports the integrity-error category, and a test for the parse-error category
  is false, and a test for the reference-error category is false
