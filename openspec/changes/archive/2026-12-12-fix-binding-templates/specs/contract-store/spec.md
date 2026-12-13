# Spec Delta

## MODIFIED Requirements

### Requirement: STO-055 The spec artifact holds the binding templates

The spec artifact SHALL hold `templates/binding/`: the files that a binding installs to check its
record and its specs before each commit. They include:

1. The binding checker.
2. A POSIX shell pre-commit hook that runs the binding checker. When the staged files hold
   `openspec/spec-ids.yaml`, it also runs `openspec validate --all --strict`.
3. An install script. Its option `--openspec` writes a scaffold `openspec/config.yaml`.
4. An agent guide, `AGENTS.md`.

#### Scenario: STO-055.01 Spec artifact holds the templates

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `templates/binding/`

#### Scenario: STO-055.02 Stale binding checker fails the contract store checks

- **WHEN** a pull request changes the identifier checks of the contract store and does not
  regenerate the binding checker
- **THEN** the contract store checks fail

#### Scenario: STO-055.03 Binding checker needs no installed package

- **WHEN** a binding runs the binding checker with Node.js 22 or later and git, in a repository that
  has no `node_modules` directory
- **THEN** the checker runs and reports its result

#### Scenario: STO-055.04 Archive with another hash fails the hook

- **WHEN** the archive file differs from the hash that the hook pins
- **THEN** the hook fails before it runs the binding checker, and checks no staged file

#### Scenario: STO-055.05 Agent guide cites an unknown contract store identifier

- **WHEN** the agent guide cites a contract store identifier that is neither live nor retired in the
  contract store
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-055.06 Hook of a binding with no ledger needs no OpenSpec

- **WHEN** the staged files hold no `openspec/spec-ids.yaml`, `openspec` is not on the PATH, and the
  staged record passes the binding checker
- **THEN** the hook passes, and does not run `openspec validate`

#### Scenario: STO-055.07 Hook of a binding with a ledger runs OpenSpec

- **WHEN** the staged files hold `openspec/spec-ids.yaml`, and `openspec` is not on the PATH
- **THEN** the hook fails, and its message names `openspec`

### Requirement: STO-056 The binding checker applies the identifier rules to the specs of a binding

For a binding that has the ledger `openspec/spec-ids.yaml`, the binding checker SHALL apply each
identifier check of the contract store to the main specs and the ledger. It reads the contract store
from the pinned spec artifact. It SHALL also fail when:

1. A prefix in the ledger is a prefix of the contract store, as [SRF-010] states.
2. A citation that uses a prefix of the contract store names no live or retired identifier of a
   capability that a binding implements ([STO-061]).

#### Scenario: STO-056.01 Contract contract store prefix in the ledger of a binding fails

- **WHEN** the ledger of a binding holds the prefix `PRS`
- **THEN** the binding checker fails and names the prefix

#### Scenario: STO-056.02 Citation of a contract store identifier resolves

- **WHEN** a binding spec cites [PRS-001] or `[PRS-001.01]`, and the pinned spec artifact holds that
  identifier
- **THEN** the binding checker reports no failure for the citation

#### Scenario: STO-056.03 Citation of an unknown contract store identifier fails

- **WHEN** a binding spec cites `[PRS-999]`, and the pinned spec artifact neither holds nor retires
  it
- **THEN** the binding checker fails and names the citation

#### Scenario: STO-056.04 Identifier rule of the contract store applies to a binding

- **WHEN** a requirement heading in a binding spec has a number at or above `next` for its prefix in
  the ledger of the binding
- **THEN** the binding checker fails, as the contract store check fails for the same heading in the
  contract store

#### Scenario: STO-056.05 Citation of a requirement that the contract store implements fails

- **WHEN** a binding spec cites `[STO-053]`
- **THEN** the binding checker fails and names the citation

#### Scenario: STO-056.06 Binding with no ledger gets no identifier check

- **WHEN** a binding has no `openspec/spec-ids.yaml`, and its record has a status for each
  requirement of the index and the correct badge
- **THEN** the binding checker reports no failure

## ADDED Requirements

### Requirement: STO-081 The hook names the release asset for an archive with another hash

When the archive file has another sha256 than `pin.sha256`, the message of the hook SHALL hold the
value of `pin.archive`, and SHALL state that the file is not the pinned archive.

#### Scenario: STO-081.01 Stale archive file names the release asset

- **WHEN** `OSCAL_SPECS_ARCHIVE` names a file whose sha256 differs from `pin.sha256` of the staged
  record
- **THEN** the hook fails, and its message holds the value of `pin.archive` and states that the file
  is not the pinned archive

### Requirement: STO-082 The install script rewrites only the contract store block of AGENTS.md

The install script SHALL write the block of the template between the line `<!-- BEGIN oscal-bindings-specs -->` and
the line `<!-- END oscal-bindings-specs -->` of `AGENTS.md`. A file that does not exist gets the block only. When the
file holds marker lines, the script SHALL keep each line outside the block, and SHALL fail and change no file unless it
holds one start line above one end line.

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

### Requirement: STO-083 The install script adds the block to an AGENTS.md with no marker

