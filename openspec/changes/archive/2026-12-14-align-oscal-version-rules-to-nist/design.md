# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#171](https://github.com/cairn-proofs/oscal-bindings-specs/issues/171). The
[decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/171#issuecomment-7711808336)
states the rules. Its section "Left for the design" lists six points. Decisions 1 to 6 below answer
them. This design records how the store states the rules and checks them.

1. The change is a contract change. It changes spec text, the store tooling in `scripts/`, corpus
   inputs, corpus cases, the corpus README and generated indexes. It changes no template, no
   Dafny source, no evaluator and no manifest. The stack is the existing TypeScript tooling on
   Node, with the `ajv` validator that the scripts use now. The change adds no dependency.
2. `scripts/reference-resolver.ts` (`parseTarget`) parses the bytes of each target and checks
   them against the schema. `scripts/profile-resolver.ts` (`resolveImport`) takes each target from
   it, and `buildMetadata` applies [PRR-027] and [PRR-041] with `parseVersion`
   (`^(\d+)\.(\d+)\.(\d+)$`).
3. `scripts/check-corpus.ts` decides that an input conforms with `validateDocument`, the `ajv`
   function that `loadSchema()` returns. `documentInput()` and the `yaml-*` cases (through
   `readYaml(bytes, validateDocument)`) use it. A `parse` case whose input conforms and has no
   `expected-constraints` fails the check. For `expected-locations`, the `parse` case computes the
   faults with the validator of the root-key branch (`rootKeyBranches`).
4. The case `resolve-profile/major` has the input `rp-profile-major.json`, a profile with
   `oscal-version` `2.0.0`. The corpus README states that a `resolve-profile` runner parses the
   input with the generic parser first. After [PRS-026], that parse fails, so the case must change.
5. The case `resolve-profile/version-bad` expects the resolution-error category for the import
   `rp-vbad.json` (`1.0.0-rc2`). The profile `rp-profile-version-bad.json` has `1.2.3`.
6. `scripts/check-corpus.ts` fails when a case cites a scenario that no heading of the main specs
   holds. So the main specs must hold the new scenarios before a corpus case cites them.
7. The coverage report counts a self-test for a scenario when a string literal in `scripts/*.ts`
   starts with the scenario identifier and `:` or a space (AGENTS.md, note 9).
8. `VERSION` is `0.13.0+oscal.1.2.3`. The latest release tag is `v0.12.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Each new or changed rule has a statement in the spec and a scenario with a check: a corpus case
   or a self-test.
2. The reference resolvers and the corpus checker apply one definition of the major number.
3. `npm run check` passes.

**Non-Goals:**

1. A facade accessor for the version relation, a warning channel, or a new error category.
   Decision 8 of the decision comment excludes them.
2. An audit of other requirements for formats that NIST does not require. Decision 6 below states
   why.
3. A change to a binding. Each binding change goes to the tracker of that binding.

## Decisions

1. **The major number is the integer of the leading ASCII digits.** [PRS-025] states it. So
   `10.0.0` has the major number 10, `2` has 2, `2.0.0-rc1` has 2, and `abc` has none.
   Source: the default of "Left for the design" item 2, and decided item 4, which rejects `10.0.0`
   and `2`.
   1. Alternative: the first digit, as NIST words it. Rejected, because `10.0.0` then has the
      major number 1, and decided item 4 rejects `10.0.0`.
   2. Alternative: the text before the first `.`, only when all of it is digits. Rejected. It
      agrees with each decided value, and it adds a second condition.
   3. The tooling compares major numbers as digit strings with the leading zeros removed (`0`
      stays `0`). Reason: a value such as `99999999999999999999.0.0` is larger than
      `Number.MAX_SAFE_INTEGER`, and an integer compare by `Number` can give a wrong result.
      Decision 11.2 applies the same rule to the minor and patch numbers.
2. **A version fault is a fault of the schema.** [PRS-026] states "Such a document does not
   conform to the schema, and its declared version is a fault of [PRS-021] item 1." The other
   rules then apply with no change: one structured entry at the value ([PRS-021], [PRS-022]), no
   constraint entry ([PRS-015]), the parse-error category ([ERR-004] item 1), and the corpus rule
   "an input conforms to the schema only when". [PRS-016] uses the same form for the datatype
   rules. [ERR-002] also names [PRS-026], because decided item 6 asks for an amended definition
   of a conformant document. Source: decided items 5 and 6.
   1. Alternative: a third kind of failure next to the schema and the manifest. Rejected. It
      needs new text in [ERR-003], [ERR-004], [PRS-006] and [PRS-015], and it gives the same
      results.
3. **[PRR-027] keeps the patch number.** NIST says "the most recent minor version". A compare by
   patch orders two values with one minor number, and NIST does not forbid it. [PRR-027.03] stays
   as it is. Source: "Left for the design" item 3, and the rule of `openspec/config.yaml` for the
   smallest change.
4. **[PRR-027] compares only three decimal numbers with no leading zero.** Each other value takes
   no part, and the requirement reports no error for it ([PRR-041] can still report one for the
   major number of the value, as decision 11.1 states). Source: decided item 2 skips a value with no major number, and
   decided item 9.4 makes the case of `1.0.0-rc2` a skipped value. `1.0.0-rc2` has the major
   number 1, so the compare must skip more than the values with no major number. Three decimal
   numbers is the smallest rule that skips `1.0.0-rc2`. With no leading zero, each number has one
   text, so the result is the text of the value as written. The numbers compare as integers,
   with no limit on the digits: decision 11.2 states the compare. SemVer 2.0.0 also forbids a leading zero in a
   version number.
   1. Alternative: a SemVer precedence compare, with pre-release labels. Rejected, because it
      compares `1.0.0-rc2`, and decided item 9.4 skips it.
5. **In profile resolution, the resolution error replaces the parse error.** [PRR-041] states
   that the rule holds also when the parse of an imported document fails, and that the operation
   then does not report the parse error. A binding finds the declared version in the version
   property of the parse error ([PRS-027]). Source: "Left for the design" item 1 says the change
   must state that the resolution category wins, or the case `resolve-profile/major` breaks.
   [PRR-041] stays a SHALL, and its `Source` line states that NIST says SHOULD (the defect
   comment, "Not part of the defect").
   1. A limit of [PRS-010] is an exception, as the faults of [PRS-020] and [PRS-023] are. The
      operation then reports the parse error that identifies the limit ([PRR-041.05]). Reason:
      that error carries no version property (decision 7, item 4), so the operation can be
      unable to find the declared version. Found in the review of the pull request.
6. **No audit in this change.** Source: `openspec/config.yaml` says to propose the smallest change
   that solves the problem at hand. The problem of issue #171 is the `oscal-version` rules. A
   search of the specs for `oscal-version` finds only [PRR-027], [PRR-041], [PRR-028] and
   [FAC-002]. [PRR-028] and [FAC-002] set no format. A finding of a wider audit goes to its own
   issue.
7. **The version property is in the list of [ERR-010], and its rule is [PRS-027].** [ERR-010]
   lists the properties ("The properties are:"), so it must name the new one. The rule needs the
   declared version of [PRS-025], so it goes next to it. Source: "Left for the design" item 4, the
   rule of `openspec/config.yaml` to minimize inter-spec dependencies, and the 500-character rule:
   [ERR-010] has 488 characters with the short item 2.
   1. The name is "version". Reason: the limit property is named for what it identifies, and
      this property identifies a version.
   2. The property holds two strings: the declared version and the active release. Each binding
      chooses the shape, as for the limit property.
   3. A parse error carries the property only when the input is a JSON text with no fault of
      [PRS-020] or [PRS-023]. Reason: decided item 7.2 gives no property when the binding cannot
      read the value. A YAML input reaches this rule through the JSON text of [YML-005].
   4. A parse error that identifies a limit of [PRS-010] carries no version property
      ([PRS-027] condition 3). Reason: [ERR-010] requires each property that the contract defines
      for the situation and no other, so an optional property is not allowed. A binding that
      stops at a byte limit before it reads the value is then correct. [PRS-027.06] states it.
   5. A parse error carries no version property when the input has no declared version of
      [PRS-025] ([PRS-027.05]). Reason: a catalog without `oscal-version` fails the schema, and
      a binding must not attach a property with no declared value.
8. **One shared module holds the version rules of the tooling.** The new file
   `scripts/oscal-version.ts` has no side effect. It exports:
   1. `majorNumber(text: string): string | undefined`: the leading ASCII digits without leading
      zeros, or `undefined` when the text does not start with a digit.
   2. `declaredVersion(document: unknown, rootKeys: readonly string[]): { value: string; location:
      string } | undefined`: the declared version of [PRS-025] and its Normalized Path, for
      example `$['catalog']['metadata']['oscal-version']`. It gives `undefined` when the root keys
      do not name exactly one type of `rootKeys`, or when the value is absent or not a string.
   3. `versionFault(document: unknown, rootKeys: readonly string[], release: string): string |
      undefined`: the location of the fault of [PRS-026], or `undefined`.
   `check-corpus.ts`, `reference-resolver.ts` and `profile-resolver.ts` import it. Each passes its
   own `DOCUMENT_TYPES` and `RELEASE`. Source: decided item 10 asks for one definition of the major
   number.
9. **The corpus checker applies the rule in its validator.** `loadSchema()` in `check-corpus.ts`
   returns a `validateDocument` that runs the `ajv` function, and then `versionFault`. On a fault,
   it sets `errors` to the `ajv` errors and one more `ErrorObject` with the `keyword`
   `oscal-version`, the `instancePath` of the value (for example
   `/catalog/metadata/oscal-version`) and the message "the major number differs from the active
   release". It then returns false. It keeps the `schema` property of the `ajv` function. Each
   use in context item 3 then applies the rule. `convertScalars` in `yaml-reader.ts` reads only
   errors with the `keyword` `type`, so it ignores the new error. In the `parse` case, the
   location list of `expected-locations` gets the location of `versionFault` when there is one.
   When the branch validator accepts the input and `versionFault` gives a location, the list is
   that one location, and the check "the input is valid against the branch" does not fail.
10. **The reference resolver applies the rule after it reads a target.** `parseTarget` in
    `reference-resolver.ts` calls `versionFault` after the schema check, for a JSON target and for
    a YAML target. On a fault, it returns `{ ok: false, message, version }`, where `version` is the
    declared version. The resolution result of the error kind gets the optional member `version`.
    The category stays `parse-error`.
    1. One rule: `parseTarget` sets `version` on each failure to which [PRS-027] gives the
       property, and on no other failure. This includes a target that fails the schema.
    2. JSON branch: when `validator(value)` fails, `parseTarget` reads
       `declaredVersion(value, DOCUMENT_TYPES)`. It sets `version` to the declared value when the
       value is not `RELEASE`.
    3. YAML branch: the failure result of `YamlReadResult` gets the optional member `value`.
       `readYaml` fills it in the schema fault branch, where it holds `JSON.parse(json)`.
       `parseTarget` reads the declared version from it, as in item 2. The validator of
       `yaml-reader.ts` does not change. Alternative: change that validator for this case only.
       Rejected, because the result shape must change anyway.
    4. `parseTarget` calls `versionFault` only after a successful schema check, and sets
       `version` from it.
    5. A target with a fault of [PRS-020] or [PRS-023] has no declared version, so `version` is
       not set. [PRR-041] excludes these faults, and the oracle then reports `parse-error`.
11. **The profile resolver maps the version of a target.** `resolveImport` in
    `profile-resolver.ts` reports `resolution-error` when the reference resolver gives an error
    with `version`, and `majorNumber(version)` differs from the major number of `RELEASE`. Another
    error keeps its category. `buildMetadata` changes in two ways:
    1. The [PRR-041] check uses `majorNumber` for each value, and skips a value with no major
       number. A value that is not comparable, such as `2.0.0-rc1`, can still have another major
       number, and the check then reports `resolution-error` ([PRR-041.03]).
    2. `parseVersion` uses `^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$`, with `[0-9]`
       and not `\d`. It keeps each number as its digit string, and not as a `Number`. The compare
       orders two numbers by length of digits, and then by text. The result is the matched text of
       the value. A value that does not match takes no part in the compare and gives no error.
       When no value matches, the result is `RELEASE`.
12. **The new case field `expected-version-property`.** Values:
    1. `null`: the parse error does not carry the version property.
    2. An object with exactly the members `declared` and `release`, each a string: the parse
       error carries the property with these values.
    A runner tests whether the parse error carries the property, and compares both values. The
    field is optional. A case without it does not test the property.
13. **The corpus cases.** Each new invalid input is a copy of `documents/valid/minimal-catalog.json`
    with another `oscal-version`. Each new valid input is a copy of the same file with another
    `oscal-version` and its own `uuid`, from `00000000-0000-4000-8000-0000000010e7` to `00000000-0000-4000-8000-0000000010e9`.

| Case | Input | Expected result | Requirements |
|---|---|---|---|
| New `parse/oscal-version-major-2` | New `documents/invalid/oscal-version-major-2.json` (`2.0.0`) | `parse-error`, `expected-max-failures` 1, `expected-locations` `["$['catalog']['metadata']['oscal-version']"]`, `expected-version-property` `{"declared": "2.0.0", "release": "1.2.3"}` | `PRS-026.01`, `PRS-026.05`, `PRS-027.01` |
| New `parse/oscal-version-major-0` | New `documents/invalid/oscal-version-major-0.json` (`0.9.0`) | As the row above, with `0.9.0` | `PRS-026.02` |
| New `parse/oscal-version-major-10` | New `documents/invalid/oscal-version-major-10.json` (`10.0.0`) | As the first row, with `10.0.0` | `PRS-026.02` |
| New `parse/oscal-version-major-2-rc` | New `documents/invalid/oscal-version-major-2-rc.json` (`2.0.0-rc1`) | As the first row, with `2.0.0-rc1` | `PRS-026.02` |
| New `parse/oscal-version-earlier-unknown-field` | New `documents/invalid/oscal-version-earlier-unknown-field.json`: a copy of `unknown-field-top.json` with `1.2.2` | `parse-error`, `expected-max-failures` 1, `expected-locations` `["$['catalog']"]`, `expected-version-property` `{"declared": "1.2.2", "release": "1.2.3"}` | `PRS-027.02` |
| Existing `parse/unknown-field-top` | No change | Add `expected-version-property` `null` | Add `PRS-027.03` |
| Existing `parse/not-json` | No change | Add `expected-version-property` `null` | Add `PRS-027.04` |
| New `round-trip/oscal-version-later-minor` | New `documents/valid/oscal-version-later-minor.json` (`1.3.0`) | `expected/oscal-version-later-minor.json`, `document-type` `catalog` | `PRS-026.03` |
| New `round-trip/oscal-version-milestone` | New `documents/valid/oscal-version-milestone.json` (`1.0.0-milestone1`) | `expected/oscal-version-milestone.json`, `document-type` `catalog` | `PRS-026.03` |
| New `round-trip/oscal-version-no-major` | New `documents/valid/oscal-version-no-major.json` (`abc`) | `expected/oscal-version-no-major.json`, `document-type` `catalog` | `PRS-026.04` |
| New `parse/oscal-version-missing` | New `documents/invalid/oscal-version-missing.json`: a copy of `minimal-catalog.json` without `oscal-version` | `parse-error`, `expected-max-failures` 1, `expected-locations` `["$['catalog']['metadata']"]`, `expected-version-property` `null` | `PRS-027.05` |
| Existing `resolve-profile/version-bad` | No change to the documents | Remove `expected-category`. Add `expected` `expected/resolve-profile-version-bad.json`, with `oscal-version` `1.2.3` | `PRR-027.04` |
| Existing `resolve-profile/major` | `rp-profile-major.json` gets `oscal-version` `1.2.3`. `rp-v200.json` does not change | `resolution-error`, `expected-requests` does not change | Replace `PRR-041.01` with `PRR-041.02` |

14. **The order in `cases.json`.** Each new `parse` case goes after `parse/unknown-field-top`, and
    each new `round-trip` case goes after `round-trip/open-enum-off-list`. Source: the earlier
    changes put each new case after the existing cases of the same operation.
15. **Self-tests for the scenarios that no corpus case checks.**
    1. In `check-corpus.ts` (`npm run corpus:self-test`): `PRS-025.01: the major number of a
       value`, `PRS-025.02: a value with no major number`, `PRS-025.03: the declared version of a
       document with revisions`, and `PRS-026.06: a revision of another major version`. Two more
       self-tests check the values that the corpus does not hold: `PRS-026: the value 2 is a
       fault`, and `PRS-026: the values 1.2 and 1.0.0-rc2 are not faults`. Other self-tests check
       the rules of `expected-version-property` (decision 12, and item 4 of [Error handling and
       validation](#error-handling-and-validation)).
    2. In `profile-resolver.ts` (`npm run profile-resolver:self-test`): `PRR-027.04` changes to
       expect a catalog with `oscal-version` `1.2.3`. New self-tests: `PRR-027.06: a leading
       zero`, `PRR-027.07: numeric order`, and `PRR-027: a number above the safe integer range`
       (the values `1.9007199254740992.0` and `1.9007199254740993.0` take part, no exception is
       thrown, and the result is `1.2.3`). The new self-test `PRR-027.05: no comparable
       value` resolves a profile with `abc` that imports a catalog with `1.0.0-rc2`, and expects
       `1.2.3`. The new self-test `PRR-041.02: an imported document of another major version`
       expects `resolution-error`. `PRR-041.03: a value that is not comparable` builds a profile
       in memory with `2.0.0-rc1` and expects `resolution-error`. `PRR-041.04: an imported
       document that fails the schema` imports a `2.0.0` catalog with an unknown field and
       expects `resolution-error`, in JSON and in YAML (`yaml: true`). `PRR-041.01` does not change: it passes a profile value with
       `2.0.0`, with no parse.
    3. In `reference-resolver.ts` (`npm run reference-resolver:self-test`): the new self-test
       `PRS-027: a target of another major version` resolves an import whose target has `2.0.0`,
       and expects `parse-error` with `version` `2.0.0`. Two more self-tests do the same for a
       `2.0.0` target with an unknown field, in JSON and in YAML (`yaml: true`).
16. **The main specs are synced by hand before the corpus edits.** Source: context item 6. The
    three new requirements go after [PRS-024], at the end of the document-parsing spec, so each
    cites only requirements above it. [ERR-002], [ERR-010], [PRR-027] and [PRR-041] change in
    place. `PRR-027.05` to `PRR-027.07` and `PRR-041.02` to `PRR-041.04` go after the last scenario of
    each requirement, and the scenarios `PRS-027.05` and `PRS-027.06` go after `PRS-027.04`. The sync
    commit sets `next` for `PRS` in `openspec/spec-ids.yaml` to 28. The change is then archived
    with `openspec archive --skip-specs`, as the previous change was.
17. **`VERSION` stays `0.13.0+oscal.1.2.3`.** The change makes a parse rule stricter, which is a
    break ([STO-001.03]). For a `0.x` version, a break is a minor step, and the archived change
    `pin-archive-as-release-url` set `0.12.0` as "a breaking increment" in the same way.
    `0.13.0` is one minor step above the latest release, and no tag `v0.13.0+oscal.1.2.3` exists.
    Source: CONTRIBUTING.md (Version), items 2 and 3.

## Error handling and validation

The change adds no operation to a binding. The store tooling gets one new input, the case field
`expected-version-property`. These failures can occur:

1. `majorNumber`, `declaredVersion` and `versionFault` get a value that is not a string, or a
   document that is not an object: each returns `undefined`. They do not throw.
2. `parseTarget` finds a version fault: it returns a failure with `version`. This is not fatal.
   The resolution reports `parse-error`, and the profile resolver maps it as decision 11 states.
3. The validator of decision 9 finds a version fault: it returns false with the extra
   `ErrorObject`. The checker reports each case problem with `fail(c.id, message)`. It prints all
   problems and exits with code 1.
4. The checker validates `expected-version-property` for each case. Each rule failure is a case
   problem, as in item 3:
   1. The field is on a case whose `operation` is not `parse`, or that has no
      `expected-category`: "expected-version-property applies only to a parse case with
      expected-category".
   2. The value is not `null` and not an object with exactly the string members `declared` and
      `release`: "expected-version-property is null or an object with declared and release".
   3. `release` is not the `oscal-release` of `cases.json`: "the release of
      expected-version-property is not <release>".
   4. The value does not match the input. The checker reads the input with `readJsonInput`. When
      the read fails, or the input has a fault of [PRS-020] or [PRS-023], or `declaredVersion`
      gives `undefined` (no declared version, [PRS-027.05]) or the active release, the value must
      be `null`. Otherwise, `declared`
      must be the declared version. The message names the declared version that the checker
      finds.
5. A case cites a new scenario before the sync: `npm run corpus:check` fails with "names no
   heading in the specs". The fix is the task order (decision 16).
6. `npm run corpus:write` changes an expected file of an existing case, other than the new file
   `expected/resolve-profile-version-bad.json`: an input of an existing case has a value that the
   new rules change. The implementer stops and reports it. Today no corpus input has an
   `oscal-version` with no major number, and the only inputs with another major number are
   `rp-profile-major.json` and `rp-v200.json`.
7. A new scenario with no check: `npm run coverage:check` fails until a case or a self-test cites
   it and `npm run coverage:write` runs.
8. A requirement over 500 characters: the implementer shortens the text and keeps its intent.
   In the delta, [PRR-027] has 499 characters with its `Source` line, [PRR-041] has 490,
   [ERR-002] has 477, [ERR-010] has 488, and [PRS-025] to [PRS-027] have 444, 476 and 443.

Each binding enforces the rules in its own repository. The store enforces them in the corpus
checker, because the corpus states one expected result for every binding ([VER-007]). The shared
module owns the definition of the major number, so the parse rule and [PRR-041] cannot drift
apart.

## Testability

1. The functions of `scripts/oscal-version.ts` are pure. The self-tests of decision 15 item 1
   test them with in-memory values.
2. The rules of `expected-version-property` are pure functions of a case and its input. The
   self-tests of `check-corpus.ts` test each rule of item 4 of [Error handling and
   validation](#error-handling-and-validation) with in-memory cases.
3. The corpus check runs each new and changed case through the reference resolvers and the
   validator. Each binding runs the cases through its conformance runner.
4. The self-tests of the profile resolver and the reference resolver test the mapping of decisions
   10 and 11 with inline documents.

## Risks / Trade-offs

1. [A binding parses each import and reports the parse error for a target of another major
   version] → [PRR-041.02] and the case `resolve-profile/major` fail for that binding. The
   version property of [PRS-027] gives the binding the declared version that it needs.
2. [A caller reads the version property as proof that the version caused the failure] → The
   property states only that the texts differ (decided item 7.1). A 1.2.2 document that fails for
   another reason also carries it, as [PRS-027.02] states.
3. [A document of a later 1.x release fails on a field that 1.2.3 does not define] → The parse
   error is a generic unknown-field failure, and the version property shows the likely cause
   (decided item 7.4).
4. [A binding fails the new cases until it changes] → This is the purpose of the cases. Its
   expected failures stay in its own repository ([VER-007]).

## Migration Plan

Each binding applies [PRS-025] to [PRS-027], and the changed [PRR-027] and [PRR-041], in its own
repository. Its conformance runner reads `expected-version-property`. A binding that implements
[PRR-027.04] as a resolution error changes it. Each binding gets the usual pin-move issue after the
release.

[PRS-006]: ../../specs/document-parsing/spec.md#requirement-prs-006-schema-validation-failures-carry-structured-error-detail
[PRS-010]: ../../specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-020]: ../../specs/document-parsing/spec.md#requirement-prs-020-a-json-object-has-no-two-members-with-the-same-key
[PRS-021]: ../../specs/document-parsing/spec.md#requirement-prs-021-a-fault-of-the-schema-has-the-location-of-its-failing-node
[PRS-022]: ../../specs/document-parsing/spec.md#requirement-prs-022-each-fault-of-the-selected-failures-gives-one-structured-entry
[PRS-023]: ../../specs/document-parsing/spec.md#requirement-prs-023-a-json-string-has-no-lone-surrogate-escape
[PRS-024]: ../../specs/document-parsing/spec.md#requirement-prs-024-an-object-without-an-optional-distinguishing-property-conforms-to-each-branch
[PRS-025]: specs/document-parsing/spec.md#requirement-prs-025-the-declared-version-and-its-major-number
[PRS-026]: specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-027]: specs/document-parsing/spec.md#requirement-prs-027-a-parse-error-carries-the-version-property-of-another-release
[PRS-027.05]: specs/document-parsing/spec.md#scenario-prs-02705-a-document-with-no-declared-version
[PRS-027.06]: specs/document-parsing/spec.md#scenario-prs-02706-a-parse-error-that-identifies-a-limit
[PRS-027.02]: specs/document-parsing/spec.md#scenario-prs-02702-a-document-of-an-earlier-release-that-fails-the-schema
[YML-005]: ../../specs/yaml-documents/spec.md#requirement-yml-005-parse-an-oscal-document-from-yaml-text-or-bytes
[ERR-002]: specs/error-model/spec.md#requirement-err-002-a-non-raising-validity-check-is-available
[ERR-003]: ../../specs/error-model/spec.md#requirement-err-003-parse-errors-expose-structured-validation-detail
[ERR-004]: ../../specs/error-model/spec.md#requirement-err-004-inputs-that-are-not-a-valid-document-are-a-parse-error
[ERR-010]: specs/error-model/spec.md#requirement-err-010-an-error-can-carry-portable-properties
[FAC-002]: ../../specs/document-facade/spec.md#requirement-fac-002-the-facade-reads-common-fields-without-type-branching
[PRR-027]: specs/profile-resolution/spec.md#requirement-prr-027-the-oscal-version-of-the-result
[PRR-027.03]: specs/profile-resolution/spec.md#scenario-prr-02703-a-later-patch-version
[PRR-027.04]: specs/profile-resolution/spec.md#scenario-prr-02704-a-version-that-is-not-numeric
[PRR-027.05]: specs/profile-resolution/spec.md#scenario-prr-02705-no-comparable-value
[PRR-028]: ../../specs/profile-resolution/spec.md#requirement-prr-028-the-metadata-of-the-result
[PRR-041]: specs/profile-resolution/spec.md#requirement-prr-041-a-major-version-that-differs
[PRR-041.03]: specs/profile-resolution/spec.md#scenario-prr-04103-a-value-that-is-not-comparable
[PRR-041.05]: specs/profile-resolution/spec.md#scenario-prr-04105-an-imported-document-that-a-limit-stops
[PRR-041.02]: specs/profile-resolution/spec.md#scenario-prr-04102-an-imported-document-of-another-major-version
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[STO-001.03]: ../../specs/contract-store/spec.md#scenario-sto-00103-stricter-parse-rule-or-changed-error-category-is-a-break
