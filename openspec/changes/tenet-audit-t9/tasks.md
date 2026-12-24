# Tasks

Group 1 goes in one commit ([D11]). The commit holds the sync, the ledger, the scripts, the formal
report and the coverage. `npm run spec-ids` and `npm run coverage:check` pass only after the tasks
of group 1 that they name.

## 1. Sync the spec and the files that cite it

- [x] 1.1 Sync [specs/contract-store/spec.md](specs/contract-store/spec.md) into
      `openspec/specs/contract-store/spec.md` by hand ([D11]). Replace the blocks of STO-001,
      STO-002, STO-032, STO-054, STO-055, STO-068 and STO-070 in place with the blocks of the
      delta, with the new titles of STO-068 and STO-070. Leave STO-070.03 to STO-070.09 out of
      the main spec block of STO-070. Remove the block of STO-060 with its scenarios. Change no
      other block. Verify that `grep -c '^### Requirement: ' openspec/specs/contract-store/spec.md`
      prints `106`, that `grep -c '^#### Scenario: ' openspec/specs/contract-store/spec.md` prints
      `368`, that
      `grep -c -E 'STO-060|STO-070\.0[3-9]' openspec/specs/contract-store/spec.md` prints `0`,
      that
      `grep -c '^### Requirement: STO-068 Each entry of the constraint manifest holds three groups of queries$' openspec/specs/contract-store/spec.md`
      prints `1`, and that
      `grep -c '^### Requirement: STO-070 The contract store checks the Dafny files$' openspec/specs/contract-store/spec.md`
      prints `1`.
- [x] 1.2 In [specs/contract-store/spec.md](specs/contract-store/spec.md), remove the scenarios
      STO-070.03 to STO-070.09 from the block of STO-070 ([D11]). Change nothing else in the
      delta. Verify that
      `grep -c '^#### Scenario: STO-070\.' openspec/changes/tenet-audit-t9/specs/contract-store/spec.md`
      prints `2`, that `openspec validate tenet-audit-t9 --strict` passes, and that this command
      prints `[]`:
      `python3 -c "import re;r=lambda p:{m.group(1):m.group(0).rstrip() for m in re.finditer(r'^### Requirement: (STO-\d+) .*?(?=\n### Requirement: |\n## |\Z)',open(p).read(),re.S|re.M)};m=r('openspec/specs/contract-store/spec.md');d=r('openspec/changes/tenet-audit-t9/specs/contract-store/spec.md');print([k for k in ['STO-001','STO-002','STO-032','STO-054','STO-055','STO-068','STO-070'] if d[k]!=m[k]])"`.
- [x] 1.3 In `openspec/spec-ids.yaml`, append the thirteen `retired` entries of the table of
      [D8] at the end of `retired`, in the order of the table, each with its reason, and with
      its `replaced_by` where the table gives one. Change the `replaced_by` of CNS-007.01 from
      STO-060.02 to STO-068.03, and change nothing else in that entry. Change no `next` number.
      Verify that `npm run spec-ids` passes, that
      `grep -c -E '^  - id: STO-' openspec/spec-ids.yaml` prints `52`, and that
      `grep -c 'replaced_by: STO-060' openspec/spec-ids.yaml` prints `0`.
- [x] 1.4 In `scripts/constraints.ts`, `scripts/constraint-reference.ts`,
      `scripts/constraints-translate.ts`, `scripts/metapath.ts` and `scripts/formal-check.ts`,
      change the self-test names and comments of [D9] items 1 to 5. Change nothing else. Verify
      that `npm run constraints:self-test` prints `133/133 passed`, that
      `npm run reference:self-test` prints `45/45 passed`, that `npm run formal:self-test`
      prints `32/32 passed`, that the output of `npm run constraints:self-test` holds the lines
      `PASS  STO-068.02: an entry without target queries fails the check` and
      `PASS  STO-068.06: the generation fails for a key field of an is-unique entry that can select several values`,
      that the output of `npm run formal:self-test` holds the line
      `PASS  a failing harness fails the check`, that `npm run typecheck` and `npm run lint`
      pass, and that `git grep -n -E 'STO-060|STO-070\.0[3-9]' -- scripts` finds nothing.
- [x] 1.5 In `formal/REPORT.md`, make the edits of [D9] item 6. Change nothing else. Verify that
      `git grep -n -E 'STO-060|STO-070\.0[3-9]' -- formal` finds nothing, and that
      `grep -c 'a has-cardinality failure at a target node fails the harness and names the case' formal/REPORT.md`
      prints `1`.
- [x] 1.6 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `944 scenarios: 849 checked, 95 by-design, 0 gap` ([D10]), and that
      `openspec/coverage.json` gives a `self-test` list for each of STO-068.01 to STO-068.06,
      STO-070.01 and STO-070.02.
- [x] 1.7 Verify that `openspec validate tenet-audit-t9 --strict`, `npm run validate`,
      `npm run spec-ids` and `npm run shipped:check` pass. `npm run validate` fails for a
      requirement text of the main specs that is longer than 500 characters, so it also checks
      the blocks of task 1.1. Verify that `npm run requirements:check` prints `175 requirements`,
      that `git diff --exit-code -- openspec/requirements.json` exits with code 0, and that
      `git grep -n -E 'STO-060|STO-070\.0[3-9]' -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'`
      finds nothing.

## 2. Version

- [x] 2.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D12]), and that `npm run version:check`
      and `npm run releases:check` pass.

## Workflow follow-up

- The pull request closes #256.

[D8]: design.md#d8-ledger-entries
[D9]: design.md#d9-self-test-names-comments-and-the-formal-report
[D10]: design.md#d10-coverage
[D11]: design.md#d11-the-sync-is-by-hand-in-one-commit-and-the-delta-then-drops-seven-scenarios
[D12]: design.md#d12-version-stays