When `AGENTS.md` holds no marker line of [STO-082], the install script SHALL replace the text above
a line `## Binding notes` with the block, and keep that line and the text below it. When the file
holds no such line, the script SHALL add the block at the end of the file.

#### Scenario: STO-083.01 File with a binding notes heading keeps the text below it

- **WHEN** `AGENTS.md` holds no marker line, and holds the line `## Binding notes` with text below
  it
- **THEN** the file holds the block, then the line `## Binding notes` and the same text below it,
  and no text that was above that line

#### Scenario: STO-083.02 File of the binding gets the block at the end

- **WHEN** `AGENTS.md` holds no marker line and no line `## Binding notes`
- **THEN** the file holds its text unchanged, and then the block

### Requirement: STO-084 The install script writes only the files that the contract owns by default

Without the option `--openspec`, the install script SHALL write only these files:

1. The pre-commit hook.
2. The contract store block of `AGENTS.md`.
3. The traceability record, as [STO-080] states.

It SHALL also set `core.hooksPath` when it is not set. It MUST NOT write `openspec/config.yaml` or
`openspec/spec-ids.yaml` of the binding.

#### Scenario: STO-084.01 Default install writes no OpenSpec file

- **WHEN** a binding with no `openspec/config.yaml` and no `openspec/spec-ids.yaml` runs the first
  install without `--openspec`
- **THEN** the install passes, and neither file exists

#### Scenario: STO-084.02 Install keeps the config of the binding

- **WHEN** a binding has its own `openspec/config.yaml`, and runs the install script after a pin
  move
- **THEN** `openspec/config.yaml` is unchanged

### Requirement: STO-085 The option --openspec writes the ledger and the scaffold config of a binding

With `--openspec`, the install script SHALL write `openspec/spec-ids.yaml` and
`openspec/config.yaml` of the binding, each only when it does not exist. The config holds only a
`references` entry whose `id` is the store id. The store id is `oscal-bindings-specs-` followed by
`VERSION` of the archive, with each run of characters that are not letters or digits written as one
`-`. When the config exists and no `references` entry names the store id, the script SHALL print the
store id.

#### Scenario: STO-085.01 First install writes the scaffold config

- **WHEN** a binding with no `openspec/config.yaml` runs the first install with `--openspec` and an
  archive whose `VERSION` is `0.13.0+oscal.1.2.3`
- **THEN** `openspec/config.yaml` holds only one `references` entry, with the `id`
  `oscal-bindings-specs-0-13-0-oscal-1-2-3` and no `remote`, and `openspec/spec-ids.yaml` exists

#### Scenario: STO-085.02 Existing files of the binding stay

- **WHEN** a binding has `openspec/config.yaml` and `openspec/spec-ids.yaml`, and runs the install
  script with `--openspec`
- **THEN** both files are unchanged

#### Scenario: STO-085.03 Config that names another store id

- **WHEN** the `references` entry of `openspec/config.yaml` names `oscal-bindings-specs`, and the
  binding runs the install script with `--openspec`
- **THEN** the script prints the store id of the archive, and `openspec/config.yaml` is unchanged

### Requirement: STO-086 The option --openspec registers the pinned archive as an OpenSpec store

With `--openspec`, the install script SHALL extract the archive to the store directory, and register the directory as
an OpenSpec store with the store id of [STO-085]. The store directory is `--store-dir`, or else
`~/openspec/<store id>`. The script SHALL fail and change no file when the directory exists and holds no
`.openspec-store/store.yaml` with `version: 1` and that id, when the id is registered at another path, or when
`openspec` is not on the PATH.

#### Scenario: STO-086.01 Install registers the store of the pinned archive

- **WHEN** a binding runs the install script with `--openspec` and `--store-dir` of a directory that
  does not exist
- **THEN** OpenSpec lists the store id at that directory, the directory holds `openspec/specs/` of the archive, and
  its `openspec/config.yaml` holds `schema: spec-driven`

#### Scenario: STO-086.02 Second install with the same archive passes

- **WHEN** a binding runs the install script with `--openspec` twice, with the same archive and
  store directory
- **THEN** both runs pass, and OpenSpec lists the store id once, at that directory

#### Scenario: STO-086.03 Directory of another kind fails

- **WHEN** `--store-dir` names a directory that exists and holds no store metadata with the store id
- **THEN** the install script fails and changes no file

#### Scenario: STO-086.04 Store id registered at another path fails

- **WHEN** the store id is registered at a path other than the store directory
- **THEN** the install script fails, names that path, and changes no file

## REMOVED Requirements

### Requirement: STO-058 The template config follows the contract store config

**Reason**: The spec artifact holds no template config. The working style of the contract store does
not bind a binding, and the binding checker enforces the identifier rules that a binding needs. The
option `--openspec` of the install script writes a scaffold config that holds only a `references`
entry ([STO-085]).

**Migration**: A binding keeps its own `openspec/config.yaml`, and the install script does not
change it. A binding that uses OpenSpec puts the store id that the install script prints in its
`references` entry. The authoring rules that the binding checker enforces are in the contract store
block of `AGENTS.md`.
