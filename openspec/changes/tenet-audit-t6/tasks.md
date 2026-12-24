# Tasks

Group 1 goes in one commit ([D12]). The commit holds the sync, the ledger, the index, the
classification, the corpus citations and notes, the scripts, the scenario checks, the coverage and
the documents. `npm run spec-ids`, `npm run corpus:check` and `npm run coverage:check` pass only
after the tasks of group 1 that they name.

## 1. Sync the specs and the files that cite them

- [x] 1.1 Sync [specs/schema-versioning/spec.md](specs/schema-versioning/spec.md) into
      `openspec/specs/schema-versioning/spec.md` by hand. Replace the blocks of VER-001, VER-002,
      VER-005 and VER-007 in place with the blocks of the delta, with the new headers of VER-002
      and VER-005 ([D2], [D3], [D4], [D5]). In `## Purpose`, replace "records the exact vendored
      release" with "records its one active OSCAL release" ([D11]). Verify that
      `grep -c '^### Requirement: ' openspec/specs/schema-versioning/spec.md` prints `5`, that
      `grep -c '^#### Scenario: ' openspec/specs/schema-versioning/spec.md` prints `11`, that
      `grep -c -E 'backward-compatible|An explicit identifier selects|vendored release and earlier|same expected result|distributed as a tagged archive' openspec/specs/schema-versioning/spec.md`
      prints `0`, and that
      `grep -c 'records its one active OSCAL release' openspec/specs/schema-versioning/spec.md`
      prints `1`.
- [x] 1.2 Sync [specs/binding-surface/spec.md](specs/binding-surface/spec.md) into
      `openspec/specs/binding-surface/spec.md` by hand. Remove the blocks of SRF-004 and SRF-021
      with their scenarios. Replace the blocks of SRF-015 and SRF-016 in place with the blocks of
      the delta, with the new header of SRF-015 ([D6], [D7]). In `## Purpose`, after the sentence
      "A contract requirement is a requirement in the main specs of the contract store.", add the
      sentence of [D7] item 1. Verify that
      `grep -c '^### Requirement: ' openspec/specs/binding-surface/spec.md` prints `14`, that
      `grep -c '^#### Scenario: ' openspec/specs/binding-surface/spec.md` prints `55`, that
      `grep -c -E 'SRF-004|SRF-021' openspec/specs/binding-surface/spec.md` prints `0`, and that
      `grep -c 'The requirement index is the file' openspec/specs/binding-surface/spec.md` prints
      `1`.
- [x] 1.3 Sync [specs/backmatter-builders/spec.md](specs/backmatter-builders/spec.md) into
      `openspec/specs/backmatter-builders/spec.md` by hand. Remove the block of BMB-005 with its
      scenarios. Replace the blocks of BMB-001, BMB-002 and BMB-003 in place with the blocks of the
      delta ([D8]). Verify that
      `grep -c '^### Requirement: ' openspec/specs/backmatter-builders/spec.md` prints `4`, that
      `grep -c '^#### Scenario: ' openspec/specs/backmatter-builders/spec.md` prints `16`, that
      `grep -c -E 'BMB-005|string form|for inclusion in' openspec/specs/backmatter-builders/spec.md`
      prints `0`, and that `grep -c 'constraint manifest of \[CNS-018\]' openspec/specs/backmatter-builders/spec.md`
      prints `3`.
- [x] 1.4 Sync [specs/contract-store/spec.md](specs/contract-store/spec.md) into
      `openspec/specs/contract-store/spec.md` by hand. Replace the blocks of STO-003, STO-004 and
      STO-057 in place with the blocks of the delta. Insert the block of STO-125 after the block of
      STO-003 and before the block of STO-004 ([D1] item 2). Verify that
      `grep -c '^### Requirement: ' openspec/specs/contract-store/spec.md` prints `118`, that
      `grep -c '^#### Scenario: ' openspec/specs/contract-store/spec.md` prints `384`, that
      `grep -c -E 'SRF-004|VER-005|A binding MAY pin' openspec/specs/contract-store/spec.md` prints
      `0`, and that
      `grep -E '^### Requirement: (STO-003|STO-004|STO-125) ' openspec/specs/contract-store/spec.md | cut -c18-24`
      prints `STO-003`, `STO-125` and `STO-004` in that order.
