# Spec Delta

## ADDED Requirements

### Requirement: STO-129 A binding duty that a shipped doc states has a requirement of a binding capability

A statement gives a binding a duty when a binding that ignores it gives another result, or another
traceability record, conformance report, evaluator copy or README sticker. A step that tells a
person how to run a tool is not a duty. Each duty that a file of `docs/` or `templates/binding/`
states SHALL have a requirement, with a scenario, in a capability that a binding implements. The
file can explain the duty and cite that requirement.

#### Scenario: STO-129.01 Link target of the badge

- **WHEN** `docs/sticker.md` states that the badge links to the conformance report of the binding
- **THEN** a requirement of `binding-surface` states the link target, and a scenario of that
  requirement checks it

#### Scenario: STO-129.02 Step of a tool

- **WHEN** the agent guide of the templates tells a person not to skip the pre-commit hook with
  `--no-verify`
- **THEN** no requirement has to state the step

#### Scenario: STO-129.03 New duty in a doc only

- **WHEN** a change adds to a file of `docs/` a duty that no requirement of a capability that a
  binding implements states
- **THEN** the change does not meet this rule

### Requirement: STO-130 A requirement that the contract store implements states no binding duty

A requirement of a capability that the contract store implements SHALL state only what the
contract store builds, publishes and checks, and what its tools do. It SHALL NOT state a duty of a
binding of [STO-129]. A scenario of such a requirement can name a binding and its files as the
input of a tool.

#### Scenario: STO-130.01 Place of the conformance report

- **WHEN** a change adds a rule that states where a binding keeps its conformance report
- **THEN** the rule is in a requirement of a capability that a binding implements

#### Scenario: STO-130.02 Failure of the binding checker

- **WHEN** a requirement of `contract-store` states that the binding checker fails when the
  conformance report of a binding does not exist
- **THEN** the requirement meets this rule

### Requirement: STO-131 The binding checker checks the README sticker of a binding

The binding checker SHALL read `README.md` at the root of the repository of the binding, outside
code. A sticker is a link whose text is an image, in Markdown or in HTML (`<a href><img src></a>`)
on one line, with the image URL `https://img.shields.io/badge/dynamic/json` and `label`
`oscal-bindings-specs`. The checker SHALL fail when a sticker has a `query` other than `$.badge`,
or breaks condition 3 of [SRF-018]. With no `README.md` or no sticker, it reports no failure.

#### Scenario: STO-131.01 Repository without a README

- **WHEN** the repository of the binding has no `README.md`, and the record passes the other checks
- **THEN** the binding checker reports no failure

#### Scenario: STO-131.02 README without a sticker

- **WHEN** `README.md` shows a Shields badge with another `label`, and no sticker
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.03 Sticker that links to the contract store

- **WHEN** a sticker in `README.md` links to `https://github.com/cairn-proofs/oscal-bindings-specs`
- **THEN** the binding checker fails, and names `README.md` and the link

#### Scenario: STO-131.04 Sticker of the sticker file

- **WHEN** `README.md` holds the sticker line of `docs/sticker.md` with an owner, a repository and a
  branch in place of the placeholders, and the record has no `report`
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.05 Encoded report path

- **WHEN** `report` of the record is `docs/claims#2026/conformance.md`
- **THEN** the binding checker reports no failure for a sticker whose link ends with
  `/docs/claims%232026/conformance.md`, and fails for a sticker whose link ends with
  `/docs/claims#2026/conformance.md`

#### Scenario: STO-131.06 Sticker that reads another file

- **WHEN** the record is `openspec/traceability.json`, and the `url` of a sticker names the file
  `spec-pin.json`
- **THEN** the binding checker fails, and names `README.md` and the `url`

#### Scenario: STO-131.07 Image of the sticker without a link

- **WHEN** `README.md` shows the image of the sticker, and the image is not the text of a Markdown
  link
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.08 Sticker in a code block

- **WHEN** a sticker that links to the contract store is only in a fenced code block of `README.md`
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.09 Record at another path

- **WHEN** the binding checker gets `--record meta/record.json`, and the `url` of the sticker ends
  with `/meta/record.json`
- **THEN** the binding checker reports no failure for the image of the sticker

#### Scenario: STO-131.10 Sticker with another query

- **WHEN** the image URL of a sticker has `label` `oscal-bindings-specs` and `query` `%24.other`, or
  no `query`
- **THEN** the binding checker fails, and names `README.md` and the `query`

#### Scenario: STO-131.11 HTML sticker that links to the contract store

- **WHEN** a sticker in `README.md` is written as `<a href="..."><img src="..."></a>` on one line,
  and the `href` is `https://github.com/cairn-proofs/oscal-bindings-specs`
- **THEN** the binding checker fails, and names `README.md` and the link

#### Scenario: STO-131.12 HTML sticker that links to the report

- **WHEN** a sticker in `README.md` is written as `<a href="..."><img src="..."></a>` on one line,
  the `href` is the report link of `docs/sticker.md`, and the `src` has `&amp;` between its
  parameters
- **THEN** the binding checker reports no failure for the README

## MODIFIED Requirements

### Requirement: STO-108 The traceability record names the path of the conformance report

The record JSON Schema SHALL accept as `report` only a path whose file name is `conformance.md`.
The path is relative, has no `.` or `..` segment, has no `.git` segment and has no line break. The
binding checker SHALL read and write the conformance report only at the report path of [SRF-025],
and only when the path stays in the repository.

#### Scenario: STO-108.01 Record without the member

- **WHEN** the record has no `report`
- **THEN** the report path is `docs/conformance.md`

#### Scenario: STO-108.02 Record names another report path

- **WHEN** `report` of the record is `doc/conformance.md`
- **THEN** the record conforms to the record JSON Schema, and the report path is
  `doc/conformance.md`

#### Scenario: STO-108.03 Other file name is invalid

- **WHEN** `report` of the record is `docs/report.md`
- **THEN** the record does not conform to the record JSON Schema

#### Scenario: STO-108.04 Path outside the repository is invalid

- **WHEN** `report` of the record is `../conformance.md`
- **THEN** the record does not conform to the record JSON Schema

#### Scenario: STO-108.05 Symbolic link out of the repository fails

- **WHEN** `report` of the record is `doc/conformance.md`, and `doc` is a symbolic link to a
  directory outside the repository
- **THEN** the binding checker fails, names `doc/conformance.md`, and writes no file

#### Scenario: STO-108.06 Path in the version control directory is invalid

- **WHEN** `report` of the record is `.git/conformance.md`
- **THEN** the record does not conform to the record JSON Schema

#### Scenario: STO-108.07 Path with a line break is invalid

- **WHEN** `report` of the record is `docs/conformance.md` followed by a line feed
- **THEN** the record does not conform to the record JSON Schema
