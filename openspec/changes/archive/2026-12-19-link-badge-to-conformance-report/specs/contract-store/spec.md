# Spec Delta

## ADDED Requirements

### Requirement: STO-108 The traceability record names the path of the conformance report

The conformance report of a binding SHALL be a Markdown file `conformance.md` in its repository.
The member `report` of the traceability record SHALL name its path from the root of the
repository, and the default is `docs/conformance.md`. The path is relative, has no `.` or `..`
segment, has no `.git` segment, has no line break, and stays in the repository.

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

### Requirement: STO-109 The conformance report restates the claims of the record

The conformance report of [STO-108] SHALL state:

1. `VERSION` of the pinned archive, and `pin.sha256`.
2. Each requirement of `requirements`, in the group of its status, with a link to it at the
   release tag of that version. An empty group says so.
3. The number of cases, each failed case and each expected failure of `corpus`, or that the record
   has no `corpus`.
4. That it restates the record and does not prove that the binding ran the corpus.
5. A link to the contract store.

#### Scenario: STO-109.01 Report states the pin

- **WHEN** `VERSION` of the pinned archive is `0.14.0+oscal.1.2.3`, and `pin.sha256` is a hash H
- **THEN** the report holds `0.14.0+oscal.1.2.3` and H

#### Scenario: STO-109.02 Requirement links to its text at the tag of the pinned version

- **WHEN** `VERSION` of the pinned archive is `0.14.0+oscal.1.2.3`, and `requirements` gives
  [PRS-001] the status `implemented`
- **THEN** the report lists `PRS-001` in the group `implemented`, and links it to
  `https://github.com/cairn-proofs/oscal-bindings-specs/blob/v0.14.0%2Boscal.1.2.3/openspec/specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes`

#### Scenario: STO-109.03 Requirements are grouped by status

- **WHEN** `requirements` gives one requirement each of the statuses `implemented`,
  `not-implemented` and `not-offered`
- **THEN** the report lists each requirement once, in the group of its status

#### Scenario: STO-109.04 Report states the corpus result

- **WHEN** `corpus` has 580 cases, two failed cases and one expected failure
- **THEN** the report states 580 cases, and lists the identifiers of the two failed cases and of the
  expected failure

#### Scenario: STO-109.05 Record without a corpus result

- **WHEN** the record has no `corpus`
- **THEN** the report states that the record has no corpus result

#### Scenario: STO-109.06 Report states its limit and links to the contract store

- **WHEN** a reader opens the report
- **THEN** the report states that it restates the record and does not prove that the binding ran
  the corpus, and it links to `https://github.com/cairn-proofs/oscal-bindings-specs`

#### Scenario: STO-109.07 Empty group says so

- **WHEN** `requirements` gives no requirement the status `not-offered`
- **THEN** the report holds the group `not-offered`, and the group states that it is empty

## MODIFIED Requirements

### Requirement: STO-062 The contract store publishes one README sticker for bindings

The contract store SHALL publish `docs/sticker.md`. The file holds the Markdown of one badge for the
README of a binding. The badge shows the `badge` member of the traceability record in the repository
of the binding. It links to the conformance report of [STO-109] in that repository. The spec
artifact SHALL hold the file.

#### Scenario: STO-062.01 Spec artifact holds the sticker file

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `docs/sticker.md`

#### Scenario: STO-062.02 Sticker file holds one badge that reads the record

- **WHEN** a reader opens `docs/sticker.md`
- **THEN** the file holds the Markdown of one badge, and its URL reads `$.badge` from the record

#### Scenario: STO-062.03 Badge links to the conformance report

- **WHEN** a reader opens `docs/sticker.md`
- **THEN** the badge links to
  `https://github.com/<owner>/<repo>/blob/<branch>/docs/conformance.md`

### Requirement: STO-063 The binding checker writes the derived members of the record

The binding checker SHALL accept `--write`. It rewrites `badge` from the other members of the
record, and it writes the conformance report of [STO-109] to the report path of [STO-108]. With
`--results <file>`, a JSON object with the arrays `failed` and `expected` of case identifiers, it
also rewrites `corpus`, and it sets `cases` to the number of cases in the pinned corpus. It changes
no other member.

#### Scenario: STO-063.01 Write regenerates the badge

- **WHEN** a binding changes a status in its record and runs the checker with `--write`
- **THEN** `badge` holds the new shares, and the checker then reports no failure

#### Scenario: STO-063.02 Results set the corpus member

- **WHEN** a binding runs the checker with `--write --results` and a file with two failed and one expected case
- **THEN** `corpus.failed` has two identifiers, `corpus.expected` has one, and `corpus.cases` is the number of cases in
  the pinned corpus

#### Scenario: STO-063.03 Other members are unchanged

- **WHEN** a binding runs the checker with `--write`
- **THEN** `pin`, `operations` and `requirements` have the same value as before

#### Scenario: STO-063.04 Write creates the report at the default path

- **WHEN** a record has no `report`, the repository has no `docs/` directory, and the binding runs
  the checker with `--write`
- **THEN** `docs/conformance.md` holds the report, and the checker then reports no failure

#### Scenario: STO-063.05 Write uses the report path of the record

- **WHEN** `report` of the record is `doc/conformance.md`, and the binding runs the checker with
  `--write`
- **THEN** `doc/conformance.md` holds the report, and the checker writes no `docs/conformance.md`

### Requirement: STO-064 The binding checker checks the derived members of the record

The binding checker SHALL fail when:

1. `badge` differs from the text that [SRF-017] defines.
2. `corpus` breaks [SRF-019].
3. `requirements` breaks [SRF-016].
4. The file at the report path of [STO-108] does not exist.
5. The file differs from the conformance report of [STO-109] for the record and the pinned
   archive, other than in line endings.

#### Scenario: STO-064.01 Stale badge fails

- **WHEN** a status changes and `badge` is not regenerated
- **THEN** the binding checker fails and names `badge`

#### Scenario: STO-064.02 Corpus count of another corpus fails

- **WHEN** `corpus.cases` is 360 and the pinned corpus has 370 cases
- **THEN** the binding checker fails and names `corpus.cases`

#### Scenario: STO-064.03 Identifier that is not a case fails

- **WHEN** `corpus.failed` holds an identifier that is not a case of the pinned corpus
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-064.04 Missing status fails

- **WHEN** the index of the pinned version holds [PRS-001], and `requirements` has no status for it
- **THEN** the binding checker fails and names `PRS-001`

#### Scenario: STO-064.05 Not-offered status of a requirement that is not conditional fails

- **WHEN** the index entry of [PRS-001] has no `conditional`, and `requirements` gives `PRS-001`
  the status `not-offered`
- **THEN** the binding checker fails and names `PRS-001`

#### Scenario: STO-064.06 Missing report fails

- **WHEN** a record has no `report`, and the repository has no `docs/conformance.md`
- **THEN** the binding checker fails and names `docs/conformance.md`

#### Scenario: STO-064.07 Stale report fails

- **WHEN** a status changes, and the binding runs no write of the checker
- **THEN** the binding checker fails and names the report path

#### Scenario: STO-064.08 Report with other line endings passes

- **WHEN** the committed report is the report of the record with CRLF line endings
- **THEN** the binding checker reports no failure for the report

