## MODIFIED Requirements

### Requirement: CLI-003 The exit status of the command-line validator

The command-line validator SHALL exit with the first status that applies:

1. `2` for a usage error: no file argument, or an option that the validator does not accept. No
   file is validated.
2. `2` for a not-found error ([PRS-002]) or a read error ([ERR-012]) of the operation of [CLI-001]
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