- [x] 1.5 In `openspec/spec-ids.yaml`, append the eight `retired` entries of the table of [D9] at
      the end of `retired`, each with its reason and, where the table gives one, its
      `replaced_by`. Set `next` of `STO` to `126`, and change no other `next` number. Verify that
      `npm run spec-ids` passes.
- [x] 1.6 In `openspec/oscal-classification.yaml`, remove SRF-004, SRF-021 and BMB-005 from
      `classification`, and change no other value ([D10] item 1). Run
      `npm run requirements:write` and `npm run departures:write`. Verify that
      `npm run requirements:check` prints `182 requirements`, that
      `git diff -- openspec/requirements.json` removes only the entries of SRF-004, SRF-021 and
      BMB-005 and changes only the `title` of VER-002, VER-005 and SRF-015, that
      `npm run departures:check` passes, and that `git status --short docs` prints nothing.
- [x] 1.7 In `corpus/1.2.3/cases.json`, change BMB-005.01 to BMB-001.05 in
      `build-hash/wrong-length` and BMB-005.02 to BMB-003.04 in
      `build-resource/duplicate-rlink-href` ([D8] item 3). In the notes of
      `resolve-import/hash-algorithm-unsupported` and `resolve-import/hash-matches-and-unsupported`,
      remove the text ` (VER-007)` and change nothing else ([D4] item 2). Run
      `npm run corpus:write`. Verify that `npm run corpus:check` prints `598 cases`, that
      `git grep -n -E 'BMB-005|VER-007' -- corpus/1.2.3/cases.json` finds nothing, and that
      `git status --short corpus` lists only `corpus/1.2.3/cases.json`.
- [x] 1.8 Change the scripts of [D6] item 2, [D7] item 3 and [D8] item 3. In
      `scripts/requirements.ts`, the self-test names `SRF-021.01: …` and `SRF-021.02: …` start
      with `SRF-015.03:` and `SRF-015.04:`. In `scripts/traceability.ts`, `SRF-004.02` becomes
      `SRF-016.08`, `SRF-004.01` and `SRF-004.03` become `record-contract:`, and the comment
      `(SRF-004)` becomes `(SRF-016)`. In `scripts/check-corpus.ts`, the comment `(BMB-005)`
      becomes `(BMB-001, BMB-002 and BMB-003)`. In `scripts/reference-resolver.ts`, the comment
      `(VER-007)` becomes `(STO-003)` ([D4] item 2). Run `npm run templates:write`. Verify that
      `npm run requirements:self-test`, `npm run traceability:self-test`,
      `npm run templates:check`, `npm run typecheck` and `npm run lint` pass, that
      `git grep -n -E 'SRF-004|SRF-021|BMB-005|VER-007' -- scripts templates/binding/bin` finds
      nothing, and that `git status --short templates` lists only
      `templates/binding/bin/check-binding.mjs`.
- [x] 1.9 In `openspec/scenario-checks.yaml`, add the `by-design` entries of STO-125.01 and
      STO-125.02 with the reason of [D1] item 1, after the entry of STO-002.03. Run
      `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `960 scenarios: 864 checked, 96 by-design, 0 gap`, and that `openspec/coverage.json` gives a
      `corpus` list for each of BMB-001.05 and BMB-003.04 and a `self-test` list for each of
      SRF-015.03, SRF-015.04 and SRF-016.08.
- [x] 1.10 Change the documents of [D7] item 4 and the link of [D2]. Use the `openspec` skill for
      the edit of `openspec/config.yaml`, and change only its citation `[SRF-004]` to `[SRF-016]`.
      In `CONTRIBUTING.md`, cite `[SRF-016]` in place of `[SRF-004]` and replace the link
      definition of SRF-004 with the one of [D7] item 4. In `templates/binding/AGENTS.md`, cite
      `[SRF-016]` in place of `[SRF-004]` and `[SRF-015]` in place of `[SRF-021]`. In `AGENTS.md`,
      change the anchor of the link definition of VER-005 to
      `#requirement-ver-005-a-binding-pins-the-spec-artifact-by-its-content-hash`. Verify that
      `npm run tenets:check`, `npm run templates:check` and `npm run binding-links:check` pass, and
      that `grep -c '^### Requirement: VER-005 A binding pins the spec artifact by its content hash$' openspec/specs/schema-versioning/spec.md`
      prints `1`.
