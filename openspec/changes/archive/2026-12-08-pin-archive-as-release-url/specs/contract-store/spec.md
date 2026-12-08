## ADDED Requirements

### Requirement: STO-078 The hook and the install script read the archive file from the caller

The pre-commit hook and the install script SHALL read the pinned archive from the file that
`OSCAL_SPECS_ARCHIVE` names, at any path. The install script also reads it from `--archive`, which
has precedence. The hook SHALL fail when `OSCAL_SPECS_ARCHIVE` is not set or names no file. Its
message SHALL hold the value of `pin.archive` and the name `OSCAL_SPECS_ARCHIVE`.

#### Scenario: STO-078.01 Hook reads an archive outside the repository

- **WHEN** `OSCAL_SPECS_ARCHIVE` names a file outside the repository, and the file has the hash in
  `pin.sha256`
- **THEN** the hook runs the binding checker of that archive on the staged files

#### Scenario: STO-078.02 No named file fails the hook

- **WHEN** `OSCAL_SPECS_ARCHIVE` is not set
- **THEN** the hook fails, and its message holds the value of `pin.archive` and the name
  `OSCAL_SPECS_ARCHIVE`

#### Scenario: STO-078.03 The argument has precedence over the variable

- **WHEN** `OSCAL_SPECS_ARCHIVE` names one archive, and `--archive` names another archive that has
  the hash in `pin.sha256`
- **THEN** the install script installs the templates of the archive that `--archive` names

#### Scenario: STO-078.04 Pin move edits one file

- **WHEN** a binding changes `pin.sha256` in its record, sets `OSCAL_SPECS_ARCHIVE` to the new
  archive, and runs the install script
- **THEN** the hook verifies the new archive, and no other file holds the old pin

### Requirement: STO-079 The hook and the install script verify the archive file by its sha256

When the record holds a pin, the hook and the install script SHALL verify the archive file by
`pin.sha256` before they use the file. When the record does not exist, or has format 1, the install
script SHALL take `--sha256` and verify the file by it. When the record holds a pin, the install
script SHALL fail for `--sha256` and change no file.

#### Scenario: STO-079.01 Archive with another hash changes no file

- **WHEN** the record holds a pin, and the install script gets an archive file whose hash differs
  from `pin.sha256`
- **THEN** the script fails and changes no file

#### Scenario: STO-079.02 First install with another hash changes no file

- **WHEN** a binding with no record runs the install script with an archive file whose hash differs
  from `--sha256`
- **THEN** the script fails and changes no file

#### Scenario: STO-079.03 The sha256 argument fails when the record holds a pin

- **WHEN** the record holds a pin, and the install script gets `--sha256`
- **THEN** the script fails and changes no file

### Requirement: STO-080 The install script writes the record, the archive URL and the badge

When the record does not exist, or has format 1, the install script SHALL write a pin that holds the
`--sha256` value. It SHALL keep the `operations` of a record of format 1. On each run, it SHALL
write `pin.archive`. The value is
`https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v<VERSION>/oscal-bindings-specs-<VERSION>.tar.gz`.
Here `<VERSION>` is `VERSION` of the archive with each `+` written as `%2B`. Then it SHALL run the
binding checker with `--write`.

#### Scenario: STO-080.01 First install writes the record

- **WHEN** a binding with no record runs the install script with `--archive` and `--sha256`
- **THEN** the script writes a record that holds that `sha256`

#### Scenario: STO-080.02 Install script refreshes the badge

- **WHEN** a binding runs the install script after a pin move
- **THEN** `badge` holds the version in `VERSION` of the new archive

#### Scenario: STO-080.03 Install script moves a record of format 1

- **WHEN** a binding with a record of format 1 runs the install script with `--archive` and
  `--sha256`
- **THEN** the record has format 2, that pin, and the operations of the record of format 1

#### Scenario: STO-080.04 Install script writes the release asset URL

- **WHEN** a binding runs the first install with an archive whose `VERSION` is `0.11.0+oscal.1.2.3`
- **THEN** `pin.archive` is
  `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`

#### Scenario: STO-080.05 Pin move rewrites the URL

- **WHEN** a binding sets `pin.sha256` to the hash of a newer archive, and runs the install script
  with that archive
- **THEN** `pin.archive` is the release asset URL for `VERSION` of the newer archive

## REMOVED Requirements

### Requirement: STO-065 The hook and the install script read the pin from the record

**Reason**: `pin.archive` is a URL. The caller gives the path of the archive file to the hook and to
the install script. A binding can then keep the archive at any path.

**Migration**: [STO-078] holds the rules for the file that the scripts read. [STO-079] holds the
rules for how the scripts verify the hash. [STO-080] holds the rules for what the install script
writes.
