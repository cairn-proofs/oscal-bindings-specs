# Proposal

## Why

[CNS-018] excludes each `index` and `index-has-key` entry from element validation, by kind
(#301). Some of these entries read an index that the element type holds in full. An example is a
`system-implementation` element with two components that have the same `uuid`, or with a
`depends-on` link to no component. Element validation then reports the element as valid, and
`Parse` reports both faults for a system security plan that holds the same element. A consumer
that validates element by element cannot find these faults.

## What Changes

1. [CNS-018] in `constraint-validation` drops the exclusion by kind. An element meets the
   manifest when no entry gives a failure for it with the element context queries of its type.
   For an element, the index of [CNS-014] holds the keys of the target nodes in the element. The
   current rule stays: an entry without element context queries for the type gives no failure.
   Two new scenarios state the two faults of the issue. Scenario CNS-018.01 names the element type
   `responsible-party`, because a `metadata` element that holds a reference to a party and no
   party now fails.
2. The `contract-store` spec splits [STO-068]. STO-068 keeps its header, its six scenarios and
   its general rule, and states that a later requirement gives the exceptions. A new requirement
   STO-127 holds the exception for `allowed-values` entries, moved from STO-068 with the same meaning, and a
   new exception for the index kinds. An `index` or `index-has-key` entry has element context
   queries for a type only when the type can hold a context node of the entry, its index is not
   partial, and the type can hold a context node of each `index` entry with its name. The split keeps STO-068 under the limit of 500 characters
   that `openspec validate --strict` sets. The manifest JSON Schema does not change.
3. The generator `scripts/constraints-lib.ts` applies the rule. The regenerated
   `manifest/1.2.3/constraints.json` loses the element context queries of 255 pairs of an index
   entry and an element type. It keeps them for 365 pairs in 21 element types, for example
   `system-implementation`, `metadata`, `catalog`, `back-matter` and each model and document
   type.
4. The manifest evaluator (`scripts/constraints-manifest.ts`), the reference checks
   (`scripts/constraints-check.ts`) and the corpus element failures
   (`scripts/corpus-constraints.ts`) drop the exclusion by kind.
5. The corpus gets two `validate-element` cases for a `system-implementation` element: one with
   two components that have the same `uuid`, and one with a `depends-on` link to no component.
   Each expects the failure that `Parse` reports for the same element.
6. `docs/evaluator.md` and `docs/constraint-manifest.md` state the new rule. The verified evaluator
   does not change.

**BREAKING** for consumers of element validation: an element that is valid now can become
invalid. Examples are a `system-implementation` with a duplicate component `uuid` and a `metadata`
element with a responsible party that names a role that the metadata does not define.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `constraint-validation`: CNS-018 drops the exclusion of the index kinds, defines the index of
   an element, and gets two scenarios.
2. `contract-store`: STO-068 moves its exception for `allowed-values` entries to a new STO-127,
   which also gets the exception for the index kinds and three scenarios.

## Impact

1. Specs: `openspec/specs/constraint-validation/spec.md` and `openspec/specs/contract-store/spec.md`.
   The requirement index `openspec/requirements.json` does not change, because CNS-018 keeps its
   title and the index holds no `contract-store` requirement.
   `openspec/coverage.json` gets 5 scenarios (985 to 990). The ledger `openspec/spec-ids.yaml`
   gets `next: 128` for `STO`.
2. Manifest: `manifest/1.2.3/constraints.json` is regenerated.
3. Tooling: `scripts/constraints-lib.ts`, `scripts/constraints-manifest.ts`,
   `scripts/constraints-check.ts`, `scripts/corpus-constraints.ts` and the self-tests in
   `scripts/constraints.ts`.
4. Corpus: `corpus/1.2.3/cases.json` (630 to 632 cases), two inputs in `corpus/1.2.3/elements/`,
   their entries in `corpus/1.2.3/document-register.yaml`, and the generated
   `corpus/1.2.3/elements/README.md`.
5. Documents: `docs/evaluator.md` and `docs/constraint-manifest.md`.
6. Bindings: each binding changes its element validation after it moves its pin. The Go binding
   changes its own requirement CEV-010, its scenario CEV-010.04 and `buildElementEntries` in its
   repository. `VERSION` stays `0.14.0+oscal.1.2.3`, because the unreleased version already has a
   minor increment over `v0.13.0+oscal.1.2.3`.

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-018]: ../../specs/constraint-validation/spec.md#requirement-cns-018-an-element-meets-the-manifest-when-no-entry-that-it-can-decide-fails
[STO-068]: ../../specs/contract-store/spec.md#requirement-sto-068-each-entry-of-the-constraint-manifest-holds-three-groups-of-queries
