# Proposal

## Why

[Issue #282](https://github.com/cairn-proofs/oscal-bindings-specs/issues/282) states the problem.
A consumer of a binding can read the OSCAL release of the binding ([VER-002]). It cannot read the
spec artifact version that the binding implements. Only the traceability record in the source
repository of the binding holds the pin. The published package does not hold the record. A program that reports the rules that it applied, for example an MCP server that
validates documents
([dfkunstler/mcp-server-for-oscal#64](https://github.com/dfkunstler/mcp-server-for-oscal/issues/64)),
cannot name the contract version that defined those rules. The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/282#issuecomment-7893269107)
decides the open points of the issue.

## What Changes

1. The new requirement [VER-009] in the schema-versioning capability: a binding makes the spec
   artifact version that it implements readable at runtime. The binding exposes the value in the
   same place as the OSCAL release of [VER-002], and a consumer finds it in the same way. The value
   is the text of `VERSION` in the archive that the binding pins ([VER-005]). It has no `v` tag
   prefix and no archive hash.
2. [VER-009] states the result, not a build step. The binding can get the value in any way that
   gives the version of the pinned archive.
3. The exposed value is a contract operation under [SRF-001], not a binding-local operation. It
   produces new output, so [SRF-002] does not allow it as binding-local. The traceability entry of
   the value ([SRF-003]) holds [VER-009].
4. A binding that exposes a value that differs from the version of its pinned archive does not
   conform. Each binding tests this itself, because no contract store script can run a binding.
   The new scenarios get `by-design` reasons in `openspec/scenario-checks.yaml`, as [VER-002] and
   [VER-005] have.
5. The change adds a requirement and changes no existing requirement, so it is not a break for a
   consumer. [VER-002] and [VER-005] do not change. The change does not wait for issue
   [#253](https://github.com/cairn-proofs/oscal-bindings-specs/issues/253), which rewrites
   [VER-002]. A separate requirement keeps the two changes free of a conflict.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `schema-versioning`: the new requirement [VER-009].

## Impact

1. `openspec/specs/schema-versioning/spec.md`: [VER-009], at the sync. `openspec/spec-ids.yaml`:
   `next` of `VER` goes from 9 to 10, in the sync commit.
2. `openspec/requirements.json`: regenerated. The index gets [VER-009], so each binding gives it a
   status at its next pin move ([SRF-016]).
3. `openspec/oscal-classification.yaml`: `VER-009: false`.
4. `openspec/scenario-checks.yaml`: a `by-design` reason for each scenario of [VER-009].
   `openspec/coverage.json`: regenerated.
5. `VERSION` stays `0.14.0+oscal.1.2.3`. That version is one minor step above the latest release
   `v0.13.0+oscal.1.2.3`, so it already covers an addition.
6. Bindings: at the next pin move, each binding does these steps:
   1. It exposes the value and adds its traceability entry.
   2. It tests the value against its pinned archive.
   3. It gives [VER-009] a status.

   This work goes to the tracker of each binding with the pin-move issue.

[VER-002]: ../../specs/schema-versioning/spec.md#requirement-ver-002-a-binding-is-generated-from-exactly-one-active-oscal-release
[VER-005]: ../../specs/schema-versioning/spec.md#requirement-ver-005-spec-artifacts-are-distributed-pinned-and-hash-verified
[VER-009]: specs/schema-versioning/spec.md#requirement-ver-009-a-binding-exposes-the-spec-artifact-version-that-it-pins
[SRF-001]: ../../specs/binding-surface/spec.md#requirement-srf-001-a-binding-exposes-only-operations-that-a-requirement-defines
[SRF-002]: ../../specs/binding-surface/spec.md#requirement-srf-002-a-binding-local-operation-adds-no-contract-behavior
[SRF-003]: ../../specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
