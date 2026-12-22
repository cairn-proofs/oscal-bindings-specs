## MODIFIED Requirements

### Requirement: PRS-027 A parse error carries the version property of another release

A parse error SHALL carry the version property of [ERR-010] when all of these conditions are true:

1. The input is a JSON text with no fault of [PRS-020] or [PRS-023]. For a YAML input, use the
   JSON text of [YML-005].
2. The input has a declared version of [PRS-025], and it is not the same text as the active
   release of [VER-002].
3. The parse error identifies no limit of [PRS-010].

The property holds the declared version and the active release. Another parse error SHALL NOT
carry it.

#### Scenario: PRS-027.01 A document of another major version

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog that is
  valid, except that its `oscal-version` is `2.0.0`
- **THEN** the parse error carries the version property, with the declared version `2.0.0` and the
  active release `1.2.3`

#### Scenario: PRS-027.02 A document of an earlier release that fails the schema

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog whose
  `oscal-version` is `1.2.2` and that holds a member that the schema does not define
- **THEN** the parse error carries the version property, with the declared version `1.2.2` and the
  active release `1.2.3`

#### Scenario: PRS-027.03 A document of the active release

- **WHEN** the active release of the binding is `1.2.3`, and the caller parses a catalog whose
  `oscal-version` is `1.2.3` and that holds a member that the schema does not define
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.04 An input that is not JSON

- **WHEN** the caller parses an input that is not valid JSON
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.05 A document with no declared version

- **WHEN** the caller parses a catalog whose `metadata` has no `oscal-version`
- **THEN** the parse error does not carry the version property

#### Scenario: PRS-027.06 A parse error that identifies a limit

- **WHEN** a binding documents a limit of [PRS-010], and the caller parses a document of another
  major version that the limit stops
- **THEN** the parse error carries the limit property and does not carry the version property
