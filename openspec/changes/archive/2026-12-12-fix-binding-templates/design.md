# Design

## Context

See [proposal.md](proposal.md) for the four issues and the decisions that this change applies. The
decision comments are on
[#222](https://github.com/cairn-proofs/oscal-bindings-specs/issues/222#issuecomment-7661426715)
and on [#209](https://github.com/cairn-proofs/oscal-bindings-specs/issues/209#issuecomment-7661661699).
The second #209 comment replaces the first one.

1. `templates/binding/bin/install.sh` verifies the archive, extracts it to a work directory, then
   copies `openspec/config.yaml`, writes the hook, writes `openspec/spec-ids.yaml` when it does not
   exist, writes the record, rewrites `AGENTS.md` above the line `## Binding notes`, sets
   `core.hooksPath`, and runs the binding checker with `--write`. Its closing message tells the
   binding to check out a tag in a contract store clone.
2. `templates/binding/hooks/pre-commit` fails at once when `openspec` is not on the PATH. On a hash
   difference it prints the two hashes only.
3. `scripts/binding-check.ts` always runs `checkSpecIds`, which fails when the binding has no
   ledger. `readRepository` already accepts a missing ledger, and `checkRecord` reads the main specs
   from the same file map.
4. `scripts/templates.ts` generates `templates/binding/openspec/config.yaml` from the store config
   (`generateConfig`, `EDITS`, `OWN_ENTRIES`, `ADDED_RULES`, `REFERENCE`), the bundle, and the
   template README. Its self-tests cover the generator, the bundle, the install script and the hook.
5. OpenSpec 2.0.0 accepts a project config that holds only `references`. A store root needs an
   `openspec/config.yaml` with `schema`. `openspec store register` writes
   `.openspec-store/store.yaml`, which holds the line `id: <id>`. `openspec store list --json` gives
   `stores`, an array of `{ id, root }`. OpenSpec reads its registry below `XDG_CONFIG_HOME` when
   that variable is set.
6. `templates/binding/AGENTS.md` lines 14, 59 and 68 are 123, 123 and 175 characters long (#220).

## Goals / Non-Goals

**Goals:**

1. The install script writes no file that the binding owns, except as the binding asks with
   `--openspec`.
2. A binding that does not use OpenSpec can install, commit and pass the hook with no `openspec`
   binary and no ledger.
3. A binding that uses OpenSpec plans against the verified archive of its pin, with no git clone.

**Non-Goals:**

1. A change to the ownership of `<hooks-dir>/pre-commit`. The script still writes the whole file.
   Item 2 of "To settle in the design" in the #222 decision comment excludes it.
2. A change to the install script message for a hash difference. #219 names the hook only.
3. The removal of the store of an earlier release. The binding runs `openspec store unregister`
   (#209 default 7).
4. A regeneration of `.agents/summary/`. The contract store `AGENTS.md` says that the
   codebase-summary workflow regenerates it.

## Decisions

### 1. The ledger is the signal that a binding uses OpenSpec

The hook and the checker treat a binding as an OpenSpec user when `openspec/spec-ids.yaml` exists.
The hook tests the staged tree. The checker tests the directory in which it runs. Reason: the
option `--openspec` writes the ledger (#222 decision 2), so the signal is the output of the setup,
and it needs no record member and no schema change (config: the smallest change). The alternative,
a record member, changes the record schema and needs a migration of each record.

A binding that removes its ledger also turns off the identifier checks and `openspec validate`. That
is the same state as a binding that never used `--openspec`.

### 2. Options of the install script

1. `--openspec` turns on the OpenSpec setup. Reason: the #222 decision 2 names it.
2. `--store-dir <dir>` sets the store directory. Reason: #209 default 3. Without `--openspec` it is
   a usage error, exit 2, because it has no effect then. A relative path resolves against the root
   of the binding, which is the working directory of the script.
3. Neither option is stored. A pin move passes them again, as it passes `--record` and
   `--hooks-dir`. The `again` command of the closing message holds them when they were given.

### 3. Order of the install script

The script keeps its rule that a failure before the first write changes no file. The new order is:

1. Parse the options, check the tools, read the record and the pin, verify the hash, and extract
   the archive to the work directory. These steps do not change.
2. Check the template block and the markers of `AGENTS.md` (decision 5). Compute the new
   `AGENTS.md` in the work directory.
3. With `--openspec`: check that `openspec` is on the PATH, compute the store id and the store
   directory, check the directory and the registry (decision 7).
4. With `--openspec`: write the store directory and register it.
5. Write the hook, the ledger and scaffold config (with `--openspec` only), the record and
   `AGENTS.md`. Set `core.hooksPath`.
6. Run the binding checker with `--write`.
7. With `--openspec`: check the `references` entry (decision 8). Print the closing message.

Step 4 comes before step 5, so a failure of `openspec store register` leaves the binding unchanged.

### 4. Scaffold config and ledger

The script writes the scaffold config from a here-document, because the store id depends on
`VERSION` of the archive (#209 default 1). `templates/binding/openspec/config.yaml` is deleted.
Text of the scaffold:

```yaml
# OpenSpec config of this binding. The install script wrote it once and does not change it.
# The id names the OpenSpec store of the pinned spec artifact.
# After a pin move, set it to the id that the install script prints.
references:
  - id: oscal-bindings-specs-0-13-0-oscal-1-2-3
```

The comment lines are not entries, so the file holds only the `references` entry (#222 decision 3).
The entry has no `remote` (#209 default 2). The ledger template stays. Its header says that the
rules are in the contract store block of `AGENTS.md`, not in `openspec/config.yaml`. Each file is
written only when it does not exist. The script prints `wrote <file>` or `kept <file>`.

### 5. The contract store block of `AGENTS.md`

The marker lines are `<!-- BEGIN oscal-bindings-specs -->` and `<!-- END oscal-bindings-specs -->`.
Reason: #222 decision 4 needs two marker comment lines, and `oscal-bindings-specs` names the owner.
A line is a marker when it equals the marker text after the removal of one trailing carriage return.
So a file with CRLF line ends does not get a second block.

`templates/binding/AGENTS.md` is the block itself: its first line is the start line and its last
line is the end line. The script fails with "the archive has a damaged templates/binding/AGENTS.md.
No file changed." when the template holds another count or order of marker lines.

The script reads the `AGENTS.md` of the binding and counts the start lines and the end lines:

1. No file: the new file is the block.
2. One start line above one end line: the text above the start line, the block, and the text below
   the end line.
3. No marker line and a line `## Binding notes`: the block, one empty line, then the first line
   `## Binding notes` and each line below it.
4. No marker line and no such line: the file, a newline when the last line has none, one empty line,
   and the block.
5. Each other case fails with "AGENTS.md holds <n> start lines and <m> end lines of the contract
   store block. Make it hold one start line above one end line, or no marker line. No file
   changed."

The block is self-contained (#222 default 5). It starts with the start marker, then the heading
`## OSCAL bindings contract store`, with `###` subsections. A second-level heading fits a file in
which the binding has its own `#` title. Its sections are:

1. An introduction. The contract store owns the text between the markers, and the install script
   rewrites it on each run. The binding writes its own notes outside the markers. A citation names a
   requirement that a binding implements, and resolves in `openspec/specs/` of the pinned archive.
2. "The contract store and this binding": items 1 to 3 of the template now, rewrapped.
3. "How this binding reads the contract store": builds, conformance runs and checks use only the
   pinned archive [VER-005], with `OSCAL_SPECS_ARCHIVE` and `--archive`. No contract file is copied
   and edited. No clone and no checkout is a step of an install, a pin move or a build.
4. "The contract rules that this binding follows": items 1 to 6 of the template now.
5. "Where a change goes": items 1 to 3 of the template now. Item 4, the pin move, edits
   `pin.sha256`, runs the install script with the new archive and the options of the first install,
   gives a status to each new requirement, and runs the script again. It ends there.
6. "Checks before each commit": the hook text of the template now, and the sentence that the hook
   runs `openspec validate --all --strict` only when the staged files hold `openspec/spec-ids.yaml`.
7. "When this binding uses OpenSpec". It applies when the binding has `openspec/spec-ids.yaml`:
   1. Setup: run the install script with `--openspec`. It writes the ledger and a scaffold config
      when they do not exist, and registers the pinned archive as an OpenSpec store.
   2. Work against the pinned version: the `references` entry names the store id of the pinned
      archive. Do not use a git clone of the contract store for a released version.
   3. Work against another released version, such as the planning of a pin move: register the
      archive of that release under its own store id, and reference that id for the planning. The
      template README gives the commands.
   4. The authoring rules that the binding checker enforces, each in one item: the identifier in
      each requirement and scenario heading; `next` and the numbers of new requirements and
      scenarios; one prefix for each capability, and no prefix of the contract store [SRF-010];
      identifiers are never reused; the citation form `[PREFIX-NNN]`; a citation names a
      requirement above it in its spec; a scenario is not renamed or removed in place; a link to a
      spec heading resolves; a citation with a contract store prefix names a live or retired
      identifier of a capability that a binding implements; the ledger changes in the commit that
      syncs or archives a change, with a `retired` entry for each removed identifier.

The block cites only requirements of capabilities that a binding implements. The guide check of
STO-055.05 fails for a citation of a contract store requirement, so the block cites no `STO`
identifier. It holds no link definitions: a citation is plain bracketed text, as in the current template, and the
inline links to the repository and the issue tracker are wrapped. No line is longer than 120 columns
(#220).

The criterion for item 7.4 is "the binding checker enforces it". Reason: the #222 body, item 2 of
"Why the file may not belong in the artifact", and default 6 of the decision comment. The other
entries of the store config are the working style of the contract store and are not shipped.

### 6. The hook

1. The check `command -v openspec` moves after `git checkout-index`. It runs only when
   `$work/staged/openspec/spec-ids.yaml` exists. Its message is "openspec is not on the PATH. The
   staged files hold openspec/spec-ids.yaml, so the hook runs openspec validate."
2. `openspec validate --all --strict` runs under the same condition.
3. The hash failure is "the sha256 of $ARCHIVE is $actual, not the pinned $ARCHIVE_SHA256. The file
   is not the pinned archive, so replace it with the release asset at $ARCHIVE_URL". It keeps the
   text "not the pinned" that the existing self-tests match. The header comment states the condition
   of item 2 and the new message.

### 7. Store id, store directory and registration

1. Store id: `printf '%s' "oscal-bindings-specs-$version" | sed 's/[^A-Za-z0-9][^A-Za-z0-9]*/-/g'`.
   `VERSION` is `MAJOR.MINOR.PATCH+oscal.<release>` (STO-001), so the id starts and ends with a
   letter or a digit and holds no capital letter. The script still checks the id against
   `^[a-z0-9]+(-[a-z0-9]+)*$`, and fails with "VERSION <v> of the archive gives no valid store id"
   for another value.
2. Store directory: `--store-dir`, or else `$HOME/openspec/<id>`. When `HOME` is not set and there
   is no `--store-dir`, the script fails with "HOME is not set. Give --store-dir <dir>."
3. Directory check: the directory does not exist, or `.openspec-store/store.yaml` in it holds both
   the line `version: 1` and the line `id: <id>`. Else the script fails with "the store directory <dir> exists and is not the
   store <id>. Give another --store-dir, or remove <dir>."
4. Registry check: the script runs `openspec store list --json` and reads it with `node`. When the
   command fails or its output has no `stores` array, the script fails with "openspec store list
   failed: <output>". The script compares roots in `node`: each path is made absolute, and the real
   path of its nearest existing ancestor replaces that ancestor, so a directory that does not exist
   compares by its path. When an entry has the id and a `root` other than the store directory, the
   script fails with "the store id <id> is registered at <root>. Give
   --store-dir <root>, or run openspec store unregister <id>." When an entry has the id and the same
   root, and the directory existed with a valid `store.yaml` before this run, the script does not
   register again. When the entry has the same root and the directory did not exist (the user
   deleted it and did not unregister), the script writes the directory as in item 5 and registers
   again, and the registration replaces the stale entry or reports it as present with exit 0.
5. Write: `mkdir -p` the directory, copy the top directory of the extracted archive into it with
   `cp -R <top>/. <dir>/`, and write `schema: spec-driven` to `<dir>/openspec/config.yaml`. The
   archive of one `VERSION` has one content, so a second run writes the same files.
6. Register: `openspec store register <dir> --id <id> --yes`, unless step 4 found a registered store with a valid directory. When it
   fails, the script removes the directory if this run created it, and fails with "openspec store
   register failed: <output>. No file of the binding changed."

Each failure goes to standard error with the prefix `install:` and exit code 1, as `fail` does
now. Each failure is fatal. The script has no log other than its standard output lines.

### 8. Check of the `references` entry

With `--openspec`, when the script did not write `openspec/config.yaml` in this run, it searches the
file for the store id. The script parses the file as YAML in `node`, as
the install script already does for the registry, and the file names the id when an element of the
top-level `references` array has `id` equal to the store id. A comment line or an unrelated `id:`
key names no store. A file that is not valid YAML names no store. On no match the script prints "openspec/config.yaml
names no store <id>. Set the id of its references entry to <id>." and continues with exit 0 (#209
default 6). The check
runs only with `--openspec`, because #222 decision 2 puts all OpenSpec setup behind that option.

### 9. The binding checker

`main` in `scripts/binding-check.ts` runs `checkSpecIds` only when
`fs.existsSync(path.join(cwd, LEDGER))`. The record checks, the evaluator check and `--write` do not
change. A binding-local identifier in the record still needs a requirement in the main specs of the
binding (STO-057). The header comment and the template README state the condition.

### 10. Generator and generated text

1. `scripts/templates.ts` drops `CONFIG`, `STORE_CONFIG`, `EDITS`, `OWN_ENTRIES`, `ADDED_RULES`,
   `REFERENCE`, `CONFIG_HEADER`, `generateConfig`, the `## template config` self-tests and each
   import that only they use. `generate` returns the bundle and the README, and no failures from the
   config. Its header comment lists the two generated files.
2. The template README text in `generateReadme` changes:
   1. "Files": no `openspec/config.yaml`. The ledger is written by `--openspec`.
   2. "Install": the default files, then the files and the store that `--openspec` adds, with
      `--store-dir`.
   3. "Move the pin": the binding passes the same options. With `--openspec`, it sets the printed
      id in `references`, and can unregister the earlier store.
   4. "Use OpenSpec" replaces "Plan against a release". It gives the commands for another released
      version: extract the verified archive to a directory, write `schema: spec-driven` to its
      `openspec/config.yaml`, and run `openspec store register <dir> --id <id> --yes`.
   5. "Run the checker": the sentence that a binding with no ledger gets no identifier check.
3. `README.md` "Use the contract store" is rewritten around the archive. A binding pins the archive
   and runs the install script. With `--openspec`, the install script registers the archive as a
   store, and the `references` entry names its id. A short note says that a git clone serves only
   the planning of unreleased work on `main`: clone, run `openspec store register <clone>`, and
   reference `oscal-bindings-specs`. The sentence "After a pin move, check out the new tag." goes.
   The paragraph on `templates/binding/` names no OpenSpec config.
4. The contract store `AGENTS.md`: "What this contract store is" item 6, "Who consumes the contract
   store" item 1, the row of `templates/binding/openspec/config.yaml` in the table, note 7 and the
   `[STO-058]` link definition change to match. Note 7 keeps `npm run templates:write` for a change
   to the identifier checks, with the citation [STO-055]. Reason: without these edits the file
   states a removed rule and links a removed heading.
5. `CONTRIBUTING.md`: the paragraph about `npm run templates:write` after a change to
   `openspec/config.yaml`, and its `[STO-058]` link definition, go. Same reason.

### 11. Ledger and version

1. `openspec/spec-ids.yaml`: `next` of `STO` becomes 87. `STO-058` gets a `retired` entry with a
   reason and no `replaced_by`, because no requirement takes over its rule. `SRF-014` loses
   `replaced_by: STO-058`, because the `[replaced-by]` check of `scripts/check-spec-ids.ts` fails
   for a retired target. Its reason states that STO-058 is retired.
2. `VERSION` stays `0.13.0+oscal.1.2.3`. Reason: the latest release is `v0.12.0+oscal.1.2.3`, a
   minor increment is breaking when the major component is 0 (STO-029), and changes between two
   releases share one increment (CONTRIBUTING.md, Version, item 2).

## Testability

All new behavior is tested in the self-tests of `scripts/templates.ts`, with a temporary binding
repository and a test archive as now. Each scenario of the delta gets a self-test whose name starts
with its identifier.

1. Checker: STO-056.06 runs the bundle in a fixture with no ledger and a valid record.
2. Hook: STO-055.06 and STO-055.07 run the hook with a `PATH` of `/usr/bin`, `/bin` and the
   directory of `process.execPath`. The test first checks that `command -v openspec` fails with that
   `PATH`, and fails with a clear message if it does not. STO-081.01 extends the hash test and
   asserts the URL and the sentence.
3. Install, default: STO-084.01 and STO-084.02. The STO-082 and STO-083 tests prepare `AGENTS.md`
   and compare the result line by line, and check with `snapshot` that a failure changes no file.
4. Install, `--openspec`: each test sets `XDG_CONFIG_HOME`, `XDG_DATA_HOME` and `HOME` to
   directories below the test directory, so OpenSpec reads and writes a registry of the test only.
   STO-085 and STO-086 tests use `--store-dir` below the test directory. STO-086.04 first registers
   another directory with the same id.
5. The existing test that the install prints a tag to check out is removed. The test "a first
   install writes each template file" lists the default files only.

## Risks / Trade-offs

1. [A binding that used the template config keeps the working-style entries of the contract store]
   → The pin-move issue tells the binding that the file is its own now, and that it can remove
   those entries.
2. [The store directory is outside the repository, so a CI job that runs the hook does not need it,
   but a planning agent on another machine does] → Each person runs the install script with
   `--openspec` once for each pinned version. The template README says so.
3. [The reference check parses YAML in `node`] → The check only prints a message, so a wrong
   result changes no file (decision 8).
4. [The tests need `openspec` on the PATH] → `npm run check` already runs `openspec validate`, so
   each machine that runs the checks has it.

## Migration Plan

1. The release of `0.13.0+oscal.1.2.3` carries the change. Each binding gets a pin-move issue.
2. A binding that uses OpenSpec runs the install script of the new archive with `--openspec`, and
   sets its `references` entry to the printed id. It can remove the entry with `remote` and the
   working-style entries that the earlier template config gave. It can unregister its contract store
   clone.
3. A binding that does not use OpenSpec runs the install script as before. It can delete
   `openspec/config.yaml` and `openspec/spec-ids.yaml` when it has no specs. Then the hook and the
   checker skip the OpenSpec checks.
4. Rollback: a binding stays on or returns to its earlier pin. The earlier archive keeps its install
   script and templates.
