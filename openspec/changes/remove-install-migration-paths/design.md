# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. These facts of the repository shape the
approach:

1. `templates/binding/bin/install.sh` holds both migration paths. `record_kind` prints `format1` for
   a record of format 1, and the variable `migrate` makes the record step keep `operations`. The
   AGENTS.md step has a branch for a file with no marker line and a line `## Binding notes`.
2. `scripts/templates.ts` holds the install self-tests `STO-080.03 ...`, `STO-083.01 ...` and
   `STO-083.02 ...`. It also holds the text of the generated `templates/binding/README.md`. That
   text names the paths in three places:
   1. The format 1 path, in item 2 of the install steps.
   2. The `## Binding notes` path, in item 4 of the install steps.
   3. The format 1 path, in a paragraph of the pin move section.
3. `scripts/traceability.ts` holds the rule `record-format`. The generated
   `templates/binding/bin/check-binding.mjs` bundles it. Its message tells a binding with a record
   of format 1 to run the install script of "this spec artifact" to move the record to format 2.
4. OpenSpec 2.4.1 rejects a MODIFIED block that omits a scenario of the main spec. A trial run of
   `openspec validate --strict` with STO-080.03 left out of the delta reported "omits scenario(s)
   the current spec still has". So the delta keeps STO-080.03 and modifies it ([D1](#d1-scope-of-the-removal)).
5. `npm run coverage:check` prints `966 scenarios: 866 checked, 100 by-design, 0 gap`. Each of
   STO-080.03, STO-083.01 and STO-083.02 has one self-test of `scripts/templates.ts` and no corpus
   case.
6. STO is a `contract-store` capability, so `openspec/requirements.json` and
   `openspec/oscal-classification.yaml` hold no STO requirement. The ledger has no entry for
   STO-080 to STO-083, and `next` of `STO` is 122.
7. `VERSION` is `0.14.0+oscal.1.2.3`, and the latest release is `v0.13.0+oscal.1.2.3`. The
   install script of that release has both migration paths.

## Goals / Non-Goals

**Goals:**

1. The install script, its self-tests, the binding checker message and the generated binding README
   state no migration path of [STO-080] or [STO-083].
2. Each scenario has a check in each state of the pull request, so `npm run coverage:check` passes
   after the sync and the main spec states only what the install script does.

**Non-Goals:**

1. The input `pinned-version` of `.github/workflows/pin-move-check.yml` and its text in `README.md`
   stay. The workflow is not the install script, and the issue names only the two install script
   paths.
