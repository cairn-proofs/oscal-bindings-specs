# Tasks

## 1. Spec

- [x] 1.1 Sync the delta spec into the main spec by hand ([D1]). In
      `openspec/specs/document-parsing/spec.md`, replace the blocks of `PRS-007` and `PRS-030` with the
      blocks of [specs/document-parsing/spec.md](specs/document-parsing/spec.md). Do not change
      `openspec/spec-ids.yaml`. Run `npm run requirements:write`. Verify that `npm run spec-ids`,
      `npm run requirements:check` and `npm run validate` pass, and that
      `grep -c '^Source: NIST .metaschema-datatypes\.xsd' openspec/specs/document-parsing/spec.md`
      prints `1`.

## 2. Ledger and classification

- [x] 2.1 Add the entry `D-020` of [D5] after `D-019` in `openspec/oscal-departures.yaml`. Remove
      `PRS-007` from `missing-source` in `openspec/oscal-classification.yaml`, and keep
      `PRS-007: true`. Run `npm run requirements:write`, then `npm run departures:write`. Verify
      that `npm run departures:self-test`, `npm run departures:check` and
      `npm run requirements:check` pass, that the entry of `PRS-007` in
      `openspec/requirements.json` holds `"departures": ["D-020"]`, and that
      `docs/oscal-departures.md` names `D-020`.

## 3. The XSD reading in the store checkers

- [x] 3.1 In `scripts/datatype-rules.ts`, add `toEcmaPattern` and `xsdRegExp` as [D2] and [D4]
      state, with a doc comment that cites PRS-007, and add `selfTestXsdPatterns` of [D8] to
      `selfTest`. Add `PRS-007` to the file comment. Verify that
      `npm run datatype-rules:self-test` passes and that its output names no `FAIL` line.
- [x] 3.2 Give each of the five Ajv instances of [design.md, Context](design.md#context), item 2,
      the option `code: { regExp: xsdRegExp }`: `ajv` and `writtenAjv` in `loadSchema` of
      `scripts/check-corpus.ts`, `schemaValidator` in `scripts/constraints-docs.ts`,
      `schemaProblem` in `scripts/profile-resolver.ts` and `documentValidator` in
      `scripts/yaml-reader.ts`. Change the comment of `loadSchema` as [D3] states. Verify that
      `npm run typecheck`, `npm run lint`, `npm run corpus:self-test`,
      `npm run yaml-reader:self-test`, `npm run reference-resolver:self-test`,
      `npm run profile-resolver:self-test`, `npm run coverage:faults:self-test` and
      `npm run corpus:check` pass, and that
      `grep -c 'regExp: xsdRegExp' scripts/check-corpus.ts scripts/constraints-docs.ts scripts/profile-resolver.ts scripts/yaml-reader.ts`
      prints the counts `2`, `1`, `1` and `1`, in that order.

## 4. Corpus cases

- [x] 4.1 Add `documents/valid/xsd-white-space.json`, its register entry and the case
      `round-trip/xsd-white-space` of [D6] in `corpus/1.2.3/`. Run `npm run corpus:write`. Verify
      that `npm run corpus:check` passes, and that `corpus/1.2.3/expected/xsd-white-space.json`
      holds the five property values and the email address of [D6], read with `node -e`.
- [x] 4.2 Add the four invalid documents of [D6], their register entries with `fault`, and the
      cases `parse/string-interior-carriage-return` (requirements `PRS-007.06` and `PRS-030.08`), `parse/email-interior-carriage-return`,
      `parse/uri-interior-carriage-return` and `parse/uri-interior-line-separator`. Run
      `npm run corpus:write`. Verify that `npm run corpus:check` passes. If it reports another
      `expected-departures` value for a case, stop and compare the message with the results of
      [D6]: do not copy the value of the message into the case.
- [x] 4.3 Run `git add corpus`, then `npm run corpus:write`, then `git diff --exit-code -- corpus`,
      and verify that the last command exits with code 0. Verify that `npm run shipped:check` and
      `npm run binding-links:check` pass.

## 5. Coverage

- [x] 5.1 Run `npm run coverage:write`. Verify that `npm run coverage:check` passes, and that
      `openspec/coverage.json` lists `round-trip/xsd-white-space` for `PRS-007.04` and
      `PRS-007.05`, `parse/string-interior-carriage-return` for `PRS-007.06` and `PRS-030.08`, and
      the two cases `parse/email-interior-carriage-return` and `parse/uri-interior-carriage-return`
      for `PRS-018` and `PRS-017` only.

## 6. Upstream draft and version

- [x] 6.1 Write `openspec/changes/prs-007-xsd-regex-dialect/upstream-comment.md` as [D9] states.
      Post nothing, and run no `gh` command that writes to another repository. Verify that the
      file holds the text `SHOULD be a valid regular expression, according to the ECMA 262 regular
      expression dialect`, the text `Whitespace is: U+9, U+10, U+32`, six table rows that start
      with `| U+` or `` | `a` ``, and no link to a binding repository.
- [x] 6.2 Verify that `VERSION` is `0.14.0+oscal.1.2.3` ([D7]), and that `npm run version:check`,
      `npm run releases:check` and `npm run headers:check` pass.

## Workflow follow-up

- A maintainer posts `upstream-comment.md` on usnistgov/metaschema#325 by hand.
- The reviewer of the pull request confirms the kind of the change for `VERSION` ([D7]).
- In the pin-move issue of each binding after the next release, name the XSD reading of PRS-007,
  the entry `D-020` and the five new cases of [D6].
- Close #290 with the pull request.

[D1]: design.md#d1-prs-007-states-the-meaning-of-each-token-and-keeps-its-title-and-its-scenarios
[D2]: design.md#d2-the-store-checkers-read-each-pattern-through-one-ajv-regexpengine
[D3]: design.md#d3-the-validator-of-the-schema-as-nist-writes-it-uses-the-same-reading
[D4]: design.md#d4-error-handling-of-the-translation
[D5]: design.md#d5-the-ledger-entry-d-020
[D6]: design.md#d6-the-corpus-cases
[D7]: design.md#d7-version-stays-0140oscal123
[D8]: design.md#d8-the-self-test-of-the-translation
[D9]: design.md#d9-a-draft-of-the-upstream-comment-which-a-person-posts
