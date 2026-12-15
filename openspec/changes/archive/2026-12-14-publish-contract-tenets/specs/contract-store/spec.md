## ADDED Requirements

### Requirement: STO-088 The contract store publishes its tenets in the README and in the OpenSpec config

The contract store SHALL publish its tenets in the section `## Contract tenets` of `README.md`.
The `context` of
`openspec/config.yaml` SHALL hold a section with the same heading and text. A section ends at the
next heading of level 1 or 2. Line breaks and indentation are not part of the text.
The checks SHALL fail when:

1. A file has no such section, or more than one.
2. A section is empty.
3. The two texts differ.

#### Scenario: STO-088.01 Same text with other line breaks passes

- **WHEN** the two sections hold the same words, and the `context` of `openspec/config.yaml` breaks
  and indents the lines in other places
- **THEN** the contract store checks pass

#### Scenario: STO-088.02 Changed tenet fails

- **WHEN** one word of a tenet in `openspec/config.yaml` differs from the same tenet in `README.md`
- **THEN** the contract store checks fail and name `README.md` and `openspec/config.yaml`

#### Scenario: STO-088.03 Missing section fails

- **WHEN** `README.md` has no section `## Contract tenets`
- **THEN** the contract store checks fail and name `README.md`
