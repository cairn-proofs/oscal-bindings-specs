# Tasks

Groups 1 to 5 go in one commit, which task 5.3 makes. Each task names the checks that pass when the
task is done. `VERSION` stays `0.15.0+oscal.1.2.3`: it is one minor step above the latest release
`v0.14.0+oscal.1.2.3`, and Semantic Versioning 2.0.0 lets a `0.y.z` minor step hold a break
([STO-001]).

## 1. Sync the specs, the ledger and the index

- [x] 1.1 Sync the delta specs into the main specs by hand, as [D6] states. In
      `openspec/specs/binding-surface/spec.md`, put the block of SRF-025 of
      [specs/binding-surface/spec.md](specs/binding-surface/spec.md) directly above the block of
      SRF-018, and replace the block of SRF-018 in place. In
      `openspec/specs/contract-store/spec.md`, put the blocks of STO-129 and STO-130 of
      [specs/contract-store/spec.md](specs/contract-store/spec.md) directly below the block of
      STO-003, put the block of STO-131 directly below the block of STO-064, and replace the block
      of STO-108 in place. Verify that `grep -c '^### Requirement: '` prints `15` and `112`, and
      that `grep -c '^#### Scenario: '` prints `63` and `402`, for binding-surface and
      contract-store in this order. Verify that this command prints `[]`:
      `python3 -c "import re;r=lambda p:{m.group(1):m.group(0).rstrip() for m in re.finditer(r'^### Requirement: ((?:STO|SRF)-\d+) .*?(?=\n### Requirement: |\n## |\Z)',open(p).read(),re.S|re.M)};m={**r('openspec/specs/contract-store/spec.md'),**r('openspec/specs/binding-surface/spec.md')};d={**r('openspec/changes/docs-carry-shadow-reqs/specs/contract-store/spec.md'),**r('openspec/changes/docs-carry-shadow-reqs/specs/binding-surface/spec.md')};print([k for k in ['SRF-025','SRF-018','STO-129','STO-130','STO-131','STO-108'] if d[k]!=m[k]])"`.
      Verify that this command prints `SRF-018 STO-129 STO-130 STO-125 STO-131 STO-078`, the
      requirement that follows SRF-025, STO-003, STO-129, STO-130, STO-064 and STO-131 in this order:
      `python3 -c "import re;ids=lambda p:re.findall(r'^### Requirement: ([A-Z]+-\d+) ',open(p).read(),re.M);b=ids('openspec/specs/binding-surface/spec.md');c=ids('openspec/specs/contract-store/spec.md');n=lambda l,k:l[l.index(k)+1];print(n(b,'SRF-025'),n(c,'STO-003'),n(c,'STO-129'),n(c,'STO-130'),n(c,'STO-064'),n(c,'STO-131'))"`.
- [x] 1.2 Run `spec-ids sync`. Verify that it prints `SRF: next 25 -> 26` and
      `STO: next 129 -> 132`, that `npm run spec-ids` passes, and that
      `grep -A2 -E '^  (SRF|STO):' openspec/spec-ids.yaml | grep -c -E 'next: (26|132)$'` prints
      `2`.
- [x] 1.3 Run `npm run requirements:write`. Add the line `  SRF-025: false` directly below the line
      `  SRF-024: false` of `openspec/oscal-classification.yaml`: the report is evidence of the
      contract's own process, not OSCAL behavior. Run `npm run departures:write`. Verify that
      `npm run requirements:check`, `npm run requirements:self-test` and `npm run departures:check`
      pass, and that
      `python3 -c "import json;r=json.load(open('openspec/requirements.json'))['requirements'];print(len(r),len({x['capability'] for x in r}))"`
      prints `180 14`.

## 2. The sticker rules

