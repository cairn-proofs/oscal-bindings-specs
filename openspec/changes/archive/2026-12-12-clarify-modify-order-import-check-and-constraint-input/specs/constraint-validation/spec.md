## MODIFIED Requirements

### Requirement: CNS-017 A document meets the manifest when no entry fails for it

For a document, the entries give a result only if it conforms to the schema. Such a document meets
the constraint manifest when no entry fails for it, with the document context queries of [CNS-007].
The requirement of each kind states when an entry fails. Each failure SHALL have the `id` of its
entry and the [CNS-024] location of its target node, or of its context node for
`has-cardinality`. An entry SHALL give at most one failure for one location, or for one location
and one key of [CNS-012].

#### Scenario: CNS-017.01 A document with one failure

- **WHEN** a document conforms to the schema, and one entry gives one failure for it
- **THEN** the document does not meet the constraint manifest

#### Scenario: CNS-017.02 A document with no failure

- **WHEN** a document conforms to the schema, and no entry gives a failure for it
- **THEN** the document meets the constraint manifest

#### Scenario: CNS-017.03 A target node of two context nodes

- **WHEN** a control holds a control enhancement, the enhancement holds a part with a name that
  `oscal-control-statement-part-name` does not allow, and the target queries of the entry select
  the part from both controls
- **THEN** the entry gives one failure for the part
