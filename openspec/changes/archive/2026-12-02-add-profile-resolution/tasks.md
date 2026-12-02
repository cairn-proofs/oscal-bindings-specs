# Tasks

## 1. Corpus machinery and oracle skeleton

- [x] 1.1 Add the `resolve-profile` operation and its fields to `corpus/1.2.3/README.md`: `input`,
  `base-uri`, `resolver`, `timestamp`, `yaml`, `expected` or `expected-category`, and
  `expected-requests`. State that a target is schema-valid and can fail the constraint manifest.
  Verify that `npm run corpus:self-test` passes.
- [x] 1.2 Add `scripts/profile-resolver.ts` with the operation signature, the result type, and a
  self-test harness. Add `profile-resolver:self-test` to `package.json`, and to `npm run check`
  and `check:parallel`. Verify `npm run profile-resolver:self-test` and `npm run typecheck`.
- [x] 1.3 Extend `scripts/check-corpus.ts` for `resolve-profile`: the `timestamp` field, the
  `resolution-error` category, the two values of the YAML flag, `--write` for `expected`, and
  schema-valid-only target validation. Add `resolution-error` to the `categories` list of
  `corpus/1.2.3/cases.json`. Add self-test cases. Verify `npm run corpus:self-test`.

## 2. Import phase (PRR-003 to PRR-011)

- [x] 2.1 Implement import resolution, profile chaining, cycle identity, `include-all`,
  `with-ids`, the glob of `matching`, `with-child-controls`, `exclude-controls`, cumulative
  selection, and loose params in `scripts/profile-resolver.ts`. Add a self-test for each
  requirement. Verify `npm run profile-resolver:self-test`.
- [x] 2.2 Add corpus cases for PRR-001.01 to PRR-011.04, PRR-031.01, PRR-040.01, and
  PRR-042.01, with the input profiles and catalogs in
  `corpus/1.2.3/documents/resolution/`. Include a cycle case and the basic result. Run
  `npm run corpus:write`, and verify `npm run corpus:check`.

## 3. Merge phase (PRR-012 to PRR-017)

- [x] 3.1 Implement `keep`, the no-effect `combine`, `flat`, `as-is` with `true` and `false`, the
  group appearance rule, the custom group merge, direct `insert-controls` selection, code-point
  order, and the default merge. Add a self-test for each requirement. Verify
  `npm run profile-resolver:self-test`.
- [x] 3.2 Add corpus cases for PRR-012.01 to PRR-017.01, PRR-032.01, PRR-032.02, PRR-033.01,
  PRR-033.02, PRR-043.01, PRR-044.01, PRR-047.01, and PRR-047.02. Include the `keep` clash of
  PRR-002.01 and a custom group with an included group. Run `npm run corpus:write`, and verify
  `npm run corpus:check`.

## 4. Modify phase (PRR-018 to PRR-025)

- [x] 4.1 Implement `set-parameter`, the `alter` target, implicit and explicit `add`, the
  replacement of a `title`, and the model order after an add. Then implement nested controls,
  `remove`, the first-match rule for duplicate targets, the removal of an emptied array, and the
  order of alters. Add a self-test for each requirement. Verify
  `npm run profile-resolver:self-test`.
- [x] 4.2 Add corpus cases for PRR-018.01 to PRR-025.03, PRR-034.01, PRR-039.01, PRR-045.01,
  PRR-048.01, PRR-048.02, PRR-049.01, and PRR-049.02, and for the schema-invalid
  `set-parameter` of PRR-002.02. Run `npm run corpus:write`, and verify `npm run corpus:check`.

## 5. Final assembly (PRR-026 to PRR-030)

- [x] 5.1 Implement the exact metadata set, the `catalog.uuid` derivation, the `source-profile`
  link and prop, the `oscal-version` rule, the back-matter merge, and pruning. Add self-tests,
  including another `uuid` for another timestamp and another `uuid` for other content. Verify
  `npm run profile-resolver:self-test`.
- [x] 5.2 Add the namespace provenance file in `docs/`, and a check that recomputes the namespace
  from the URL and compares it with the spec text. Verify the check in the self-test of the
  oracle or of `check-corpus.ts`.
- [x] 5.3 Add corpus cases for PRR-026.01 to PRR-030.02, PRR-035.01, PRR-035.02, PRR-036.01,
  PRR-037.01, PRR-037.02, PRR-038.01 to PRR-038.03, PRR-041.01, PRR-046.01, and PRR-050.01. Include a `keep:always`
  resource with a later duplicate, and a loose param that an insert marker references. Include a
  reference from an object that pruning removes, and the exact metadata members. Run
  `npm run corpus:write`, and verify `npm run corpus:check`.

## 6. Store integration and sync

- [x] 6.1 Add the `PRR` prefix to `openspec/spec-ids.yaml` with `next: 51` and
  `implemented-by: binding`, and set the `ERR` `next` to 17, in the commit that syncs the deltas.
  Verify `npm run spec-ids`.
- [x] 6.2 Add `openspec/specs/profile-resolution/spec.md` to `CONTENTS` in
  `scripts/build-archive.ts`. Verify `npm run archive:self-test` after the commit, and
  `npm run shipped:check`.
- [x] 6.3 Sync the deltas by hand into `openspec/specs/profile-resolution/spec.md` and
  `openspec/specs/error-model/spec.md`. Verify `openspec validate --all --strict` with the pinned
  binary.
- [x] 6.4 Regenerate `openspec/requirements.json` and `openspec/coverage.json`. Add each
  `by-design` reason that `npm run coverage:check` requires to `openspec/scenario-checks.yaml`.
  Verify `npm run requirements:check` and `npm run coverage:check`.
- [x] 6.5 Run `npm run check` with the pinned OpenSpec binary, and `npm run validate`. Verify a
  clean pass.

## Workflow follow-up

- Archive the change with `openspec archive add-profile-resolution --yes --skip-specs` after the
  review, tick the last task in the archived `tasks.md`, and verify the archived result.
- Cut the release per `README.md`. Then open a pin-move issue and an implementation issue in each
  binding tracker.