- [x] 2.1 In `scripts/traceability.ts`, add and export `encodePath()` and `stickerFailures()` with
      the rules of [D4] and the failure texts of items 3 and 4 of
      [Error handling](design.md#error-handling). Use `proseLines()` and `withoutCode()` of
      `scripts/spec-markdown.ts`, and remove each `\r` before a line break first. Add the
      self-tests of item 1 of [Testing](design.md#testing) with the `check()` helper, with names
      that start with `STO-131.02 ` to `STO-131.12 `, and three tests whose names start with
      `STO-131: ` (a sticker with a link title passes, a README with CRLF line endings passes, a
      sticker in inline code is not checked). Verify that `npm run typecheck` and `npm run lint`
      pass, and that `npm run traceability:self-test` passes and prints a `PASS` line for each of
      the fourteen new tests.

## 3. The binding checker

- [x] 3.1 In `scripts/binding-check.ts`, add `checkSticker(record, recordPath, cwd)` as [D5] and
      items 1, 2 and 5 of [Error handling](design.md#error-handling) state. In `main()`, call it
      directly after `checkReport()`, under the same condition, with the record path of
      `--record` or `RECORD`. Add to the header comment of the file one sentence that states the
      README check (STO-131, SRF-018). Run `npm run templates:write`. Verify that
      `npm run typecheck`, `npm run lint` and `npm run templates:check` pass, and that
      `grep -q 'cannot read README.md' templates/binding/bin/check-binding.mjs` exits with code 0.
- [x] 3.2 In the self-test of `scripts/templates.ts`, add the bundle tests of item 2 of
      [Testing](design.md#testing), with names that start with `STO-131.01 `, `SRF-018.03 ` to
      `SRF-018.05 ` and `SRF-025.01 ` to `SRF-025.05 `. A test writes `README.md` in the
      `mutate` function of `fixture()`. [SRF-018.04] uses the link of [STO-131.03] and checks that
      the exit code is 1 and that stderr holds `[sticker] README.md:`. Verify that
      `npm run templates:self-test` passes and prints a `PASS` line for each of the nine new
      tests, and that each test of STO-062, STO-063, STO-064 and STO-108 in it still prints `PASS`.

## 4. The documents and the authoring rule

- [x] 4.1 Edit `docs/sticker.md` in these four places. Keep the sticker line in the code block
      unchanged.
      1. Directly after the sentence "[SRF-018] defines when a binding can show the sticker.", on
         the same line, add:

         ```text
         [SRF-025] states where the binding keeps the report.
         ```

      2. In step 2, replace the sentence that starts "For another path, encode that path in place
         of" with this text ([D4]):

         ```text
         For another path, encode each segment of the path as for the report path, then
         percent-encode the result with `encodeURIComponent`, and write it in place of
         `openspec%2Ftraceability.json`.
         ```

      3. In step 3, replace the words from "or when `corpus` names a case" to "does not hold."
         with this text:

         ```text
         when `corpus` names a case that the pinned corpus does not hold, or when a sticker in
         `README.md` does not read the record or does not link to the report path.
         ```

      4. Directly below the line that starts with `[SRF-018]: `, add this link definition:

         ```text
         [SRF-025]: ../openspec/specs/binding-surface/spec.md
         ```

      Verify that `npm run shipped:check` and `npm run spec-ids` pass, that
      `grep -c 'SRF-025' docs/sticker.md` prints `2`, and that
      `grep -c 'encode that path in place of' docs/sticker.md` prints `0`.
- [x] 4.2 Edit `templates/binding/AGENTS.md` in these two places, and keep each line at 120
      columns or fewer, as the file does.
      1. At the end of item 4 of "The contract rules that this binding follows", add:

         ```text
         The conformance report, `docs/conformance.md` or the path in the member `report`,
         restates the record. This binding keeps it at that path [SRF-025].
         ```

      2. In "Checks before each commit", directly after the sentence that ends "which restates the
         record.", add:

         ```text
         It also checks each sticker of `docs/sticker.md` in `README.md`: the badge reads the
         record and links to the report [SRF-018].
         ```

      Verify that `npm run templates:self-test` passes, with a `PASS` line for "the committed
      agent guide cites only live or retired contract store identifiers", that
      `npm run binding-links:check` passes, and that
      `grep -c 'SRF-025' templates/binding/AGENTS.md` prints `1`.
- [x] 4.3 In `generateReadme()` of `scripts/templates.ts`, add this item 5 to the numbered list of
      the section "Run the checker":

      ```text
      5. When `README.md` of the binding shows the sticker of `docs/sticker.md`, the checker fails
         when the badge does not read the record, or does not link to the report path (SRF-018).
         It reports no failure for a binding with no `README.md` or no sticker.
      ```

      Run `npm run templates:write`. Verify that `npm run templates:check` and
      `npm run templates:self-test` pass, and that
      `grep -c 'report path (SRF-018)' templates/binding/README.md` prints
      `1`.
- [x] 4.4 In the section "Change a requirement" of `CONTRIBUTING.md`, add this paragraph directly
      after the paragraph that ends "([STO-067]).", wrapped at 120 columns as the file is ([D7]):

      ```text
      A duty of a binding goes in a requirement, with a scenario, of a capability that a binding
      implements, also when a file of `docs/` or `templates/binding/` states it ([STO-129]). A duty
      is a statement that changes a result of a binding, or its traceability record, conformance
      report, evaluator copy or README sticker. A step that tells a person how to run a tool is not
      a duty. A requirement of a capability that the contract store implements states no binding
      duty ([STO-130]). A reviewer applies these rules to each change, because no script can tell a
      duty from an explanation.
      ```

      Add these two link definitions at the end of the file:

      ```text
      [STO-129]: openspec/specs/contract-store/spec.md#requirement-sto-129-a-binding-duty-that-a-shipped-doc-states-has-a-requirement-of-a-binding-capability
      [STO-130]: openspec/specs/contract-store/spec.md#requirement-sto-130-a-requirement-that-the-contract-store-implements-states-no-binding-duty
      ```

      Verify that `npm run spec-ids` passes and that `grep -c 'STO-129' CONTRIBUTING.md` prints
      `2`.
- [x] 4.5 Load the skill `openspec` before this edit, because it governs each edit of
      `openspec/config.yaml`. Add this item at the end of `rules.specs` of
      `openspec/config.yaml`, in the `>-` form of the other items ([D7]):

      ```text
      A duty of a binding is a statement that changes a result of a binding, or its traceability
      record, conformance report, evaluator copy or README sticker. It goes in a requirement, with a
      scenario, of a capability that a binding implements, also when a file of `docs/` or
      `templates/binding/` states it ([STO-129]). A requirement of a capability that the contract
      store implements states no binding duty ([STO-130]).
      ```

      Verify that
      `openspec instructions specs --change docs-carry-shadow-reqs --json | grep -c 'STO-129'`
      prints `1` or a higher number, and that `npm run tenets:check` and `npm run validate` pass.

## 5. Coverage, commit and checks

- [x] 5.1 Add `by-design` entries for STO-129.01, STO-129.02, STO-129.03, STO-130.01 and STO-130.02
      to `openspec/scenario-checks.yaml`, directly below the entry of STO-002.03, each with this
      reason:

      ```text
      A reviewer decides if a statement is a binding duty, and no store script can observe the decision.
      ```

      Run `npm run coverage:write`. Verify that `npm run coverage:check` and
      `npm run coverage:self-test` pass, and that this command prints `[]`:
      `python3 -c "import json;s={x['id']:x for x in json.load(open('openspec/coverage.json'))['scenarios']};ids=['SRF-018.03','SRF-018.04','SRF-018.05']+['SRF-025.0%d'%i for i in range(1,6)]+['STO-129.0%d'%i for i in range(1,4)]+['STO-130.01','STO-130.02']+['STO-131.%02d'%i for i in range(1,13)];print([i for i in ids if i not in s or not (s[i].get('self-test') or s[i].get('by-design'))])"`.
- [x] 5.2 Verify that `npm run version:check` and `npm run releases:check` pass, and that
      `cat VERSION` prints `0.15.0+oscal.1.2.3`.
- [x] 5.3 Commit the work of groups 1 to 5 on the branch
      `331-a-duty-that-only-a-doc-states-is-not-in-the-requirement-index`. Stage only the paths of
      the `git status` command of task 5.4 and `openspec/changes/docs-carry-shadow-reqs/`, and no
      file of `.claude/` or `.kiro/`. Then run
      `npm run archive:self-test`. Verify that it passes and prints a `PASS` line for STO-062.01,
      STO-062.02 and STO-062.03. If it fails, fix the cause, commit again and run it again.
- [x] 5.4 Verify that `openspec validate docs-carry-shadow-reqs --strict`, `npm run validate`,
      `npm run headers:check`, `npm run spec-ids`, `npm run shipped:check`,
      `npm run binding-links:check`, `npm run requirements:check` and `npm run templates:check`
      pass. Verify that
      `awk '/^### Requirement/{r=1} /^#### Scenario/{r=0} r' openspec/specs/contract-store/spec.md | grep -c -E 'binding (SHALL|MUST)'`
      prints `0` ([STO-130]), and that
      `git status --porcelain -- docs templates scripts CONTRIBUTING.md VERSION openspec/specs openspec/config.yaml openspec/spec-ids.yaml openspec/coverage.json openspec/requirements.json openspec/scenario-checks.yaml openspec/oscal-classification.yaml`
      prints nothing.

## Workflow follow-up

1. After the merge, tag the release `0.15.0+oscal.1.2.3` on `main` as
   [DEVELOPING.md, Release](../../../DEVELOPING.md#release) states. The release notes name
   SRF-025, condition 3 of SRF-018 and the README check of the binding checker.
2. After the release, each binding gets a pin-move issue. It names SRF-025, condition 3 of
   SRF-018, and the new failure of the binding checker for a README sticker that does not read the
   record or does not link to the report path.
3. Close #331 with the pull request.

[D4]: design.md#d4-the-checker-matches-one-markdown-line-with-regular-expressions
[D5]: design.md#d5-a-pure-function-holds-the-sticker-rules-and-the-checker-reads-the-file
[D6]: design.md#d6-the-sync-is-by-hand-and-puts-each-requirement-where-the-reading-order-needs-it
[D7]: design.md#d7-the-authoring-rule-goes-in-the-config-and-in-contributingmd
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-130]: specs/contract-store/spec.md#requirement-sto-130-a-requirement-that-the-contract-store-implements-states-no-binding-duty
[STO-131.03]: specs/contract-store/spec.md#scenario-sto-13103-sticker-that-links-to-the-contract-store
[SRF-018.04]: specs/binding-surface/spec.md#scenario-srf-01804-badge-links-to-the-contract-store
