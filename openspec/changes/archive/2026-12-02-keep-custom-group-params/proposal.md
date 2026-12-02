# Proposal

## Why

[PRR-032] copies the params of an included group into a custom group. [PRR-046] does not say
whether the `custom` section references such a param. One implementation can then prune an unused
param, and another can keep it (#161).

NIST `req-custom-group-contents` requires the copy of each `param`. NIST `req-loose-param`
discards a loose param that no reference names, and NIST `req-prune-custom` keeps an object that a
`custom` section references. NIST does not say which rule applies to a copied param. This rule is
a decision of the contract: the required copy has priority.

## What Changes

1. [PRR-046] states that a `custom` section references each param of a custom group.
2. The corpus gets one case.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `profile-resolution`: [PRR-046] covers the params of a custom group.

## Impact

`VERSION` does not change. The `profile-resolution` capability is not in a release. The reference
oracle already obeys the rule.

[PRR-032]: ../../specs/profile-resolution/spec.md#requirement-prr-032-a-custom-group-with-an-included-group
[PRR-046]: ../../specs/profile-resolution/spec.md#requirement-prr-046-a-reference-that-counts
