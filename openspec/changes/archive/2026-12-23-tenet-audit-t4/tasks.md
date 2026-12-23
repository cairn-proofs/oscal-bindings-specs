# Tasks

Group 1 and group 2 go in one commit (CONTRIBUTING.md, "Change a requirement"). The commit holds the
sync, the ledger, the index, the classification, the renamed self-tests, the scenario checks and the
coverage. `npm run coverage:check` passes only after task 2.2, because the new scenarios of task 1.2
get their checks in task 2.1.

## 1. Sync the specs and the files that cite them

- [x] 1.1 Sync [specs/generated-models/spec.md](specs/generated-models/spec.md) into
      `openspec/specs/generated-models/spec.md` by hand ([D12]). Remove the blocks of GEN-004,
      GEN-001, GEN-002 and GEN-003 with their scenarios. Replace the blocks of GEN-005 and GEN-006
      in place with the blocks of the delta, with the new header of GEN-005. Replace the text of
      `## Purpose` with the sentence of [D11]. Verify that
      `grep -c '^### Requirement: ' openspec/specs/generated-models/spec.md` prints `2`, that
      `grep -c 'GEN-00[1-4]' openspec/specs/generated-models/spec.md` prints `0`, and that
      `grep -ci 'consumer' openspec/specs/generated-models/spec.md` prints `1` (the scenario
      GEN-005.04).
- [x] 1.2 Sync [specs/contract-store/spec.md](specs/contract-store/spec.md) into
      `openspec/specs/contract-store/spec.md` by hand. Put the ADDED blocks of STO-122, STO-123 and
      STO-124, in this order, after the block of STO-021 and before the block of STO-022 ([D7]).
      Replace the blocks of STO-015, STO-018, STO-022 and STO-026 in place with the blocks of the
      delta. Verify that `grep -c 'GEN-00[1-5]' openspec/specs/contract-store/spec.md` prints `0`,
      and that
      `grep -n '^### Requirement: STO-\(021\|122\|123\|124\|022\) ' openspec/specs/contract-store/spec.md`
      prints STO-021, STO-122, STO-123, STO-124 and STO-022 in this order.
- [x] 1.3 In `openspec/spec-ids.yaml`, add the four `retired` entries of the first table of [D9],
      each with its `replaced_by` and reason. Change the six existing entries as the second table of
      [D9] states. For NAM-014, remove the `replaced_by` line. Set `next` of `STO` to `125`, and do
      not change `next` of `GEN`. Verify that `npm run spec-ids` passes.
- [x] 1.4 In `openspec/oscal-classification.yaml`, remove GEN-001, GEN-002, GEN-003 and GEN-004,
      and change no other value ([D10] item 1). Run `npm run requirements:write` and
      `npm run departures:write`. Verify that `npm run requirements:check` prints
      `188 requirements`, that `git diff -- openspec/requirements.json` removes only the entries of
      GEN-001 to GEN-004 and changes only the `title` of GEN-005, that `npm run departures:check`
      passes, and that `git status --short docs` prints nothing.
- [x] 1.5 Verify that `openspec validate tenet-audit-t4 --strict` and `npm run validate` pass.
      `npm run validate` fails for a description of the main specs that is longer than 500
      characters, so it also checks the blocks of tasks 1.1 and 1.2.

## 2. Self-tests and coverage

- [x] 2.1 In `scripts/names.ts`, rename the self-tests of the table of [D8]. Change only the
      identifier at the start of each name. Add the two self-tests of [D8], and keep the test that
      starts with `GEN-005.04`. In `scripts/names-lib.ts`, change the comments of [D8]. Verify that
      `npm run names:self-test`, `npm run names:check` and `npm run typecheck` pass, that
      `grep -c 'test("STO-12[2-4]\.' scripts/names.ts` prints `12`, that
      `grep -c 'test("STO-015\.02 ' scripts/names.ts` prints `1`, and that
      `grep -c 'GEN-00[1-4]' scripts/names.ts scripts/names-lib.ts` prints `0` for each file.
- [x] 2.2 In `openspec/scenario-checks.yaml`, remove the `by-design` entries of GEN-001.01 and
      GEN-002.01 ([D10] item 3). Run `npm run coverage:write`. Verify that
      `npm run coverage:check` prints `965 scenarios: 867 checked, 98 by-design, 0 gap`, and that
      `openspec/coverage.json` gives a `scripts/names.ts` self-test for each of STO-015.02,
      STO-122.01 to STO-122.05, STO-123.01 to STO-123.03 and STO-124.01 to STO-124.02. Verify that
      `git grep -n -E 'GEN-00[1-4]' -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'` finds
      nothing.

## 3. Version and archive dry run

- [x] 3.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D13]), and that `npm run version:check`
      and `npm run releases:check` pass.
- [x] 3.2 In one shell command, copy the repository without `node_modules` to a scratch directory,
      run the archive there and delete the directory:
      `S=$(mktemp -d) && rsync -a --exclude node_modules ./ "$S/repo/" && (cd "$S/repo" && openspec archive tenet-audit-t4 --yes); rm -rf "$S"`.
      Verify that the output holds the line "Specs already in sync; no files changed." Verify that
      the repository still has `openspec/changes/tenet-audit-t4/`, and that
      `ls openspec/changes/archive | grep -c tenet-audit-t4` prints `0`.

## Workflow follow-up

These steps need the archive, so they are not tracked tasks ([D5] item 5).

- After the archive, in the same pull request: remove the scenarios GEN-005.02, GEN-005.03 and
  GEN-005.04 from `openspec/specs/generated-models/spec.md`. Add `retired` entries to
  `openspec/spec-ids.yaml` for GEN-005.02 and GEN-005.03 without `replaced_by`, and for GEN-005.04
  with `replaced_by` STO-015.02 ([D9]). Remove the `by-design` entries of GEN-005.02 and
  GEN-005.03 from `openspec/scenario-checks.yaml`. Remove the self-test that starts with
  `GEN-005.04` from `scripts/names.ts`. Run `npm run coverage:write`. Verify that
  `npm run coverage:check` prints `962 scenarios: 866 checked, 96 by-design, 0 gap`, and that
  `npm run spec-ids`, `npm run names:self-test` and `npm run validate` pass.
- The pull request closes #251.
- After the next release, each binding gets a pin-move issue. It lists the retired requirements
  GEN-001 to GEN-004 and their owners from [D9]. It also names the new title and text of GEN-005,
  the new text of GEN-006 and the retired scenarios GEN-005.02 to GEN-005.04.

[D5]: design.md#d5-gen-005-keeps-its-identifier-and-states-only-the-type-name
[D7]: design.md#d7-the-contract-store-citations-and-the-position-of-the-new-requirements
[D8]: design.md#d8-the-self-tests
[D9]: design.md#d9-ledger-entries
[D10]: design.md#d10-index-classification-scenario-checks-and-coverage
[D11]: design.md#d11-the-purpose-of-generated-models
[D12]: design.md#d12-the-sync-is-by-hand
[D13]: design.md#d13-version-stays
