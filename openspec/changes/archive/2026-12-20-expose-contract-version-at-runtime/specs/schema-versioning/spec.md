# Spec Delta

## ADDED Requirements

### Requirement: VER-009 A binding exposes the spec artifact version that it pins

A binding SHALL expose the artifact version that it pins [VER-005] through its public API, in the
same module, type or namespace and in the same form as the OSCAL release of [VER-002]. A consumer
needs no second import, lookup or request. The value is the text of `VERSION` of the pinned archive,
without the line end, `v` prefix or archive hash. It is a public operation for [SRF-003], and its
traceability entry cites VER-009.

#### Scenario: VER-009.01 Exposed value is the version of the pinned archive

- **WHEN** a binding pins the archive whose `VERSION` holds `0.14.0+oscal.1.2.3`
- **THEN** the binding exposes `0.14.0+oscal.1.2.3` at runtime, with no `v` prefix and no archive
  hash

#### Scenario: VER-009.02 Contract version is next to the OSCAL release

- **WHEN** a consumer gets the module, type or namespace from which it reads at runtime the OSCAL
  release that a binding was generated from
- **THEN** the consumer reads the artifact version from that module, type or namespace, in the
  same form, with no second import, metadata lookup, network request or resource read

#### Scenario: VER-009.03 Value that differs from the pin

- **WHEN** a binding exposes a value that differs from `VERSION` of the archive that `pin.sha256`
  of its traceability record fixes
- **THEN** the binding does not conform

#### Scenario: VER-009.04 Exposed value is recorded

- **WHEN** a binding exposes the artifact version
- **THEN** the traceability record of the binding holds an entry for the exposed value that cites
  `VER-009`
