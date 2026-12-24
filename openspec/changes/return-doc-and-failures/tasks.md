# Tasks

The tasks run in the contract store on the branch
`302-parse-a-document-that-fails-only-the-constraint-manifest-and-report-the-failures`. Group 2
lands the corpus checker with its self-tests and the corpus README. Group 3 lands the sync, the
records and the corpus cases in one commit ([D10]). Each commit message holds `#302`.

## 1. Planning commit

- [x] 1.1 Commit the planning artifacts of this change as the first commit. Verify that
      `git branch --show-current` prints
      `302-parse-a-document-that-fails-only-the-constraint-manifest-and-report-the-failures`,
      that `openspec list` shows only this change, and that
      `openspec validate return-doc-and-failures --strict` passes.

## 2. Corpus checker

- [ ] 2.1 In `scripts/check-corpus.ts`, add `REPORT_OPERATIONS` with the six operations of [D5],
      append them to `OPERATIONS`, and add `parse-report: ["bytes"]` and
      `yaml-parse-report: ["bytes"]` to `INPUT_FORMS` ([D6] item 1). Add the exported function
      `reportCaseProblem` of [D6] item 2. Make the changes of [D6] items 3 to 5. Verify that
      `npm run typecheck` and `npm run lint` pass.
- [ ] 2.2 In `main` of `scripts/check-corpus.ts`, add the `case` blocks of [D6] item 6. Skip the
      existence check of the input for a `parse-report-file` or `yaml-parse-report-file` case
      with `expected-category`. Update the header comment and the comment of `documentInput`
      ([D6] item 7). Verify that `npm run typecheck` and `npm run lint` pass, and that
      `npm run corpus:check` prints `corpus: ok (600 cases, 10 error categories)`.
- [ ] 2.3 Add self-tests to `selfTest` in `scripts/check-corpus.ts`:
      1. `inputFormAllowed` allows `bytes` for `parse-report` and `yaml-parse-report`, and no
         form for the four other report operations.
      2. `reportCaseProblem` gives a message for each fault of [D6] item 2, and `undefined` for a
         case of each operation as [D8] states it.
      3. `expectedConstraintsProblem` accepts an empty list and an object with `departure` for a
         report case.

      Verify that `npm run corpus:self-test` passes and that its output holds a `PASS` line for
      each new test. Verify that a test of item 2 fails when the rule of [D6] item 2.4 is
      removed, then restore the rule.
- [ ] 2.4 In `corpus/1.2.3/README.md`, make these edits:
      1. Append the six operations of [D5] to "Operation list" as items 21 to 26, with the
         expected results and the runner steps of [D5]. Link PRS-031 as
         `../../openspec/specs/document-parsing/spec.md#requirement-prs-031-a-report-form-of-a-parse-operation-returns-the-document-and-its-constraint-failures`
         and YML-012 as
         `../../openspec/specs/yaml-documents/spec.md#requirement-yml-012-each-yaml-parse-operation-has-a-report-form`.
         The links resolve after task 3.1.
      2. Add `parse-report` and `yaml-parse-report` to the table of "Input forms", with `Yes`
         for `bytes` and `No` for `path`.
      3. In the field `expected`, add the report case with `expected-constraints`. In the field
         `document-type`, add the typed report case.
      4. In the field `expected-constraints`, add the report operations to the operations that
         have the field and to the operations whose objects have `departure`. Add a report case
         with no `expected-category` to the cases that have the field, with a list that can be
         empty.
      5. In the paragraph on the `yaml-` operations, state that a binding that offers YAML and no
         typed YAML parser also skips `yaml-parse-report-typed`.
      6. In "How the corpus is checked", item 4, state that the departure check applies to the
         report cases too.

      Verify that each operation of `OPERATIONS` occurs in backticks in the README with
      `for o in parse-report parse-report-file parse-report-typed yaml-parse-report yaml-parse-report-file yaml-parse-report-typed; do grep -c "^[0-9]*\. \`$o\`:" corpus/1.2.3/README.md; done`,
      which prints `1` six times.
