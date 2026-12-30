# error-model Specification

## Purpose

Defines the language-neutral error taxonomy for OSCAL bindings and maps each failure situation to a category. Every
binding then reports the same conditions, even though each language surfaces errors in its own idiom.

## Requirements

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

Each error situation MUST map to the one most specific category.

#### Scenario: ERR-001.08 Same category in each surfacing style

- **WHEN** one binding raises an exception and another binding returns an error value for the same
  input that is not valid JSON
- **THEN** both bindings report the parse-error category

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

### Requirement: ERR-017 A structured entry of a parse error can carry a departure

A structured entry of [PRS-006] SHALL carry a departure only when the contract states the
departure for its failure. A departure is the `id` of a departure of the contract from OSCAL: `D-`
and three digits. `docs/oscal-departures.json` of the spec artifact holds the entry of each such
`id`. A structured entry carries one departure or none. In each binding, a caller can read the
departure of an entry, or test that the entry has none.

#### Scenario: ERR-017.01 A failure that the vendored schema also gives carries no departure

- **WHEN** a catalog holds a member that the schema does not define, and has no other fault
- **THEN** the parse error carries one structured entry, and the entry carries no departure

#### Scenario: ERR-017.02 A failure of a rule with a departure

- **WHEN** the index entry of `PRS-019` in `openspec/requirements.json` holds `departures`, and a
  catalog has the `last-modified` `19-02-29T00:00:00Z` and no other fault
- **THEN** the parse error carries one structured entry, and a caller reads a departure from it

### Requirement: ERR-009 Error categories form a tree

The categories of [ERR-001] SHALL form a tree. The parent of the document-type mismatch category is
the parse-error category. No other category has a parent. An error in a category is also in each
ancestor of that category. In each binding, a caller can test whether an error is in a category. The
test is true for an error in that category or in a descendant of that category, and false for any
other error.

#### Scenario: ERR-009.01 An error in a subcategory is also in its parent

- **WHEN** a typed parser receives a document of another type
- **THEN** the error is in the document-type-mismatch category, and a test for the parse-error
  category is true

#### Scenario: ERR-009.02 An error in a parent is not in its subcategory

- **WHEN** a parse operation receives input that is not valid JSON
- **THEN** a test for the parse-error category is true, and a test for the document-type-mismatch
  category is false

#### Scenario: ERR-009.03 A reference error is not a parse error

- **WHEN** the caller resolves an import whose `href` is relative and gives no base URI
- **THEN** the binding reports the reference-error category, and a test for the parse-error category
  is false, and a test for the not-found category is false

#### Scenario: ERR-009.04 An integrity error is not a parse error

- **WHEN** the caller resolves an import whose candidate `rlink` has a `hash` of an algorithm that
  the binding does not support
- **THEN** the binding reports the integrity-error category, and a test for the parse-error category
  is false, and a test for the reference-error category is false

#### Scenario: ERR-009.05 A resolution error is not a parse error or a reference error

- **WHEN** a profile imports itself
- **THEN** the binding reports the resolution-error category, and a test for the parse-error
  category is false, and a test for the reference-error category is false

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

### Requirement: ERR-011 An element over a documented limit is a limit-exceeded error

The error that [ELV-004] item 2 in the element-validation capability requires SHALL be in the
limit-exceeded category of [ERR-001]. The error SHALL carry the limit property of [ERR-010]. It is
not a parse error.

#### Scenario: ERR-011.01 Element over a documented depth limit maps to limit-exceeded

- **WHEN** a binding documents a limit on the nesting depth of an element, and the caller validates
  an element that nests deeper than the limit
- **THEN** the binding reports the limit-exceeded category, and the error carries the limit property

#### Scenario: ERR-011.02 Limit-exceeded is not a parse error

- **WHEN** a binding documents a limit on the nesting depth of an element, and the caller validates
  an element that nests deeper than the limit
- **THEN** a test for the parse-error category is false

### Requirement: ERR-012 A path that cannot be read is a read error

A file-path parse operation that cannot read the file at a path SHALL report the read-error category
of [ERR-001]. The exception is a path that the platform reports as missing, which [PRS-002] covers.
Examples of a read error:

1. The caller cannot read the file or search a directory of the path.
2. The path is a directory.
3. The path holds a loop of symbolic links.
4. An I/O error occurs during the read.

The error SHALL name the path. It is not a parse error and not a not-found error.

#### Scenario: ERR-012.01 Directory maps to read error

- **WHEN** a file-path parse operation receives a path that is a directory
- **THEN** the binding reports the read-error category and includes the path

#### Scenario: ERR-012.02 File without read permission maps to read error

- **WHEN** a file-path parse operation receives a path to a file that the caller has no permission
  to read
- **THEN** the binding reports the read-error category and includes the path

#### Scenario: ERR-012.03 Read error is not a parse error or a not-found error

- **WHEN** a file-path parse operation receives a path that is a directory
- **THEN** a test for the parse-error category is false, and a test for the not-found category is
  false

### Requirement: ERR-013 Invalid input to a back-matter builder is a builder error

Each validation error that a builder of the backmatter-builders capability reports SHALL be in the
builder-error category of [ERR-001]. It is not a parse error.

#### Scenario: ERR-013.01 Invalid hash algorithm maps to builder error

- **WHEN** the caller builds a hash with an algorithm that the schema rejects
- **THEN** the binding reports the builder-error category

#### Scenario: ERR-013.02 Builder error is not a parse error

- **WHEN** the caller builds a resource with a key and an identifier
- **THEN** the binding reports the builder-error category, and a test for the parse-error category
  is false
