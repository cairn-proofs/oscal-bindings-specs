## ADDED Requirements

### Requirement: SRF-021 The pin names the archive by the URL of its release asset

The member `archive` of `pin` in the traceability record ([SRF-015]) SHALL be an `https` URL. It
names the release asset that holds the archive. The member `sha256`, and not the URL, fixes the
content that the binding pins.

#### Scenario: SRF-021.01 Record with an https URL is valid

- **WHEN** `pin.archive` of a record is
  `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`
- **THEN** the record conforms to the JSON Schema

#### Scenario: SRF-021.02 Record with a file path is invalid

- **WHEN** `pin.archive` of a record is `vendor/specs.tar.gz`
- **THEN** the record does not conform to the JSON Schema
