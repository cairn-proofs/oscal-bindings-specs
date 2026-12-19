# Tasks

## 1. Spec

- [x] 1.1 Sync the delta spec into the main specs by hand (decision 15 of
  [design.md](design.md#decisions)). Create `openspec/specs/command-line-validator/spec.md` with
  the title `# command-line-validator Specification`, the `## Purpose` section of the delta, and
  `## Requirements` with `CLI-001` to `CLI-007` and their scenarios in the order of the delta. In
  the same commit, add the prefix `CLI` to `openspec/spec-ids.yaml` with
  `capability: command-line-validator`, `next: 8` and `implemented-by: binding`. Verify that
  `npm run spec-ids` and `npm run validate` pass.
- [x] 1.2 Add `openspec/specs/command-line-validator` to `CONTENTS` in `scripts/build-archive.ts`,
  in alphabetical order after `openspec/specs/binding-surface`. Keep `CONTENTS` a literal array of
  double-quoted strings that ends with `];`. Verify that `npm run archive:self-test` passes.

## 2. Requirement index and lists

- [x] 2.1 Add `CLI-001` to `CLI-007` to `openspec/conditional-requirements.yaml`, in identifier
  order before `REF-012` (decision 2). Run `npm run requirements:write`. Verify that
  `git diff openspec/requirements.json` shows seven new entries with `"conditional": true` and no
  other change, and that `npm run requirements:check` passes.
- [x] 2.2 Add `CLI-001: false` to `CLI-007: false` to `classification` in
  `openspec/oscal-classification.yaml`, after `BMB-005` (decision 14). Do not change
  `missing-source`. Verify that `npm run departures:check` passes.
- [x] 2.3 Add `CLI-001.01` to `CLI-007.03` (the 22 scenarios of the spec) to `by-design` in
  `openspec/scenario-checks.yaml`, each with the reason of decision 13. Run
  `npm run coverage:write`. Verify that `openspec/coverage.json` gives `by-design` for each of
  the 22 scenarios and that `npm run coverage:check` passes.

## 3. Version

- [x] 3.1 Set `VERSION` to `0.14.0+oscal.1.2.3` (decision 16). Verify that
  `npm run version:check` and `npm run releases:check` pass.

## Workflow follow-up

- Archive the change with `openspec archive define-optional-cli-validator --skip-specs`, because
  task 1.1 syncs the spec by hand.
- After the merge, push the tag `v0.14.0+oscal.1.2.3` and publish the release, as DEVELOPING.md
  (Release) states. Record the archive `sha256` in the release notes.
- Close issue #268 with the merge.
- Each binding gets a pin-move issue. At the new pin, each binding gives `CLI-001` to `CLI-007`
  the status `not-offered`, or conforms to them if it ships a command-line validator.
