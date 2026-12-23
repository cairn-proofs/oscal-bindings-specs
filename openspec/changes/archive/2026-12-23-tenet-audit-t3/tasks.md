# Tasks

Group 1 and group 2 go in one commit (CONTRIBUTING.md, "Change a requirement"). The commit holds the
sync, the index, the renamed self-tests and the coverage. `npm run coverage:check` passes only after
task 2.2, because the new scenarios of task 1.2 get their checks in task 2.1.

## 1. Sync the specs

- [x] 1.1 Sync [specs/constraint-validation/spec.md](specs/constraint-validation/spec.md) into
      `openspec/specs/constraint-validation/spec.md` by hand ([D8]). Replace the blocks of
      CNS-006, CNS-007, CNS-024, CNS-023, CNS-010, CNS-013, CNS-014, CNS-027 and CNS-016 in place
      with the blocks of the delta, with the new headers of CNS-006, CNS-007, CNS-023 and CNS-027.
      Keep the scenario CNS-014.02 ([D7]). Do not change `openspec/spec-ids.yaml`. Verify that
      `grep -ci 'A binding SHALL\|A binding runs\|An implementation SHALL apply' openspec/specs/constraint-validation/spec.md`
      prints `0`, and that
      `grep -c 'A key field of an .is-unique. entry selects one value or none' openspec/specs/constraint-validation/spec.md`
      prints `0`.
- [x] 1.2 Sync [specs/contract-store/spec.md](specs/contract-store/spec.md) into
      `openspec/specs/contract-store/spec.md` by hand. Replace the blocks of STO-059, STO-060 and
      STO-069 in place with the blocks of the delta. Verify that
      `grep -c '^#### Scenario: STO-060.0[345] \|^#### Scenario: STO-069.03 ' openspec/specs/contract-store/spec.md`
      prints `4`.
- [x] 1.3 Run `npm run requirements:write`. Verify that `npm run requirements:check` prints
      `192 requirements`, and that `git diff -- openspec/requirements.json` changes only the
      `title` values of CNS-006, CNS-007, CNS-023 and CNS-027. Verify that `npm run spec-ids` and
      `npm run validate` pass. `npm run validate` fails for a description of the main specs that is
      longer than 500 characters, so it also checks the 12 requirements of tasks 1.1 and 1.2.

## 2. Self-tests and coverage

- [x] 2.1 In `scripts/constraints.ts`, rename the seven self-tests of [D6] and change the comment of
      [D6] item 4 to name STO-060 in place of CNS-024. Change only the identifier at the start of
      each name. Do not rename the test `CNS-014.02 and D9: ...` in
      `scripts/constraint-reference.ts` ([D7]). Verify that `npm run constraints:self-test`,
      `npm run reference:self-test` and `npm run typecheck` pass, and that
      `grep -c '"STO-060.03: \|"STO-060.04: \|"STO-060.05: \|"STO-069.03: ' scripts/constraints.ts`
      prints `4`.
- [x] 2.2 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `967 scenarios: 867 checked, 100 by-design, 0 gap`, and that `openspec/coverage.json` gives a
      `scripts/constraints.ts` self-test for each of STO-060.03, STO-060.04, STO-060.05 and
      STO-069.03, and the `scripts/constraint-reference.ts` self-test for CNS-014.02.

## 3. Formal report and version

- [x] 3.1 In `formal/REPORT.md`, section 4, item 14, add "(STO-060)" after "selects one value or
      none" ([D9]). Change no other line of `formal/`. Verify that
      `git diff --numstat -- formal` prints one line, with the values `1`, `1` and
      `formal/REPORT.md`.
- [x] 3.2 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D10]), and that `npm run version:check`
      and `npm run releases:check` pass.

## 4. Archive dry run

- [x] 4.1 In one shell command, copy the repository without `node_modules` to a scratch
      directory, run the archive there and delete the directory:
      `S=$(mktemp -d) && rsync -a --exclude node_modules ./ "$S/repo/" && (cd "$S/repo" && openspec archive tenet-audit-t3 --yes); rm -rf "$S"`.
      Verify that the output holds the line "Specs already in sync; no files changed." Verify
      that the repository still has `openspec/changes/tenet-audit-t3/`, and that
      `ls openspec/changes/archive | grep -c tenet-audit-t3` prints `0`.

## Workflow follow-up

These steps need the archive, so they are not tracked tasks ([D7]).

- After the archive, in the same pull request: remove the scenario CNS-014.02 from
  `openspec/specs/constraint-validation/spec.md`. Add the `retired` entry of CNS-014.02 to
  `openspec/spec-ids.yaml`, with `replaced_by` STO-069.03 and the reason of [D7] item 2. Rename the
  test `CNS-014.02 and D9: ...` in `scripts/constraint-reference.ts` to `STO-069.03 and D9: ...`.
  Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
  `966 scenarios: 866 checked, 100 by-design, 0 gap`, and that `npm run spec-ids`,
  `npm run reference:self-test` and `npm run validate` pass.
- The pull request closes #250.
- After the next release, each binding gets a pin-move issue. It names the new text of CNS-006,
  CNS-007, CNS-010, CNS-013, CNS-014, CNS-016, CNS-023, CNS-024 and CNS-027, the new titles of
  CNS-006, CNS-007, CNS-023 and CNS-027, and the retired scenario CNS-014.02 with its replacement
  STO-069.03.

[D6]: design.md#d6-the-new-scenarios-and-their-checks
[D7]: design.md#d7-cns-01402-leaves-after-the-archive
[D8]: design.md#d8-the-sync-is-by-hand-and-the-ledger-changes-only-after-the-archive
[D9]: design.md#d9-the-formal-report-names-the-new-owner-of-the-key-field-rule
[D10]: design.md#d10-version-stays
