## ADDED Requirements

### Requirement: STO-117 The document register has one entry for each written document

The file `document-register.yaml` of each corpus SHALL hold one entry for each document that is not
generated, and no other entry. A document is a file under `documents/` or `elements/` that is not
named `README.md`. A generated document is under `documents/invalid/constraints/`. An entry states
the use of its document and its origin: `copy`, `extract` or `written`. The contract store checks
MUST fail for a missing entry or an entry of another path, and name the path.

#### Scenario: STO-117.01 A document without an entry

- **WHEN** a person adds `documents/valid/new-catalog.json` and a case for it, and no entry
- **THEN** the contract store checks fail and name `documents/valid/new-catalog.json`

#### Scenario: STO-117.02 An entry of a removed document

- **WHEN** the register holds an entry for `documents/valid/gone.json`, and the corpus has no such
  file
- **THEN** the contract store checks fail and name `documents/valid/gone.json`

#### Scenario: STO-117.03 An entry of a generated document

- **WHEN** the register holds an entry for
  `documents/invalid/constraints/oscal-activity-values.json`
- **THEN** the contract store checks fail and name that path

#### Scenario: STO-117.04 A README file is not a document

- **WHEN** the corpus holds `documents/valid/README.md`, and no case and no entry name it
- **THEN** the corpus check reports no failure for `documents/valid/README.md`

### Requirement: STO-118 Each entry of the document register meets the rules of its origin

The contract store checks MUST fail, and name the path, for an entry that breaks a rule:

1. An `extract` entry states what was removed, and why.
2. An entry is `copy` when, and only when, its document is the `input` of a case with `source`.
3. An invalid document has a fault: it is under `documents/invalid/` or is the `input` of a case
   with `expected-valid` `false`. A document under `documents/valid/` that is not invalid has
   none. An entry of any other document MAY state one.

#### Scenario: STO-118.01 A copy without a source

- **WHEN** the entry of `documents/valid/minimal-catalog.json` has the origin `copy`, and no case
  with that `input` has `source`
- **THEN** the contract store checks fail and name `documents/valid/minimal-catalog.json`

#### Scenario: STO-118.02 A source without a copy

- **WHEN** the case `round-trip/catalog` has `source`, and the entry of
  `documents/valid/catalog.json` has the origin `written`
- **THEN** the contract store checks fail and name `documents/valid/catalog.json`

#### Scenario: STO-118.03 An extract that does not state what was removed

- **WHEN** an entry has the origin `extract` and states nothing about what was removed
- **THEN** the contract store checks fail and name the path of the entry

#### Scenario: STO-118.04 An invalid document without a fault

- **WHEN** the entry of `documents/invalid/nested-control-part-name.json` states no fault
- **THEN** the contract store checks fail and name that path

#### Scenario: STO-118.05 An invalid element without a fault

- **WHEN** a case with `expected-valid` `false` names `elements/hash-wrong-length.json`, and its
  entry states no fault
- **THEN** the contract store checks fail and name that path

#### Scenario: STO-118.06 A valid document with a fault

- **WHEN** the entry of `documents/valid/catalog.json` states a fault
- **THEN** the contract store checks fail and name `documents/valid/catalog.json`

### Requirement: STO-119 The contract store generates the corpus index

The contract store SHALL generate a `README.md` in `documents/`, in `elements/` and in each
directory under them, from the document register and `cases.json`. Each file lists each document
of its directory with its use, its origin, its fault, each case that names it as `input` or in
`resolver`, and the requirements of those cases. The checks MUST fail when a committed `README.md`
differs from the generator output, and name the file.

#### Scenario: STO-119.01 A new case without a new index

- **WHEN** a person adds a case whose `resolver` names `documents/valid/catalog.json`, and does
  not regenerate the index
- **THEN** the contract store checks fail and name `documents/valid/README.md`

#### Scenario: STO-119.02 An index edit by hand

- **WHEN** a person edits `documents/resolution/README.md` by hand
- **THEN** the contract store checks fail and name `documents/resolution/README.md`

#### Scenario: STO-119.03 A document that only a resolver table names

- **WHEN** only the `resolver` tables of cases name `documents/resolution/rp-basic.json`
- **THEN** its entry in the index lists each of those cases as a use through a resolver table, and
  the requirements of those cases

#### Scenario: STO-119.04 A copy

- **WHEN** the case `round-trip/catalog` has `source`, and the entry of
  `documents/valid/catalog.json` has the origin `copy`
- **THEN** the index gives the repository, the commit, the path and the `sha256` of that `source`
  in the entry of `documents/valid/catalog.json`

#### Scenario: STO-119.05 A generated document

- **WHEN** the generated case `parse/constraint/oscal-activity-values` has the `input`
  `documents/invalid/constraints/oscal-activity-values.json`
- **THEN** the entry of that document in `documents/invalid/constraints/README.md` states that a
  generator wrote it, and lists the case
- **THEN** the fault of the entry lists the `id` and the location of each item of
  `expected-constraints` of the case

### Requirement: STO-120 The corpus index states the limits of the corpus

The `README.md` of `documents/` SHALL state each limit of the document register: a thing that the
corpus does not cover, and the reason. It SHALL also state the path and the size in bytes of the
largest document.

#### Scenario: STO-120.01 A limit of the register

- **WHEN** the register holds a limit with its reason
- **THEN** the `README.md` of `documents/` states the limit and the reason

#### Scenario: STO-120.02 A larger document

- **WHEN** a person adds `documents/valid/large-catalog.json` with 30000 bytes, the largest
  document, and regenerates the index
- **THEN** the `README.md` of `documents/` names `documents/valid/large-catalog.json` and states
  30000 bytes