- [x] 1.11 Verify that `openspec validate tenet-audit-t6 --strict`, `npm run validate`,
      `npm run spec-ids` and `npm run shipped:check` pass. `npm run validate` fails for a
      description of the main specs that is longer than 500 characters, so it also checks the
      blocks of tasks 1.1 to 1.4. Verify that
      `git grep -n -E 'SRF-004|SRF-021|BMB-005' -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'`
      finds nothing.

## 2. Version and archive dry run

- [x] 2.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D13]), and that `npm run version:check`
      and `npm run releases:check` pass.
- [x] 2.2 In one shell command, copy the repository without `node_modules` to a scratch directory,
      run the archive there and delete the directory:
      `S=$(mktemp -d) && rsync -a --exclude node_modules ./ "$S/repo/" && (cd "$S/repo" && openspec archive tenet-audit-t6 --yes); rm -rf "$S"`.
      Verify that the output holds the line "Specs already in sync; no files changed." Verify that
      the repository still has `openspec/changes/tenet-audit-t6/`, and that
      `ls openspec/changes/archive | grep -c tenet-audit-t6` prints `0`.

## Workflow follow-up

These steps need the archive, so they are not tracked tasks ([D3] item 1).

- After the archive, in the same pull request: remove the scenario VER-002.01 from
  `openspec/specs/schema-versioning/spec.md`. Add a `retired` entry to `openspec/spec-ids.yaml` for
  VER-002.01 without `replaced_by`, with the reason of [D9]. Remove the `by-design` entry of
  VER-002.01 from `openspec/scenario-checks.yaml`. Run `npm run coverage:write`. Verify that
  `npm run coverage:check` prints `959 scenarios: 864 checked, 95 by-design, 0 gap`, and that
  `npm run spec-ids` and `npm run validate` pass.
- The pull request closes #253.
- After the next release, each binding gets a pin-move issue. It lists the retired requirements
  SRF-004, SRF-021 and BMB-005 and their replacements from [D9], the moved scenarios, the retired
  scenario VER-002.01, the new titles of VER-002, VER-005 and SRF-015, and the new text of
  VER-001, VER-002, VER-005, VER-007, SRF-015, SRF-016, BMB-001, BMB-002 and BMB-003.

[D1]: design.md#d1-sto-125-holds-the-archive-and-tag-rule
[D2]: design.md#d2-ver-005-keeps-the-pin-rule
[D3]: design.md#d3-ver-002-keeps-one-active-release-and-ver-00201-leaves-after-the-archive
[D4]: design.md#d4-the-corpus-rule-of-ver-007-moves-to-sto-003
[D5]: design.md#d5-ver-001-keeps-the-namespace-rule-and-points-to-nist
[D6]: design.md#d6-srf-015-points-to-the-schema-and-holds-the-scenarios-of-srf-021
[D7]: design.md#d7-srf-004-folds-into-srf-016
[D8]: design.md#d8-each-builder-states-the-constraint-manifest-rule
[D9]: design.md#d9-ledger-entries
[D10]: design.md#d10-index-classification-scenario-checks-corpus-and-coverage
[D11]: design.md#d11-the-purpose-of-schema-versioning
[D12]: design.md#d12-the-sync-is-by-hand
[D13]: design.md#d13-version-stays
