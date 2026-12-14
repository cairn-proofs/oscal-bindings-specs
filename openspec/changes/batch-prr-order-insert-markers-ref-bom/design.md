# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#232](https://github.com/cairn-proofs/oscal-bindings-specs/issues/232). Issues
[#230](https://github.com/cairn-proofs/oscal-bindings-specs/issues/230) and
[#229](https://github.com/cairn-proofs/oscal-bindings-specs/issues/229) state their fixes. The
[decision comment of issue #221](https://github.com/cairn-proofs/oscal-bindings-specs/issues/221#issuecomment-7704548155)
states the fix of [REF-009]. This design records how the store states the three results and
checks them.

1. The change is a contract change. It adds the requirement [PRR-053]. It changes spec text, the reference resolver, corpus inputs,
   corpus cases and generated indexes. It changes no template, no Dafny source, no evaluator and
   no manifest.
2. `runInsertControls` in `scripts/profile-resolver.ts` already gives the result of
   [PRR-033.06]. For `descending`, it sorts with the comparison `compareIds(b, a)`.
   `Array.prototype.sort` is stable (ECMAScript 2019), so two controls with equal `id` values
   keep the order that they had before the sort. That order is the `keep` order.
3. `prune` in `scripts/profile-resolver.ts` gives the wrong result for [PRR-038.04]. `stringsOf`
   collects each string of an object, and `prune` matches `INSERT_MARKER` against each of them.
4. `selectFormat` in `scripts/reference-resolver.ts` already gives the result of [REF-009.05].
   Its self-test `REF-009: a byte order mark before `{`` holds the bytes `EF BB BF` and then
   `{}`. The coverage report counts a self-test for a scenario only when its name starts with the
   scenario identifier and `:` or a space (AGENTS.md, note 9).
5. In the vendored schema `schemas/1.2.3/oscal_complete_schema.json`, the definition
   `oscal-complete-oscal-catalog:catalog` reaches eight markup-typed member names: `title`,
   `remarks`, `text`, `description`, `label`, `usage`, `prose` and `choice`. Each of them reaches
   `#/definitions/MarkupLineDatatype` or `#/definitions/MarkupMultilineDatatype` through `$ref`
   chains. For example, `remarks` is a `$ref` to `oscal-complete-oscal-metadata:remarks`, and that
   definition is a `$ref` to `MarkupMultilineDatatype`. No member
   name of the catalog model is markup-typed in one place and of another type in a different
   place.
6. `scripts/check-corpus.ts` fails when a case cites a scenario that no heading of the main specs
   holds. So the main specs must hold the new scenarios before a corpus case cites them.
7. `corpus:check` checks the `input` of a case against the schema and the constraint manifest. It
   does not check the files of the resolver table.
8. Before this change, [PRR-033] has 426 characters and [REF-009] has 391 characters, without the
   `Source` line. After it, they have 461 and 493 characters. [PRR-038] gets 14 characters for the citation, and loses the 16 characters of ", in that order", which the word "then" makes redundant, so it stays under 500 characters, with its `Source` line.

## Goals / Non-Goals

**Goals:**

1. Each of the three rules has a statement in the spec and a scenario. [PRR-033.06] and
   [PRR-038.04] each have a `resolve-profile` corpus case that a binding with the other reading
   fails.
2. The reference resolver gives each stated result, and `npm run check` passes.

**Non-Goals:**

1. A rule for whether a JSON parse accepts a byte order mark. The decision comment of issue #221
   leaves that to RFC 8259.
2. A change to a binding. Each binding change goes to the tracker of that binding.
3. Draft tenet 4 of issue #176. The decision comment makes [REF-009] its example only if issue
   #176 adopts it, and issue #232 leaves issue #176 out.

## Decisions

1. **Equal `id` values keep their `keep` order.** [PRR-033] gets the sentence "Controls with equal
   `id` values SHALL keep their `keep` order." Source: issue #230 says "controls with equal `id`
   keep import order". [PRR-033] defines `keep` as the depth-first order of the imports, so the
   term covers import order and the order of nested controls under one parent. The sentence
   goes after the code point rule, because it completes that comparison.
2. **One corpus case checks `descending` with equal `id` values.** Source: issue #230 asks for a
   `descending` case, and its example has equal `id` values. The case also holds an `ac-2`. So a
   binding that reverses the `ascending` result gives `ac-2`, `ac-1` `Second`, `ac-1` `First`,
   and fails. A case with equal `id` values only and no `ac-2` gives the same result for `keep`
   and a correct `descending`, so it does not show that the sort ran.
3. **[PRR-038] gets a citation of [PRR-053] and the scenario [PRR-038.04].** [PRR-053] defines
   "markup value", which no spec defined. A new requirement leaves the text of [PRR-038] as it is,
   apart from the citation, and keeps it under 500 characters. Source: issue #229 states that
   [PRR-038] already counts a marker only in a markup value. The scenario uses the example of the
   issue: a `prop` `value`. The scenario is necessary because `scripts/check-corpus.ts` requires
   each case to cite a scenario (context item 6).
4. **`prune` reads the markup-typed member names from the vendored schema.** A new function
   `markupMembers()` in `scripts/profile-resolver.ts` walks the definitions that
   `oscal-complete-oscal-catalog:catalog` reaches. It follows `$ref`, `allOf`, `anyOf`, `oneOf`,
   `items` and `properties`. A property is markup-typed when its schema, after it follows
   `$ref` chains through the `#/definitions/` entries, `allOf` and the `items` of an array schema,
   reaches `MarkupLineDatatype` or `MarkupMultilineDatatype`. The walk lives in the pure function
   `markupMembersOf(schema)`, which takes the parsed schema and returns a `Set<string>` of names.
   `markupMembers()` calls it with the vendored schema and caches the result in a module variable,
   as `schemaProblem` caches its validator. It reads the same file as `schemaProblem`.
   1. Alternative: a fixed list of the eight names. Rejected, because a new OSCAL release can
      change the list, and the store vendors a schema for each release.
   2. Alternative: a walk of the result that tracks the schema definition of each object.
      Rejected, because context item 5 shows that a name alone decides the type in 1.2.3. That
      walk adds code with no change of result. Decision 5 makes the store detect a release where
      a name alone does not decide the type.
5. **`markupMembersOf()` fails when one name has two types.** When a property name is markup-typed
   under one definition and not under another, the function throws an `Error` that names the
   property. When the schema has no definition `oscal-complete-oscal-catalog:catalog`, it throws
   an `Error` that names the definition. Both are fatal for the script. The self-test and
   `corpus:check` stop with the message on standard error and a non-zero exit code. Reason: the
   name-based rule of decision 4 is correct only while this invariant holds, and a wrong prune
   result does not show itself. The function `markupMembersOf()` owns the check because it is the only code that
   relies on the invariant.
6. **`stringsOf` marks each string as markup or not.** It pushes `{ text, markup }` instead of a
   string. A string is markup when the member that holds it, or the member that holds its array,
   has a name in `markupMembers()`. The skip of `controls`, `params` and `groups` does not change.
   `prune` matches `INSERT_MARKER` only when `markup` is true. It matches `#` references in each
   string, as [PRR-038] states.
7. **[REF-009] says that the skip only selects the format.** The requirement gets the sentences
   "The skip only selects the format. RFC 8259, Section 8.1, lets the JSON parse accept or reject
   the mark." Source: decision 2 of the decision comment of issue #221. RFC 8259, Section 8.1,
   lets a parser ignore a byte order mark. The decision comment chooses neither option of the
   issue body, so [PRS-001] gets no rule for the mark.
8. **[REF-009.05] has a self-test and no corpus case.** The new scenario states that `EF BB BF`
   and then `{` selects JSON. The self-test `REF-009: a byte order mark before `{`` gets the name
   `REF-009.05: a byte order mark before `{``, so the coverage report counts it (context item
   4). Source: issue #232 says that issue #221 needs no corpus case. A corpus case must state one
   result for every binding ([VER-007]), and after the JSON parse, the result differs between
   bindings.
9. **Two new cases, with new inputs.** Each case copies the fields of `resolve-profile/marker`:
   `base-uri` `https://example.org/p/profile.json`, `timestamp` `2026-01-02T00:00:00Z`, and a
   resolver table that maps `https://example.org/<file>` to `documents/resolution/<file>`. Each
   new file has the next free `uuid` of the form `00000000-0000-4000-8000-0000000010xx`, from
   `10e2` to `10e6`. Each catalog has the `metadata` of `rp-marker.json` with its own `title`.
   `npm run corpus:write` writes each expected catalog from the reference resolver.

| Case | Scenario | Inputs | Expected result |
|---|---|---|---|
| `resolve-profile/descending-equal-id` | [PRR-033.06] | New `rp-equal-first.json` (`10e2`): control `ac-1` with `title` `First`. New `rp-equal-second.json` (`10e3`): controls `ac-1` with `title` `Second` and `ac-2` with `title` `AC-2`. New `rp-profile-descending-equal.json` (`10e4`) imports the first and then the second, each with `include-all`. `merge` `custom` has `insert-controls` with `include-all` and `order` `descending`. | Controls `ac-2`, `ac-1` `First`, `ac-1` `Second` |
| `resolve-profile/marker-prop` | [PRR-038.04] | New `rp-marker-prop.json` (`10e5`): loose param `p1` with `label` `P1`, control `ac-1` with `title` `AC-1` and one `prop` with `name` `marker`, `ns` `https://example.org/ns` and `value` `{{ insert: param, p1 }}`. New `rp-profile-marker-prop.json` (`10e6`) imports it with `include-all`. | Control `ac-1` with its `prop`. No `params` ([PRR-037]) |

10. **The case order in `cases.json`.** `resolve-profile/descending-equal-id` goes after
    `resolve-profile/nested-order`, the last case of [PRR-033]. `resolve-profile/marker-prop`
    goes after `resolve-profile/longest`, the last case of [PRR-038]. Source: the previous change
    put each new case after the existing case of its requirement.
11. **The `prop` of `rp-marker-prop.json` has an `ns`.** Reason: a control `prop` with no `ns`
    has the OSCAL namespace, and the metaschema limits the names of such props. A prop of another
    namespace has no such limit, so the input stays valid for each binding that validates it.
12. **The self-test for [PRR-038.04] uses inline documents.** It is
    `PRR-038.04: an insert marker in a non-markup string`. It serves the catalog of the
    `marker-prop` row with the existing `serve` and `catalog` helpers and checks that the result
    has no `params`. The existing self-test `PRR-038.01: an insert marker keeps a loose param`
    checks that a marker in `prose` still counts. [PRR-033.06] gets no self-test, because the
    code for it does not change (context item 2).
13. **The main specs are synced by hand before the corpus edits.** Source: context item 6. The
    change is then archived with `openspec archive --skip-specs`, as the previous change was. The
    change adds the requirement [PRR-053], so the sync commit sets `next` for `PRR` in
    `openspec/spec-ids.yaml` to 54. The identifiers stay contiguous.
14. **`VERSION` stays `0.13.0+oscal.1.2.3`.** Source: CONTRIBUTING.md (Version) sets `VERSION` to
    the next release, and [STO-004] allows one step above the latest release. The latest release
    is `v0.12.0+oscal.1.2.3`, and `VERSION` is already its minor step. The change adds scenarios
    and fixes the reference resolver, which is an addition or a fix and needs no larger step.

## Error handling and validation

The change adds no operation to a binding and no input to the store tooling. The reference
resolver keeps its error categories. These failures can occur:

1. `markupMembers()` finds one name with two types, or finds no catalog definition: the function
   throws an `Error` that names the property or the definition (decision 5). This is fatal. The
   script prints the message on standard error and exits with a non-zero code.
2. A requirement over 500 characters after the sync: `npm run validate` fails. The fix is a
   shorter text with the same intent.
3. A case that cites a scenario before the sync: `npm run corpus:check` fails with "names no
   heading in the specs". The fix is the task order.
4. A profile input that fails the schema or the constraint manifest: `npm run corpus:check` fails
   for the case. The two new profiles use only `imports`, `include-all` and `merge` members that
   existing passing profiles use.
5. An expected catalog that differs from the reference result: `npm run corpus:check` fails until
   `npm run corpus:write` runs.
6. `npm run corpus:write` changes an expected catalog of an existing case: the fix of decision 6
   changed a result that an existing case relies on. The implementer stops and reports it. Today
   each insert marker in the corpus inputs is in `prose` or `choice`, both markup-typed, so no
   existing result changes.
7. A new scenario with no check: `npm run coverage:check` fails until a case or a self-test cites
   it and `npm run coverage:write` runs.

## Testability

1. [PRR-033.06] and [PRR-038.04] each have one corpus case. The corpus check runs the reference
   resolver on each case. Each binding runs the cases through its conformance runner.
2. [PRR-038.04] also has a self-test of the reference resolver, because its code changes for it.
   The self-tests of [PRR-038.01] to [PRR-038.03] must still pass.
3. [REF-009.05] has the renamed self-test of `selectFormat`, a unit test with no I/O.
4. `markupMembersOf(schema)` is a pure function. Three self-tests check it: the vendored schema
   gives the eight names of context item 5 (its name starts with `PRR-053.01:`, so it checks
   [PRR-053.01]), a synthetic schema with one name of two types throws
   an `Error` that names the property, and a synthetic schema without the catalog definition
   throws an `Error` that names the definition.
5. `markupMembers()` runs in each self-test and corpus run that prunes, so a schema that breaks
   the invariant of decision 5 fails those runs.

## Risks / Trade-offs

1. [A later OSCAL release gives one member name two types] → `markupMembers()` throws (decision
   5). The store then needs the path-aware walk of decision 4, alternative 2.
2. [A binding reads "the skip only selects the format" as a rule to strip the mark] → The second
   sentence names RFC 8259, which allows both results, and [REF-009.05] states only the format.
3. [A binding fails the new cases until it changes] → This is the purpose of the cases. Its
   expected failures stay in its own repository ([VER-007]).

## Migration Plan

A binding that reverses the `ascending` result, or that matches the insert marker in each string,
changes in its own repository. Each binding gets the usual pin-move issue after the release.

[PRR-033]: specs/profile-resolution/spec.md#requirement-prr-033-the-order-of-insert-controls
[PRR-033.06]: specs/profile-resolution/spec.md#scenario-prr-03306-equal-identifiers-in-descending-order
[PRR-037]: ../../specs/profile-resolution/spec.md#requirement-prr-037-an-emptied-array
[PRR-053]: specs/profile-resolution/spec.md#requirement-prr-053-a-markup-value
[PRR-038]: specs/profile-resolution/spec.md#requirement-prr-038-a-reference
[PRR-038.01]: specs/profile-resolution/spec.md#scenario-prr-03801-an-insert-marker-keeps-a-loose-param
[PRR-038.03]: specs/profile-resolution/spec.md#scenario-prr-03803-the-longest-identifier
[PRR-053.01]: specs/profile-resolution/spec.md#scenario-prr-05301-a-markup-member-and-a-non-markup-member
[PRR-038.04]: specs/profile-resolution/spec.md#scenario-prr-03804-an-insert-marker-in-a-non-markup-string
[PRS-001]: ../../specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes
[REF-009]: specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-009.05]: specs/reference-resolution/spec.md#scenario-ref-00905-a-byte-order-mark-before-a-json-target
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
