# Tasks

The tasks of group 1 go in one commit (CONTRIBUTING.md, "Change a requirement"). The commit holds
the sync, the ledger, the index, the classification, the scenario checks, the coverage and the
corpus citations.
Each task names the checks that pass at its end. `npm run validate` and the corpus and coverage
checks pass only after task 1.4.

## 1. Sync the specs and the files that cite them

- [x] 1.1 Sync the delta specs of this change into `openspec/specs/`. Replace each MODIFIED
      requirement in place, with the new header of each RENAMED requirement ([PRS-004], [PRS-007],
      [PRS-008], [PRS-009]). Remove the 12 REMOVED requirements with their scenarios. In
      `openspec/specs/profile-resolution/spec.md`, remove the link definition line `[ERR-016]: ...`
      (design.md, D3). Verify `openspec validate tenet-audit-error-model-and-document-parsing
      --strict` passes. Then copy the repository to a scratch directory, run
      `openspec archive tenet-audit-error-model-and-document-parsing --yes` there, and verify that
      it prints "Specs already in sync; no files changed".
- [x] 1.2 In `openspec/spec-ids.yaml`, add the 20 `retired` entries of design.md, D14, each with a
      `reason` that names the requirement that holds the rule. Change the `replaced_by` and the
      `reason` of ERR-001.01 to ERR-001.07 as the second table of D14 states. Do not change `next`.
      Verify `npm run spec-ids` passes.
- [x] 1.3 In `openspec/oscal-classification.yaml`, remove the 12 retired identifiers, and change no
      other value (design.md, D16 item 1). Run `npm run requirements:write` and
      `npm run departures:write`. Verify `npm run requirements:check` reports 192 requirements,
      `npm run departures:check` passes, and `git status --short docs` shows no change.
- [x] 1.4 In `openspec/scenario-checks.yaml`, remove the `by-design` entries of ERR-004.03 and
      PRS-011.01 to PRS-011.03, and add PRS-012.04 to PRS-012.06 with the reasons of PRS-011.01 to
      PRS-011.03 (design.md, D16 item 2). In `corpus/1.2.3/cases.json`, make the edits of design.md,
      D15 in the `requirements` fields of the 26 cases and in the two `notes`, and keep the
      formatting of the file. Run `npm run coverage:write`. Verify `npm run corpus:check` and
      `npm run coverage:check` pass. Verify that
      `git grep -n -E "ERR-0(0[3-8]|1[4-6])|PRS-0(05|11|24)" -- . ':!openspec/spec-ids.yaml' ':!openspec/changes'`
      finds nothing.
- [x] 1.5 Verify `npm run validate` passes. Verify that each MODIFIED description in
      `openspec/specs/` that this change touches has 500 characters or fewer, except [CLI-003],
      whose length does not change.

## Workflow follow-up

These steps need the archive, so they are not tracked tasks.

- After the archive, in the same pull request, remove the scenarios PRS-007.02, PRS-008.01,
  PRS-009.01 and PRS-009.03 from `openspec/specs/document-parsing/spec.md` (design.md, D13). Add a
  `retired` entry for each of them to `openspec/spec-ids.yaml`, without `replaced_by`, with a
  reason that names the rule that left the contract. Remove the `by-design` entry of PRS-007.02
  from `openspec/scenario-checks.yaml`. Remove PRS-008.01 from `parse/datetime-without-timezone`,
  PRS-009.01 from `parse/closed-enum-out-of-set` and PRS-009.03 from
  `element/parameter-selection-out-of-set` in `corpus/1.2.3/cases.json`. Run
  `npm run coverage:write`. Verify `npm run spec-ids`, `npm run corpus:check`,
  `npm run coverage:check` and `npm run validate` pass.
- The release notes of the next release list each retired identifier and its owner from design.md,
  D14, for a binding traceability record or test that names one.
- After the release, each binding gets a pin-move issue that lists the retired identifiers and
  their owners, so that the binding remaps its record one time.
- The pull request closes #248 and #249.

[PRS-004]: ../../specs/document-parsing/spec.md#requirement-prs-004-input-that-does-not-conform-to-the-schema-is-a-parse-error
[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-a-pattern-gives-the-same-result-in-each-regex-engine
[PRS-008]: ../../specs/document-parsing/spec.md#requirement-prs-008-parsing-keeps-the-instant-the-offset-and-the-fraction-digits-of-a-datetime
[PRS-009]: ../../specs/document-parsing/spec.md#requirement-prs-009-parsing-keeps-a-value-of-an-open-enum-that-is-not-in-the-enum
[CLI-003]: ../../specs/command-line-validator/spec.md#requirement-cli-003-the-exit-status-of-the-command-line-validator
