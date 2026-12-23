# Tasks

## 1. Spec

- [x] 1.1 Sync the delta spec into the main spec by hand ([D6]). In
      `openspec/specs/contract-store/spec.md`, replace the blocks of `STO-096` and `STO-104` with
      the blocks of [specs/contract-store/spec.md](specs/contract-store/spec.md). Replace the block
      of `STO-105` with its block of the delta, which has the new title. Insert the block of
      `STO-121` just before the heading of `STO-105`. In `openspec/spec-ids.yaml`, set `next` of
      `STO` to `122`. Run `npm run requirements:write`. Verify that `npm run spec-ids`,
      `npm run requirements:check` and `npm run validate` pass, that
      `git diff --exit-code -- openspec/requirements.json` exits with code 0, and that
      `grep -n '^### Requirement: STO-121 \|^### Requirement: STO-105 ' openspec/specs/contract-store/spec.md`
      prints `STO-121` on a line above `STO-105`.

## 2. Generator

- [x] 2.1 Add `scripts/oscal-departures.template.md` with the text of [D1]. Verify that
      `grep -c '{{' scripts/oscal-departures.template.md` prints `12`, and that
      `npm run headers:check` passes.
- [x] 2.2 In `scripts/departures.ts`, add `TEMPLATE_FILE`, `requirementLinks`,
      `readDefinitions`, `REPORT_DESCRIPTION` and the template fill of [D2] to [D5]. Change
      `reportMarkdown`, `buildReport`, `Report` and `runChecks` as [D4] and [D5] state, and name
      `STO-121` in the file comment ([D8], item 2). Verify that `npm run typecheck` and
      `npm run lint` pass.
- [x] 2.3 Add the fixture and the self-tests of [D9], and change the two existing cases that [D9],
      item 6, names. Verify that `npm run departures:self-test` passes, that its output has no
      `FAIL` line, and that its output names `STO-121.01:` and `STO-104.04:`.
- [x] 2.4 Run `npm run departures:write`. Verify that `npm run departures:check` passes, and that
      `diff <(git show origin/main:docs/oscal-departures.md | sed -n '/^## Summary$/,$p') <(sed -n '/^## Summary$/,$p' docs/oscal-departures.md)`
      exits with code 0. Verify that `grep -c '^## About this report$' docs/oscal-departures.md`
      prints `1`, that `docs/oscal-departures.md` holds the line
      ``   1. `fills-silence`: NIST sets no rule, and the contract chooses one.`` and the line
      ``   3. `retired`: another cause ended the departure.``, and that
      `node -e 'console.log(Object.keys(require("./docs/oscal-departures.json")).join())'` prints
      `format,description,entries`.

## 3. Contributor documents

- [x] 3.1 Add the step "6. Dispute an entry" of [D7] after "5. Record" in `CONTRIBUTING.md`. Change
      the row of `departures:write` in "Generated files" of `DEVELOPING.md` as [D8], item 1,
      states. Verify that `grep -c '^### 6. Dispute an entry$' CONTRIBUTING.md` prints `1`, that
      `grep -c 'oscal-departures.template.md' DEVELOPING.md` prints `1`, and that
      `npm run binding-links:check` and `npm run tenets:check` pass.

## 4. Coverage

- [x] 4.1 Run `npm run coverage:write`. Verify that `npm run coverage:check` passes, and that
      `openspec/coverage.json` lists a self-test whose name starts with `STO-104.04:` for
      `STO-104.04` and one whose name starts with `STO-121.01:` for `STO-121.01`.

## 5. Version

- [x] 5.1 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D8], item 3), and that
      `npm run version:check`, `npm run releases:check` and `npm run shipped:check` pass.

## Workflow follow-up

- Close #304 with the pull request.

[D1]: design.md#d1-the-template-file-scriptsoscal-departurestemplatemd
[D2]: design.md#d2-the-placeholders-and-how-the-generator-fills-them
[D4]: design.md#d4-the-new-functions-and-how-runchecks-calls-them
[D5]: design.md#d5-the-description-member-of-the-json-report
[D6]: design.md#d6-the-spec-changes-and-the-sync
[D7]: design.md#d7-the-dispute-step-in-contributingmd
[D8]: design.md#d8-other-text-that-changes
[D9]: design.md#d9-tests
