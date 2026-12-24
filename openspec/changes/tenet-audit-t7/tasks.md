# Tasks

Group 1 goes in one commit ([D19]). The commit holds the sync, the ledger, the departure record,
the index, the classification, the report, the corpus, the scripts and the coverage.
`npm run spec-ids`, `npm run corpus:check` and `npm run coverage:check` pass only after the tasks
of group 1 that they name.

## 1. Sync the spec and the files that cite it

- [x] 1.1 Sync [specs/profile-resolution/spec.md](specs/profile-resolution/spec.md) into
      `openspec/specs/profile-resolution/spec.md` by hand ([D19]). Replace the blocks of PRR-042,
      PRR-040, PRR-005, PRR-006, PRR-008, PRR-009, PRR-020, PRR-021, PRR-023, PRR-033, PRR-049,
      PRR-035, PRR-038 and PRR-030 in place with the blocks of the delta. Remove the blocks of
      PRR-031, PRR-004, PRR-043, PRR-022, PRR-024, PRR-053 and PRR-050 with their scenarios.
      Change no other block. Verify that
      `grep -c '^### Requirement: ' openspec/specs/profile-resolution/spec.md` prints `46`, that
      `grep -c '^#### Scenario: ' openspec/specs/profile-resolution/spec.md` prints `134`, that
      `grep -c '^Source: ' openspec/specs/profile-resolution/spec.md` prints `40`, that
      `grep -c -E 'PRR-(004|022|024|031|043|050|053)([^0-9]|$)|manifest/1\.2\.3' openspec/specs/profile-resolution/spec.md`
      prints `0`, and that
      `grep -E '^### Requirement: (PRR-003|PRR-042|PRR-040|PRR-005) ' openspec/specs/profile-resolution/spec.md | cut -c18-24`
      prints `PRR-003`, `PRR-042`, `PRR-040` and `PRR-005` in that order.
- [x] 1.2 In `openspec/spec-ids.yaml`, append the fourteen `retired` entries of the table of [D17]
      at the end of `retired`, in the order of the table, each with its `replaced_by` and its
      reason. Change no `next` number. Verify that `npm run spec-ids` passes and that
      `grep -c -E '^  - id: PRR-' openspec/spec-ids.yaml` prints `14`.
- [x] 1.3 In `openspec/oscal-departures.yaml`, append the seven entries of [D16] after D-020, and
      change D-009 and D-010 as [D13] states. In `openspec/oscal-classification.yaml`, remove the
      seven lines of [D18] item 1, and change no other line. Run `npm run requirements:write` and
      `npm run departures:write`. Verify that `npm run requirements:check` prints
      `175 requirements`, that `npm run departures:check` prints `27 entries`, that
      `git diff -- openspec/requirements.json` removes only the entries of PRR-004, PRR-022,
      PRR-024, PRR-031, PRR-043, PRR-050 and PRR-053 and adds only the `departures` lists of
      [D18] item 2, and that `git status --short docs` lists only `docs/oscal-departures.json` and
      `docs/oscal-departures.md`.
- [x] 1.4 In `corpus/1.2.3/cases.json`, change each scenario identifier of Design, Context item 6.1
      to its `replaced_by` of [D17], add the case `resolve-profile/nested-by-id` and its input
      `corpus/1.2.3/documents/resolution/rp-profile-nested-by-id.json` ([D3] item 2), and change
      nothing else ([D18] item 3). Run `npm run corpus:write`. Verify that
      `npm run corpus:check` prints `600 cases`, that
      `git grep -n -E 'PRR-(004|022|024|031|043|050|053)([^0-9]|$)' -- corpus` finds nothing,
      and that `git status --short corpus` lists only `corpus/1.2.3/cases.json`, the new input, the new expected output
      `corpus/1.2.3/expected/resolve-profile-nested-by-id.json` and
      `corpus/1.2.3/documents/resolution/README.md`.
- [x] 1.5 In `scripts/profile-resolver.ts`, change the self-test names and the comments of [D18]
      item 4 (with the rename of `PRR-052: a title on a nested control`), and change nothing else. Verify that `npm run profile-resolver:self-test`,
      `npm run typecheck` and `npm run lint` pass, and that
      `git grep -n -E 'PRR-(004|022|024|031|043|050|053)([^0-9]|$)' -- scripts` finds nothing.
- [x] 1.6 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `960 scenarios: 865 checked, 95 by-design, 0 gap`, and that `openspec/coverage.json` gives
      a `corpus` list and a `self-test` list for each of PRR-008.03, PRR-020.04, PRR-021.04,
      PRR-023.04, PRR-030.03, PRR-038.05, PRR-040.03 and PRR-042.03.
- [x] 1.7 Verify that `openspec validate tenet-audit-t7 --strict`, `npm run validate`,
      `npm run spec-ids` and `npm run shipped:check` pass. `npm run validate` fails for a
      description of the main specs that is longer than 500 characters, so it also checks the
      blocks of task 1.1. Verify that
      `git grep -n -E 'PRR-(004|022|024|031|043|050|053)([^0-9]|$)' -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'`
      finds nothing.

## 2. Version and archive dry run

- [x] 2.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D20]), and that `npm run version:check`
      and `npm run releases:check` pass.
- [x] 2.2 In one shell command, copy the repository without `node_modules` to a scratch directory,
      run the archive there and delete the directory:
      `S=$(mktemp -d) && rsync -a --exclude node_modules ./ "$S/repo/" && (cd "$S/repo" && openspec archive tenet-audit-t7 --yes); rm -rf "$S"`.
      Verify that the output holds the line "Specs already in sync; no files changed." Verify that
      the repository still has `openspec/changes/tenet-audit-t7/`, and that
      `ls openspec/changes/archive | grep -c tenet-audit-t7` prints `0`.

## Workflow follow-up

- The pull request closes #254.
- After the next release, each binding gets a pin-move issue. It lists the retired requirements
  PRR-004, PRR-022, PRR-024, PRR-031, PRR-043, PRR-050 and PRR-053 and their replacements from
  [D17], the moved scenarios, the new text of the requirements of the Migration Plan of the
  design, and the departure entries D-021 to D-027.

[D3]: design.md#d3-prr-020-and-prr-023-hold-the-rules-of-prr-024
[D13]: design.md#d13-d-009-and-d-010-name-the-nist-expected-outputs
[D16]: design.md#d16-the-new-departure-entries
[D17]: design.md#d17-ledger-entries
[D18]: design.md#d18-index-classification-corpus-scripts-and-coverage
[D19]: design.md#d19-the-sync-is-by-hand-in-one-commit
[D20]: design.md#d20-version-stays
