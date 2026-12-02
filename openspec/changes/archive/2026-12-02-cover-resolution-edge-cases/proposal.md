# Proposal

## Why

The corpus does not separate a correct profile resolution from one with any of six defects, which
a review of the reference oracle found (#161). A binding with one of these defects passes. Two
requirements also leave room for two readings:

1. [PRR-014] does not clearly state that a group appears when only a kept subgroup is in it.
2. [PRR-033] does not state that the order covers the controls of all the imports. NIST says that
   `ascending` sorts all selected controls.

## What Changes

1. [PRR-014] states when a group appears.
2. [PRR-033] states that `ascending` and `descending` order the controls of all the imports.
3. Six new scenarios, each with a corpus case.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `profile-resolution`: [PRR-014] and [PRR-033] change. [PRR-025], [PRR-040] and [PRR-042] get a
   scenario.

## Impact

`VERSION` does not change. The `profile-resolution` capability is not in a release.

[PRR-014]: ../../specs/profile-resolution/spec.md#requirement-prr-014-as-is-structuring
[PRR-025]: ../../specs/profile-resolution/spec.md#requirement-prr-025-remove
[PRR-033]: ../../specs/profile-resolution/spec.md#requirement-prr-033-the-order-of-insert-controls
[PRR-040]: ../../specs/profile-resolution/spec.md#requirement-prr-040-a-profile-that-the-chain-already-holds
[PRR-042]: ../../specs/profile-resolution/spec.md#requirement-prr-042-a-tracked-uri-of-the-chain
