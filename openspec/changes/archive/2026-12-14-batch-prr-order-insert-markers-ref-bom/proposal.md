# Proposal

## Why

[Issue #232](https://github.com/cairn-proofs/oscal-bindings-specs/issues/232) groups three defects
of the contract and of the reference resolver. Each defect lets two readings of the contract give
different results, and no check of the store finds the difference.

1. [Issue #230](https://github.com/cairn-proofs/oscal-bindings-specs/issues/230): [PRR-033] does
   not state the order of two controls with equal `id` values under `ascending` or `descending`.
   [PRR-012] keeps both controls. A binding that reverses the `ascending` result swaps them, and
   the reference resolver does not.
2. [Issue #229](https://github.com/cairn-proofs/oscal-bindings-specs/issues/229): [PRR-038]
   counts an insert marker only in a markup value. `prune` in `scripts/profile-resolver.ts`
   matches the marker in each string. For a marker in a `prop` `value`, the reference resolver
   keeps a param that the contract prunes. No corpus case runs this path.
3. [Issue #221](https://github.com/cairn-proofs/oscal-bindings-specs/issues/221): [REF-009] skips
   a UTF-8 byte order mark to find the first byte. It does not state whether the JSON parse then
   accepts the mark. Bindings read the requirement in different ways.

Issues #230 and #229 come from the review of pull request #228. They edit the same capability,
the same reference resolver and the same corpus. Issue #221 is a wording fix of one requirement.

## What Changes

1. [PRR-033] states that controls with equal `id` values keep their `keep` order. The new
   scenario [PRR-033.06] states the example of issue #230 with `descending`.
2. [PRR-053] is a new requirement that defines a markup value as a string of a member of type
   `MarkupLine` or `MarkupMultiline`. [PRR-038] cites it and keeps its other text. The new scenario [PRR-038.04] states the example of issue
   #229: a marker in a `prop` `value` does not keep a loose param.
3. `prune` in `scripts/profile-resolver.ts` matches the insert marker only in the values of
   markup-typed members. It reads the markup-typed members from the vendored JSON schema. It has a
   self-test for [PRR-038.04].
4. [REF-009] states that the skip of the mark only selects JSON or YAML, and that RFC 8259 lets
   the JSON parse accept or reject the mark. The new scenario [REF-009.05] states that a mark
   followed by `{` selects JSON. This follows the decision comment of issue #221, which chooses
   neither option of the issue body.
5. Two new `resolve-profile` corpus cases check [PRR-033.06] and [PRR-038.04]. No corpus case
   checks [REF-009.05], because the outcome of the JSON parse differs between bindings. The
   self-test of `selectFormat` in `scripts/reference-resolver.ts` checks it.
6. `VERSION` stays `0.13.0+oscal.1.2.3`. The change adds scenarios and fixes the reference
   resolver, and `0.13.0` is not released yet.

## Capabilities

### New Capabilities

None. The new requirement [PRR-053] belongs to `profile-resolution`.

### Modified Capabilities

1. `profile-resolution`: [PRR-033] states the order of controls with equal `id` values, with the
   new scenario [PRR-033.06]. [PRR-038] cites the new requirement [PRR-053] and gets the new
   scenario [PRR-038.04]. [PRR-053] defines a markup value, with the scenario [PRR-053.01].
2. `reference-resolution`: [REF-009] states that the skip of a byte order mark only selects the
   format, with the new scenario [REF-009.05].

## Impact

1. `openspec/specs/profile-resolution/spec.md` and `openspec/specs/reference-resolution/spec.md`:
   the three requirements, at the sync.
2. `scripts/profile-resolver.ts`: `prune` matches the insert marker only in markup-typed members,
   with a self-test.
3. `scripts/reference-resolver.ts`: the existing self-test of a byte order mark before `{` gets
   the name of [REF-009.05].
4. `corpus/1.2.3/`: new inputs in `documents/resolution/`, two new cases in `cases.json`, and
   their generated expected catalogs in `expected/`.
5. `openspec/requirements.json` and `openspec/coverage.json`: regenerated.
6. `openspec/spec-ids.yaml`: `next` for `PRR` goes from 53 to 54, in the sync commit.
7. Bindings: a binding that reverses the `ascending` result, or that matches the marker in each
   string, fails a new corpus case. That work goes to the tracker of the binding. Each binding
   gets the usual pin-move issue after the release.

[PRR-012]: ../../specs/profile-resolution/spec.md#requirement-prr-012-keep-is-the-combination-rule
[PRR-033]: specs/profile-resolution/spec.md#requirement-prr-033-the-order-of-insert-controls
[PRR-033.06]: specs/profile-resolution/spec.md#scenario-prr-03306-equal-identifiers-in-descending-order
[PRR-053]: specs/profile-resolution/spec.md#requirement-prr-053-a-markup-value
[PRR-053.01]: specs/profile-resolution/spec.md#scenario-prr-05301-a-markup-member-and-a-non-markup-member
[PRR-038]: specs/profile-resolution/spec.md#requirement-prr-038-a-reference
[PRR-038.04]: specs/profile-resolution/spec.md#scenario-prr-03804-an-insert-marker-in-a-non-markup-string
[REF-009]: specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-009.05]: specs/reference-resolution/spec.md#scenario-ref-00905-a-byte-order-mark-before-a-json-target
