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

Each error situation MUST map to the one most specific category.

#### Scenario: ERR-001.08 Same category in each surfacing style

- **WHEN** one binding raises an exception and another binding returns an error value for the same
  input that is not valid JSON
- **THEN** both bindings report the parse-error category

### Requirement: ERR-017 A structured entry of a parse error can carry a departure

A structured entry of [PRS-006] SHALL carry a departure only when the contract states the
departure for its failure. A departure is the `id` of a departure of the contract from OSCAL: `D-`
and three digits. An entry carries one departure or none. In each binding, a caller can read the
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

## REMOVED Requirements

### Requirement: ERR-003 Parse errors expose structured validation detail

**Reason**: [PRS-006] and [PRS-022] state the same rule for the structured entries of a parse error.

**Migration**: Cite [PRS-006] for the structured entries of a parse error, and [PRS-022] for one
entry for each fault.

### Requirement: ERR-004 Inputs that are not a valid document are a parse error

**Reason**: The requirement of each input states its parse error: [PRS-001] for input that is not
valid UTF-8 or not valid JSON, [PRS-004] for input that does not conform to the schema, [PRS-015]
for the constraint manifest, [PRS-010] for a documented limit, [PRS-020] and [PRS-023] for a JSON
input, and [YML-002], [YML-003], [YML-004] and [YML-009] for a YAML input.

**Migration**: Cite the requirement of the input. [PRS-006] states the structured entries of the
parse error.

### Requirement: ERR-005 A document of another type is a document-type mismatch

**Reason**: [PRS-003] states that a typed parser reports the document-type mismatch category for a
document of another type.

**Migration**: Cite [PRS-003].

### Requirement: ERR-006 A missing file is a not-found error

**Reason**: [PRS-002] states that a missing file is a not-found error that names the path, and is
not a parse error.

**Migration**: Cite [PRS-002].

### Requirement: ERR-007 A type-restricted accessor on an unsupported document type is an access error

**Reason**: [FAC-004] states that the assessment-period accessor reports the access-error category
for another document type. It is the only type-restricted accessor.

**Migration**: Cite [FAC-004].

### Requirement: ERR-008 An element type that the binding does not recognize is an unknown-element-type error

**Reason**: [ELV-003] states that an element type that the binding does not recognize is an
unknown-element-type error.

**Migration**: Cite [ELV-003].

### Requirement: ERR-014 A reference error has no parent category

**Reason**: [ERR-009] states that the reference-error category has no parent. The
reference-resolution capability states each situation that reports it.

**Migration**: Cite [ERR-009]. Its scenario [ERR-009.03] holds the scenario of this requirement.

### Requirement: ERR-015 An integrity error has no parent category

**Reason**: [ERR-009] states that the integrity-error category has no parent. [REF-008] states each
situation that reports it.

**Migration**: Cite [ERR-009]. Its scenario [ERR-009.04] holds the scenario of this requirement.

### Requirement: ERR-016 A resolution error has no parent category

**Reason**: [ERR-009] states that the resolution-error category has no parent. The
profile-resolution capability states each situation that reports it.

**Migration**: Cite [ERR-009]. Its scenario [ERR-009.05] holds the scenario of this requirement.
