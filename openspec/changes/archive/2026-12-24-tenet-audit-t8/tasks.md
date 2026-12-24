# Tasks

Group 1 goes in one commit ([D12]). The commit holds the sync, the ledger, the scripts and the
coverage. `npm run spec-ids` and `npm run coverage:check` pass only after the tasks of group 1 that
they name.

## 1. Sync the spec and the files that cite it

- [x] 1.1 Sync [specs/contract-store/spec.md](specs/contract-store/spec.md) into
      `openspec/specs/contract-store/spec.md` by hand ([D12]). Replace the blocks of STO-026,
      STO-029, STO-037, STO-038, STO-039, STO-044, STO-046 and STO-049 in place with the blocks of
      the delta. Remove the block of STO-021 and put its block of the delta at the place of STO-022,
      just above STO-023 ([D2]). Remove the block of STO-041 and put its block of the delta, with
      the new title, at the place of STO-052, just above STO-061 ([D8]). Remove the blocks of
      STO-016, STO-017, STO-018, STO-020, STO-022, STO-030, STO-036, STO-040, STO-050, STO-051 and
      STO-052 with their scenarios. Change no other block. Verify that
      `grep -c '^### Requirement: ' openspec/specs/contract-store/spec.md` prints `107`, that
      `grep -c '^#### Scenario: ' openspec/specs/contract-store/spec.md` prints `375`, that
      `grep -c -E 'STO-0(16|17|18|20|22|30|36|40|50|51|52)([^0-9]|$)' openspec/specs/contract-store/spec.md`
      prints `0`, that
      `grep -c '^### Requirement: STO-041 Derivation guards abort and name each failure$' openspec/specs/contract-store/spec.md`
      prints `1`, and that
      `grep -E '^### Requirement: (STO-124|STO-021|STO-023|STO-049|STO-041|STO-061) ' openspec/specs/contract-store/spec.md | cut -c18-24`
      prints `STO-124`, `STO-021`, `STO-023`, `STO-049`, `STO-041` and `STO-061` in that order.
- [x] 1.2 In `openspec/spec-ids.yaml`, append the thirty `retired` entries of the first table of
      [D9] at the end of `retired`, in the order of the table, each with its `replaced_by` and its
      reason. Change the `replaced_by` of the seventeen entries of the second table of [D9], and
      change nothing else in them. Change no `next` number. Verify that `npm run spec-ids` passes,
      that `grep -c -E '^  - id: STO-' openspec/spec-ids.yaml` prints `39`, and that
      `grep -c -E 'replaced_by: STO-0(16|17|18|20|22|30|36|40|50|51|52)([^0-9]|$)' openspec/spec-ids.yaml`
      prints `0`.
- [x] 1.3 In `scripts/names.ts` and `scripts/check-releases.ts`, change the self-test names of
      [D10] items 1 and 2. Change the two comments of [D10] item 3. Change nothing else. Verify
      that `npm run names:self-test` prints `119/119 passed`, that `npm run releases:self-test`
      prints `32/32 passed`, that the output of `npm run names:self-test` holds the lines
      `PASS  STO-041.07 each missing singular name is reported` and
      `PASS  names.schema: enum entry holds no enum value`, that `npm run typecheck` and
      `npm run lint` pass, and that
      `git grep -n -E 'STO-0(16|17|18|20|22|30|36|40|50|51|52)([^0-9]|$)' -- scripts` finds
      nothing.
- [x] 1.4 In `scripts/check-constraint-exclusions.ts`, add the self-test
      `STO-021.06: a constraint exclusions file without format fails the schema`. It calls
      `checkSchema` with a file that has no `format` member and passes when the result has a
      failure. Change nothing else. Verify that `npm run exclusions:self-test` passes and holds the
      line `PASS  STO-021.06: a constraint exclusions file without format fails the schema`, and
      that `npm run typecheck` and `npm run lint` pass.
- [x] 1.5 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `951 scenarios: 856 checked, 95 by-design, 0 gap` ([D11]), and that
      `openspec/coverage.json` gives a `self-test` list for each of STO-021.04, STO-021.05,
      STO-021.06, STO-029.05, STO-039.04, STO-041.04, STO-041.05, STO-041.06, STO-041.07 and STO-049.05.
- [x] 1.6 Verify that `openspec validate tenet-audit-t8 --strict`, `npm run validate`,
      `npm run spec-ids` and `npm run shipped:check` pass. `npm run validate` fails for a
      requirement text of the main specs that is longer than 500 characters, so it also checks the
      blocks of task 1.1. Verify that `npm run requirements:check` prints `175 requirements`, that
      `git diff --exit-code -- openspec/requirements.json` exits with code 0, and that
      `git grep -n -E 'STO-0(16|17|18|20|22|30|36|40|50|51|52)([^0-9]|$)' -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'`
      finds nothing.

## 2. Version

- [x] 2.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D13]), and that `npm run version:check`
      and `npm run releases:check` pass.

## Workflow follow-up

- The pull request closes #255.

[D2]: design.md#d2-sto-021-moves-below-sto-124-in-the-sync
[D8]: design.md#d8-sto-052-merges-into-sto-041-which-gets-a-new-title
[D9]: design.md#d9-ledger-entries
[D10]: design.md#d10-self-test-names-and-comments
[D11]: design.md#d11-coverage
[D12]: design.md#d12-the-sync-is-by-hand-in-one-commit
[D13]: design.md#d13-version-stays
