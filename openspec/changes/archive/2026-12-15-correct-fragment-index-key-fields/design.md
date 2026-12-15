# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#258](https://github.com/cairn-proofs/oscal-bindings-specs/issues/258). The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/258#issuecomment-7752914369)
states that the store corrects the three constraints of
[usnistgov/OSCAL#2303](https://github.com/usnistgov/OSCAL/issues/2303) and excludes none of them.
This design records how the store records, applies and checks the correction.

1. The change is a contract change. It changes spec text, the hand-edited exclusion list and its
   JSON Schema, and the store tooling in `scripts/`. It also changes the generated constraint
   manifest, corpus inputs, corpus cases and three documents. It changes no binding requirement, no template, no Dafny
   source and no evaluator. The stack is the existing TypeScript tooling on Node, with the `ajv`
   validator that the scripts use now. The change adds no dependency.
2. In `metaschema/1.2.3/oscal_ssp_metaschema_RESOLVED.xml`, the three constraints have the key
   field `<key-field target="@href"/>` with no `pattern`. Their indexes have the one key field
   `@uuid`. The constraint `oscal-index-system-implementation-component-uuid-service` shares its
   `id` with an `index` constraint of the same definition.
3. `scripts/constraints-lib.ts` (`Generator.select()`) reads
   `manifest/1.2.3/constraint-exclusions.json`, drops each constraint of `excluded`, and returns the
   selected constraints. `buildEntry` writes a key field with a pattern `P(.*)`, where `P` is a
   literal, as the key field `{"prefix": "P", ...}`. Each other pattern stops the generation.
4. `Generator.select().selected` is the only source of constraints for the generation, for the
   STO-012 and STO-013 checks (`scripts/constraints.ts`), for the corpus checks
   (`scripts/corpus-constraints.ts`), for the constraint cases (`scripts/corpus-constraint-cases.ts`)
   and for `scripts/evaluate-content.ts`.
5. `scripts/constraint-reference.ts` (`keyFieldValues`) applies the pattern of a key field to each
   value. It gives the first group of a full match, or null.
6. `scripts/check-constraint-exclusions.ts` checks the exclusion list against its JSON Schema and
   checks that each item identifies one constraint (`identify`, `checkItems`).
7. `npm run corpus:cases` writes a failing input for each reportable entry. For a key field with a
   prefix, it writes the prefix and a value that the index does not hold, as it does for
   `oscal-leveraged-authorization-index-back-matter-resource-ssp`.
8. The coverage report counts a self-test for a scenario when a string literal in `scripts/*.ts`
   starts with the scenario identifier and `:` or a space. AGENTS.md (note 9) states this rule. The corpus checker
   fails when a case cites a scenario that no heading of the main specs holds.
9. `VERSION` is `0.13.0+oscal.1.2.3`. The latest release tag is `v0.12.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. The manifest entries of the three constraints give no failure for a link `#<uuid>` to a
   component of the index. They give one failure for a link to a component that the index does not
   hold.
2. The reference evaluator and the generated manifest apply the same corrected constraint, so the
   STO-012 and STO-013 checks cover the corrected entries.
3. Each new scenario has a self-test, and the corpus holds a valid document that each binding must
   accept.

**Non-Goals:**

1. A decision on the kind of change of a looser rule. Issue
   [#243](https://github.com/cairn-proofs/oscal-bindings-specs/issues/243) holds it, and the
   decision comment leaves it there.
2. A mechanical check of condition 2 of [STO-089] for each constraint of the metaschema. The checks
   verify the items of `corrected`, and a self-test shows the rule on each item (decision 7).
   "Every and only" in [STO-090] is a review rule, as "and no other constraint" is in [STO-008].
   Condition 2 names the `@href` of a `link`, so it selects exactly the three constraints of
   decision 1 in release 1.2.3. Three `index-has-key` constraints with the key field `@value` of a
   `prop` are not defective, because a `prop` `value` is not a fragment reference.
3. A change to `formal/benchmark-baseline.json`, `.agents/summary/`, or the figures in
   `formal/README.md` and `formal/REPORT.md`. The figures stay as a record of the last proof run.
   `npm run evaluator:bench` gates nothing, and the codebase-summary workflow regenerates the
   summary.

## Decisions

1. **The store corrects all three constraints.** The list `corrected` names
   `oscal-system-implementation-component-depends-on-link-index`,
   `oscal-index-system-implementation-component-uuid-service` and
   `oscal-system-implementation-validation-index`, each with the issue
   `https://github.com/usnistgov/OSCAL/issues/2303`. The list `excluded` loses
   `oscal-system-implementation-validation-index`. Source: items 1 to 3 of the decision comment.
2. **The exclusion list holds the corrections in a new list `corrected`.** Source: item 3 of the
   decision comment ("A record of each correction ... as STO-008 does for an exclusion") and step 3
   of the issue body ("The exclusion list records each correction").
   1. Alternative: a new file `constraint-corrections.json`. Rejected. It needs a new JSON Schema,
      a new check and a new generator input, and the issue puts the record in the exclusion list.
   2. Alternative: a member `correction` on an item of `excluded`. Rejected. [STO-010] drops each
      constraint that `excluded` lists, so the item would mean two opposite things.
3. **An item of `corrected` holds the identity of [STO-008] and `issue`, and no prefix.** [STO-091]
   fixes the correction to the prefix `#`, so a member that states it adds nothing. Source: tenet 3
   (smallest durable change), and the issue defines one case only.
4. **An item of `corrected` identifies a constraint among the `index-has-key` constraints only.**
   The `id` `oscal-index-system-implementation-component-uuid-service` names an `index` and an
   `index-has-key` constraint, so the identity of [STO-008] gives two constraints and the check
   fails. [STO-090] states that an item identifies one `index-has-key` constraint. Source: the
   shared `id` in the metaschema and the one-constraint rule of [STO-008] read together. The schema
   item of the module form allows only the kind `index-has-key`.
   1. Alternative: add `kind` to the `id` form of the identity. Rejected. It changes the identity of
      `excluded` and `cannot-fail` items too, for no current need.
5. **The format of the exclusion list stays 1, and `corrected` is required.** No binding reads the
   file. `manifest/1.2.3/README.md` states that a binding reads only `constraints.json`. The other
   two lists are required, and the same rule for the third list keeps the schema uniform. Source:
   manifest README and the current schema.
6. **`Generator.select()` applies the correction to the selected constraints.** For each item of
   `corrected`, `select()` replaces the constraint in `selected` with a copy. In the copy, each key
   field without a pattern gets the pattern `#(.*)`. The model stays unchanged. The `cannot-fail`
   set holds the copy when an item of `cannot-fail` names a corrected constraint, so that the
   identity of the set stays the identity of `selected`. `buildEntry` then writes the key field
   `{"prefix": "#", ...}` by its current rule (context item 3). The reference evaluator applies the
   same pattern by its current rule (context item 5). `#(.*)` is the pattern that NIST uses for the
   other three `index-has-key` constraints of the SSP module. Source: [STO-091], and context items 3
   to 5.
   1. Alternative: set the prefix on the entry after `buildEntry`. Rejected. The reference evaluator
      then applies the constraint as written. STO-013 fails, because the counts of failures differ,
      and STO-012 and STO-013 no longer check the corrected entries.
   2. Alternative: change the model in `loadModel`. Rejected. `check-constraint-exclusions.ts` and
      the STO-089 self-test must read the constraint as written.
7. **The checks of the list `corrected`.** `scripts/check-constraint-exclusions.ts` adds
   `corrected` to `Exclusions`, and `hasOpenKeyField` (true when a key field has no pattern) to
   `Row`. A new exported function `identifyCorrected(item, all)` returns the rows of kind
   `index-has-key` that `identify` gives for the item. `checkItems` adds these failures for each
   item of `corrected`:
   1. `[corrected] <item> identifies <n> index-has-key constraints, not 1`, when `n` is not 1.
   2. `[corrected] <item> has no key field without a pattern`, when the row has
      `hasOpenKeyField` false ([STO-090.02]).
   3. `[corrected] <item> is also in excluded`, when an item of `excluded` identifies the same row
      ([STO-090.01]).

   `Generator.select()` calls `identifyCorrected` and adds the same three failures to its list.
   Source: [STO-090]. The checks do not verify condition 2 of [STO-089] or that `corrected` is complete (non-goal 2). The self-test
   `STO-089.01` reads each item of `corrected` in release 1.2.3. It evaluates the constraint as
   written on a document with a link `#<uuid>` to a component of its index, and expects one
   failure.
8. **The schema of the list.** `manifest/constraint-exclusions.schema.json` adds `corrected` to
   `required` and `properties`, as an array of `corrected-item`. A `corrected-item` has the
   `identity` of the other items, the required `issue` with the current pattern, and no other
   member. The module form requires `kind` to be `index-has-key`. Source: [STO-090] and
   [STO-008].
9. **The valid corpus document.** A new input
   `corpus/1.2.3/documents/valid/system-security-plan-fragment-links.json` holds a minimal SSP that
   conforms to the schema. Its shape is the shape of the generated input
   `documents/invalid/constraints/oscal-system-implementation-component-depends-on-link-index.json`.
   Its `system-implementation` holds four components:
   1. `22222222-0000-4000-a000-000000000001`, of the `type` `this-system`, with four links: `depends-on` to
      `#22222222-0000-4000-a000-000000000002`, `uses-service` to
      `#22222222-0000-4000-a000-000000000003`, `validation` to
      `#22222222-0000-4000-a000-000000000004`, and `depends-on` to
      `22222222-0000-4000-a000-0000000000ff` with no `#`.
   2. `22222222-0000-4000-a000-000000000002`, of the `type` `software`.
   3. `22222222-0000-4000-a000-000000000003`, of the `type` `service`.
   4. `22222222-0000-4000-a000-000000000004`, of the `type` `validation`.

   The new case is `round-trip/system-security-plan-fragment-links`, with `document-type`
   `system-security-plan`, `expected` `expected/system-security-plan-fragment-links.json`, and the
   requirements `CNS-012.02` and `CNS-017.02`. Its note states that the corpus wrote the document
   for issue 258. The case goes after the last `round-trip` case of a valid document. Source: test
   cases 1 and 3 of the issue body, and item 6 of the proposal. The UUIDs are the UUIDs of the
   issue body.
10. **The generated constraint cases change.** `npm run corpus:cases` rewrites the failing inputs of
    `oscal-system-implementation-component-depends-on-link-index` and of the `index-has-key` entry
    `oscal-index-system-implementation-component-uuid-service` with an `href` that starts with `#`.
    It adds an input and a case for `oscal-system-implementation-validation-index`. These cases are
    test cases 2 and 4 of the issue body. Source: [STO-014] and context item 7.
11. **The self-tests.** Each name starts with its scenario identifier:
    1. `scripts/constraint-reference.ts`: `STO-089.01` (decision 7) and `STO-089.02`. `STO-089.02`
       shows that `oscal-leveraged-authorization-index-back-matter-resource-ssp` has the pattern
       `#(.*)` and gives no failure for a link `#<uuid>` to a resource of its index.
    2. `scripts/check-constraint-exclusions.ts`: `STO-090.01` and `STO-090.02`. One more test shows
       that an item of `corrected` passes when an `index` row and an `index-has-key` row share its
       `id`. Another test shows that an item of `corrected` without `issue` fails the schema.
    3. `scripts/constraints.ts`: `STO-091.01` to `STO-091.05`. Each test runs `evaluateManifest` on
       the generated entries, and `evaluate` of `constraint-reference.ts` on `selected`, for the
       document of decision 9 or a copy with one changed link. Both give the failures that the
       scenario states. One more test checks that the three entries have the key field
       `{"prefix": "#", "target": ["$[0]['href']"]}`, and that the manifest holds one entry for
       `oscal-system-implementation-validation-index`.
12. **The spec sync is the first task.** The self-tests and the corpus case cite scenarios that
    must be in the main specs (context item 8). In `openspec/specs/contract-store/spec.md`,
    `STO-089` goes after `STO-007`, and `STO-090` and `STO-091` go after `STO-008`. `STO-008` cites
    `STO-089`, `STO-090` cites `STO-008`, and `STO-091` cites `STO-090`, so this order meets the
    reading-order rule. The ledger `next` for `STO` becomes 92 in the same commit. Source: the
    specs rules of `openspec/config.yaml` and the precedent of the change
    `2026-12-14-align-oscal-version-rules-to-nist`.
13. **The text of `STO-008` gets a minimal rewording.** The exception adds 33 characters, and the
    old text has 497. The old sentence is "The contract store checks SHALL fail when an item
    identifies no constraint, or more than one". The new sentence is "The contract store checks
    SHALL fail for an item that does not". It follows the sentence that each item SHALL identify
    one constraint. The meaning stays the
    same. Source: the 500-character rule and the exception rule of `openspec/config.yaml`.
14. **`VERSION` stays `0.13.0+oscal.1.2.3`.** `0.13.0` is one minor step above the latest release,
    so it meets [STO-004] for each kind of change that #243 can decide. Source: [STO-004] and
    context item 9.
15. **The documents change.** `README.md` (line 91) changes "313 of 319" to "314 of 320" constraints and the percentage to
    match, because the manifest gains one reportable entry. `scripts/constraints.ts` changes the
    counts of its self-test "D5" from 319 and 233 to 320 and 234. `docs/constraint-manifest.md` states in step 1 (Select) that the
    generator corrects each constraint of `corrected`, and adds a section on the list. The table
    row of `constraint-exclusions.json` names the corrections. `manifest/1.2.3/README.md` item 2
    describes `corrected`. The two `DEVELOPING.md` sentences on the exclusion list name
    `corrected`. Source: these files describe each list of the exclusion list today.

## Error handling and validation

1. **The exclusion list.** `npm run exclusions:check` validates the file against its JSON Schema
   with `ajv`. A missing `corrected`, an item without `issue`, an `issue` outside
   `https://github.com/usnistgov/OSCAL/issues/<n>`, a module-form item with another kind, or an
   unknown member is a schema failure. The check prints each failure to stderr as
   `<file>: [schema] <path> <message>`, skips the item checks for that file, and exits with 1.
   The three item failures of decision 7 print as `<file>: <failure>` and exit with 1. Each failure
   is fatal for the check and needs a person to edit the file.
2. **The generation.** `npm run constraints:write` and `npm run constraints:check` get the failures
   of decision 7 from `select()`. `generate()` returns them, writes no manifest and exits with 1,
   as it does today for an item that identifies no constraint.
3. **The correction itself cannot fail.** `#(.*)` has the form that `buildEntry` accepts, so no new
   `GenerationError` is possible.
4. **The corpus.** `npm run corpus:check` fails when the reference evaluator gives a failure for
   the new valid document ([STO-014.02]). It also fails when a regenerated constraint case gives
   other failures than it lists ([STO-014.03]). The message names the case and the entry.

## Invariants

1. **An entry of a corrected constraint has the prefix `#`.** `Generator.select()` owns it. It is
   the one place where a constraint becomes an entry input. `constraints:check` (regeneration) and
   the STO-013 check (reference agreement) detect a break.
2. **`corrected` and `excluded` name no common constraint.** `check-constraint-exclusions.ts` owns
   it, because it is the check of the hand-edited file. `select()` repeats it, so the generation
   cannot drop a corrected constraint silently.

## Testability

1. Unit: the self-tests of decision 11 run with `npm run reference:self-test`,
   `npm run exclusions:self-test` and `npm run constraints:self-test`.
2. Integration: `npm run exclusions:check`, `npm run constraints:check`, `npm run corpus:check`,
   `npm run evaluator:corpus:check` and `npm run coverage:check` run on the real files.
3. Whole repository: `npm run check -- --formal` runs the proof harness of `formal/`, which reads
   `manifest/1.2.3/constraints.json` and the corpus cases. `npm run check` alone skips it when
   `formal/` is unchanged.

## Risks / Trade-offs

1. [A binding that pins `0.13.0` accepts a `depends-on` or `uses-service` link `#<uuid>` that it
   rejects today, and gives no failure for a link with a bare UUID.] → The decision comment
   accepts this behavior. Each binding gets the change with the pin-move issue.
2. [An item of `corrected` that does not meet condition 2 of [STO-089] passes the checks.] → The
   self-test `STO-089.01` evaluates each item of release 1.2.3 as written and fails when one item
   does not give the failure of the defect.
3. [NIST fixes the constraints with the pattern `#(.*)`.] → The check of decision 7 item 2 then
   fails for each item, and the store removes the items, as [STO-090] intends.

[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-008]: specs/contract-store/spec.md#requirement-sto-008-the-exclusion-list-names-each-defective-constraint-with-its-issue
[STO-010]: ../../specs/contract-store/spec.md#requirement-sto-010-the-manifest-holds-each-constraint-that-can-decide-validity
[STO-014]: ../../specs/contract-store/spec.md#requirement-sto-014-the-corpus-has-a-failing-case-for-each-reportable-entry
[STO-014.02]: ../../specs/contract-store/spec.md#scenario-sto-01402-a-valid-corpus-document-that-fails-an-entry
[STO-014.03]: ../../specs/contract-store/spec.md#scenario-sto-01403-a-failure-at-another-location
[STO-089]: specs/contract-store/spec.md#requirement-sto-089-an-index-has-key-constraint-whose-key-keeps-the-fragment-prefix-is-defective
[STO-090]: specs/contract-store/spec.md#requirement-sto-090-the-exclusion-list-names-each-corrected-constraint-with-its-issue
[STO-090.01]: specs/contract-store/spec.md#scenario-sto-09001-an-item-that-the-list-excluded-also-names
[STO-090.02]: specs/contract-store/spec.md#scenario-sto-09002-an-item-with-no-key-field-to-correct
[STO-091]: specs/contract-store/spec.md#requirement-sto-091-the-manifest-entry-of-a-corrected-constraint-removes-the-fragment-prefix
