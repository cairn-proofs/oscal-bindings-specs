# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs by hand, as decision 16 of
  [design.md](design.md#decisions) states. In `openspec/specs/document-parsing/spec.md`, add
  `PRS-025`, `PRS-026` and `PRS-027` with their scenarios after `PRS-024`. In
  `openspec/specs/error-model/spec.md`, replace the descriptions of `ERR-002` and `ERR-010` with
  the text of the delta. In `openspec/specs/profile-resolution/spec.md`, replace the descriptions
  of `PRR-027` and `PRR-041` and the text of `PRR-027.04` with the text of the delta, and add
  `PRR-027.05` to `PRR-027.07` after `PRR-027.04` and `PRR-041.02` to `PRR-041.04` after
  `PRR-041.01`. Add `PRS-027.05` and `PRS-027.06` with the rest of `PRS-027`. In the same commit, set
  `next` for `PRS` in `openspec/spec-ids.yaml` to 28. Add `PRS-027.06` to `by-design` in
  `openspec/scenario-checks.yaml`, with the reason that each binding sets and documents its own
  limit, so no store script can observe the rule. Run `npm run requirements:write`. Verify
  that `npm run spec-ids`, `npm run requirements:check` and `npm run validate` pass, and that each
  changed requirement has 500 characters or fewer.

## 2. Shared version module

- [x] 2.1 Add `scripts/oscal-version.ts` with `majorNumber`, `declaredVersion` and `versionFault`,
  as decision 8 states. Each function returns `undefined` for an input that it cannot read, and
  does not throw (item 1 of [Error handling and validation](design.md#error-handling-and-validation)).
  Verify that `npm run typecheck` passes.

## 3. Reference resolvers

- [x] 3.1 In `scripts/yaml-reader.ts`, add the optional member `value` to the failure of
  `YamlReadResult`, and fill it in the schema fault branch (decision 10 item 3). In
  `scripts/reference-resolver.ts`, make `parseTarget` return the declared version in `version` on
  each failure to which `PRS-027` gives the property, including a schema failure, and call
  `versionFault` after a successful schema check, for JSON and YAML targets, as decision 10
  states. Add the optional member `version` to the resolution result of the error kind. Add the
  self-tests of decision 15 item 3. Verify that `npm run reference-resolver:self-test` and
  `npm run yaml-reader:self-test` pass.
- [x] 3.2 In `scripts/profile-resolver.ts`, map an error with `version` and another major number
  to `resolution-error` in `resolveImport`, use `majorNumber` for the `PRR-041` check, and change
  `parseVersion` and the compare as decision 11 states. Change the self-test `PRR-027.04` to
  expect a catalog with `oscal-version` `1.2.3`. Add the self-tests of decision 15 item 2 for
  `PRR-027.05` to `PRR-027.07`, `PRR-041.02` to `PRR-041.04` and the numbers above the safe
  integer range.
  Verify that `npm run profile-resolver:self-test` passes, also for `PRR-027.01` to `PRR-027.03`
  and `PRR-041.01`.

## 4. Corpus checker

- [x] 4.1 In `scripts/check-corpus.ts`, wrap `validateDocument` in `loadSchema()` and add the
  version location to the `parse` case faults, as decision 9 states. Add the self-tests of
  decision 15 item 1 for `PRS-025.01`, `PRS-025.02`, `PRS-025.03`, `PRS-026.06`, the value `2`,
  and the values `1.2` and `1.0.0-rc2`. Verify that `npm run corpus:self-test` passes.
- [x] 4.2 In `scripts/check-corpus.ts`, add `expected-version-property` to `Case` and check it
  with the rules of item 4 of [Error handling and
  validation](design.md#error-handling-and-validation). Add one self-test for each rule, with a
  case that breaks it and a case that meets it. Verify that `npm run corpus:self-test` passes.
- [x] 4.3 In `corpus/1.2.3/README.md`, describe the field `expected-version-property` (decision
  12) in the optional fields of [Cases](../../../corpus/1.2.3/README.md#cases), add the test of
  the version property to the `parse` entry of the operation list, and add [PRS-026] next to
  [PRS-016] in the sentence "An input conforms to the schema only when". Verify that each link in
  the changed text resolves to a heading.

## 5. Corpus

- [x] 5.1 Change `documents/resolution/rp-profile-major.json` to `oscal-version` `1.2.3`, and
  change the requirement of `resolve-profile/major` to `PRR-041.02`. Change
  `resolve-profile/version-bad` to expect `expected/resolve-profile-version-bad.json`, as the table
  of decision 13 states. Run `npm run corpus:write`. Verify that the new expected catalog has
  `oscal-version` `1.2.3`, and that `npm run corpus:check` passes for both cases.
- [x] 5.2 Add the new inputs and the new `parse` and `round-trip` cases of the table of decision
  13, in the order of decision 14, and add `expected-version-property` and the requirements to
  `parse/unknown-field-top` and `parse/not-json`. Run `npm run corpus:write`. Verify that `git
  diff --stat corpus/1.2.3/expected/` shows only the three new round-trip files and
  `resolve-profile-version-bad.json` (item 6 of [Error handling and
  validation](design.md#error-handling-and-validation)), and that `npm run corpus:check` passes.
- [x] 5.3 Run `npm run coverage:write`. Verify that `openspec/coverage.json` gives a corpus case
  or a self-test for each scenario of `PRS-025`, `PRS-026`, `PRS-027`, `PRR-027` and `PRR-041`,
  and that `npm run coverage:check` passes.

## 6. Version

- [x] 6.1 Verify that `VERSION` is `0.13.0+oscal.1.2.3` (decision 17), and that `npm run
  version:check` and `npm run releases:check` pass.

## Workflow follow-up

- After the merge, push the tag `v0.13.0+oscal.1.2.3` and publish the release, as DEVELOPING.md
  (Release) states. Record the archive `sha256` in the release notes.
- Close issue #171 with the merge.
- Each binding gets a pin-move issue. It names the parse rule, the version property, the field
  `expected-version-property`, and the changed `PRR-027.04` and `PRR-041` cases.

[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-026]: specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
