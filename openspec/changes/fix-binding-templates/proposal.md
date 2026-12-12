# Proposal

## Why

[Issue #225](https://github.com/cairn-proofs/oscal-bindings-specs/issues/225) puts four fixes to
the binding templates in one change. Each fix changes the files that a binding gets from
`install.sh`. One change gives one `npm run templates:write` run, one release and one pin-move issue
for each binding.

1. [#222](https://github.com/cairn-proofs/oscal-bindings-specs/issues/222): `install.sh` copies the
   template config over `openspec/config.yaml` of the binding on each pin move. The binding loses
   its own entries and must restore them from `git diff`. Most of the template is the working style
   of the contract store, which a contract does not need. A binding that does not use OpenSpec
   cannot commit, because the hook needs `openspec` and the checker needs the ledger.
2. [#209](https://github.com/cairn-proofs/oscal-bindings-specs/issues/209): the instructions tell a
   binding to keep a git clone of the contract store at the pinned tag. The pinned archive is
   verified by its sha256 and holds the same specs, so the clone adds risk and work.
3. [#219](https://github.com/cairn-proofs/oscal-bindings-specs/issues/219): when the archive file
   has another hash than the pin, the hook prints the two hashes only. It does not say that the file
   is stale or where to get the pinned archive.
4. [#220](https://github.com/cairn-proofs/oscal-bindings-specs/issues/220): three lines of
   `templates/binding/AGENTS.md` are longer than 120 columns. A binding cannot fix them, because the
   install script rewrites the text.

## What Changes

1. **BREAKING** By default, the install script writes only the files that the contract owns: the
   pre-commit hook, the contract store block of `AGENTS.md`, and the record with its pin,
   `pin.archive` and `badge`. It sets `core.hooksPath` when it is not set. It does not write
   `openspec/config.yaml` or `openspec/spec-ids.yaml`. Decision 1 of the
   [#222 decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/222#issuecomment-7661426715).
2. **BREAKING** The spec artifact does not hold `templates/binding/openspec/config.yaml`. STO-058 is
   retired, and the contract store no longer generates a template config from its own config.
   Decision 3 of #222.
3. A new option `--openspec` of the install script sets up a binding that uses OpenSpec
   (#222 decision 2, and the
   [#209 decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/209#issuecomment-7661661699)):
   1. It writes `openspec/spec-ids.yaml` and a scaffold `openspec/config.yaml`, each only when it
      does not exist. The scaffold holds only a `references` entry for the store id of the archive.
   2. It extracts the verified archive to a store directory, writes the root config
      `schema: spec-driven` there, and registers the directory as an OpenSpec store. The store id is
      `oscal-bindings-specs-` followed by `VERSION`, with each run of other characters written as
      one hyphen. `--store-dir <dir>` sets the directory. The default is `~/openspec/<id>`.
   3. When the config exists and its `references` entry does not name the store id, it prints the
      id. It does not edit the config.
4. **BREAKING** The contract store owns a marked block of `AGENTS.md`. The install script rewrites
   only the text between two marker lines, and the binding owns the rest of the file. The section
   "Binding notes" is not a template section any more. An `AGENTS.md` in the old layout keeps its
   "Binding notes" section and the text below it. Decision 4 of #222.
5. The hook runs `openspec validate --all --strict`, and needs `openspec` on the PATH, only when the
   staged files hold `openspec/spec-ids.yaml`. The binding checker applies the ledger and spec
   identifier checks only when the binding has that ledger. Both still check the pin and the record.
   Decision 5 of #222.
6. When the archive file has another hash than the pin, the hook message also holds the
   `pin.archive` URL and states that the file is not the pinned archive (#219).
7. The agent guide block, the template README and `README.md` "Use the contract store" tell a
   binding to plan against the store of its pinned archive. A git clone serves only the planning of
   unreleased work on `main`. No instruction tells a binding to check out a tag (#209).
8. The authoring rules that the binding checker enforces move from the template config into the
   OpenSpec part of the agent guide block. No line of the block is longer than 120 columns (#220).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: STO-055 lists the install script and its scaffold config instead of the
  template config, and states when the hook runs `openspec validate`. STO-056 applies to a binding
  that has a ledger. New requirements state the hook message for another hash, the default files of
  the install script, the `AGENTS.md` block, and the option `--openspec`. STO-058 is removed.

## Impact

1. `templates/binding/bin/install.sh`, `templates/binding/hooks/pre-commit`,
   `templates/binding/AGENTS.md` and `templates/binding/openspec/spec-ids.yaml`: behavior, messages
   and text. `templates/binding/openspec/config.yaml` is deleted.
2. `scripts/templates.ts`: the config generator and its self-tests go. The generated template README
   text and the install and hook self-tests change.
3. `scripts/binding-check.ts`, and the generated `templates/binding/bin/check-binding.mjs`: the
   checker skips the identifier checks for a binding with no ledger.
4. `README.md`, `AGENTS.md` and `CONTRIBUTING.md` of the contract store: the planning instructions
   and the rules about the template config.
5. `openspec/spec-ids.yaml`, `openspec/coverage.json`: a `retired` entry for STO-058, new `next`
   value, and coverage of the new scenarios.
6. `VERSION` stays `0.13.0+oscal.1.2.3`. That version is one minor step above the latest release
   `v0.12.0+oscal.1.2.3`, which is a breaking increment when the major component is 0 (STO-029).
   Changes between two releases share one increment (CONTRIBUTING.md, Version, item 2).
7. Each binding gets a pin-move issue. A binding that uses OpenSpec runs the install script once
   with `--openspec`, and puts the printed store id in its `references` entry. Its own
   `openspec/config.yaml` stays as it is.
