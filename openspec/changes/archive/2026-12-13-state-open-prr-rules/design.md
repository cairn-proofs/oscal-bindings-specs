# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#227](https://github.com/cairn-proofs/oscal-bindings-specs/issues/227). The decision comments of
issues [#210](https://github.com/cairn-proofs/oscal-bindings-specs/issues/210),
[#211](https://github.com/cairn-proofs/oscal-bindings-specs/issues/211),
[#212](https://github.com/cairn-proofs/oscal-bindings-specs/issues/212),
[#213](https://github.com/cairn-proofs/oscal-bindings-specs/issues/213),
[#214](https://github.com/cairn-proofs/oscal-bindings-specs/issues/214) and
[#216](https://github.com/cairn-proofs/oscal-bindings-specs/issues/216) fix the result of each
rule. This design records how the store states those results and checks them.

1. The change is a contract change. It changes spec text, the reference resolver, corpus inputs,
   corpus cases, and generated indexes. It changes no template, no Dafny source, no evaluator and
   no manifest.
2. The reference resolver `scripts/profile-resolver.ts` already gives three of the results:
   1. `runInsertControls` sorts the children at each depth with the same comparison as the top
      level ([PRR-033]).
   2. `mergeResources` replaces a resource at the index of the earlier resource ([PRR-029]).
   3. `prune` takes each control and each group of the result as a root. `stringsOf` skips the
      `controls` of a control, and the `params`, `controls` and `groups` of a group ([PRR-046]).
3. The reference resolver gives two results that the decisions change:
   1. `buildCustomGroup` stops at the first included group with the `id` of the custom group
      ([PRR-032]).
   2. `addToControl` ignores the `title` of an `add` with a `by-id` in all positions ([PRR-052]).
4. `openspec/config.yaml` limits a requirement to 500 characters. `openspec validate --strict`
   in `npm run check` applies the limit to the main specs after the sync. Before this change,
   [PRR-029] has 495 characters, [PRR-032] has 473, [PRR-046] has 486 and [PRR-023] has 355, with
   the `Source` line.
5. `scripts/check-corpus.ts` fails when a case cites a scenario that no heading of the main specs
   holds. So the main specs must hold the new scenarios before a corpus case cites them.
6. `corpus:check` checks the `input` of a case against the schema and the constraint manifest. It
   does not check the files of the resolver table.

## Goals / Non-Goals

**Goals:**

1. Each of the six rules has a statement in the spec, a scenario, and a `resolve-profile` corpus
   case that a binding with another reading fails.
2. The reference resolver gives each stated result, and `corpus:check` passes.

**Non-Goals:**

1. A change to the NIST reading of any rule that the decision comments do not name.
2. A change to a binding. Each binding change goes to the tracker of that binding.

## Decisions

1. **[PRR-032] copies each included group with the `id`.** The operation copies each such group
   in turn, in import order and then in document order. So the `title` and `class` come from the
   last copied group that has that member (a group with no `class` leaves the `class` as it is), and the array items follow the custom items and then each
   group in that order. Source: the decision comment of issue #210, which replaces the proposal in
   its body. Its loose params are held as for one source group, because [PRR-011] holds each
   param that stays in a group.
2. **[PRR-032] gets shorter words, with no change of intent.** "replace those that the custom
   group holds" becomes "replace those of the custom group". The requirement has 488 characters.
   Source: `openspec/config.yaml` limits a requirement to 500 characters, and the decision adds
   text to [PRR-032]. The same reason held for [PRR-003] in the change
   `clarify-modify-order-import-check-and-constraint-input`.
3. **[PRR-033] sorts the nested selected controls too.** Source: the decision comment of issue
   #211. One corpus case checks `ascending`. A case for `descending` is not added. Reason:
   [PRR-033] states one rule for both orders in one sentence, and the reference resolver uses one
   comparison for both. Its self-test `PRR-033: descending order across imports, by code point`
   already checks `descending`.
4. **[PRR-052] holds the `title` rule of issue #212, and [PRR-023] and [PRR-048] do not change.**
   The decision comment allows the rule in [PRR-023] and [PRR-048], or in one new requirement.
   With the rule, [PRR-023] has 533 characters. The OpenSpec rule for a MODIFIED requirement
   forbids a cut of existing text only to meet the length. So the new requirement is the only
   option that meets both rules. [PRR-052] goes after [PRR-048] at the sync, because it cites
   [PRR-034] and [PRR-048].
5. **A part target with no `title` gets the `title` of the `add`.** Source: the decision comment
   of issue #212 ignores the `title` only for a target whose kind has no `title` (a param, a prop
   or a link). NIST `req-modify-alter-add-explicit-inside` requires the contents inside the
   target for `starting` and `ending`. So [PRR-052] says "replace the `title` of the target, or
   give the target one". In the reference resolver, a target has a `title` in its model when
   `found.key` is `parts` or `controls`. A prop or a link has no `id`, so `findInControl` never
   gives one as a target.
6. **[PRR-052] has no scenario for a group-like target.** Source: the decision comment of issue
   #212 leaves this to the design. [PRR-023] limits the target to an object inside the control,
   and no group is inside a control. A nested control target uses the same rule as a part target.
7. **[PRR-029] states the position, for each `merge`.** Source: the decision comment of issue
   #213. The sentence becomes "A resource SHALL replace an earlier resource of the same `uuid`,
   at the position of the earlier one, for each `merge`." The requirement has 490 characters. One
   corpus case uses the default `flat` merge. No `as-is` case is added. Reason: the rule does not
   depend on the `merge`, and `mergeResources` runs once for each merge mode.
8. **[PRR-046] lists the roots as one condition, and the list gets shorter words.** Source: the
   decision comments of issues #214 and #216. Condition 2 becomes "It is a control or a group of
   the result". Conditions 3 and 4 become one condition for `custom` and `modify`. Condition 5
   becomes "A reference of [PRR-038] that counts names it", which states "reachable through
   references" without the word. Condition 1 uses the term `keep` `always` of [PRR-029]. Two
   sentences after the list state what a control and a group do not hold. The requirement has 494
   characters. Reason for the shorter words: the 500-character limit, as in decision 2. The
   decisions put the roots in the list, so a new requirement is not an option.
9. **[PRR-046] does not state that a discarded group adds no root.** "of the result" states it. A
   flat merge discards groups ([PRR-013]), so the result holds no group. The case
   `resolve-profile/prune-ancestor` of decision 11 checks it. Source: proposed default 2 of the
   decision comment of issue #216.
10. **The corpus cases for [PRR-046] use one `rel` only.** Each new link has `rel` `reference`.
    Reason: [PRR-038] defines a reference as a `#<id>` text in any string, so `rel` has no part
    in it. The decision comment of issue #214 leaves this to the design.
11. **Nine new cases, one for each new scenario.** Each case copies the fields of
    `resolve-profile/custom-title`: `base-uri` `https://example.org/p/profile.json`, `timestamp`
    `2026-01-02T00:00:00Z`, and a resolver table that maps `https://example.org/<file>` to
    `documents/resolution/<file>`. Each new file has the next free `uuid` of the form
    `00000000-0000-4000-8000-0000000010xx`, from `10d2`. The new resources use the `uuid` values
    `00000000-0000-4000-8000-0000000000e4` to `...e6`, which no corpus document uses.
    `npm run corpus:write` writes each expected catalog from the reference resolver.

| Case | Scenario | Inputs | Expected result |
|---|---|---|---|
| `resolve-profile/custom-two-sources` | [PRR-032.03] | Imports `rp-custom-source.json` (`g1`, `title` `G1`, `class` `c1`, prop `p2`, control `ac-1`) and the new `rp-custom-source-b.json` (`g1`, `title` `G1-b`, prop `p3`, control `ac-9`), each with `include-all`. `custom` holds `g1` with `title` `Custom`, prop `p1` and `insert-controls` with `include-all`. | `g1` has `title` `G1-b`, `class` `c1`, props `p1`, `p2`, `p3`, and controls `ac-1`, `ac-9` |
| `resolve-profile/nested-order` | [PRR-033.05] | New `rp-nested-order.json`: controls `c2` (children `c2.b`, `c2.a`) and `c1`. Import with `include-all`. `custom` has `insert-controls` with `include-all` and `order` `ascending`. | `c1`, then `c2` with `c2.a`, `c2.b` |
| `resolve-profile/title-inside` | [PRR-052.01] | `rp-modify.json`. Alter `ac-2`: `add` with `by-id` `ac-2_smt`, `position` `starting`, `title` `New`. `add` with `by-id` `ac-2.1`, `position` `ending`, `title` `New`. | Part `ac-2_smt` and control `ac-2.1` have `title` `New`, `ac-2` keeps `title` `AC-2` |
| `resolve-profile/title-param` | [PRR-052.02] | `rp-modify.json`. Alter `ac-2`: `add` with `by-id` `p1`, `position` `starting`, `title` `New`, prop `label` `1`. | Param `p1` of `ac-2` holds the prop, and no `title` changes |
| `resolve-profile/title-after` | [PRR-052.03] | `rp-modify.json`. Alter `ac-2`: `add` with `by-id` `ac-2_smt`, `position` `after`, `title` `New`, part `note`. `add` with `by-id` `ac-2_smt`, `position` `before`, `title` `New`. | Parts `ac-2_smt`, `note`. No `title` changes |
| `resolve-profile/resources-in-place` | [PRR-029.05] | Imports `rp-res-a.json` (resources `...e1` `R1`, `...e2` `R2`) and the new `rp-res-d.json` (control `ac-9` with a link to `#...e1`, resource `...e1` `R1-d`), each with `include-all`. | Resources `R1-d`, `R2` |
| `resolve-profile/prune-ancestor` | [PRR-046.03] | New `rp-prune-ancestor.json`: group `ac` with a link to `#...e5`, control `ac-2` with a link to `#...e4` and the child `ac-2.1`, resources `...e4`, `...e5`. `with-ids` `ac-2.1`, default merge. | `ac-2` with `ac-2.1`. Resource `...e4` only |
| `resolve-profile/prune-group` | [PRR-046.04] | New `rp-prune-group.json`: group `ac` with a link to `#...e5` and control `ac-1`, resource `...e5`. `include-all`, `merge` `as-is` `true`. | Group `ac` with its link. Resource `...e5` |
| `resolve-profile/prune-group-param` | [PRR-046.05] | New `rp-prune-group-param.json`: group `ac` with the param `gp` (a link to `#...e6`) and control `ac-1`, resource `...e6`. `include-all`, `merge` `as-is` `true`. | Group `ac` with no `params`. No `back-matter` ([PRR-037]) |

12. **The reference resolver changes in two functions.** `buildCustomGroup` collects every
    included group with the `id`, for each import in order and then in the order of
    `item.groups`, and applies the copy of [PRR-032] to each in turn. It holds the loose params of
    each source group. `addToControl`, for `starting` and `ending` with a `by-id`, sets
    `found.object.title` to a clone of `add.title` when `found.key` is `parts` or `controls`. The
    `before` and `after` branch does not change. The header comment names `PRR-001 to PRR-052`.
    The self-tests `PRR-032.03`, `PRR-052.01`, `PRR-052.02` and `PRR-052.03` use inline
    documents, as the existing self-tests do.
13. **The main specs are synced by hand before the corpus edits.** Source: context item 5. The
    change is then archived with `openspec archive --skip-specs`, as the previous change did. The
    change adds [PRR-052], so the next `PRR` number of `openspec/spec-ids.yaml` is 53.
14. **`VERSION` stays `0.13.0+oscal.1.2.3`.** Source: [STO-001.04] makes this change an addition,
    because it states newly specified behavior and adds corpus cases. CONTRIBUTING.md (Version)
    sets `VERSION` to the next release. The latest release is `v0.12.0+oscal.1.2.3`, and `VERSION`
    is already its minor step. The decision comments do not set an increment.

## Error handling and validation

The change adds no operation and no input to the store tooling. The reference resolver keeps its
error categories. The existing checks catch each failure of the implementation:

1. A requirement over 500 characters after the sync: `npm run validate` fails. The fix is a
   shorter text with the same intent.
2. A case that cites a scenario before the sync: `npm run corpus:check` fails with "names no
   heading in the specs". The fix is the task order.
3. A profile input that fails the schema or the constraint manifest: `npm run corpus:check` fails
   for the case. Each new profile uses prop names and part names that existing passing inputs
   use.
4. An expected catalog that differs from the reference result: `npm run corpus:check` fails until
   `npm run corpus:write` runs.
5. A resolved catalog that fails the schema, for example a `title` on a param: the reference
   resolver returns the resolution-error category ([PRR-002]), and the case fails.
6. A new scenario with no check: `npm run coverage:check` fails until a case or self-test cites it
   and `npm run coverage:write` runs.

## Testability

1. Each new scenario has one corpus case. The corpus check runs the reference resolver on each
   case, with each value of the YAML flag. Each binding runs the cases through its conformance
   runner.
2. [PRR-032.03] and the three [PRR-052] scenarios also have a self-test of the reference
   resolver, because its code changes for them.
3. The existing self-tests and cases for [PRR-032.01], [PRR-032.02], [PRR-023] and [PRR-048] must
   still pass. They check that the two code changes keep the single-source and the `before` and
   `after` results.

## Risks / Trade-offs

1. [The shorter words of [PRR-032], [PRR-029] or [PRR-046] change intent] → Decisions 2, 7 and 8
   name each rewrite. The reviewer compares the two texts.
2. [A case passes for a binding with the other reading] → Each expected result in decision 11
   differs between the two readings of its issue.
3. [The TypeScript binding fails the new cases until it changes] → This is the purpose of the
   cases. Its expected failures stay in its own repository ([VER-007]).

## Migration Plan

The TypeScript binding changes for [PRR-032], [PRR-033], [PRR-046] and [PRR-052], as the decision
comments state. Each binding gets the usual pin-move issue after the release.

[PRR-002]: ../../specs/profile-resolution/spec.md#requirement-prr-002-the-resolved-catalog-is-schema-valid
[PRR-011]: ../../specs/profile-resolution/spec.md#requirement-prr-011-a-loose-param
[PRR-013]: ../../specs/profile-resolution/spec.md#requirement-prr-013-flat-structuring
[PRR-023]: ../../specs/profile-resolution/spec.md#requirement-prr-023-an-add-with-by-id-applies-to-one-object
[PRR-029]: specs/profile-resolution/spec.md#requirement-prr-029-back-matter
[PRR-029.05]: specs/profile-resolution/spec.md#scenario-prr-02905-a-replaced-resource-keeps-its-position
[PRR-032]: specs/profile-resolution/spec.md#requirement-prr-032-a-custom-group-with-an-included-group
[PRR-032.01]: ../../specs/profile-resolution/spec.md#scenario-prr-03201-the-title-of-the-included-group
[PRR-032.02]: ../../specs/profile-resolution/spec.md#scenario-prr-03202-the-props-of-the-two-groups
[PRR-032.03]: specs/profile-resolution/spec.md#scenario-prr-03203-two-included-groups-with-the-id
[PRR-033]: specs/profile-resolution/spec.md#requirement-prr-033-the-order-of-insert-controls
[PRR-033.05]: specs/profile-resolution/spec.md#scenario-prr-03305-nested-controls-in-ascending-order
[PRR-034]: ../../specs/profile-resolution/spec.md#requirement-prr-034-the-arrays-of-an-explicit-add
[PRR-037]: ../../specs/profile-resolution/spec.md#requirement-prr-037-an-emptied-array
[PRR-038]: ../../specs/profile-resolution/spec.md#requirement-prr-038-a-reference
[PRR-046]: specs/profile-resolution/spec.md#requirement-prr-046-a-reference-that-counts
[PRR-046.03]: specs/profile-resolution/spec.md#scenario-prr-04603-an-ancestor-control
[PRR-046.04]: specs/profile-resolution/spec.md#scenario-prr-04604-a-kept-group
[PRR-046.05]: specs/profile-resolution/spec.md#scenario-prr-04605-a-param-of-a-kept-group
[PRR-048]: ../../specs/profile-resolution/spec.md#requirement-prr-048-an-explicit-add-before-or-after-the-target
[PRR-052]: specs/profile-resolution/spec.md#requirement-prr-052-the-title-of-an-explicit-add
[PRR-052.01]: specs/profile-resolution/spec.md#scenario-prr-05201-a-title-inside-a-part
[PRR-052.02]: specs/profile-resolution/spec.md#scenario-prr-05202-a-title-for-a-param
[PRR-052.03]: specs/profile-resolution/spec.md#scenario-prr-05203-a-title-after-a-part
[STO-001.04]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
