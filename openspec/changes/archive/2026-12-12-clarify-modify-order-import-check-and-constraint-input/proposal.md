# Proposal

## Why

[Issue #223](https://github.com/cairn-proofs/oscal-bindings-specs/issues/223) groups three
contract issues. In each one, the contract text leaves a result unstated, or the text and the
corpus disagree. Two bindings that each follow the contract can then give different results for
the same input.

1. [Issue #203](https://github.com/cairn-proofs/oscal-bindings-specs/issues/203): [CNS-008] and
   [CNS-012] state no result for a target node or a key value that is not a string. The decision
   comment finds that no such node can reach the entries, because the entries give a result only for a
   document that conforms to the schema. [CNS-017] does not state that condition.
2. [Issue #207](https://github.com/cairn-proofs/oscal-bindings-specs/issues/207): the contract does
   not state the order of the `set-parameters` and the `alters`. The two orders give different
   catalogs, and [PRR-018.02] makes the difference silent.
3. [Issue #215](https://github.com/cairn-proofs/oscal-bindings-specs/issues/215): [PRR-003] resolves
   each import as [REF-010] states, so a binding checks each target against the constraint
   manifest. The corpus README checks each target against the schema only. In 90 of the 102
   `resolve-profile` cases, a target fails the constraint manifest.

Each change follows the decision comment of its issue.

## What Changes

1. [CNS-017] states that, for a document, the entries give a result only if it conforms to the schema. The
   other text of [CNS-017] gets shorter words, with no change of intent, so that the requirement
   stays at 500 characters or less. [CNS-008] and [CNS-012] do not change. The change adds no
   corpus case (decision of issue #203).
2. The new requirement [PRR-051] states that the `set-parameters` apply before the `alters`. So a
   `set-parameter` does not change a param that an `alter` adds, and a `remove` acts on the params
   as the `set-parameters` leave them. [PRR-018] and [PRR-039] do not change.
3. Two new `resolve-profile` corpus cases check the order. In one, an `alter` adds a param that a
   `set-parameter` names. In the other, an `alter` removes a prop that a `set-parameter` adds.
4. [PRR-003] states that the operation checks each import target against the schema only. It also
   states that a target that fails the constraint manifest is not an error. The other text of [PRR-003]
   gets shorter words, with no change of intent, so that it stays at 500 characters or less.
   [REF-009] and [REF-010] do not change, so `resolve-import` keeps the full check.
5. The new scenario [PRR-003.03] uses the existing case `resolve-profile/basic`, whose catalog
   target `rp-basic.json` conforms to the schema and fails the constraint manifest. A second new
   corpus case, `resolve-profile/chain-target-fails-manifest`, has a profile target that conforms
   to the schema and fails an entry, and a nested import that resolves. Reason: the user amended
   the #215 decision after review.
6. `VERSION` gets a minor increment. The change adds a corpus case and states new results, so
   [STO-001.04] makes it an addition, not a fix. The decision comments say that the change is not a
   break and that no binding changes. They do not set the increment.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `constraint-validation`: [CNS-017] states the schema condition of the entries.
2. `profile-resolution`: the new requirement [PRR-051], with the scenarios [PRR-051.01] and
   [PRR-051.02]. [PRR-003] states the check of an import target, with the new scenario
   [PRR-003.03].

## Impact

1. `openspec/specs/constraint-validation/spec.md` and `openspec/specs/profile-resolution/spec.md`:
   the three requirements, at the sync.
2. `corpus/1.2.3/`: three new profile inputs in `documents/resolution/`, three new cases in
   `cases.json`, their generated expected catalogs in `expected/`, and the scenario `PRR-003.03` in the
   `requirements` of `resolve-profile/basic`.
3. `openspec/requirements.json` and `openspec/coverage.json`: regenerated.
4. `openspec/spec-ids.yaml`: the next `PRR` number is 52.
5. `VERSION`: `0.13.0+oscal.1.2.3`.
6. Bindings: no change of behavior. The TypeScript and Python bindings already apply the
   `set-parameters` before the `alters`, and already check `resolve-profile` targets against the
   schema only. Each binding gets the usual pin-move issue after the release.

[CNS-008]: ../../specs/constraint-validation/spec.md#requirement-cns-008-an-allowed-values-entry-checks-the-value-against-its-applicable-set
[CNS-012]: ../../specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[PRR-003]: ../../specs/profile-resolution/spec.md#requirement-prr-003-each-import-resolves-as-ref-010-states
[PRR-003.03]: specs/profile-resolution/spec.md#requirement-prr-003-each-import-resolves-as-ref-010-states
[PRR-018]: ../../specs/profile-resolution/spec.md#requirement-prr-018-set-parameter-finds-its-target
[PRR-051]: specs/profile-resolution/spec.md#requirement-prr-051-set-parameters-apply-before-alters
[PRR-051.01]: specs/profile-resolution/spec.md#scenario-prr-05101-a-param-that-an-alter-adds
[PRR-051.02]: specs/profile-resolution/spec.md#scenario-prr-05102-a-remove-of-a-prop-that-a-set-parameter-adds
[PRR-018.02]: ../../specs/profile-resolution/spec.md#scenario-prr-01802-no-param-with-the-id
[PRR-039]: ../../specs/profile-resolution/spec.md#requirement-prr-039-the-order-of-alters
[REF-009]: ../../specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-010]: ../../specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
[STO-001.04]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
