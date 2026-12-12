# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#223](https://github.com/cairn-proofs/oscal-bindings-specs/issues/223). The decision comments of
[issue #203](https://github.com/cairn-proofs/oscal-bindings-specs/issues/203),
[issue #207](https://github.com/cairn-proofs/oscal-bindings-specs/issues/207) and
[issue #215](https://github.com/cairn-proofs/oscal-bindings-specs/issues/215) fix the result of
each point. This design records how the store states those results.

1. The change is a contract clarification. It changes spec text, three corpus cases, the list of
   scenarios of one existing corpus case, generated indexes and `VERSION`. It changes no script, no
   template, no Dafny source and no evaluator.
2. The reference resolver `scripts/profile-resolver.ts` already gives both results of
   `profile-resolution`. It applies the `set-parameters` before the `alters` (the loop near the
   comment `PRR-039`). It checks each resolved catalog against the schema only (`schemaProblem`).
   The corpus check passes today on the 90 cases whose target fails the constraint manifest.
3. `openspec validate --all --strict` runs in `npm run check`. It fails for a requirement
   description of more than 500 characters. Before this change, [CNS-017] has 488 characters and
   [PRR-003] has 467, with its `Source` line.
4. `scripts/check-corpus.ts` fails when a case cites a scenario that no heading of the main specs
   holds. So the main specs must hold `PRR-003.03`, `PRR-051.01` and `PRR-051.02` before a corpus
   case cites them.

## Goals / Non-Goals

**Goals:**

1. Each of the three requirements states the result of its decision comment, and stays at 500
   characters or less.
2. The corpus detects a binding that applies the `alters` before the `set-parameters`.
3. Each new scenario has a check that `coverage:check` counts.

**Non-Goals:**

1. A change to the behavior of the reference resolver, the reference evaluator or the verified
   evaluator.
2. A change to the corpus README. Item 19 of the `resolve-profile` section already states the
   schema-only check, and it then agrees with [PRR-003] (decision of issue #215).

## Decisions

1. **[CNS-017] states the schema condition, and [CNS-008] and [CNS-012] do not change.** The new
   first sentence is "For a document, the entries give a result only if it conforms to the schema." It limits the condition to a document, so the element evaluation of [CNS-018] keeps no schema condition. Source:
   the decision comment of issue #203. Alternatives: a rule for each node type that is not a
   string, or a corpus case for it. The decision comment rejects both. No document that conforms
   to the schema can give such a node, and a corpus case would expect a schema failure.
2. **The other text of [CNS-017] gets shorter words, with no change of intent.** Source: the
   decision comment puts the sentence in [CNS-017], and `openspec/config.yaml` limits a
   requirement to 500 characters. The two read together leave only a rewrite. The OpenSpec
   default is to keep a modified requirement whole, but the project rule has precedence. The
   rewrite keeps the meaning of "meets" and the document context queries. It keeps the location
   of [CNS-024] of the target node, or of the context node. It keeps the limit of one failure for
   one location, or for one location and one key. The alternative, a new requirement for the
   sentence, contradicts the decision comment.
3. **[PRR-051] states the order of the two members of `modify`.** The `set-parameters` apply
   before the `alters`. Source: the second decision comment of issue #207, which replaces the
   first. The first limited the params that a `set-parameter` can target, and it left open whether
   a `remove` acts on the content that a `set-parameter` adds. [PRR-018] and [PRR-039] do not
   change. The NIST specification states no order. Its `remove-directive` requires that a matching
   object is removed from the output, and this order gives that result. The NIST XSLT resolver is
   not a precedent for the `remove`: its `param` template applies no `alter`
   ([usnistgov/OSCAL#1859](https://github.com/usnistgov/OSCAL/issues/1859)), so it removes no
   param and no content of a param. It does agree for a param that an `alter` adds.
4. **Two new cases check [PRR-051].** Both import `https://example.org/rp-modify.json` with
   `include-all`, and both copy the other fields of `resolve-profile/set-missing`.
   `resolve-profile/set-added-param` checks [PRR-051.01]. Its `modify` holds one `set-parameter`
   with the `param-id` `p2` and the `values` `["v"]`, and one `alter` for `ac-1` that adds
   `params: [{ "id": "p2", "label": "added" }]`. `rp-modify.json` has no param `p2`.
   `resolve-profile/set-then-remove` checks [PRR-051.02]. Its `set-parameter` adds to
   `ac-1_prm_1` a prop with the `name` `foo`, and its `alter` for `ac-1` removes `by-name` `foo`.
   `npm run corpus:write` writes the two expected catalogs from the reference resolver.
5. **[PRR-003] states the schema-only check of each target.** Source: the decision comment of
   issue #215. "Each target" covers each profile that an import resolves, at each level of the
   chain. Decision 7 adds a case with a profile target that fails the manifest. The reason is that the operation resolves a profile target with the same rule. [REF-009]
   and [REF-010] do not change, so `resolve-import` keeps the full check. The new sentences make
   an exception to the check of [REF-010] and state it in [PRR-003] itself, where the exception
   applies.
6. **The other text of [PRR-003] gets shorter words, with no change of intent.** Source: the
   decision comment adds a sentence to [PRR-003], and `openspec/config.yaml` limits a requirement
   to 500 characters. The rewrite keeps document order, and [REF-010] with the base URI of the
   profile and the resolver. It keeps the target types of [REF-004]. It keeps the rule that a
   profile target resolves first, with its own base URI and the same resolver. The requirement
   has 499 characters with its `Source` line.
7. **[PRR-003.03] cites the existing case `resolve-profile/basic` and a new case
   `resolve-profile/chain-target-fails-manifest`.** Source: the decision comment of issue #215,
   as the user amended it after review: a new corpus case is now needed. The reason is that no
   existing case has a profile target that fails the manifest, so a binding that rejects only such
   a target would pass every check. `basic` has a catalog target `rp-basic.json` that conforms to
   the schema and fails the entry `oscal-catalog-control-require-statement-when-appropriate`, and
   it expects the resolved catalog. The task adds `PRR-003.03` to its `requirements`. The new case
   copies `resolve-profile/chain` (input `rp-profile-chain.json`, which meets the manifest), and
   its resolver table maps `https://example.org/rp-profile-chain-b.json` to the new file
   `documents/resolution/rp-profile-chain-fails-manifest.json`, and
   `https://example.org/rp-basic.json` to `rp-basic.json`. The new file is a profile with the
   `uuid` `00000000-0000-4000-8000-0000000010d0`, which no corpus document uses. It imports
   `https://example.org/rp-basic.json` with `include-all`, and its `modify` holds one `alter` for
   `ac-1` with one `add` that holds one prop with the `name` `not-allowed` and the `value` `x`.
   That prop name fails the entry `oscal-profile-modify-alter-prop-name-values`, and the file
   conforms to the schema. The checker applies the manifest to the `input` of a case only, not to
   the files of the resolver table, so the case passes the corpus check. Its `requirements` is
   `["PRR-003.03"]`, and `expected-requests` lists the two URIs in the order of `chain`.
   `npm run corpus:write` writes `expected/resolve-profile-chain-target-fails-manifest.json`. The
   case expects the resolved catalog.
8. **The main specs are synced by hand before the corpus edits.** Source: context item 4. The
   change is then archived with `openspec archive --skip-specs`, as the previous change did. The
   change adds [PRR-051], so the next `PRR` number of `openspec/spec-ids.yaml` is 52.
9. **`VERSION` becomes `0.13.0+oscal.1.2.3`.** Source: [STO-001.04] makes a change that adds a
   corpus case or newly specified behavior, and changes no existing contract, an addition. This
   change adds corpus cases and states results in [PRR-003], [PRR-051] and [CNS-017]. The decision
   comments say the change is not a break and that no binding changes, and they do not set the
   increment. The latest release is `v0.12.0+oscal.1.2.3`, so `releases:check` accepts the minor
   step.

## Error handling and validation

The change adds no operation and no input to the store tooling. The existing checks catch each
failure of the implementation:

1. A requirement over 500 characters: `npm run validate` fails. The fix is a shorter text with the
   same intent.
2. A case that cites a scenario before the sync: `npm run corpus:check` fails with "names no
   heading in the specs". The fix is the task order.
3. An input that fails the schema or the constraint manifest: `npm run corpus:check` fails for the
   case. The input of a `resolve-profile` case must meet both.
4. An expected catalog that differs from the reference result: `npm run corpus:check` fails until
   `npm run corpus:write` runs.
5. A new scenario with no check: `npm run coverage:check` fails until the case cites it and
   `npm run coverage:write` runs.

## Testability

1. [PRR-051.01] and [PRR-051.02]: one new corpus case each. The corpus check runs the reference
   resolver on it, with each value of the YAML flag. Each binding runs it through its conformance
   runner.
2. [PRR-003.03]: the existing case `resolve-profile/basic` (catalog target) and the new case
   `resolve-profile/chain-target-fails-manifest` (profile target in a chain). A binding that checks
   a target against the constraint manifest reports a parse error and fails the case.
3. [CNS-017]: the change adds no scenario. The existing scenarios keep their checks. The new
   sentence states a condition that no conforming caller can violate, so it has no test.

## Risks / Trade-offs

1. [A binding that applies the `alters` first now fails the new cases] → This is the purpose of the
   cases. The TypeScript and Python bindings apply the `set-parameters` first, so neither changes.
2. [A later fixture edit makes `rp-basic.json` meet the constraint manifest] → [PRR-003.03] then
   loses its meaning without a failed check. Task 2.2 confirms the failure with the reference
   evaluator, and the new case and the other cases whose target fails the manifest keep the rule in
   use.
3. [The rewrite of [CNS-017] or [PRR-003] changes intent] → Decisions 2 and 6 list each rule that
   the rewrite keeps. The reviewer compares the two texts.

## Migration Plan

No binding changes. After the release, each binding gets the usual pin-move issue.

[CNS-008]: ../../specs/constraint-validation/spec.md#requirement-cns-008-an-allowed-values-entry-checks-the-value-against-its-applicable-set
[CNS-012]: ../../specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-017]: specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-018]: ../../specs/constraint-validation/spec.md#requirement-cns-018-an-element-meets-the-manifest-when-no-entry-that-it-can-decide-fails
[CNS-024]: ../../specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node
[PRR-003]: specs/profile-resolution/spec.md#requirement-prr-003-each-import-resolves-as-ref-010-states
[PRR-003.03]: specs/profile-resolution/spec.md#scenario-prr-00303-a-target-that-fails-the-constraint-manifest
[PRR-018]: ../../specs/profile-resolution/spec.md#requirement-prr-018-set-parameter-finds-its-target
[PRR-051]: specs/profile-resolution/spec.md#requirement-prr-051-set-parameters-apply-before-alters
[PRR-051.01]: specs/profile-resolution/spec.md#scenario-prr-05101-a-param-that-an-alter-adds
[PRR-051.02]: specs/profile-resolution/spec.md#scenario-prr-05102-a-remove-of-a-prop-that-a-set-parameter-adds
[PRR-039]: ../../specs/profile-resolution/spec.md#requirement-prr-039-the-order-of-alters
[REF-004]: ../../specs/reference-resolution/spec.md#requirement-ref-004-each-import-reference-allows-document-types
[REF-009]: ../../specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-010]: ../../specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
[STO-001.04]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
