# Proposal

## Why

[Issue #227](https://github.com/cairn-proofs/oscal-bindings-specs/issues/227) groups six defects
of the `profile-resolution` requirements. In each one, the contract leaves a rule open. Two
bindings that each follow the contract can then give different catalogs, and no `resolve-profile`
corpus case finds the difference.

1. [Issue #210](https://github.com/cairn-proofs/oscal-bindings-specs/issues/210): [PRR-032] does
   not state the source when more than one included group has the `id` of a custom group.
2. [Issue #211](https://github.com/cairn-proofs/oscal-bindings-specs/issues/211): [PRR-033] does
   not state whether `ascending` and `descending` sort the nested selected controls.
3. [Issue #212](https://github.com/cairn-proofs/oscal-bindings-specs/issues/212): [PRR-023] and
   [PRR-048] do not state the effect of the `title` of an `add` with a `by-id`.
4. [Issue #213](https://github.com/cairn-proofs/oscal-bindings-specs/issues/213): [PRR-029] does
   not state the position of a resource that replaces an earlier resource.
5. [Issue #214](https://github.com/cairn-proofs/oscal-bindings-specs/issues/214) and
   [issue #216](https://github.com/cairn-proofs/oscal-bindings-specs/issues/216): [PRR-046] does
   not state which controls and groups are roots of pruning.

Each change follows the decision comment of its issue. A decision comment replaces the proposal
in the body of its issue.

## What Changes

1. [PRR-032] states that the operation copies the members of each included group with the `id`
   of the custom group, in import order and then in document order. So the last of them that has
   a `title` or a `class` gives it, and the array items of each come after the items before them.
   The new scenario [PRR-032.03] states the example of the decision comment of issue #210.
2. [PRR-033] states that `ascending` and `descending` also sort the selected controls that are
   nested in each selected control. The new scenario [PRR-033.05] states the example of issue
   #211.
3. The new requirement [PRR-052] states the `title` of an `add` with a `by-id`. For `starting`
   and `ending`, it replaces the `title` of the target. The operation ignores it when the model of
   the target has no `title`, as for a param. For `before` and `after`, the operation ignores it.
   [PRR-023] and [PRR-048] do not change. The scenarios are [PRR-052.01], [PRR-052.02] and
   [PRR-052.03].
4. [PRR-029] states that the later resource takes the position of the earlier resource, for each
   `merge`. The new scenario [PRR-029.05] states the example of issue #213.
5. [PRR-046] replaces the condition "an import explicitly included it" with "it is a control or a
   group of the result". It states that a control does not hold its nested controls, and that a
   group does not hold its `params`, `controls` or `groups`. It states that "reachable" means
   through references. The new scenarios are [PRR-046.03], [PRR-046.04] and [PRR-046.05].
6. Nine new `resolve-profile` corpus cases check the nine new scenarios, one case for each.
7. The reference resolver `scripts/profile-resolver.ts` changes for [PRR-032] and [PRR-052], with
   self-tests. It already gives the results of [PRR-029], [PRR-033] and [PRR-046].
8. `VERSION` stays `0.13.0+oscal.1.2.3`. The change is an addition, and `0.13.0` is not released
   yet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `profile-resolution`: [PRR-029], [PRR-032], [PRR-033] and [PRR-046] state the open rules,
   each with one or more new scenarios. The new requirement [PRR-052] states the `title` of an
   explicit `add`.

## Impact

1. `openspec/specs/profile-resolution/spec.md`: the six requirements, at the sync.
2. `scripts/profile-resolver.ts`: `buildCustomGroup` takes each matching included group, and
   `addToControl` applies the `title` of an explicit `add` for `starting` and `ending`. Each
   change has a self-test.
3. `corpus/1.2.3/`: new inputs in `documents/resolution/`, nine new cases in `cases.json`, and
   their generated expected catalogs in `expected/`.
4. `openspec/requirements.json` and `openspec/coverage.json`: regenerated.
5. `openspec/spec-ids.yaml`: the next `PRR` number is 53.
6. Bindings: the TypeScript binding changes its behavior for [PRR-032], [PRR-033], [PRR-046] and
   [PRR-052], as the decision comments state. That work goes to the tracker of the
   binding. Each binding gets the usual pin-move issue after the release.

[PRR-023]: ../../specs/profile-resolution/spec.md#requirement-prr-023-an-add-with-by-id-applies-to-one-object
[PRR-029]: specs/profile-resolution/spec.md#requirement-prr-029-back-matter
[PRR-029.05]: specs/profile-resolution/spec.md#scenario-prr-02905-a-replaced-resource-keeps-its-position
[PRR-032]: specs/profile-resolution/spec.md#requirement-prr-032-a-custom-group-with-an-included-group
[PRR-032.03]: specs/profile-resolution/spec.md#scenario-prr-03203-two-included-groups-with-the-id
[PRR-033]: specs/profile-resolution/spec.md#requirement-prr-033-the-order-of-insert-controls
[PRR-033.05]: specs/profile-resolution/spec.md#scenario-prr-03305-nested-controls-in-ascending-order
[PRR-046]: specs/profile-resolution/spec.md#requirement-prr-046-a-reference-that-counts
[PRR-046.03]: specs/profile-resolution/spec.md#scenario-prr-04603-an-ancestor-control
[PRR-046.04]: specs/profile-resolution/spec.md#scenario-prr-04604-a-kept-group
[PRR-046.05]: specs/profile-resolution/spec.md#scenario-prr-04605-a-param-of-a-kept-group
[PRR-048]: ../../specs/profile-resolution/spec.md#requirement-prr-048-an-explicit-add-before-or-after-the-target
[PRR-052]: specs/profile-resolution/spec.md#requirement-prr-052-the-title-of-an-explicit-add
[PRR-052.01]: specs/profile-resolution/spec.md#scenario-prr-05201-a-title-inside-a-part
[PRR-052.02]: specs/profile-resolution/spec.md#scenario-prr-05202-a-title-for-a-param
[PRR-052.03]: specs/profile-resolution/spec.md#scenario-prr-05203-a-title-after-a-part
