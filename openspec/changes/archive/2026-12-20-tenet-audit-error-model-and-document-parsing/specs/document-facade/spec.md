## MODIFIED Requirements

### Requirement: FAC-004 The assessment-period accessor is restricted to Assessment Plan and Assessment Results

The facade SHALL offer an assessment-period accessor for Assessment Plan and Assessment Results documents. The accessor
returns a start and an end. A call on any other document type MUST report the access-error category of
[ERR-001].

#### Scenario: FAC-004.04 Wrong document type reports an access error

- **WHEN** the caller requests the assessment period of a Catalog document
- **THEN** the accessor reports an access error
