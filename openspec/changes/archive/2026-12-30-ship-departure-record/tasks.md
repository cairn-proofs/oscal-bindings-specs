# Tasks

Groups 1 to 6 go in one commit, which task 6.3 makes. Some checks pass only after a later group:
each task names the checks that pass when the task is done.

## 1. Sync the specs and the identifier ledger

- [x] 1.1 Sync the delta specs into the main specs by hand ([D9]). In
      `openspec/specs/contract-store/spec.md`, replace the blocks of STO-110 and STO-104 in place
      with the blocks of [specs/contract-store/spec.md](specs/contract-store/spec.md), with the
      heading `#### Scenario: STO-104.03 The spec artifact holds the report`. Put the block of
      STO-128 directly below the block of STO-104. In `openspec/specs/error-model/spec.md`, replace
      the block of ERR-017 in place. In `openspec/spec-ids.yaml`, set `next` of `STO` to 129.
      Verify that `grep -c '^### Requirement: '` prints `109` and `8`, and
      `grep -c '^#### Scenario: '` prints `385` and `20`, for contract-store and error-model in
      this order, that
      `grep -c '^#### Scenario: STO-104.03 The spec artifact holds the report$' openspec/specs/contract-store/spec.md`
      prints `1`, and that `npm run spec-ids` passes.
- [x] 1.2 In [specs/contract-store/spec.md](specs/contract-store/spec.md), change the heading of
      STO-104.03 to `#### Scenario: STO-104.03 The spec artifact holds the report` ([D9] item 3).
      Change nothing else in the delta. Verify that
      `openspec validate ship-departure-record --strict` passes, and that this command prints
      `[]`:
      `python3 -c "import re;r=lambda p:{m.group(1):m.group(0).rstrip() for m in re.finditer(r'^### Requirement: ((?:STO|ERR)-\d+) .*?(?=\n### Requirement: |\n## |\Z)',open(p).read(),re.S|re.M)};m={**r('openspec/specs/contract-store/spec.md'),**r('openspec/specs/error-model/spec.md')};d={**r('openspec/changes/ship-departure-record/specs/contract-store/spec.md'),**r('openspec/changes/ship-departure-record/specs/error-model/spec.md')};print([k for k in ['STO-104','STO-110','STO-128','ERR-017'] if d[k]!=m[k]])"`.

## 2. The JSON Schema of the report and its check

- [x] 2.1 Write `docs/oscal-departures.schema.json` as [D2] states, with two-space indentation and
      a final line feed. Verify that
      `node -e 'const s=require("./docs/oscal-departures.schema.json");process.exit(s.properties.format.const===1&&s.definitions.entry.required.includes("capabilities")?0:1)'`
      exits with code 0, and that `git add docs/oscal-departures.schema.json` runs.
- [x] 2.2 In `scripts/departures.ts`, add `REPORT_SCHEMA`, `checkReportSchema` (with the title
      check) and `incompatibleSchemaChange`, extend `readBaseTexts` with `reportSchema`, and call
      them in `runChecks` ([D3]). Add the self-tests STO-128.01, STO-128.02, STO-128.04,
      STO-128.05 and the two named `STO-128:` ([D6], last list). Change the comments of
      `REPORT_JSON` and `REPORT_MD` ([D4]). Verify that
      `npm run typecheck` and `npm run lint` pass, and that the output of
      `npm run departures:self-test` holds a `PASS` line for each of the five new self-tests and
      the two named `STO-128:`.

## 3. The report text

