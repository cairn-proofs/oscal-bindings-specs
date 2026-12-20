# Tasks

## 1. Sync the spec and record the departure

- [x] 1.1 Sync the delta spec into `openspec/specs/document-facade/spec.md`: replace FAC-006 in
      place, with its three scenarios ([D2]). `openspec/spec-ids.yaml` does not change, because the
      change adds no requirement. In `openspec/oscal-classification.yaml`, remove `FAC-006` from
      `missing-source` and keep `FAC-006: true` ([D4]). Run `npm run requirements:write`. Verify
      `npm run spec-ids`, `npm run requirements:check` and `npm run validate` pass.
- [x] 1.2 Add the entry `D-016` to `openspec/oscal-departures.yaml` after `D-015`, as [D4] states.
      Run `npm run departures:write` and `npm run requirements:write`. Verify
      `npm run departures:self-test`, `npm run departures:check` and `npm run requirements:check`
      pass. Verify that the entry of `FAC-006` in `openspec/requirements.json` has `departures`
      with the one item `D-016`, and that the summary of `docs/oscal-departures.md` gives 3
      `fills-silence` entries and 16 `open` entries and lists `D-016`.

## 2. The reference oracle and the corpus

- [x] 2.1 In `assessmentPeriod` of `scripts/check-corpus.ts`, return no end for Assessment Results
      when a result has no `end`, and update the comment of the function ([D3]). Add the self-test
      `FAC-006: a result with no end gives an empty end, and closed results give the latest end`
      with the three synthetic documents of [D3]. Add three more self-tests whose names start with
      `FAC-006:`: every position of an open result, open results without a closed result, and the
      rejection of an open end for a closed period and the reverse. Verify `npm run corpus:self-test`,
      `npm run typecheck` and `npm run lint` pass, and verify `npm run corpus:check` passes with
      the existing cases.
- [x] 2.2 Add the inputs `corpus/1.2.3/documents/valid/assessment-results-open-result.json` and
      `assessment-results-open-last-result.json`, and the cases `assessment-period/open-result` and
      `assessment-period/open-last-result` directly after `assessment-period/seventh-fraction-digit`
      in `corpus/1.2.3/cases.json`, as [D5] states. Run `npm run corpus:write`. Verify
      `npm run corpus:check` passes, and verify `git status --short corpus/1.2.3/expected` lists no
      file.
- [x] 2.3 Run `npm run coverage:write`. Verify `npm run coverage:check` passes, and verify that
      the entries of `FAC-006.02` and `FAC-006.03` in `openspec/coverage.json` list
      `assessment-period/open-result` and `assessment-period/open-last-result` in `corpus`.

## Workflow follow-up

- Report the omission to `usnistgov/OSCAL`: the `end` of a `result` is optional, and its absence
  has no stated meaning. Then set the `upstream` of D-016 to the report, remove its
  `upstream-reason`, and run `npm run departures:write`.
- Close #247 with the pull request.
- The next release holds this change. After the release, each binding gets a pin-move issue.

[D2]: design.md#d2-the-text-of-fac-006
[D3]: design.md#d3-the-reference-oracle
[D4]: design.md#d4-the-ledger-entry
[D5]: design.md#d5-the-corpus-case
