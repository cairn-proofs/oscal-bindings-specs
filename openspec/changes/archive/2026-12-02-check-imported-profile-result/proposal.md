# Proposal

## Why

[PRR-002] requires a schema-valid result from the operation. It does not say whether the catalog
that an imported profile resolves to must also be schema-valid. An import can exclude the invalid
object. One implementation can then return a catalog, and another can report an error (#161).

NIST `req-circular-resolve` tells a tool to apply the specification to an imported profile and to
import the resulting catalog. NIST `req-output-json` requires validity of the final catalog. NIST
does not state a validity rule for the catalog of an imported profile. This rule is a decision of
the contract.

## What Changes

1. [PRR-002] also applies to the catalog that each imported profile resolves to.
2. The corpus gets one case, and the reference oracle checks each of these catalogs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `profile-resolution`: [PRR-002] covers the catalog of each imported profile.

## Impact

`VERSION` does not change. The `profile-resolution` capability is not in a release.

[PRR-002]: ../../specs/profile-resolution/spec.md#requirement-prr-002-the-resolved-catalog-is-schema-valid
