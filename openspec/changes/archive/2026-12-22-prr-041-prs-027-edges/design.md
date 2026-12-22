# Design

## Context

See [proposal.md, "Why"](proposal.md#why). These facts of the repository shape the design. Each
count is from `main` at commit `2fb6918`:

1. `scripts/profile-resolver.ts` reports the resolution error for a failed import only when the
   parse error has a version that has another major number (`hasOtherMajor(resolution.version)`).
   `scripts/reference-resolver.ts` (`parseTarget`) sets that version from `versionOfFailure`, for
   a JSON target that fails the schema and for a YAML target whose reader fault is `schema`.
   `scripts/yaml-reader.ts` sets the JSON value of a failure only for the `schema` fault. So the
   store oracles already give the results of the new text.
2. Check 23 of `scripts/check-corpus.ts` (`expectedVersionPropertyProblem`) allows
   `expected-version-property` only on a `parse` case with `expected-category`. The main loop
   reads the input text only for a `parse` case. `corpus/1.2.3/README.md`, "Case fields", item 19
   states the same limit.
3. Check 8 of `scripts/check-corpus.ts` runs the reference YAML reader on each `yaml-parse` input
   with `validateDocument` of `loadSchema`. That validator adds the fault of PRS-026, so a YAML
   catalog of another major version gives the reader fault `schema`, with its JSON value.
4. The `resolve-profile` case check needs an input profile that `validateDocument` accepts and
   that meets the constraint manifest (`documentInput` and `expectNone`). PRS-026 rejects a profile
   with `oscal-version` `2.0.0` or `2.0.0-rc1`, so no corpus case can hold the profile of
   PRR-041.01 or PRR-041.03.
5. A `resolve-profile` case with no `yaml` field runs with each value of the YAML flag, and the
   two results must be equal (`corpus/1.2.3/README.md`, item 14 of "Case fields").
6. `cases.json` holds 585 cases, 117 of them `resolve-profile` and 13 `yaml-parse`. In
   `openspec/coverage.json`, PRR-027.05 to PRR-027.07, PRR-041.01, PRR-041.03 and PRR-053.01 have
   a self-test and no corpus case. The case `resolve-profile/major` cites PRR-041.02 and imports
   `rp-v200.json`, with `2.0.0`.
7. The highest `uuid` of the form `00000000-0000-4000-8000-0000000010xx` in `corpus/1.2.3/` is
   `...10eb`. No document uses `...10ec` to `...10f9`.
8. No file outside the specs copies the text of PRR-041 or of condition 1 of PRS-027. The comment
   of `parseTarget` in `scripts/reference-resolver.ts` paraphrases condition 1 and stays correct.
9. `VERSION` is `0.14.0+oscal.1.2.3`, and the latest release tag is `v0.13.0+oscal.1.2.3`. No
   document of the repository holds a count of cases or scenarios that this change makes wrong.

## Goals / Non-Goals

**Goals:**

1. The rules of the three delta specs:
   [profile-resolution](specs/profile-resolution/spec.md),
   [document-parsing](specs/document-parsing/spec.md) and
   [yaml-documents](specs/yaml-documents/spec.md).
2. One corpus case for each new scenario, for PRR-027.05 to PRR-027.07, for an import of
   `2.0.0-rc1` and for PRR-053.01, so that each binding runs the same inputs.

**Non-Goals:**

1. A change to the store oracles. Context item 1 shows that they already meet the new text.
2. A change to the `resolve-profile` runner so that it can take a profile that the parse
   rejects.
3. The release notes of `v0.13.0+oscal.1.2.3`. They are the body of a GitHub release, not a file
   of this repository. They go in `## Workflow follow-up` of `tasks.md`.

## Decisions

### D1. PRR-041 reads the declared version of a failed import from the version property

PRR-041 drops the list of exceptions "PRS-010, PRS-020 or PRS-023". When the parse of an imported
document fails, the declared version is the one in the version property of PRS-027. With no such
property, the operation reports the parse error. When the major number of the profile itself
differs, the resolution error holds also for a failed import, because the oracle checks the own
version first (`hasOtherMajor(ownVersion)` in `scripts/profile-resolver.ts`, and the self-tests
"PRR-041: the own major version takes precedence over an import parse error"). No corpus case can
show this (D6), so the spec text is the guard. Source: the disposition of [#261], item 1, which
rejects a longer list of exceptions.

This covers each failure that gives no JSON text: the YAML faults of YML-002, YML-003 and YML-009,
a non-scalar key, a duplicate key (PRS-020), a lone surrogate (PRS-023), and text that is not JSON.
It also covers a limit of PRS-010, because condition 3 of PRS-027 removes the property, so
PRR-041.05 keeps its result. The alternative, a list that adds each YAML fault, must grow with
each new fault, and the reader still cannot tell if the list is complete.

The new scenario PRR-041.06 uses bytes that start with `catalog:`. REF-009 then parses them as
YAML when the binding offers YAML, and reports the parse-error category when it offers no YAML.
So the scenario holds for each binding, and PRR-041 stays an unconditional requirement.

### D2. Condition 1 of PRS-027 uses the JSON text of YML-005 for a YAML input

Condition 1 gets the sentence "For a YAML input, use the JSON text of [YML-005]." Source: the
disposition of [#296], which chose reading A. YML-005 defines the YAML result as the result of the
JSON parse operation for that JSON text. A YAML failure that stops before the JSON text exists has
no JSON text, so it fails condition 1 and carries no property. The description is 488 characters,
under the limit of 500 of `openspec validate --strict`.

### D3. The YAML scenario goes in YML-005

The scenario for a YAML document of another major version is YML-005.06. Source: [#306] and
[#296] allow PRS-027 or YML-005, and YML-005 is in `openspec/conditional-requirements.yaml`. A
binding that offers no YAML gives YML-005 the status `not-offered`. In PRS-027, the scenario would
be a YAML-only test in a requirement that each binding must meet.

### D4. Check 23 accepts a `yaml-parse` case

`expectedVersionPropertyProblem` in `scripts/check-corpus.ts` changes as follows:

1. Signature: `expectedVersionPropertyProblem(c, release, text, validate?: ValidateFunction)`.
   `text` stays the decoded text of the input, or `undefined`. `validate` is the document
   validator of `loadSchema`. The existing calls stay unchanged.
2. Rule 1 allows the operations `parse` and `yaml-parse`, each with `expected-category`. The
   message becomes `expected-version-property applies only to a parse or yaml-parse case with
   expected-category`.
3. Rule 4 for `parse` stays as it is.
4. Rule 4 for `yaml-parse`: when `text` is defined, run
   `readYaml(new TextEncoder().encode(text), validate)`. The value is `result.value`, for a
   result that succeeds and for a failure. Only the `schema` fault sets the value of a failure
   (Context item 1). The declared version is `declaredVersion(value, DOCUMENT_TYPES)?.value`.
   When `text` is `undefined`, the input has no declared version. A declared version that equals
   `release` counts as none, as for `parse`.
5. A `yaml-parse` case without `validate` is a fault of the caller. The function throws an
   `Error` with the message `validate is required for a yaml-parse case`. It is fatal: the
   self-test or the corpus check stops with a stack trace. The case data cannot cause it.
6. The main loop reads the input text for a `parse` and for a `yaml-parse` case, with
   `TextDecoder("utf-8", { fatal: true })`, and passes `validateDocument`. An input that cannot be
   read or decoded gives `text` `undefined`, as now. A UTF-16 YAML input therefore has no declared
   version.
7. Each problem of the case goes to `fail(c.id, problem)`. `npm run corpus:check` prints it and
   exits with code 1. This is the existing behavior of check 23.
8. The file comment of check 23 and the doc comment of the function name the `yaml-parse` case
   and the JSON text of YML-005.

These self-tests go in the `selfTest` list. The name of each starts with `PRS-027` or with a
scenario identifier and `:`, so `coverage:write` counts them:

1. The test "PRS-027: expected-version-property applies only to a parse case with
   expected-category" gets the name "PRS-027: expected-version-property applies only to a parse
   or yaml-parse case with expected-category". It also asserts that a `yaml-parse` case with
   `expected-category` passes rule 1 and that a `yaml-round-trip` case fails it.
2. "YML-005.06: a YAML document of another major version": a `yaml-parse` case with
   `{ declared: "2.0.0", release: RELEASE }` and the YAML text of a catalog with `oscal-version:
   2.0.0` has no problem. The same input with `null` has a problem that names `"2.0.0"`.
3. "PRS-027: a YAML input that the reader rejects before the JSON text has no declared version":
   for the text of a catalog with `oscal-version: 2.0.0` and an unclosed flow sequence, `null` has
   no problem and `{ declared: "2.0.0", release: RELEASE }` has a problem.
4. "PRS-027: a yaml-parse case needs the validator": the call without `validate` throws.

### D5. The new corpus documents and cases

Each document is `written`. Each `uuid` is `00000000-0000-4000-8000-0000000010` and the listed
two digits. Each JSON document has the `metadata` members `title` (the file name without its
extension), `last-modified` `2024-01-02T03:04:05Z`, `version` `1` and the listed `oscal-version`,
as `rp-v110.json` does. Each profile imports its catalog with `include-all`, and the href is
`https://example.org/` and the file name of the catalog. Each `resolve-profile` case has the
`base-uri` `https://example.org/p/profile.json`, the `timestamp` `2026-01-02T00:00:00Z`, a resolver
table with the one catalog, and `expected-requests` with its href.

| Case | Profile (`oscal-version`, uuid) | Catalog (`oscal-version`, uuid) | Result | Cites |
|---|---|---|---|---|
| `resolve-profile/version-none` | `rp-profile-version-none.json` (`abc`, `ec`) | `rp-vbad.json`, the existing file (`1.0.0-rc2`) | `expected/resolve-profile-version-none.json`, `oscal-version` `1.2.3` | PRR-027.05 |
| `resolve-profile/version-leading-zero` | `rp-profile-version-leading-zero.json` (`1.1.0`, `ee`) | `rp-v1-02-0.json` (`1.02.0`, `ed`) | `expected/resolve-profile-version-leading-zero.json`, `oscal-version` `1.1.0` | PRR-027.06 |
| `resolve-profile/version-numeric` | `rp-profile-version-numeric.json` (`1.1.9`, `f0`) | `rp-v1-1-10.json` (`1.1.10`, `ef`) | `expected/resolve-profile-version-numeric.json`, `oscal-version` `1.1.10` | PRR-027.07 |
| `resolve-profile/major-rc` | `rp-profile-major-rc.json` (`1.2.3`, `f2`) | `rp-v200-rc1.json` (`2.0.0-rc1`, `f1`) | `expected-category` `resolution-error` | PRR-041.02 |
| `resolve-profile/major-yaml-syntax` | `rp-profile-major-yaml-syntax.json` (`1.2.3`, `f4`) | `rp-v200-syntax.yaml` (`2.0.0`, `f3`) | `expected-category` `parse-error` | PRR-041.06 |
| `resolve-profile/major-yaml` | `rp-profile-major-yaml.json` (`1.2.3`, `f9`) | `rp-v200.yaml` (`2.0.0`, `f8`) | `expected-category` `resolution-error`, `yaml` `true` | PRR-041.07 |
| `resolve-profile/marker-title` | `rp-profile-marker-title.json` (`1.2.3`, `f6`) | `rp-marker-title.json` (`1.2.3`, `f5`) | `expected/resolve-profile-marker-title.json`, which keeps the param `p1` | PRR-053.01 |

All files of the table are in `corpus/1.2.3/documents/resolution/`. The special content:

1. `rp-v200-syntax.yaml` is the YAML form of a catalog of the layout above, with `title`
   `rp-v200-syntax`, `version: "1"`, and the last line `    props: [{name: a, value: x}` under
   `metadata`, as `documents/invalid/yaml-syntax-error.yaml` has. The flow sequence has no closing
   bracket, so the reader fault is `syntax`. The first byte is `c`, so REF-009 selects YAML.
2. The case `resolve-profile/major-yaml-syntax` has no `yaml` field. With YAML, the reader fault
   gives no JSON text. With no YAML, REF-009 gives the parse-error category. So the two runs are
   equal (Context item 5), and each binding runs the case. Its `notes`: "The YAML of the imported
   catalog is not well-formed, so the parse error has no version property, and the operation
   reports the parse error."
3. `rp-marker-title.json` is `rp-marker-prop.json` with the `params` entry `p1` (label `P1`) and
   one control `ac-1` whose `title` is `AC-1 {{ insert: param, p1 }}`, with no `props`. `title` is
   a `MarkupLine` member (the self-test "PRR-053.01: the markup members of the vendored schema"),
   so the marker is a reference of PRR-038, and the result keeps `p1`. The case
   `resolve-profile/marker-prop` has the same marker in a `prop` `value`, and its result drops
   `p1`.
4. `rp-v200.yaml` is the catalog of the layout above in YAML, valid except for `oscal-version:
   2.0.0`, with `title` `rp-v200` and no `props` line. The case `resolve-profile/major-yaml` has
   `"yaml": true`, so only a binding that offers YAML runs it, as PRR-041.07 states. Its `notes`:
   "The YAML of the imported catalog is valid, except that its oscal-version is 2.0.0, so the
   parse error carries the version property, and the operation reports the resolution error."
   Its register entry states a `fault`, as the entry of `rp-v200-syntax.yaml` does.
5. The case `resolve-profile/major-rc` cites only PRR-041.02. Its `notes`: "The value
   2.0.0-rc1 is not comparable for PRR-027, and its major number 2 differs from the active
   release, so PRR-041 reports the resolution error."

One `yaml-parse` case:

1. Case `yaml-parse/oscal-version-major-2`, input `documents/invalid/yaml-oscal-version-major-2.yaml`,
   `expected-category` `parse-error`, `expected-version-property`
   `{ "declared": "2.0.0", "release": "1.2.3" }`, `requirements` `["YML-005.06"]`, `notes` "The
   catalog is valid, except that its oscal-version is 2.0.0. Reader fault: `schema`." Check 8
   needs the fault code in the notes.
2. The input is the minimal catalog of `documents/invalid/yaml-syntax-error.yaml` with the `uuid`
   `...10f7`, the `oscal-version` `2.0.0` and no `props` line.

Each new document gets an entry in `corpus/1.2.3/document-register.yaml`, in the path order of the
file. The entries of `rp-v200-syntax.yaml` and of `yaml-oscal-version-major-2.yaml` state a
`fault`, because the register rules need it for a document of `documents/invalid/` and the
`rp-v200-field.json` entry sets the precedent in `documents/resolution/`. `npm run corpus:write`
writes the three expected files and the `README.md` files of `documents/invalid/` and
`documents/resolution/`.

The cases go in `cases.json` after the case that their requirement is next to: the three version
cases after `resolve-profile/version-bad`, the three major cases after
`resolve-profile/major-schema-fault`, `resolve-profile/marker-title` after
`resolve-profile/marker-prop`, and the `yaml-parse` case after `yaml-parse/unknown-field`.

### D6. No corpus case for PRR-041.01 and PRR-041.03

Source: the disposition of [#298], item 3, which takes precedence over the list in [#306]. Context
item 4 shows that the corpus runner cannot reach the operation with such a profile. The self-tests
"PRR-041.01: another major version" and "PRR-041.03: a value that is not comparable" build the
profile in memory and stay the only check. The case `resolve-profile/major-rc` of D5 tests the same
value `2.0.0-rc1` for an imported document.

### D7. The sync, the ledger, the coverage and the version

1. The sync replaces the blocks of PRR-041, PRS-027 and YML-005 in the main specs with the delta
   blocks. No requirement is new, so `next` of `PRR`, `PRS` and `YML` in `openspec/spec-ids.yaml`
   stays. PRR-041.06, PRR-041.07 and YML-005.06 take the number after the highest live scenario, and the ledger
   retires no scenario of the two requirements.
2. `npm run requirements:write` runs after the sync. `npm run coverage:write` runs after the
   corpus cases, and `openspec/coverage.json` then lists a corpus case for PRR-027.05 to
   PRR-027.07, PRR-041.06, PRR-041.07, PRR-053.01 and YML-005.06, and the new case for PRR-041.02.
3. `VERSION` stays `0.14.0+oscal.1.2.3` (Context item 9). Source: CONTRIBUTING.md, "Version", item
   2: changes between two releases share one increment, and the change adds scenarios and cases
   with no break.

### D8. The release notes of `v0.13.0+oscal.1.2.3`

The follow-up edits the release body in one edit with the release-notes parts of #295 and #297.
Source: the disposition of [#298], item 1, which takes precedence over [#306]. The edit states that
PRR-027 skips a value only for its own result, and that PRR-041 still reports the resolution error
when the major number differs, for the profile and for an imported document.

## Risks / Trade-offs

1. [A binding runner reads `expected-version-property` only on a `parse` case] → It does not test
   the property on `yaml-parse/oscal-version-major-2`, and the case still passes on the category.
   The pin-move issue of each binding names the field on `yaml-parse`.
2. [The new title marker trips a constraint of the manifest] → `npm run corpus:check` reports it
   for `resolve-profile/marker-title`. Then move the marker to the `title` of a `part`, which is
   also `MarkupLine`, and keep the case.
3. [A binding that selects the format by the file extension reads `rp-v200-syntax.yaml` from a
   URI] → REF-009 selects by the first byte, and the case tests that only through the result. Both
   selections give the parse-error category, so the case cannot find this defect. That is out of
   scope.

## Testability

1. Unit: the self-tests of D4 test check 23 on in-memory text, in `npm run corpus:self-test`.
2. Integration: `npm run corpus:check` runs the store oracles on each new case, with both YAML flags
   for a case with no `yaml` field, and compares the results with the case.
3. Coverage: `npm run coverage:check` proves that each new scenario has a corpus case.

[#261]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/261
[#296]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/296
[#298]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/298
[#306]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/306
