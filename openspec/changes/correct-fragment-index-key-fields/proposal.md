# Proposal

## Why

[Issue #258](https://github.com/cairn-proofs/oscal-bindings-specs/issues/258) reports that two
`index-has-key` constraints of OSCAL 1.2.3 fail for each link to a component that exists, when the
`href` of the link is `#<uuid>`. The constraints are
`oscal-system-implementation-component-depends-on-link-index` (`depends-on` links) and
`oscal-index-system-implementation-component-uuid-service` (`uses-service` links). Each index holds
bare component UUIDs, and each key field `@href` has no `pattern`, so the key keeps the `#`.
[usnistgov/OSCAL#2303](https://github.com/usnistgov/OSCAL/issues/2303) reports the defect to NIST.

A System Security Plan that uses `#<uuid>`, the form that OSCAL documents for an internal reference,
fails `parse` in each binding. A consumer, `EasyDynamics/oscal-data-patterns`, must drop each such
failure in its own code.

The [decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/258#issuecomment-7752914369)
states that the store corrects all three constraints of #2303 by the intent of the standard, and
excludes none of them. The third constraint, `oscal-system-implementation-validation-index`, moves
from the list `excluded` to the corrections. Tenet 4 (close gaps now) supports this approach.

## What Changes

1. A new requirement [STO-089] adds a case of a defective constraint to [STO-007]. The case is an
   `index-has-key` constraint whose index holds bare UUIDs. Its key field keeps the `#` of a
   fragment reference that its target can select.
2. [STO-008] states that the list `excluded` does not list a constraint of [STO-089].
3. A new requirement [STO-090] adds the list `corrected` to
   `manifest/<release>/constraint-exclusions.json`. Each item names one constraint of [STO-089]
   with its `usnistgov/OSCAL` issue, as [STO-008] does for an exclusion. The store removes an item
   when NIST fixes the constraint.
4. A new requirement [STO-091] corrects the manifest entry of each listed constraint. Each key
   field without a pattern gets the prefix `#`, as in the other prefixed `index-has-key` entries
   ([CNS-012]).
5. The list `corrected` names the three constraints. `oscal-system-implementation-validation-index`
   leaves the list `excluded`, so the manifest gets an entry for it.
6. A link to a component that does not exist still fails each of the three entries. A link whose
   `href` has no `#` has no key and gives no failure ([CNS-012], [CNS-015]).
7. The corpus gets a valid System Security Plan with `depends-on`, `uses-service` and `validation`
   links to `#<uuid>` of components that exist. The generated failing cases of the three entries
   change to links with `#`.

The correction is a looser rule: `parse` accepts a document that each binding rejects today.
[STO-001] does not state the kind of such a change. Issue
[#243](https://github.com/cairn-proofs/oscal-bindings-specs/issues/243) holds that question, and
the decision comment leaves it there. This change does not decide it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: the new requirements [STO-089] (a key field that keeps the fragment prefix is
   defective), [STO-090] (the list `corrected`) and [STO-091] (the prefix `#` in the manifest
   entry). [STO-008] states the exception for a constraint of [STO-089].

## Impact

1. `openspec/specs/contract-store/spec.md`: the requirements above, at the sync.
2. `manifest/constraint-exclusions.schema.json` and `manifest/1.2.3/constraint-exclusions.json`:
   the new list `corrected`.
3. `scripts/check-constraint-exclusions.ts` and `scripts/constraints-lib.ts`: read and check the
   list (`scripts/constraints.ts` gets new self-tests and the counts of its self-test "D5", 320 and
   234), and apply the correction to the selected constraints. The reference evaluator gets the
   corrected constraints through `Generator.select()`, as it gets the selected constraints today.
4. `manifest/1.2.3/constraints.json`: regenerated. Two entries get the prefix `#`, and one entry is
   new.
5. `corpus/1.2.3/`: one new valid document and its case, and the regenerated constraint cases.
6. `README.md` (line 91, the count of covered constraints), `docs/constraint-manifest.md`,
   `manifest/1.2.3/README.md` and `DEVELOPING.md`: describe the list
   `corrected`.
7. `openspec/spec-ids.yaml`: `next` for `STO` goes from 89 to 92, in the sync commit.
8. `VERSION` stays `0.13.0+oscal.1.2.3`. The latest release is `v0.12.0+oscal.1.2.3`, so `0.13.0`
   meets [STO-004] for each kind of change that #243 can decide.
9. No change to a binding requirement, the evaluator, `formal/` or the templates. Each binding
   already applies a key-field prefix ([CNS-012]). A binding gets the corrected entries with the
   pin move after the release.

[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-007]: ../../specs/contract-store/spec.md#requirement-sto-007-a-constraint-that-cannot-work-as-written-is-defective
[STO-008]: specs/contract-store/spec.md#requirement-sto-008-the-exclusion-list-names-each-defective-constraint-with-its-issue
[STO-089]: specs/contract-store/spec.md#requirement-sto-089-an-index-has-key-constraint-whose-key-keeps-the-fragment-prefix-is-defective
[STO-090]: specs/contract-store/spec.md#requirement-sto-090-the-exclusion-list-names-each-corrected-constraint-with-its-issue
[STO-091]: specs/contract-store/spec.md#requirement-sto-091-the-manifest-entry-of-a-corrected-constraint-removes-the-fragment-prefix
[CNS-012]: ../../specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