- [ ] 2.5 Commit group 2. Verify before the commit that `npm run typecheck`, `npm run lint`,
      `npm run corpus:self-test`, `npm run corpus:check`, `npm run coverage:faults:self-test`,
      `npm run coverage:faults` and `npm run headers:check` pass.

## 3. Sync, records and corpus cases

- [ ] 3.1 Sync the deltas by hand ([D10]). Append the block of PRS-031 from
      [specs/document-parsing/spec.md](specs/document-parsing/spec.md) at the end of
      `openspec/specs/document-parsing/spec.md`, after PRS-027. Append the block of YML-012 from
      [specs/yaml-documents/spec.md](specs/yaml-documents/spec.md) at the end of
      `openspec/specs/yaml-documents/spec.md`, after YML-010. Change no other block. Verify that
      `grep -c '^### Requirement: ' openspec/specs/document-parsing/spec.md` prints `28`, that
      `grep -c '^#### Scenario: ' openspec/specs/document-parsing/spec.md` prints `117`, that
      `grep -c '^### Requirement: ' openspec/specs/yaml-documents/spec.md` prints `11`, and that
      `grep -c '^#### Scenario: ' openspec/specs/yaml-documents/spec.md` prints `45`.
- [ ] 3.2 Make the record edits of [D9] items 1 to 4: the `next` numbers in
      `openspec/spec-ids.yaml`, `YML-012` in `openspec/conditional-requirements.yaml`, the two
      values in `openspec/oscal-classification.yaml`, and the two `by-design` reasons in
      `openspec/scenario-checks.yaml`, in identifier order. Run `npm run requirements:write` and
      `npm run departures:write`. Verify that `npm run spec-ids` and `npm run validate` pass, that
      `npm run requirements:check` prints `177 requirements`, that
      `grep -c '"conditional": true' openspec/requirements.json` prints `22`, and that
      `npm run departures:check` passes.
- [ ] 3.3 Add the two documents of [D7] to `corpus/1.2.3/documents/invalid/`, with the content
      that [D7] gives, and their entries in `corpus/1.2.3/document-register.yaml`. Add the 17
      cases of [D8] at the end of `corpus/1.2.3/cases.json`. Run `npm run corpus:write`. Verify
      that `corpus/1.2.3/expected/catalog-controls-without-statement.json` exists, that
      `npm run corpus:check` prints `corpus: ok (617 cases, 10 error categories)`, and that
      `git status --short corpus` shows changes only to `cases.json`, `document-register.yaml`,
      the two documents, the expected file and generated `README.md` files under
      `corpus/1.2.3/documents/`.
- [ ] 3.4 Run `npm run coverage:write`. Verify that `npm run coverage:check` prints
      `coverage: ok (965 scenarios: 868 checked, 97 by-design, 0 gap)` ([D9] item 5), and that
      `npm run coverage:faults` passes.
- [ ] 3.5 Commit group 3. Verify before the commit that `npm run spec-ids`, `npm run validate`,
      `npm run requirements:check`, `npm run departures:check`, `npm run corpus:check`,
      `npm run coverage:check`, `npm run shipped:check`, `npm run headers:check`,
      `npm run evaluator:corpus:check` and `npm run version:check` pass. Verify that
      `npm run evaluator:corpus:check` still names 274 inputs ([D6]) and that `VERSION` is
      `0.14.0+oscal.1.2.3` ([D11]).

## Workflow follow-up

- After the merge, tag the next release on `main`, with the user's approval. The release notes
  list PRS-031, YML-012 and the six corpus operations.
- After the release, each binding gets a pin-move issue. Also open one issue in the tracker of
  each binding for PRS-031 and, for a binding that offers YAML, YML-012, with the user's
  approval. The issue for the Go binding also names its own requirement OPS-001.04, which states
  that a failed parse returns no document.
- The pull request closes #302.

[D5]: design.md#d5-six-corpus-operations
[D6]: design.md#d6-the-corpus-checker
[D7]: design.md#d7-corpus-documents
[D8]: design.md#d8-corpus-cases
[D9]: design.md#d9-records
[D10]: design.md#d10-sync-order-and-commits
[D11]: design.md#d11-version
