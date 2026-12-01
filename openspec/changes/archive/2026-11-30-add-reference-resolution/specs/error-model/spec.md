## MODIFIED Requirements

### Requirement: ERR-001 Error situations map to a fixed taxonomy

The implementation SHALL distinguish ten error categories. Each category is the same in each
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

Each error situation MUST map to exactly one category.

#### Scenario: ERR-001.08 Same category in each surfacing style

- **WHEN** one binding raises an exception and another binding returns an error value for the same
  input that is not valid JSON
- **THEN** both bindings report the parse-error category

## ADDED Requirements

### Requirement: ERR-014 A reference error has no parent category

The reference-error category of [ERR-001] SHALL have no parent category. The reference-resolution
capability states each situation that reports it. A reference error is not a parse error and not a
not-found error.

#### Scenario: ERR-014.01 A reference error is not a parse error

- **WHEN** the caller resolves an import whose `href` is relative and gives no base URI
- **THEN** the binding reports the reference-error category, and a test for the parse-error category
  is false, and a test for the not-found category is false

### Requirement: ERR-015 An integrity error has no parent category

The integrity-error category of [ERR-001] SHALL have no parent category. The reference-resolution
capability states each situation that reports it. An integrity error is not a parse error and not a
reference error.

#### Scenario: ERR-015.01 An integrity error is not a parse error

- **WHEN** a binding supports SHA-256, the caller resolves an import whose `rlink` has a SHA-256
  hash, and the resolver gives other bytes
- **THEN** the binding reports the integrity-error category, and a test for the parse-error category
  is false, and a test for the reference-error category is false
