# Spec Delta

## MODIFIED Requirements

### Requirement: PRS-009 Enum values are checked by the kind of the enum

Parsing SHALL check each enum value by the kind of its enum, open or closed, as `names.json` records it. The rules
apply at every depth. Element validation applies them to an element.

1. For a closed enum, parsing MUST reject a value that is not in the enum, with a parse error of [ERR-001].
2. For an open enum, parsing MUST accept a value that is not in the enum when the value is valid for the base datatype.
   Parsing MUST keep that value, so that serialization writes it unchanged.

#### Scenario: PRS-009.01 Out-of-set value of a closed enum is rejected

- **WHEN** the `how-many` property of a parameter selection carries `seven`, and the closed enum allows only `one` and
  `one-or-more`
- **THEN** parsing reports a parse error

#### Scenario: PRS-009.02 Off-list value of an open enum is accepted

- **WHEN** the `algorithm` property of a hash carries a valid string that is not in the open enum
- **THEN** parsing accepts the document, and serialization writes the same value

#### Scenario: PRS-009.03 Element validation rejects an out-of-set closed value

- **WHEN** the caller validates a parameter-selection element whose `how-many` property carries `seven`
- **THEN** the result reports invalid

### Requirement: PRS-013 The root key selects the document type of the parse failures

The root key of a document type is the `body-field` of its `document` entry in `names.json`. A parse error of [PRS-001], or of an operation defined through it, SHALL meet these
conditions:

1. For an object whose root keys name exactly one document type, each structured entry is a failure of that type.
2. For an input that is not an object or has no root key, the error states that the input names no OSCAL document
   type. It carries no failure of any document type.

#### Scenario: PRS-013.01 One fault gives one entry

- **WHEN** the caller parses a catalog in which the first resource link of the first resource of the back matter
  carries `media_type` in place of `media-type`
- **THEN** the parse error carries exactly one structured entry, and its location is
  `$['catalog']['back-matter']['resources'][0]['rlinks'][0]`

#### Scenario: PRS-013.02 An object with no root key

- **WHEN** the caller parses an object whose only key is `not-an-oscal-document`
- **THEN** the parse error states that the input names no OSCAL document type, and it carries no failure of any
  document type

### Requirement: PRS-014 A distinguishing property selects the nested-union branch of parse failures

A parse error of [PRS-001] SHALL meet this condition when its document root names exactly one document type. The
condition also applies to an operation that the contract defines through a parse operation.

1. If an object holds the distinguishing property that `names.json` records for exactly one nested-union
   branch (the `property` of a variant of a `union` entry), that object selects the branch. Each structured entry for a failure of the object is a failure of that
   branch.

#### Scenario: PRS-014.01 Invalid closed enum in a selected parameter branch

- **WHEN** the caller parses a catalog in which the selection of the first parameter sets `how-many` to
  `seven`
- **THEN** the parse error carries exactly one structured entry, and its location is
  `$['catalog']['params'][0]['select']['how-many']`

### Requirement: PRS-024 An object without an optional distinguishing property conforms to each branch

An object of a nested union conforms to a branch when it meets the schema of that branch. When each branch defines its
distinguishing property as optional, an object that holds none of them conforms to each branch. Parsing SHALL accept
such an object when it meets the other rules of the schema, and SHALL NOT select a branch for it ([PRS-014]).

#### Scenario: PRS-024.01 Group without a distinguishing property

- **WHEN** each branch of the catalog group union defines its distinguishing property as optional, and a group object
  holds `title` and neither `groups` nor `controls`
- **THEN** the object conforms to both `CatalogGroupWithGroups` and `CatalogGroupWithControls`, and parsing reports no
  failure for it