- [x] 3.1 Set `REPORT_DESCRIPTION` in `scripts/departures.ts` to the text of [D4]. Edit
      `scripts/oscal-departures.template.md` as [D5] states. Change the three self-tests of
      [Context](design.md#context) item 5 and the self-test STO-104.04 as [D5] states. Run
      `npm run departures:write`. Verify that `npm run departures:self-test` and
      `npm run departures:check` pass, that
      `grep -c -E '\]\(\.\./(openspec/oscal-departures|openspec/specs/contract-store|CONTRIBUTING)' docs/oscal-departures.md`
      prints `0`, that `grep -c 'STO-092' docs/oscal-departures.md` prints `0`, that
      `grep -c 'blob/main/CONTRIBUTING.md#find-oscal-facts' docs/oscal-departures.md` prints `1`,
      and that `grep -c 'a file of the contract store repository' docs/oscal-departures.json`
      prints `1`.
- [x] 3.2 Change item 4 of the list of checks in `DEVELOPING.md` as [D11] item 1 states. Verify
      that `grep -c 'docs/oscal-departures.schema.json' DEVELOPING.md` prints `1`.

## 4. The archive contents

- [x] 4.1 In `scripts/build-archive.ts`, remove `":(exclude)docs/oscal-departures.json"` and
      `":(exclude)docs/oscal-departures.md"` from `CONTENTS` ([D1]). Add `unresolvedLinks`, change
      the self-test STO-104.03, and add the self-tests STO-104.05, STO-104.06 and STO-128.03, all as [D6]
      states. Verify that `npm run typecheck` and `npm run lint` pass, that
      `grep -c ':(exclude)' scripts/build-archive.ts` prints `0`, and that
      `npm run shipped:self-test` and `npm run shipped:check` pass. `archive:self-test` passes
      only after task 6.3.

## 5. The shipped places that explain a departure identifier

- [x] 5.1 Edit `manifest/constraints.schema.json`, `manifest/1.2.3/README.md` and
      `docs/constraint-manifest.md` as [D7] items 1 to 3 state, and the reason of
      `oscal-profile-req-merge-combine` in `manifest/1.2.3/constraint-exclusions.json` as [D8]
      states. Verify that `npm run constraints:check`, `npm run exclusions:check` and
      `npm run shipped:check` pass, that
      `grep -c 'which this archive does not hold' manifest/1.2.3/README.md` prints `0`, and that
      `grep -c 'openspec/oscal-departures.yaml' manifest/constraints.schema.json manifest/1.2.3/constraint-exclusions.json`
      prints `0` for each file.
- [x] 5.2 Edit the two places of `corpus/1.2.3/README.md` as [D7] item 4 states. Verify that
      `grep -c 'an entry of the departure ledger' corpus/1.2.3/README.md` prints `0`, that
      `grep -c 'docs/oscal-departures.json' corpus/1.2.3/README.md` prints `2` or a higher number,
      and that
      `npm run shipped:check` passes.
- [x] 5.3 Add item 4 to "How this binding reads the contract store" of
      `templates/binding/AGENTS.md` as [D7] item 6 states. Leave `templates/binding/README.md`
      unchanged ([D7] item 7). Verify that `npm run templates:check` and
      `npm run binding-links:check` pass, and that
      `grep -c 'docs/oscal-departures.json' templates/binding/AGENTS.md` prints `1`.
- [x] 5.4 Edit `.agents/summary/architecture.md` and `.agents/summary/data_models.md` as [D11]
      items 2 and 3 state. Verify that
      `grep -c 'without the generated' .agents/summary/architecture.md` prints `0` and that
      `grep -c 'Not in the archive' .agents/summary/data_models.md` prints `0`.

## 6. Version, coverage and the archive

- [x] 6.1 Set `VERSION` to `0.15.0+oscal.1.2.3` ([D10]). Verify that `npm run version:check` and
      `npm run releases:check` pass.
- [x] 6.2 Run `npm run coverage:write`. Verify that `npm run coverage:check` passes, that
      `openspec/coverage.json` lists a check for each of STO-104.03, STO-104.05, STO-104.06,
      STO-128.01, STO-128.02, STO-128.03, STO-128.04 and STO-128.05, and that `npm run requirements:check` passes and
      `git diff --exit-code -- openspec/requirements.json` exits with code 0.
- [x] 6.3 Commit the work of groups 1 to 6 on the branch
      `348-ship-one-record-of-all-departures-in-the-release-archive`. Then run
      `npm run archive:self-test`. Verify that it passes and prints a `PASS` line for STO-104.03,
      STO-104.05, STO-104.06 and STO-128.03. If it fails, fix the cause, commit again and run it again.
- [x] 6.4 Verify that `openspec validate ship-departure-record --strict`, `npm run validate`,
      `npm run headers:check`, `npm run spec-ids` and `npm run departures:check` pass, and that
      `git status --porcelain -- docs manifest corpus templates scripts VERSION openspec/specs openspec/spec-ids.yaml openspec/coverage.json openspec/requirements.json`
      prints nothing.

## Workflow follow-up

- After the merge, tag the release `0.15.0+oscal.1.2.3` on `main` as
  [DEVELOPING.md, Release](../../../DEVELOPING.md#release) states.
- After the release, each binding gets a pin-move issue. Name the new files
  `docs/oscal-departures.json`, `docs/oscal-departures.md` and
  `docs/oscal-departures.schema.json`, and state that a binding can read the entry of each
  departure from the pinned archive.
- Close #348 with the pull request.

[D1]: design.md#d1-the-archive-holds-the-two-report-files-and-the-report-schema
[D2]: design.md#d2-the-report-schema-is-a-hand-written-file-that-follows-the-ledger-schema
[D3]: design.md#d3-the-departures-check-validates-the-report-against-its-schema
[D4]: design.md#d4-the-json-description-names-the-ledger-as-a-file-of-the-contract-store-repository
[D5]: design.md#d5-the-markdown-template-has-no-link-that-the-archive-cannot-resolve
[D6]: design.md#d6-the-archive-self-test-checks-each-relative-link-of-the-markdown-report
[D7]: design.md#d7-the-shipped-places-that-explain-a-departure-identifier-name-the-json-report
[D8]: design.md#d8-the-cannot-fail-reason-names-the-report
[D9]: design.md#d9-the-sync-is-by-hand-and-sto-10403-gets-its-new-heading-at-the-sync
[D10]: design.md#d10-version-becomes-0150oscal123
[D11]: design.md#d11-store-documentation
