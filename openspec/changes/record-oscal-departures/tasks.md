# Tasks

## 1. Ledger schema and loader

- [x] 1.1 Write `openspec/oscal-departures.schema.json` (draft-07) with each member and rule of
  the table of [design.md, decision 1](design.md#1-the-ledger-file-and-its-json-schema), the
  source forms of decision 4, the `upstream` pattern and the `if`/`then` rule of decision 5, and
  the constraint item of decision 6. Verify with a self-test in task 1.2 that each sample entry of
  the design passes and that each scenario input of STO-092, STO-093, STO-094.02 and STO-095
  fails or passes as the scenario states.
- [x] 1.2 Create `scripts/departures.ts` with the loader (YAML parse, schema check with the entry
  `id` in each message), the rules outside the schema (unique `id`, vendored `oscal-release`,
  source resolution of decision 4) and `constraintExclusions(release, root)` of decision 6. Add
  self-tests named after the scenarios of STO-092 to STO-095, STO-099 (with a case for an `id` shared by an `index` and an `index-has-key` constraint, named by `{id, kind}`), STO-008.02 and STO-008.03. Verify that `npx tsx scripts/departures.ts
  --self-test` passes and that `npm run typecheck` and `npm run lint` pass.
- [x] 1.3 Add the base-ref check of STO-096 with `resolves` and `show` of the
  `realGit` of `scripts/coverage.ts` (not `readBase`), and its self-tests STO-096.01 and STO-096.02 on a fake `Git`. Verify that
  the self-tests pass, and that a base ref that does not resolve gives the `[base]` failure.

## 2. Exclusion list format 2 and the generator

- [x] 2.1 Change `manifest/constraint-exclusions.schema.json` to format 2 with only `cannot-fail`,
  and `manifest/1.2.3/constraint-exclusions.json` to format 2 with the two items
  `oscal-profile-req-merge-combine` and `oscal-unique-resource-base64-filename`. Verify that the
  schema rejects a file with `excluded` or `corrected`.
- [x] 2.2 Write `openspec/oscal-departures.yaml` with D-001 to D-008 of
  [decision 7](design.md#7-the-ledger-entries-of-this-change). For D-008, search the issues and
  discussions of `usnistgov/OSCAL` and `usnistgov/metaschema`, and link the report or set `none`
  with `upstream-reason`. Verify that `npx tsx scripts/departures.ts` reports no ledger failure.
- [x] 2.3 In `scripts/constraints-lib.ts`, set `Generator.exclusions` from `constraintExclusions`.
  In `scripts/check-constraint-exclusions.ts`, check the merged value, add the duplicate rule of
  STO-098 to `checkItems`, move the issue-pattern self-tests to `departures.ts`, and add the
  self-tests STO-098.01 and STO-098.02. In `scripts/constraint-reference.ts`, read the ids of
  `excluded` and `corrected` from `constraintExclusions("1.2.3")`. Verify that
  `npm run exclusions:self-test`, `npm run exclusions:check` and `npm run reference:self-test`
  pass.
- [x] 2.4 Add the self-tests STO-009.03, STO-011.03, STO-097.01 and STO-097.02 to
  `scripts/constraints.ts`. Run `npm run constraints:write`. Verify that `git diff --exit-code
  manifest/1.2.3/constraints.json corpus/` shows no change, and that `npm run constraints:self-test`
  and `npm run constraints:check` pass.

## 3. Profile-resolution departures

- [x] 3.1 Add D-009 to D-011 to the ledger, as decision 7 states. Check the state and the subject
  of usnistgov/OSCAL#2259 and usnistgov/OSCAL#1663 before you link them, and search for an
  upstream report for D-011. Verify that `npx tsx scripts/departures.ts` reports no ledger failure.
- [x] 3.2 Apply the [profile-resolution delta](specs/profile-resolution/spec.md) to the
  `Source:` lines of PRR-012, PRR-013 and PRR-041 in `openspec/specs/profile-resolution/spec.md`,
  if the archive step does not apply it first. Verify that each line is one sentence that points
  to NIST, and that no other line of the three requirements changes.

## 4. Classification and ratchet

- [ ] 4.1 Add the classification checks of STO-100 to STO-103 to `scripts/departures.ts`, with
  `buildIndex` of `scripts/requirements.ts` and the Source line rule of
  [decision 9](design.md#9-the-classification-file). Add the self-tests of each scenario of
  STO-100 to STO-103 (except STO-100.03, task 6.1) on in-memory specs and a fake `Git`. Verify
  that the self-tests pass.
- [ ] 4.2 Write `openspec/oscal-classification.yaml`. Give each requirement of
  `openspec/requirements.json` `true` or `false` by the rule of STO-100, with `true` when in doubt.
  Put each `true` requirement without a Source line on `missing-source`, in identifier order.
  Verify that `npx tsx scripts/departures.ts` reports no classification failure, and list the
  `false` requirements in the pull request description for review.

## 5. Report

- [ ] 5.1 Add the report generator of [decision 11](design.md#11-the-report) and the `--write`
  mode to `scripts/departures.ts`, with the self-tests of STO-104 and STO-105. Run
  `npx tsx scripts/departures.ts --write`. Verify that `docs/oscal-departures.json` and
  `docs/oscal-departures.md` exist, hold D-001 to D-011 and no other entry, and that each link of
  the Markdown file resolves.
- [ ] 5.2 Add `departures:check`, `departures:write`, `departures:notes` and
  `departures:self-test` to `package.json`, and add `npm run departures:self-test && npm run
  departures:check` after `npm run requirements:check` in `check:serial`. Verify that
  `npm run departures:self-test`, `npm run departures:check` and `npm run check:parallel:self-test`
  pass.

## 6. Archive and release notes

- [ ] 6.1 Add the two exclude pathspecs of [decision 12](design.md#12-the-archive-leaves-out-the-report)
  to `CONTENTS` in `scripts/build-archive.ts`, and the self-tests STO-104.03 and STO-100.03.
  Verify that `npm run archive:self-test` passes, and that `bash -n scripts/verify-release.sh`
  passes.
- [ ] 6.2 Add the `--notes --out <file>` mode of [decision 13](design.md#13-the-release-notes-section)
  to `scripts/departures.ts`, with the self-tests STO-106.01 to STO-106.03 on a fake `Git`. Verify
  that the self-tests pass and that `npm run departures:notes -- --out /tmp/departures.md` writes a
  section against the base tag `v0.13.0+oscal.1.2.3` (below the new `VERSION`) that lists D-001 to D-011 as new.
- [ ] 6.2a Set `VERSION` to `0.13.1+oscal.1.2.3` (design decision 18). Verify that `npm run
  releases:check` passes.
- [ ] 6.3 Add the two steps of decision 13 to the `package` job and the download and append steps
  to the `promote` job of `.github/workflows/build.yml`. Verify that the `promote` job runs no
  `npm` command, and that `actionlint` passes when it is installed.

## 7. Documents

- [ ] 7.1 Change `CONTRIBUTING.md`, `openspec/config.yaml`, `AGENTS.md`, `DEVELOPING.md`,
  `docs/constraint-manifest.md` and `manifest/1.2.3/README.md` as
  [decision 15](design.md#15-the-authoring-rules) states. Verify that `npm run tenets:check`,
  `npm run shipped:check` and `npm run binding-links:check` pass, and that no changed file names
  `excluded` or `corrected` as lists of the exclusion list.

## 8. Follow-up issue

- [ ] 8.1 Open the issue of [decision 17](design.md#17-the-follow-up-issue) in
  `cairn-proofs/oscal-bindings-specs`. Verify that its body states the five properties of item 3
  of the fourth decision comment of #264, and link it in the pull request description.

## Workflow follow-up

- At the sync or archive, place the requirements as decision 16 states, set `next` of `STO` to 107
  in `openspec/spec-ids.yaml`, and run `npm run requirements:write` and `npm run coverage:write`.
- After the merge, check that the `package` job of `main` uploads `release-notes`. At the next
  release, check that the draft release has the section "Departures from OSCAL".
- Close issue #264 with the merge. Tell #254 that the PRR-012, PRR-013 and PRR-041 departures are
  in the ledger.
- No binding needs a pin-move issue for this change alone: no binding behavior changes.
