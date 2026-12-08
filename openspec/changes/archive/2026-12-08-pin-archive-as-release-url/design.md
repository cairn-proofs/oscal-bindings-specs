# Design

## Context

See [proposal.md](proposal.md) and [issue
#200](https://github.com/cairn-proofs/oscal-bindings-specs/issues/200).

1. The record holds `pin.archive`, a file path, and `pin.sha256`. Only `hooks/pre-commit` and
   `bin/install.sh` read `pin.archive`. The binding checker never uses the path.
2. The hook resolves a relative path against the repository root. It uses an absolute path as is. It
   fails when the file does not exist.
3. The install script fails for an archive outside the repository. It writes the path as a relative
   path. It refuses `--archive` when the record exists.
4. The release asset of each version has a fixed name and URL. For `0.11.0+oscal.1.2.3`, it is
   `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`.
   The same release holds `SHA256SUMS`.

## Goals / Non-Goals

**Goals:**

1. A binding keeps the archive at any path, in or outside its repository, and uses the install
   script and the hook.
2. The committed record holds nothing that depends on one machine.
3. The record holds the location of the archive, so a binding tool can fill its own cache from the
   record.

**Non-Goals:**

1. Downloading the archive. No script in the store does it.
2. A change to the checks of the binding checker or to the format of the record.

## Decisions

1. **`pin.archive` is the URL of the release asset.** A URL is the same on every clone. `pin.sha256`
   still fixes the content, so the URL carries no trust. Alternatives: keep a path, or remove
   `archive`. A path is wrong on another machine, and it forced the archive into the repository.
   Without `archive`, a new clone has no pointer to the file.
2. **The caller gives the file.** `OSCAL_SPECS_ARCHIVE` names the file for both scripts. `--archive`
   names it for the install script and has precedence. The variable follows the existing
   `OSCAL_SPECS_RECORD`. The scripts set no default path, so they force no directory layout. A
   binding sets the variable in its own tooling.
3. **The install script derives the URL.** It reads `VERSION` of the archive it holds and writes the
   URL on each run. A pin move then edits `pin.sha256` only. The URL form is the one above, with `+`
   written as `%2B`. The script writes it into an existing record too, so a record that holds an old
   path becomes valid.
4. **The schema requires `https://`.** The pattern `^https://` rejects a path. A binding that holds
   a path runs the install script once and receives a URL.
5. **`STO-065` leaves, and `STO-078`, `STO-079` and `STO-080` replace it.** The rules of a delta do
   not allow a change to the title of a scenario, and `STO-065.05` has no counterpart. `STO-078`
   holds where the file comes from. `STO-079` holds the hash check, which differs for a first
   install and for a record that holds a pin. `STO-080` holds what the install script writes. The
   other scenarios map as follows:

   | Old | New |
   |---|---|
   | STO-065.01 | STO-078.04 |
   | STO-065.02 | STO-080.01 |
   | STO-065.03 | STO-080.02 |
   | STO-065.04 | STO-080.03 |

6. **The hook has no default and fails with a message.** The message holds the value of
   `pin.archive` and the name of the variable. A binding that commits its archive points the
   variable at it.

## Risks / Trade-offs

1. A binding that relied on the path in the record sees a hook failure at its first commit after the
   pin move. The message names `OSCAL_SPECS_ARCHIVE`, and the upgrade notes state the change.
2. The URL names the repository of the store. A fork that publishes its own releases still gets this
   URL. The sha256 check still protects the binding, and no script reads the URL.
3. The URL form can differ from the real asset URL if the name of a release asset changes. Nothing
   reads the URL, so a wrong URL breaks no script. The test for `STO-080.04` fixes the form.
