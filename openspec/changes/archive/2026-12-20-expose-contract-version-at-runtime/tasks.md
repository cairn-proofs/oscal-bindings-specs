# Tasks

## 1. Spec and requirement index

- [x] 1.1 Sync the delta spec into `openspec/specs/schema-versioning/spec.md` by hand (decision 3
  of [design.md](design.md#decisions)). Insert the block of [VER-009], with its four scenarios,
  directly below the last scenario of `VER-005` and above the heading of `VER-007`. Write the
  citations as plain `[VER-002]` and `[VER-005]`. In the same commit, set `next` of `VER` to 10 in
  `openspec/spec-ids.yaml`. Verify that `npm run spec-ids` and `npm run validate` pass.
- [x] 1.2 Run `npm run requirements:write`. Verify that `openspec/requirements.json` holds the
  entry `VER-009` with the capability `schema-versioning`, the title of the heading and no
  `conditional` member, and that `npm run requirements:check` passes.
- [x] 1.3 Add `VER-009: false` to `openspec/oscal-classification.yaml`, directly below
  `VER-007: false` (decision 10). Run `npm run departures:write`. Verify that `git diff docs/`
  is empty and that `npm run departures:check` passes.

## 2. Coverage

- [x] 2.1 Add `by-design` reasons for `VER-009.01`, `VER-009.02`, `VER-009.03` and `VER-009.04` to
  `openspec/scenario-checks.yaml`, directly below `VER-007.01`, with the reason text of decision 9
  of [design.md](design.md#decisions). Run `npm run coverage:write`. Verify that
  `openspec/coverage.json` gives the `by-design` method to each of the four scenarios, and that
  `npm run coverage:check` passes.

## Workflow follow-up

- Archive the change with `openspec archive expose-contract-version-at-runtime --skip-specs`,
  because task 1.1 synced the spec by hand.
- After the merge, push the tag `v0.14.0+oscal.1.2.3` and publish the release when the maintainers
  release, as DEVELOPING.md (Release) states. Record the archive `sha256` in the release notes.
- Close issue #282 with the merge.
- Each binding gets a pin-move issue. At the new pin, each binding exposes the value of [VER-009]
  and adds a traceability entry that holds `VER-009`. It adds a test that compares the value with
  `VERSION` of its pinned archive, and gives `VER-009` a status.

[VER-009]: specs/schema-versioning/spec.md#requirement-ver-009-a-binding-exposes-the-spec-artifact-version-that-it-pins
