# Tasks

Groups 1 to 6 go in one commit. Some checks pass only after a later group: each task names the
checks that pass when the task is done.

## 1. Sync the specs, the identifiers and the classification

- [x] 1.1 Sync the delta specs into the main specs by hand ([D10]). In
      `openspec/specs/document-parsing/spec.md`, replace the blocks of PRS-028 and PRS-016 in place,
      put PRS-032 directly below PRS-004, and put PRS-033 directly below PRS-018. In
      `openspec/specs/reference-resolution/spec.md`, replace the block of REF-007, and leave
      REF-007.03 and REF-007.04 out. In `openspec/specs/constraint-validation/spec.md`, replace the
      block of CNS-010. In `openspec/specs/contract-store/spec.md`, replace the block of STO-107 and
      put STO-126 directly below it. In `openspec/specs/profile-resolution/spec.md`, change the link
      definition `[PRS-028]` to the anchor
      `#requirement-prs-028-a-date-pattern-accepts-a-leap-day-from-1904-to-1996-and-each-offset-up-to-14-hours`.
      In `openspec/spec-ids.yaml`, set `next` of `PRS` to 34 and of `STO` to 127, and append the
      `retired` entries `REF-007.03` (`replaced_by: PRS-033.01`) and `REF-007.04`
      (`replaced_by: PRS-033.02`), each with the reason of [D10]. Verify that `npm run spec-ids` and
      `npm run validate` pass, and that `grep -c '^### Requirement: '` prints `30`, `16`, `20` and
      `107`, and `grep -c '^#### Scenario: '` prints `132`, `70`, `44` and `375`, for
      document-parsing, reference-resolution, constraint-validation and contract-store, in this
      order.
- [x] 1.2 Verify that [specs/reference-resolution/spec.md](specs/reference-resolution/spec.md)
      holds neither REF-007.03 nor REF-007.04 ([D10]), that
      `openspec validate 313-departures-ledger-gaps --strict` passes, and that
      `grep -c 'REF-007.0[34]' openspec/specs/reference-resolution/spec.md` prints `0`.
- [x] 1.3 In `openspec/oscal-classification.yaml`, add `PRS-032: true` and `PRS-033: true` in
      identifier order, and remove `CNS-010` from `missing-source` ([D6]). Run
      `npm run requirements:write`. Verify that `npm run requirements:check` passes and that
      `openspec/requirements.json` holds `PRS-032` and `PRS-033` and no `REF-007.03`.

## 2. The ledger entries without constraint items

- [x] 2.1 Add the entries D-029 to D-033 of [D6] after D-027 in `openspec/oscal-departures.yaml`,
      with the text of [D6], and edit D-008 and D-012 as [D6] states. Run
      `npm run requirements:write`, then `npm run departures:write`. Verify that
      `npm run departures:self-test`, `npm run departures:check` and `npm run requirements:check`
      pass, that `openspec/requirements.json` gives `PRS-028` the `departures` `["D-012", "D-029"]`,
      `PRS-032` `["D-030"]`, `PRS-033` `["D-031"]`, `CNS-010` `["D-032"]` and `CNS-015`
      `["D-033"]`, and that `docs/oscal-departures.md` names D-029 to D-033.

## 3. The schema corrections of the store

- [x] 3.1 In `scripts/datatype-rules.ts`, add `OFFSET_BRANCH` and `correctDatePattern` in place of
      `correctLeapYears` ([D2]), `REQUIRED_FLAGS` and `correctRequiredFlags` ([D3]), move
      `decodeBase64`, `BASE64` and `ALPHABET` from `scripts/reference-resolver.ts` and add the rule
      `base64` and `correctBase64` ([D4]), and add `correctSchema` ([D1]). Change the header comment
      as [D1] states. Add the self-tests of [D8] item 1. Verify that
      `npm run datatype-rules:self-test` passes and prints no `FAIL` line.
