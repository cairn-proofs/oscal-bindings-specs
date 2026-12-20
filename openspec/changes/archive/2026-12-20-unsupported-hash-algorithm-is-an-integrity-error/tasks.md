# Tasks

## 1. Sync the specs and record the silence

- [x] 1.1 Sync the delta specs into the main specs. Replace [REF-008] and [ERR-015] in place, with
      their scenarios. Remove `REF-008` from `missing-source` in
      `openspec/oscal-classification.yaml`, and keep its value `true` ([D6]). Do not change
      `openspec/spec-ids.yaml`: the change adds no requirement. Run `npm run requirements:write`.
      Verify `npm run spec-ids`, `npm run requirements:check`, `npm run departures:check` and
      `npm run validate` pass.
- [x] 1.2 Add the entry D-015 of [D6] to `openspec/oscal-departures.yaml`. Run
      `npm run requirements:write` and `npm run departures:write`. Verify
      `npm run departures:self-test`, `npm run departures:check` and `npm run requirements:check`
      pass, verify that the index entry of `REF-008` in `openspec/requirements.json` holds
      `departures` with `D-015`, and verify that `docs/oscal-departures.md` lists D-015.

## 2. The reference resolver

- [x] 2.1 In `scripts/reference-resolver.ts`, implement items 1 to 3 of [D4]: `hashFailure`, the
      message of `fetchTarget`, item 3 of the header comment and the doc comment of `hashFailure`.
      Change the self-test as item 4 of [D4] states. Verify `npm run reference-resolver:self-test`,
      `npm run profile-resolver:self-test`, `npm run typecheck` and `npm run lint` pass, and verify
      that `git grep -n hashesMatch` finds no match.

## 3. The corpus

- [x] 3.1 Add the two resources and the imports 17 and 18 of [D5] to
      `corpus/1.2.3/documents/resolution/profile-fragments.json`. Add the cases
      `resolve-import/hash-algorithm-unsupported` and
      `resolve-import/hash-matches-and-unsupported` to `corpus/1.2.3/cases.json`, and remove
      `ERR-015.01` and the reference to ERR-015 from `resolve-import/hash-differs` ([D5]). Verify
      `npm run corpus:check` passes.
- [x] 3.2 Change the sentence on `integrity-error` in operation 16 of `corpus/1.2.3/README.md` as
      [D5] states. Verify that `git grep -n "every binding supports SHA-256"` finds no match.
- [x] 3.3 Run `npm run corpus:write` and `npm run coverage:write`. Verify `npm run corpus:check`
      and `npm run coverage:check` pass, and verify that `openspec/coverage.json` lists a check for
      `REF-008.04`, `REF-008.05` and `ERR-015.01`.

## Workflow follow-up

- Report to `usnistgov/OSCAL` that no source states which hash algorithms a tool must check, or
  what a tool does with a `hash` that it cannot check, and ask NIST to state it. Then set the
  `upstream` of D-015 to the report, remove its `upstream-reason`, and run
  `npm run departures:write`.
- Close #246 with the pull request.
- The next release holds this change. `VERSION` stays `0.14.0+oscal.1.2.3`. After the release, each
  binding gets a pin-move issue. The issue names the break: a `hash` of an algorithm that the
  binding does not support reports an integrity error.

[REF-008]: specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink
[ERR-015]: specs/error-model/spec.md#requirement-err-015-an-integrity-error-has-no-parent-category
[D4]: design.md#d4-the-reference-resolver
[D5]: design.md#d5-the-corpus-cases
[D6]: design.md#d6-the-ledger-entry-and-the-source-line
