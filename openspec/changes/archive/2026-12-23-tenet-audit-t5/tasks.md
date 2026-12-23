# Tasks

Group 1 goes in one commit (CONTRIBUTING.md, "Change a requirement", and [D11]). The commit holds
the sync, the ledger, the index, the classification, the scenario checks, the corpus citations,
the test fixture and the coverage. `npm run spec-ids`, `npm run corpus:check` and
`npm run coverage:check` pass only after the tasks of group 1 that they name.

## 1. Sync the specs and the files that cite them

- [x] 1.1 Sync [specs/serialization/spec.md](specs/serialization/spec.md) into
      `openspec/specs/serialization/spec.md` by hand ([D11]). Remove the blocks of SER-002 and
      SER-003 with their scenarios. Replace the blocks of SER-001, SER-004 and SER-005 in place
      with the blocks of the delta, with the new header of SER-001. Replace the text of
      `## Purpose` with the text of [D10]. Verify that
      `grep -c '^### Requirement: ' openspec/specs/serialization/spec.md` prints `3`, that
      `grep -c '^#### Scenario: ' openspec/specs/serialization/spec.md` prints `10`, and that
      `grep -c -E 'SER-00[23]|null rule|compact' openspec/specs/serialization/spec.md` prints `0`.
- [x] 1.2 Sync [specs/document-facade/spec.md](specs/document-facade/spec.md) into
      `openspec/specs/document-facade/spec.md` by hand. Remove the block of FAC-002 with its
      scenarios. Replace the blocks of FAC-001 and FAC-003 in place with the blocks of the delta.
      Verify that `grep -c '^### Requirement: ' openspec/specs/document-facade/spec.md` prints `6`,
      that `grep -c 'FAC-002' openspec/specs/document-facade/spec.md` prints `0`, and that
      `grep -c -E '^#### Scenario: FAC-001\.0[134] ' openspec/specs/document-facade/spec.md`
      prints `3`.
- [x] 1.3 Sync [specs/yaml-documents/spec.md](specs/yaml-documents/spec.md) into
      `openspec/specs/yaml-documents/spec.md` by hand. Replace the block of YML-008 in place
      ([D7]). Verify that `grep -c -E 'SER-00[23]' openspec/specs/yaml-documents/spec.md` prints
      `0`.
- [x] 1.4 In `openspec/spec-ids.yaml`, append the seven `retired` entries of the table of [D8] at
      the end of `retired`, each with its reason and, where the table gives one, its
      `replaced_by`. Do not change a `next` number. Verify that `npm run spec-ids` passes.
- [x] 1.5 In `openspec/oscal-classification.yaml`, remove SER-002, SER-003 and FAC-002 from
      `classification`, remove SER-002 from `missing-source`, and change no other value ([D9]
      item 1). Run `npm run requirements:write` and `npm run departures:write`. Verify that
      `npm run requirements:check` prints `185 requirements`, that
      `git diff -- openspec/requirements.json` removes only the entries of SER-002, SER-003 and
      FAC-002 and changes only the `title` of SER-001, that `npm run departures:check` passes, and
      that `git status --short docs` prints nothing.
- [x] 1.6 In `corpus/1.2.3/cases.json`, change the citations of [D9] item 4: SER-002.01 to
      SER-001.03 in `round-trip/minimal-catalog`, and FAC-002.01 to FAC-001.03 and FAC-002.02 to
      FAC-001.04 in each of the eight `facade/` cases that cite them. Run `npm run corpus:write`.
      Verify that `npm run corpus:check` prints `598 cases`, that
      `git grep -n -E 'SER-002|FAC-002' -- corpus` finds nothing, and that
      `git status --short corpus` lists only `corpus/1.2.3/cases.json` and
      `corpus/1.2.3/documents/valid/README.md`.
- [x] 1.7 In `scripts/requirements.ts`, change the requirements of the fixture operation
      `OscalDoc` to `["FAC-001", "FAC-003", "FAC-004"]` ([D9] item 6). Verify that
      `npm run requirements:self-test` and `npm run typecheck` pass.
- [x] 1.8 In `openspec/scenario-checks.yaml`, remove the entries of SER-003.01 and SER-003.02.
      Replace the entry of SER-002.02 with the key SER-001.04, and in its reason write SER-001.03
      in place of SER-002.01 ([D9] item 3). Run `npm run coverage:write`. Verify that
      `npm run coverage:check` prints `960 scenarios: 866 checked, 94 by-design, 0 gap`, and that
      `openspec/coverage.json` gives a `corpus` list for each of SER-001.03, FAC-001.03 and
      FAC-001.04.
- [x] 1.9 Verify that `openspec validate tenet-audit-t5 --strict` and `npm run validate` pass.
      `npm run validate` fails for a description of the main specs that is longer than 500
      characters, so it also checks the blocks of tasks 1.1 to 1.3. Verify that
      `git grep -n -E 'SER-00[23]|FAC-002' -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'`
      finds nothing.

## 2. Version and archive dry run

- [x] 2.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D12]), and that `npm run version:check`
      and `npm run releases:check` pass.
- [x] 2.2 In one shell command, copy the repository without `node_modules` to a scratch directory,
      run the archive there and delete the directory:
      `S=$(mktemp -d) && rsync -a --exclude node_modules ./ "$S/repo/" && (cd "$S/repo" && openspec archive tenet-audit-t5 --yes); rm -rf "$S"`.
      Verify that the output holds the line "Specs already in sync; no files changed." Verify that
      the repository still has `openspec/changes/tenet-audit-t5/`, and that
      `ls openspec/changes/archive | grep -c tenet-audit-t5` prints `0`.

## Workflow follow-up

- The pull request closes #252.
- After the next release, each binding gets a pin-move issue. It lists the retired requirements
  SER-002, SER-003 and FAC-002 and their replacements from [D8], the moved scenarios, the new title
  of SER-001, and the new text of SER-001, SER-004, SER-005, FAC-001, FAC-003 and YML-008.

[D7]: design.md#d7-yml-008-cites-the-folded-rule
[D8]: design.md#d8-ledger-entries
[D9]: design.md#d9-index-classification-scenario-checks-corpus-and-coverage
[D10]: design.md#d10-the-purpose-of-serialization
[D11]: design.md#d11-the-sync-is-by-hand
[D12]: design.md#d12-version-stays
