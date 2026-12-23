# Spec Delta

## MODIFIED Requirements

### Requirement: STO-079 The hook and the install script verify the archive file by its sha256

When the record holds a pin, the hook and the install script SHALL verify the archive file by
`pin.sha256` before they use the file. When the record does not exist, the install script SHALL
take `--sha256` and verify the file by it. When the record holds a pin, the install script SHALL
fail for `--sha256` and change no file.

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

When the record does not exist, the install script SHALL write a pin that holds the `--sha256`
value. On each run, it SHALL write `pin.archive`. The value is
`https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v<VERSION>/oscal-bindings-specs-<VERSION>.tar.gz`.
Here `<VERSION>` is `VERSION` of the archive with each `+` written as `%2B`. When the record exists and holds no pin, it SHALL fail and change no file. Then it SHALL run the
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
- **THEN** the script fails and changes no file

#### Scenario: STO-080.04 Install script writes the release asset URL

- **WHEN** a binding runs the first install with an archive whose `VERSION` is `0.11.0+oscal.1.2.3`
- **THEN** `pin.archive` is
  `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`

#### Scenario: STO-080.05 Pin move rewrites the URL

- **WHEN** a binding sets `pin.sha256` to the hash of a newer archive, and runs the install script
  with that archive
- **THEN** `pin.archive` is the release asset URL for `VERSION` of the newer archive

### Requirement: STO-082 The install script rewrites only the contract store block of AGENTS.md

The install script SHALL write the block of the template between the line `<!-- BEGIN oscal-bindings-specs -->` and
the line `<!-- END oscal-bindings-specs -->` of `AGENTS.md`. A file that does not exist gets the block only. A file
with no marker line keeps its text, and gets the block at the end. When the file holds marker lines, the script SHALL
keep each line outside the block, and SHALL fail and change no file unless it holds one start line above one end line.

#### Scenario: STO-082.01 New AGENTS.md holds the block only

- **WHEN** a binding with no `AGENTS.md` runs the install script
- **THEN** `AGENTS.md` is the block of the template

#### Scenario: STO-082.02 Text outside the block stays

- **WHEN** `AGENTS.md` holds text above the start line and text below the end line, and the binding
  runs the install script of a newer archive
- **THEN** the block is the block of the newer template, and the text above and below it is
  unchanged

#### Scenario: STO-082.03 Start line without an end line fails

- **WHEN** `AGENTS.md` holds the start line and no end line
- **THEN** the install script fails and changes no file

#### Scenario: STO-082.04 Two start lines fail

- **WHEN** `AGENTS.md` holds two start lines and one end line
- **THEN** the install script fails and changes no file

#### Scenario: STO-082.05 File with no marker line gets the block at the end

- **WHEN** `AGENTS.md` holds text and no marker line, and the binding runs the install script
- **THEN** the file holds its text unchanged, and then the block

## REMOVED Requirements

### Requirement: STO-083 The install script adds the block to an AGENTS.md with no marker

**Reason**: The rule moved a binding from an `AGENTS.md` layout of an earlier release, and the
contract keeps no binding state. [STO-082] holds the rule for a file with no marker line.

**Migration**: A binding whose `AGENTS.md` needs the text above `## Binding notes` replaced runs the
install script of release `0.13.0+oscal.1.2.3` first.
