# command-line-validator Specification

## Purpose

Defines the optional command-line validator of a binding: an executable that validates OSCAL files
with the parse operations of the binding. Covers its exit status and its JSON report.

## Requirements

### Requirement: CLI-001 A command-line validator validates each file with a parse operation

A binding MAY offer a command-line validator, an executable that validates OSCAL files. The
validator SHALL validate each file argument with one of these operations, and add no behavior to
it:

1. For a file that the validator recognizes as YAML, the operation of [YML-006]. The contract does
   not define how it recognizes YAML. A binding without YAML recognizes no file as YAML.
2. For each other file, the operation of [PRS-002].

A file is valid when the operation returns a document.

#### Scenario: CLI-001.01 Valid JSON file

- **WHEN** the validator receives the path of a conformant catalog in JSON
- **THEN** the file is valid

#### Scenario: CLI-001.02 YAML file in a binding without YAML

- **WHEN** the binding offers no YAML operation, and the validator receives the path of a
  conformant catalog in YAML that is not valid JSON
- **THEN** the validator parses the file with the operation of [PRS-002], and the file is not valid

#### Scenario: CLI-001.03 File that fails a constraint

- **WHEN** the validator receives the path of a catalog that conforms to the schema and fails the
  constraint manifest
- **THEN** the file is not valid, because the parse operation reports a parse error ([PRS-015])

### Requirement: CLI-002 The command-line validator is not a public operation

The command-line validator of [CLI-001] is an executable. Neither it nor the function that it
calls as its entry point is a public operation of [SRF-001]. The traceability record of [SRF-003]
SHALL hold no entry for either.

#### Scenario: CLI-002.01 Record of a binding with a validator

- **WHEN** a binding offers a command-line validator, and its traceability record holds no entry
  for the validator
- **THEN** the record meets [SRF-003]

#### Scenario: CLI-002.02 Exported entry-point function

- **WHEN** a binding exports the function that its command-line validator calls as its entry
  point, and its traceability record holds no entry for the function
- **THEN** the record meets [SRF-003]

### Requirement: CLI-003 The exit status of the command-line validator

The command-line validator SHALL exit with the first status that applies:

1. `2` for a usage error: no file argument, or an option that the validator does not accept. No
   file is validated.
2. `2` for a not-found error ([ERR-006]) or a read error ([ERR-012]) of the operation of [CLI-001]
   for a file.
3. `1` for a parse error of the operation for a file.
4. `0` when the operation returns a document for each file.

Items 2 and 3 do not stop the other files. No status is defined for any other outcome.

#### Scenario: CLI-003.01 Each file is valid

- **WHEN** the validator receives the paths of two conformant documents
- **THEN** the exit status is `0`

#### Scenario: CLI-003.02 One file is not valid

- **WHEN** the validator receives the path of a conformant document and the path of a document
  with an unknown field
- **THEN** the exit status is `1`

#### Scenario: CLI-003.03 Missing file and a file that is not valid

- **WHEN** the validator receives a path that does not exist and the path of a document with an
  unknown field
- **THEN** the validator validates the second file, and the exit status is `2`

#### Scenario: CLI-003.04 No file

- **WHEN** the validator receives no file argument
- **THEN** the exit status is `2`

#### Scenario: CLI-003.05 Directory

- **WHEN** the validator receives the path of a directory
- **THEN** the exit status is `2`, because the operation reports a read error

#### Scenario: CLI-003.06 Unknown option

- **WHEN** the validator receives an option that neither the contract nor the binding defines, and
  the path of a conformant document
- **THEN** the validator validates no file, and the exit status is `2`

### Requirement: CLI-004 The option `--json` prints a report of the files that are not valid

The command-line validator SHALL accept the option `--json` before or after a file argument. With
`--json`, it writes only one JSON array to standard output, or nothing for a usage error. The array
holds one object for each file with a parse error, in argument order. Each object has these
members, those that a later requirement adds, and no other:

1. `path`: the file argument.
2. `message`: one non-empty string, with no defined text.
3. `failures`: one failure object for each entry of [PRS-006].

#### Scenario: CLI-004.01 Each file is valid

- **WHEN** the validator receives `--json` and the paths of two conformant documents
- **THEN** standard output holds the JSON array `[]`

#### Scenario: CLI-004.02 One file is not valid

- **WHEN** the validator receives `--json`, the path `a.json` of a conformant document and the path
  `b.json` of a document with an unknown field