- [x] 3.2 Call `correctSchema` at the six sites of [design.md, Context](design.md#context), item 2,
      as [D1] states. In `scripts/metaschema.ts`, call `correctDatePattern`. In
      `scripts/reference-resolver.ts`, import `decodeBase64` from `datatype-rules.ts`, and rename
      its self-test of a base64 object that does not decode so that it names PRS-033 ([D4]). In
      `scripts/check-corpus.ts`, add the rows PRS-032 and PRS-033 to `CONTRACT_RULES` ([D3],
      [D4]). Verify that `npm run typecheck` and `npm run lint` pass, that
      `grep -c 'correctSchema(' scripts/check-corpus.ts scripts/constraints-docs.ts scripts/yaml-reader.ts scripts/profile-resolver.ts scripts/corpus-constraint-cases.ts`
      prints `1`, `2`, `1`, `1` and `1`, and that `grep -rn 'correctLeapYears' scripts` prints
      nothing.

## 4. The prop-name lists and the manifest

- [x] 4.1 Add `ALLOWED_VALUE_ADDITIONS` and `allowedValuesAdditions` to `scripts/metaschema.ts`,
      extend `rows()` and the check of a corrected constraint without an item in
      `scripts/check-constraint-exclusions.ts`, and give `Generator.select()` of
      `scripts/constraints-lib.ts` the copy with the added values, all as [D5] states. Add the
      self-tests of [D8] item 2. Update "Corrected constraints" of `docs/constraint-manifest.md`
      as [D5] item 3 states. Verify that `npm run typecheck` and `npm run exclusions:self-test`
      pass.
- [x] 4.2 Add the entry D-028 of [D6] directly before D-029 in `openspec/oscal-departures.yaml`.
      Run `npm run constraints:write`, `npm run requirements:write` and `npm run departures:write`.
      Verify that `npm run exclusions:check`, `npm run departures:check` and
      `npm run departures:self-test` pass, and that `git diff manifest/1.2.3/constraints.json`
      changes only the `values` and `departure` of the two entries of [D5], which end with the
      added values and hold `"departure": "D-028"`, and the `pattern` of the four date entries.
- [x] 4.3 Add the self-tests of [D8] item 3 to `scripts/constraints.ts`. Verify that
      `npm run constraints:self-test`, `npm run reference:self-test`, `npm run constraints:check`
      and `npm run content:self-test` pass, and that the self-test output names `STO-107.03`,
      `STO-107.04` and `STO-126.01` to `STO-126.05`.

## 5. The corpus

- [x] 5.1 Run `npm run corpus:cases` ([D7] item 1). Verify that `npm run corpus:cases:self-test`
      passes, that no object of `corpus/1.2.3/documents/invalid/constraints/` lacks one of the six
      flags of [design.md, Context](design.md#context), item 5, and that the four cases of [D7]
      item 1 list no failure of `oscal-component-prop-name`, `oscal-component-prop-name-values` or
      `oscal-metadata-prop-name-values`.
- [x] 5.2 Edit `documents/resolution/profile-fragments.json` and `cases.json` as [D7] item 2 states.
      Verify that `grep -c '"QQ"\|"QR=="' corpus/1.2.3/documents/resolution/profile-fragments.json`
      prints `0`, and that `cases.json` holds no `resolve-import/base64-without-padding` and no
      `resolve-import/base64-pad-bits`.
- [x] 5.3 Add the documents, register entries and cases of [D7] items 3 to 6. Run
      `npm run corpus:write`. Verify that `npm run corpus:check` passes. If it reports another
      `expected-departures` value or another location for a case, stop and compare it with [D7]:
      do not copy the value of the message into the case.
- [x] 5.4 Verify that `npm run corpus:self-test`, `npm run yaml-reader:self-test`,
      `npm run reference-resolver:self-test`, `npm run profile-resolver:self-test`,
      `npm run coverage:faults:self-test`, `npm run evaluator:corpus:check`,
      `npm run shipped:check` and `npm run binding-links:check` pass. Then run `git add corpus`,
      `npm run corpus:write` and `git diff --exit-code -- corpus`, and verify that the last command
      exits with code 0.

## 6. Coverage

- [x] 6.1 Run `npm run coverage:write`. Verify that `npm run coverage:check` passes, that
      `openspec/coverage.json` lists a check for each of PRS-028.09 to PRS-028.13, PRS-032.01 to
      PRS-032.07, PRS-033.01 to PRS-033.03, STO-107.03, STO-107.04 and STO-126.01 to STO-126.05,
      and that it names no `REF-007.03` and no `REF-007.04`.

## 7. Upstream drafts and version

- [x] 7.1 Write `openspec/changes/313-departures-ledger-gaps/upstream-reports.md` ([D11]), with one
      section for each of D-029, D-031, D-032 and D-033. Each section has a title, the NIST sources
      and lines of its entry, one value that shows the difference, and the expected and the actual
      result. Post nothing, and run no `gh` command that writes to another repository. Verify that
      the file names `D-029`, `D-031`, `D-032` and `D-033`, and holds no link to a binding
      repository.
- [x] 7.2 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D12]), that `npm run version:check`,
      `npm run releases:check`, `npm run headers:check`, `npm run spec-ids` and
      `npm run requirements:check` pass, and that
      `openspec validate 313-departures-ledger-gaps --strict` passes.

## Workflow follow-up

- The maintainer closes usnistgov/OSCAL#2327 as not planned, with a comment that points to
  usnistgov/OSCAL#2328. The bot account posted #2327 first, and the agent tool blocked the close.
- The maintainer posts the drafts of `upstream-reports.md` under the maintainer's account. A later
  change sets the `upstream` of each entry to its report.
- In the pin-move issue of each binding after the next release, name D-028 to D-033, the six
  required flags, the base64 rule, the offset range and the new corpus cases.
- Close #313 with the pull request.

[D1]: design.md#d1-one-function-corrects-the-schema-at-each-site
[D2]: design.md#d2-the-date-patterns-get-a-second-branch-correction
[D3]: design.md#d3-the-required-flags
[D4]: design.md#d4-the-base64-rule
[D5]: design.md#d5-the-closed-prop-name-lists
[D6]: design.md#d6-the-ledger-entries
[D7]: design.md#d7-the-corpus
[D8]: design.md#d8-the-self-tests
[D10]: design.md#d10-ref-007-loses-two-scenarios
[D11]: design.md#d11-upstream-reports
[D12]: design.md#d12-version-stays-0140oscal123
