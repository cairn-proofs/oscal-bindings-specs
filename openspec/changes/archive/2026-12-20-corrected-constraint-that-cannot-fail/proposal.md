# Proposal

## Why

The contract store checks can require two items for one constraint, and then no ledger passes.
A review thread of PR #285 reports this case. Three rules apply to a date `matches` constraint
when two conditions are true: the contract corrects its pattern, and parsing makes it unable to
fail.

1. [STO-011] item 4 makes its manifest entry not reportable only when an item with the effect
   `cannot-fail` names it.
2. [STO-090] and scenario STO-090.03 require an item with the effect `corrected` for it, because
   the generator writes its manifest entry with the corrected pattern.
3. [STO-098] fails when two constraint items name the same constraint.

No vendored constraint of OSCAL 1.2.3 meets both conditions now. The three constraints of D-012
check a `prop` `value`, which the JSON Schema types as a string, so they can fail. A later OSCAL
release can add a date `matches` constraint on a field that the JSON Schema types as a date. The
`uri-reference` constraints of D-008 follow that pattern for URIs.

## What Changes

1. [STO-090] does not require an item with the effect `corrected` for a corrected constraint that
   an item with the effect `cannot-fail` names. This follows the precedence that the effect
   `excluded` already has.
2. The STO-090.03 check of `exclusions:check` counts an item with the effect `cannot-fail` as an
   item that covers a corrected constraint.
3. [STO-098] does not change. One constraint still has at most one constraint item.
4. [STO-011] does not change. The manifest entry of such a constraint is not reportable, so a
   binding never reports a failure for it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: [STO-090] gives the effect `cannot-fail` precedence over the effect
  `corrected` for one constraint.

## Impact

1. `openspec/specs/contract-store/spec.md`: [STO-090] and a new scenario.
2. `scripts/check-constraint-exclusions.ts`: the STO-090.03 loop and a self-test.
3. `docs/constraint-manifest.md`: the rule for a corrected constraint with a `cannot-fail` item.
4. No change to the manifest, the corpus, the evaluator or a binding. The ledger of OSCAL 1.2.3
   holds no constraint that this change affects.

[STO-011]: ../../specs/contract-store/spec.md#requirement-sto-011-an-entry-is-reportable-unless-it-cannot-fail
[STO-090]: ../../specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-098]: ../../specs/contract-store/spec.md#requirement-sto-098-no-two-constraint-items-name-the-same-constraint