- **THEN** the array holds one object, and its `path` is `b.json`

#### Scenario: CLI-004.03 Parse error without structured entries

- **WHEN** the validator receives `--json` and the path of a file that is not valid JSON
- **THEN** the object of the file has a `message` that is not empty, and its `failures` is `[]`

#### Scenario: CLI-004.04 Missing file

- **WHEN** the validator receives `--json`, a path that does not exist and the path of a
  conformant document
- **THEN** standard output holds the JSON array `[]`, and the exit status is `2`

#### Scenario: CLI-004.05 Option after the file arguments

- **WHEN** the validator receives the path of a document with an unknown field, and then `--json`
- **THEN** standard output holds the JSON array with one object for the file

### Requirement: CLI-005 Each failure of the report holds one structured entry

Each failure object that the command-line validator writes under [CLI-004] SHALL describe one
structured entry of the parse error. The object has these members, those that a later requirement
adds, and no other:

1. `location`: the location of the entry, as [PRS-021] and [PRS-015] state it.
2. `message`: one non-empty string for a person. The contract does not define its text.
3. `id`: only for a constraint failure of [PRS-015], the `id` of its manifest entry.

#### Scenario: CLI-005.01 Schema failure

- **WHEN** the validator receives `--json` and the path of a catalog whose metadata has no `title`
- **THEN** the report holds a failure object with the `location` `$['catalog']['metadata']`, a
  `message`, and no `id`

#### Scenario: CLI-005.02 Constraint failure

- **WHEN** the validator receives `--json` and the path of a catalog that conforms to the schema.
  The first property of the first control in it has a name that the manifest entry
  `oscal-control-prop-name` rejects
- **THEN** the report holds a failure object with the `id` `oscal-control-prop-name` and the
  `location` `$['catalog']['controls'][0]['props'][0]['name']`

### Requirement: CLI-008 Each failure object of the report holds the departure of its entry

Each failure object that the command-line validator writes under [CLI-005] SHALL hold the member
`departure` when its structured entry carries a departure of [ERR-017]. The value is that
departure. Another failure object SHALL NOT hold `departure`.

#### Scenario: CLI-008.01 Schema failure with a departure

- **WHEN** the index entry of `PRS-017` in `openspec/requirements.json` holds `departures`, and the
  validator receives `--json` and the path of a catalog in which the `href` of the first rlink of
  the first resource is `a b`, and the catalog has no other fault
- **THEN** the report holds one failure object, with the `location`
  `$['catalog']['back-matter']['resources'][0]['rlinks'][0]['href']`, the `departure` that the
  entry carries, and no `id`

#### Scenario: CLI-008.02 Schema failure without a departure

- **WHEN** the validator receives `--json` and the path of a catalog whose metadata has no `title`
- **THEN** the failure object of the report has no `departure`

### Requirement: CLI-006 A binding can add options to the command-line validator

The contract defines no option other than `--json`. An option that the binding adds SHALL NOT
change the validity of a file. When the command-line validator receives an option that prints help
or a version, it validates no file, writes no JSON array, and exits with `0`. [CLI-003] and the
rule of [CLI-004] about standard output do not apply.

#### Scenario: CLI-006.01 Help option of the binding

- **WHEN** the validator receives an option that the binding adds to print help
- **THEN** the validator validates no file, and the exit status is `0`

### Requirement: CLI-007 Each file object of the report states a limit and an incomplete list

Each file object that the command-line validator writes under [CLI-004] SHALL have these
members, each a boolean:

1. `limit`: `true` when the parse error carries the limit property of [ERR-010], otherwise
   `false`.
2. `incomplete`: `true` when the parse error states that its list of entries is incomplete
   ([PRS-012]), otherwise `false`.

#### Scenario: CLI-007.01 File over a limit

- **WHEN** a binding documents a limit on the size of input, and the validator receives `--json`
  and the path of a file over that limit
- **THEN** the object of the file has `limit` `true`

#### Scenario: CLI-007.02 List of entries stopped at a limit

- **WHEN** a binding documents a limit of 100 entries, and the validator receives `--json` and the
  path of a document that fails at more than 100 locations
- **THEN** the object of the file has `incomplete` `true`

#### Scenario: CLI-007.03 Complete list

- **WHEN** the validator receives `--json` and the path of a document with one unknown field
- **THEN** the object of the file has `limit` `false` and `incomplete` `false`
