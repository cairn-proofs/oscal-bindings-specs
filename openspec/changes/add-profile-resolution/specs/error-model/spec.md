# Spec Delta

## MODIFIED Requirements

### Requirement: ERR-001 Error situations map to a fixed taxonomy

The implementation SHALL distinguish eleven error categories. Each category is the same in each
language, whether the error is an exception, a returned result, or an error value:

1. Parse error.
2. Document-type mismatch, a subcategory of parse error.
3. Not-found.
4. Access error.
5. Unknown element type.
6. Limit exceeded.
7. Read error.
8. Builder error.
9. Reference error.
10. Integrity error.
11. Resolution error.

Each error situation MUST map to exactly one category.

#### Scenario: ERR-001.08 Same category in each surfacing style

- **WHEN** one binding raises an exception and another binding returns an error value for the same
  input that is not valid JSON
- **THEN** both bindings report the parse-error category

## ADDED Requirements

### Requirement: ERR-016 A resolution error has no parent category

The resolution-error category of [ERR-001] SHALL have no parent category. The
profile-resolution capability states each situation that reports it. A resolution error is not a
parse error and not a reference error.

#### Scenario: ERR-016.01 A resolution error is not a parse error or a reference error

- **WHEN** a profile imports itself
- **THEN** the binding reports the resolution-error category, and a test for the parse-error
  category is false, and a test for the reference-error category is false

[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
