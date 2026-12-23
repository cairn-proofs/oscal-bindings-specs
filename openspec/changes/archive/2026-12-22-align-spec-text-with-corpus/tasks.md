# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand ([D4] item 1). In
      `openspec/specs/document-parsing/spec.md`, replace the blocks of `PRS-008` and `PRS-026`
      with the blocks of [specs/document-parsing/spec.md](specs/document-parsing/spec.md). In
      `openspec/specs/serialization/spec.md`, replace the block of `SER-005` with the block of
      [specs/serialization/spec.md](specs/serialization/spec.md). In
      `openspec/specs/binding-surface/spec.md`, replace the block of `SRF-016` with the block of
      [specs/binding-surface/spec.md](specs/binding-surface/spec.md). Do not change
      `openspec/spec-ids.yaml`. Run `npm run requirements:write`. Verify that `npm run spec-ids`,
      `npm run requirements:check` and `npm run validate` pass, that
      `git diff --exit-code -- openspec/requirements.json openspec/spec-ids.yaml` exits with code
      0, and that each of these commands prints `1`:
      `grep -c 'each significant fraction digit' openspec/specs/document-parsing/spec.md`,
      `grep -c 'SHALL NOT convert the' openspec/specs/serialization/spec.md`,
      `grep -c 'PRS-026.07 The validity check of no major number' openspec/specs/document-parsing/spec.md`
      and `grep -c 'SRF-016.07 Binding that does not offer' openspec/specs/binding-surface/spec.md`.

## 2. Corpus and coverage

- [x] 2.1 In `corpus/1.2.3/cases.json`, set the `requirements` of the case
      `round-trip/oscal-version-no-major` to `["PRS-026.04", "PRS-026.07"]` ([D2]). Run
      `npm run corpus:write`. Verify that `npm run corpus:check` and `npm run shipped:check` pass,
      that `git status --short -- corpus` names only `corpus/1.2.3/cases.json` and
      `corpus/1.2.3/documents/valid/README.md`, and that the "Requirements" line of
      `oscal-version-no-major.json` in that README names `PRS-026.04` and `PRS-026.07`.
- [x] 2.2 In `openspec/scenario-checks.yaml`, add the entry `SRF-016.07` under `by-design`, after
      `SRF-016.06`, with the reason of `SRF-016.06` ([D3]). Run `npm run coverage:write`. Verify
      that `npm run coverage:check` passes and prints
      `957 scenarios: 857 checked, 100 by-design, 0 gap`, and that `openspec/coverage.json` lists
      the `corpus` entry `round-trip/oscal-version-no-major` for `PRS-026.07` and a `by-design`
      reason for `SRF-016.07`.
- [x] 2.3 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D4] item 4), and that
      `npm run version:check`, `npm run releases:check` and `npm run headers:check` pass.

## Workflow follow-up

- Edit the body of the GitHub release `v0.13.0+oscal.1.2.3` as [D5] states, in one edit with the
  follow-up of the archived change `2026-12-22-prr-041-prs-027-edges` for #298:
  1. "Requirements", item 1: a value with no major number is accepted, and the validity check
     returns true. False applies to another major number.
  2. The sentence about PRS-027 in "Requirements", item 1, and upgrade note 3.1: name the three
     conditions of PRS-027.
  3. Upgrade notes, step 5: move the `not-offered` item out of "Optional items" into the required
     steps, and say that a binding gives `not-offered` in place of "can set".
- In the pin-move issue of each binding after the next release, name the new text of PRS-008 and
  SER-005, and the new scenarios PRS-026.07 and SRF-016.07.
- Close #294, #295, #297 and #307 with the pull request.

[D2]: design.md#d2-the-validity-check-of-abc-is-scenario-prs-02607
[D3]: design.md#d3-srf-01607-states-that-the-binding-does-not-conform-with-a-by-design-reason
[D4]: design.md#d4-the-sync-the-ledger-the-coverage-and-the-version
[D5]: design.md#d5-the-release-notes-of-v0130oscal123
