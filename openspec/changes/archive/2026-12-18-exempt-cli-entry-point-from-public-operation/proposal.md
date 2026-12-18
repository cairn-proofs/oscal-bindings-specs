# Proposal

## Why

The review of [pull request #274](https://github.com/cairn-proofs/oscal-bindings-specs/pull/274)
found a conflict between [CLI-002] and the capability `binding-surface`. The Purpose of
`binding-surface` defines a public operation as a function, a type or a member of a type that the
binding exports in its public API. [SRF-003.04] says that a binding with a public operation that has
no entry in the record does not conform. [CLI-002.02] says that a binding that exports the
entry-point function of its command-line validator, with no entry in the record, meets [SRF-003].
Both rules cannot be true for the same binding.

## What Changes

1. The Purpose of `binding-surface` states that the entry-point function of a command-line
   validator is not a public operation ([CLI-002]). [SRF-001] and [SRF-003] then do not apply to
   it. No requirement, scenario or identifier changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The change edits the Purpose of `binding-surface` only. A delta spec cannot hold a Purpose,
so the sync is by hand.

## Impact

1. `openspec/specs/binding-surface/spec.md`: one sentence in the Purpose.
2. `VERSION`: no change. `0.14.0+oscal.1.2.3` is not released, and changes between two releases
   share one increment.
3. Bindings: a binding that exports the entry-point function needs no entry for it. No binding
   work follows.

[CLI-002]: ../../specs/command-line-validator/spec.md#requirement-cli-002-the-command-line-validator-is-not-a-public-operation
[CLI-002.02]: ../../specs/command-line-validator/spec.md#scenario-cli-00202-exported-entry-point-function
[SRF-001]: ../../specs/binding-surface/spec.md#requirement-srf-001-a-binding-exposes-only-operations-that-a-requirement-defines
[SRF-003]: ../../specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[SRF-003.04]: ../../specs/binding-surface/spec.md#scenario-srf-00304-public-operation-without-an-entry
