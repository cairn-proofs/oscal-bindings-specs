# Proposal

## Why

[Issue #200](https://github.com/cairn-proofs/oscal-bindings-specs/issues/200) reports that a binding
cannot use `install.sh` or the pre-commit hook when it keeps the pinned archive outside its
repository. The cause is that `pin.archive` is a file path. The installer fails for a path outside
the repository. Both scripts fail when the file is not at that path.

A file path in a committed record is wrong for a new clone and can differ from machine to machine.
The contract needs only `pin.sha256`, which fixes the content of the archive. The binding checker
never reads `pin.archive`. The two scripts read it only to find a file.

## What Changes

1. **BREAKING** `pin.archive` becomes the `https` URL of the release asset that holds the pinned
   archive. A path is no longer valid. The JSON Schema of the record enforces this.
2. **BREAKING** The hook and the install script read the archive file from the path in the
   environment variable `OSCAL_SPECS_ARCHIVE`. The install script also takes `--archive <file>` on
   every run, and `--archive` has precedence. The file can be at any path. Neither script reads the
   location from the record.
3. Each script verifies the file by `pin.sha256` before it uses the file. The hook fails when it has
   no file. Its message names `OSCAL_SPECS_ARCHIVE` and prints the value of `pin.archive`.
4. The install script writes `pin.archive` from `VERSION` of the archive. It no longer requires the
   archive to be in the repository, and it no longer rewrites the path. A pin move edits
   `pin.sha256` only. The install script then refreshes `pin.archive`.
5. No script downloads the archive.
6. The generated template README, `docs/sticker.md`, the install script text and the hook text
   describe the new behavior. The next release notes state that a binding does not need to commit
   the archive.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `binding-surface`: a new requirement states that `pin.archive` is an `https` URL.
- `contract-store`: three requirements replace `STO-065`, which says that the hook and the install
  script read the pin from the record. They state where the scripts read the archive file, how the
  scripts verify it, and what the install script writes.

## Impact

1. `openspec/traceability.schema.json`: `pin.archive` gets a pattern for `https` URLs.
2. `templates/binding/bin/install.sh` and `templates/binding/hooks/pre-commit`: location handling,
   messages and comments.
3. `scripts/templates.ts`: the generated template README text, the shared test fixture and the
   self-tests of both scripts. `templates/binding/AGENTS.md` and `docs/sticker.md` have the same
   text.
4. `scripts/requirements.ts` and `scripts/traceability.ts`: example records and self-tests use a
   URL.
5. The generated checker `templates/binding/bin/check-binding.mjs`: it bundles
   `scripts/traceability.ts`, so it needs regeneration.
6. `openspec/spec-ids.yaml`: a `retired` entry for `STO-065`, and new `next` values.
7. A binding that holds a path in `pin.archive` must run the install script once. The record then
   holds a URL. A binding that keeps the archive in its repository sets `OSCAL_SPECS_ARCHIVE` for
   its hook.
8. `VERSION` needs a breaking increment at the release. Each binding gets a pin-move issue as usual.
