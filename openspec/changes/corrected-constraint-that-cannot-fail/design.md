# Design

## Context

See [proposal.md, Why](proposal.md#why) for the conflict. `exclusionsFrom` in
`scripts/departures.ts` puts the `cannot-fail` items of both forms of [STO-097] into one list: the
ledger items and the items of `manifest/<release>/constraint-exclusions.json`. The STO-090.03 loop
of `scripts/check-constraint-exclusions.ts` counts a corrected `matches` constraint as covered when
an item with the effect `corrected` or `excluded` names it.

## Goals / Non-Goals

**Goals:**

1. Give each corrected constraint one valid ledger state when parsing makes it unable to fail.

**Non-Goals:**

1. A change to the manifest, the `departure` of an entry, or the rules of [STO-011].

## Decisions

1. **The effect `cannot-fail` takes precedence over the effect `corrected`.** The STO-090.03 loop
   also counts the `cannot-fail` items as covering items. The effect `excluded` already takes
   precedence in the same loop, so the change uses the existing pattern. A binding does not report
   a failure for an entry that is not reportable, so it never shows the `departure` of a
   `corrected` item for that entry. Alternatives:
   1. Make [STO-011] derive "not reportable" for a corrected `matches` entry whose target the JSON
      Schema types with the same datatype. Rejected: it adds a generator rule, a self-test and a
      corpus case, and the effect `cannot-fail` already records the same fact.
   2. Let a `corrected` item and a `cannot-fail` item name the same constraint. Rejected: it adds
      an exception to [STO-098], which now has none.
2. **`checkCorrectedItem` does not change.** A `corrected` item for a constraint that a
   `cannot-fail` item also names fails by [STO-098], because the duplicate check reads the three
   lists. [STO-090] states "and no other", and the duplicate check gives that result.

## Risks / Trade-offs

1. [Risk] The ledger entry of the correction does not name such a constraint. The constraint has
   no link to the upstream issue of the correction, for example metaschema#849. → The `reason` of
   the `cannot-fail` item can name the issue. A ledger item of form 1 also belongs to an entry
   with its own `upstream`.

[STO-011]: ../../specs/contract-store/spec.md#requirement-sto-011-an-entry-is-reportable-unless-it-cannot-fail
[STO-090]: ../../specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-097]: ../../specs/contract-store/spec.md#requirement-sto-097-a-constraint-item-states-the-effect-of-a-departure-on-one-constraint
[STO-098]: ../../specs/contract-store/spec.md#requirement-sto-098-no-two-constraint-items-name-the-same-constraint
