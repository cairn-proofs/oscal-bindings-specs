# Tasks

Group 1 and group 2 go in one commit (CONTRIBUTING.md, "Change a requirement"). The commit holds the
sync, the ledger, the install script, the self-tests, the regenerated templates, the scenario checks
and the coverage. `npm run coverage:check` passes only after task 2.5, because the new scenario
STO-082.05 of task 1.1 gets its self-test in task 2.2.

## 1. Sync the spec and the ledger

- [x] 1.1 Sync [specs/contract-store/spec.md](specs/contract-store/spec.md) into
      `openspec/specs/contract-store/spec.md` by hand ([D7]). Replace the blocks of STO-079,
      STO-080 and STO-082 in place with the blocks of the delta. Remove the block of STO-083 with
      its two scenarios. Verify that
      `grep -c 'format 1' openspec/specs/contract-store/spec.md` prints `2` (the heading and the
      WHEN step of STO-080.03), that `grep -c '^### Requirement: STO-083 ' openspec/specs/contract-store/spec.md`
      prints `0`, and that `grep -c '^#### Scenario: STO-082.05 ' openspec/specs/contract-store/spec.md`
      prints `1`.
- [x] 1.2 In `openspec/spec-ids.yaml`, add the `retired` entries of STO-083 and STO-083.02 of
      [D7], with the reasons and the `replaced_by` of D7. Do not change `next`. Verify that
      `npm run spec-ids` passes, and that `npm run validate` passes. `npm run validate` fails for a
      description of the main specs that is longer than 500 characters, so it also checks the
      three requirements of task 1.1.

## 2. Install script, checker, templates and coverage

- [x] 2.1 Edit `templates/binding/bin/install.sh` as [D2] states. Verify that
      `grep -c 'Binding notes\|format1\|migrate' templates/binding/bin/install.sh` prints `0`,
      that `grep -n 'format 1' templates/binding/bin/install.sh` prints only the line of the
      failure message of D2 item 4, and that `sh -n templates/binding/bin/install.sh` passes.
- [x] 2.2 In `scripts/templates.ts`, change the three self-tests as [D5] states, and remove the
      three README sentences of [D4]. Verify that `grep -c '"STO-083.0' scripts/templates.ts` prints `0`, that
      `grep -c '"STO-080.03 an install with a record of format 1 fails and changes no file"' scripts/templates.ts`
      prints `1`, and that `grep -c '"STO-082.05 a file with no marker line gets the block at the end"' scripts/templates.ts`
      prints `1`.
- [x] 2.3 In `scripts/traceability.ts`, change the message of the rule `record-format` to the text
      of [D3], and the needle of the scenario `a record of format 1 gets one failure that names the
      install script` to `0.13.0+oscal.1.2.3`. Verify that `npm run traceability:self-test` passes.
- [x] 2.4 Run `npm run templates:write`. Verify that `npm run templates:check`,
      `npm run templates:self-test`, `npm run typecheck` and `npm run lint` pass. Verify that
      `grep -c 'format 1\|earlier release has a section' templates/binding/README.md` prints `0`,
      and that `grep -c '0.13.0+oscal.1.2.3' templates/binding/bin/check-binding.mjs` prints `2`
      (the message and the needle of its scenario).
- [x] 2.5 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `965 scenarios: 865 checked, 100 by-design, 0 gap` ([D6]), and that `openspec/coverage.json`
      gives the `scripts/templates.ts` self-test `STO-082.05 a file with no marker line gets the
      block at the end` for STO-082.05, and the self-test `STO-080.03 an install with a record of
      format 1 fails and changes no file` for STO-080.03.

## 3. Version and archive dry run

- [x] 3.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D8]), and that `npm run version:check`
      and `npm run releases:check` pass.
- [x] 3.2 In one shell command, copy the repository without `node_modules` to a scratch
      directory, run the archive there and delete the directory:
      `S=$(mktemp -d) && rsync -a --exclude node_modules ./ "$S/repo/" && (cd "$S/repo" && openspec archive remove-install-migration-paths --yes); rm -rf "$S"`.
      Verify that the output holds the line "Specs already in sync; no files changed." Verify that
      the repository still has `openspec/changes/remove-install-migration-paths/`, and that
      `ls openspec/changes/archive | grep -c remove-install-migration-paths` prints `0`.

## Workflow follow-up

These steps need the archive or a release, so they are not tracked tasks.

- The pull request closes #257.
- After the next release, each binding gets a pin-move issue. It names the retired STO-083, the
  changed STO-080.03, the replacement STO-082.05 of STO-083.02, and the install script of release
  `0.13.0+oscal.1.2.3` for a binding that still needs a migration path.

[D2]: design.md#d2-the-install-script
[D3]: design.md#d3-the-checker-message-names-the-release-that-moves-a-record-of-format-1
[D4]: design.md#d4-the-generated-binding-readme
[D5]: design.md#d5-the-self-tests
[D6]: design.md#d6-coverage-counts
[D7]: design.md#d7-the-sync-is-by-hand-and-the-ledger-retires-sto-083-in-the-sync-commit
[D8]: design.md#d8-version-stays