2. The rule `record-format` of the binding checker stays. Only its message changes
   ([D3](#d3-the-checker-message-names-the-release-that-moves-a-record-of-format-1)).

## Decisions

### D1: Scope of the removal

Decision: the change removes the format 1 clauses of [STO-079] and [STO-080]. [STO-080] gets the
clause that the install script fails for an existing record with no pin and changes no file. The
scenario STO-080.03 stays under its identifier and states that behavior: a binding with a record of
format 1 runs the install script, and the script fails and changes no file. The scenarios
STO-080.01, STO-080.02, STO-080.04 and STO-080.05 stay. Source: the title and body of issue #257
name only the migration paths. [STO-081] and item 3 of [STO-084] depend on the rest of [STO-080].
The heading of the scenario keeps its words `Install script moves a record of format 1`, because
OpenSpec 2.4.1 matches the scenarios of a MODIFIED block with the current spec by heading, and
rejects a block with a new heading. The steps state the new behavior.
Alternative: remove STO-080.03 from the main spec by hand after the archive. This leaves a main
spec that requires a migration the script refuses, and a `by-design` reason that no rule of
`openspec/scenario-checks.yaml` allows, because a store script can check the input.

[STO-083] is retired, and [STO-082] gets the scenario STO-082.05 for a file with no marker line.
Source: the decision comment of issue #257 asks for a scenario of [STO-082] that closes the gap.
STO-082.05 has the behavior of STO-083.02. So the script adds the block at the end of
each file with no marker line, also a file with a line `## Binding notes`.

### D2: The install script

`templates/binding/bin/install.sh` gets these edits:

1. The header loses the usage line `format 1 record:`, the format 1 sentences of item 1 and item
   3 of item 6. Item 6 then has four items.
2. `usage` says that `--sha256` is for the first install only.
3. `record_kind` prints `pin` for a record with a pin, and fails for each other file. The variable
   `migrate` and its branch go. The node step of the record writes a pin only for a new record.
4. The failure message for an existing record with no pin is: `the record <path> is not a
   traceability record of format 2. Fix it, or remove it for a first install. The install script of
   release 0.13.0+oscal.1.2.3 moves a record of format 1 to format 2.` The script changes no file,
   and exits with 1. The last sentence applies the migration of issue #257, option 1, to the only
   failure that a record of format 1 gets.
5. The AGENTS.md step loses the variable `notes`, the field `at_notes` of `marker_counts`, and the
   branch that replaces the text above `## Binding notes`. A file with no marker line goes to the
   branch that adds the block at the end. Its message stays `added the contract store block at the
   end of AGENTS.md`.
6. The closing message loses `moved <record> to format 2`.

### D3: The checker message names the release that moves a record of format 1

Decision: the rule `record-format` stays, and its message becomes: `[record-format] the record has
format 1, and this spec artifact reads format 2. Run templates/binding/bin/install.sh of release
0.13.0+oscal.1.2.3 once, with --archive and --sha256 of that archive: it moves the record to format
2 and keeps its operations. Then move the pin to this spec artifact.` Source: issue #257, option 1,
says that a binding that still needs a path runs the install script of an earlier release first,
and `v0.13.0+oscal.1.2.3` is the latest release with the path (Context item 7). The current message
names the install script of this spec artifact, which no longer moves the record.

Alternative: remove the rule, so a record of format 1 gets the `record-schema` failures. This gives
a binding no way forward, and it changes the test
`write on a record of format 1, or without requirements, names the failure and changes no file`.

The edit is in `scripts/traceability.ts`. `npm run templates:write` regenerates
`templates/binding/bin/check-binding.mjs`. The `traceability.ts` scenario
`a record of format 1 gets one failure that names the install script` gets the needle
`0.13.0+oscal.1.2.3` in place of `install.sh`, so it checks the new text.

### D4: The generated binding README

In `scripts/templates.ts`, the README text loses these sentences. `npm run templates:write`
regenerates `templates/binding/README.md`.

1. Item 2 of the install steps: "A record of format 1 has no pin: the script takes `--archive` and
   `--sha256` for it, and moves it to format 2 with the same operations."
2. Item 4 of the install steps: "An `AGENTS.md` of an earlier release has a section for the notes of
   the binding: the script keeps that section, and replaces the text above it."
3. The pin move section: the paragraph that starts "A binding with a record of format 1 has no
   `pin`."

### D5: The self-tests

In `scripts/templates.ts`:

1. The test `STO-083.02 ...` gets the name
   `STO-082.05 a file with no marker line gets the block at the end`. Its fixture and check stay.
2. The test `STO-083.01 ...` gets the name
   `a file with no marker line keeps the text above a binding notes heading`. Its fixture stays.
   It checks that the install passes. It also checks that the file is the fixture text, a blank
   line and the block.
3. The test `STO-080.03 ...` gets the name
   `STO-080.03 an install with a record of format 1 fails and changes no file`. It writes a record
   of format 1, and runs the install script with `--archive` and `--sha256`. It checks exit 1 and an
   unchanged `snapshot` of the repository. It also checks that the message holds
   `is not a traceability record of format 2` and `0.13.0+oscal.1.2.3`.

A self-test counts as the check of a scenario only when its name starts with the scenario
identifier. So the tests of items 1 and 3 are the checks of STO-082.05 and STO-080.03, and the test
of item 2 counts for no scenario.

### D6: Coverage counts

The build prints `965 scenarios: 865 checked, 100 by-design, 0 gap` in place of
`966 scenarios: 866 checked, 100 by-design, 0 gap`. The two STO-083 scenarios go, STO-082.05 comes
with the check of D5 item 1, and STO-080.03 keeps its check (D5 item 3). The change adds no
`by-design` entry and needs no step after the archive.

### D7: The sync is by hand, and the ledger retires STO-083 in the sync commit

Decision: the build copies each block of the delta into the main spec by hand, and removes the
block of [STO-083]. The archive then finds the specs in sync. Source: the precedent of the archived
changes `2026-12-23-tenet-audit-t3` and `2026-12-20-tenet-audit-error-model-and-document-parsing`.

The sync commit adds these `retired` entries to `openspec/spec-ids.yaml`, because
`npm run spec-ids` fails for a requirement that vanishes from the main specs:

1. STO-083, without `replaced_by`. Reason: `The install script replaces no text above a line
   "## Binding notes", because the contract keeps no binding state. STO-082 holds the rule for an
   AGENTS.md with no marker line.`
2. STO-083.02, with `replaced_by` STO-082.05. Reason: `The rule that this scenario tests moved to
   STO-082.`

STO-083.01 needs no entry, because `scripts/check-spec-ids.ts` treats a scenario of a retired
requirement as retired. The change adds no requirement, so `next` of `STO` stays 122.

### D8: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2. The
latest release is `v0.13.0+oscal.1.2.3`, so `VERSION` already holds the minor increment that the
changes since that release share. Below 1.0.0, a minor increment covers a break.

## Risks / Trade-offs

1. [Risk] A binding still has a record of format 1 or an `AGENTS.md` with a `## Binding notes`
   section and no marker line. → The decision comment of issue #257 states that all bindings moved
   to format 2. The install script and the checker name release `0.13.0+oscal.1.2.3` for a record
   of format 1. A file with no marker line keeps its text, so the install loses no text of the
   binding.
2. [Risk] A binding test or record names STO-083, STO-083.01 or STO-083.02. → The ledger gives
   each one an entry, and the pin-move issue of the next release lists them.

[STO-079]: ../../specs/contract-store/spec.md#requirement-sto-079-the-hook-and-the-install-script-verify-the-archive-file-by-its-sha256
[STO-080]: ../../specs/contract-store/spec.md#requirement-sto-080-the-install-script-writes-the-record-the-archive-url-and-the-badge
[STO-081]: ../../specs/contract-store/spec.md#requirement-sto-081-the-hook-names-the-release-asset-for-an-archive-with-another-hash
[STO-082]: ../../specs/contract-store/spec.md#requirement-sto-082-the-install-script-rewrites-only-the-contract-store-block-of-agentsmd
[STO-083]: ../../specs/contract-store/spec.md#requirement-sto-083-the-install-script-adds-the-block-to-an-agentsmd-with-no-marker
[STO-084]: ../../specs/contract-store/spec.md#requirement-sto-084-the-install-script-writes-only-the-files-that-the-contract-owns-by-default
