# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand ([D7] item 1). In
      `openspec/specs/profile-resolution/spec.md`, replace the block of `PRR-041` with the block
      of [specs/profile-resolution/spec.md](specs/profile-resolution/spec.md). In
      `openspec/specs/document-parsing/spec.md`, replace the block of `PRS-027` with the block of
      [specs/document-parsing/spec.md](specs/document-parsing/spec.md). In
      `openspec/specs/yaml-documents/spec.md`, replace the block of `YML-005` with the block of
      [specs/yaml-documents/spec.md](specs/yaml-documents/spec.md). Do not change
      `openspec/spec-ids.yaml`. Run `npm run requirements:write`. Verify that `npm run spec-ids`,
      `npm run requirements:check` and `npm run validate` pass, and that
      `grep -c 'for another reason than' openspec/specs/profile-resolution/spec.md` prints `0`.

## 2. Check 23 for a `yaml-parse` case

- [x] 2.1 In `scripts/check-corpus.ts`, change `expectedVersionPropertyProblem` and the check 23
      code of the main loop as [D4] items 1 to 8 state, and change the file comment of check 23.
      Add and rename the self-tests of [D4]. Verify that `npm run corpus:self-test`,
      `npm run typecheck` and `npm run lint` pass, and that the self-test output holds
      `YML-005.06: a YAML document of another major version` and the three other tests of [D4],
      each with `PASS`.
- [x] 2.2 In `corpus/1.2.3/README.md`, "Case fields", item 19, state that
      `expected-version-property` applies to a `parse` or a `yaml-parse` case with
      `expected-category`, and that for a YAML input the declared version is the one of the JSON
      text of YML-005. In item 8 of the operation list (`yaml-parse`), add that the runner tests
      `expected-version-property` as for `parse`. Verify that `npm run shipped:check`,
      `npm run binding-links:check` and `npm run corpus:check` pass.

## 3. Corpus cases

- [ ] 3.1 Add `documents/invalid/yaml-oscal-version-major-2.yaml`, its register entry with
      `fault`, and the case `yaml-parse/oscal-version-major-2`, as [D5] states, in
      `corpus/1.2.3/`. Run `npm run corpus:write`. Verify that `npm run corpus:check` passes.
- [x] 3.2 Add the documents, register entries and cases `resolve-profile/version-none`,
      `resolve-profile/version-leading-zero` and `resolve-profile/version-numeric` of [D5]. Run
      `npm run corpus:write`. Verify that `npm run corpus:check` passes, and that the
      `oscal-version` of the three expected files is `1.2.3`, `1.1.0` and `1.1.10`, read with
      `node -e` from `metadata` of each file.
- [x] 3.3 Add the documents, register entries and cases `resolve-profile/major-rc`,
      `resolve-profile/major-yaml-syntax` and `resolve-profile/major-yaml` of [D5], the second with
      no `yaml` field and with the `fault` entry of `rp-v200-syntax.yaml`, the third with
      `"yaml": true` and a `fault` entry for `rp-v200.yaml`. Run `npm run corpus:write`. Verify that
      `npm run corpus:check` passes.
- [x] 3.4 Add the documents, register entries and case `resolve-profile/marker-title` of [D5]. Run
      `npm run corpus:write`. Verify that `npm run corpus:check` passes, and that
      `corpus/1.2.3/expected/resolve-profile-marker-title.json` holds `params` with the `id` `p1`.
      If the check reports a constraint failure for the `title` marker, apply [Risks /
      Trade-offs](design.md#risks--trade-offs) item 2.
- [x] 3.5 Run `git add corpus`, then `npm run corpus:write`, then `git diff --exit-code -- corpus`,
      and verify that the last command exits with code 0. Verify that
      `git status --short -- corpus/1.2.3/documents` names `documents/invalid/README.md` and
      `documents/resolution/README.md`, and that `npm run shipped:check` passes.

## 4. Coverage

- [ ] 4.1 Run `npm run coverage:write` ([D7] item 2). Verify that `npm run coverage:check`
      passes, and that `openspec/coverage.json` lists a `corpus` entry for `PRR-027.05`,
      `PRR-027.06`, `PRR-027.07`, `PRR-041.06`, `PRR-041.07`, `PRR-053.01` and `YML-005.06`, and
      `resolve-profile/major-rc` for `PRR-041.02`. Verify that `PRR-041.01` and `PRR-041.03` keep
      their self-test and have no `corpus` entry ([D6]).
- [ ] 4.2 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D7] item 3), and that
      `npm run version:check`, `npm run releases:check` and `npm run headers:check` pass.

## Workflow follow-up

- Edit the body of the GitHub release `v0.13.0+oscal.1.2.3` as [D8] states, in one edit with the
  release-notes parts of #295 and #297. Correct item 3 of "Requirements": PRR-027 skips a value
  only for its own result. Add that PRR-041 still reports the resolution error when the major
  number differs, for the profile and for an imported document. Then close #298.
- In the pin-move issue of each binding after the next release, name `expected-version-property`
  on a `yaml-parse` case, the new wording of PRR-041 and of condition 1 of PRS-027, and the new
  cases of [D5].
- Close #261, #296 and #306 with the pull request.

[D4]: design.md#d4-check-23-accepts-a-yaml-parse-case
[D5]: design.md#d5-the-new-corpus-documents-and-cases
[D6]: design.md#d6-no-corpus-case-for-prr-04101-and-prr-04103
[D7]: design.md#d7-the-sync-the-ledger-the-coverage-and-the-version
[D8]: design.md#d8-the-release-notes-of-v0130oscal123
