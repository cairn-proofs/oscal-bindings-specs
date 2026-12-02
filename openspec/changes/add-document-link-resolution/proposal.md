## Why

Cross-document constraint evaluation (#175) must read the leveraged SSP that a `link` of an SSP
names. The reference-resolution capability (#167) has no operation that reads the target of a
`link`. [REF-011] returns a back-matter resource for a `link`, and reads no target. This change adds
that operation, so #175 can use it. Profile resolution (#161) does not need it, because a profile
names its sources with imports, and [REF-010] already resolves an import.

## What Changes

1. Define a document link: a `link` whose `href` a `doc()` call of the vendored metaschema reads.
   In OSCAL 1.2.3, the only document link is the `link` with the `rel` `system-security-plan` of a
   `leveraged-authorization`. A `doc()` call on the `href` of an import is not a document link,
   because [REF-010] resolves an import.
2. Require the target of a document link to be of the document type that the path after the
   `doc()` call names. For the leveraged SSP, that type is a system security plan. Another type
   reports the document-type mismatch category, as [REF-004] does for an import.
3. Add an operation that resolves a document link to the parsed target and its base URI. The
   existing rules of the capability apply to the `href`, with no change:
   1. A fragment `#<uuid>` names a back-matter resource, and the binding reads its content
      ([REF-005] to [REF-007]). The metaschema allows this form for the leveraged SSP.
   2. Each other `href` resolves against the base URI and goes to the resolver ([REF-003]).
   3. The resolver, the base URI and the hash check follow [REF-001], [REF-002] and [REF-008]. The
      format of the bytes and the base URI of the target follow [REF-009] and [REF-010].

   The operation reports another `link` in the access-error category, as [REF-011] does.
4. Add corpus cases with a new operation, `resolve-document-link`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `reference-resolution`: two new requirements. One states the document type that a document link
   allows. The other adds the operation that resolves a document link.

## Impact

1. `openspec/specs/reference-resolution/spec.md`: two new requirements, after sync.
2. `openspec/spec-ids.yaml`, `openspec/requirements.json` and `openspec/coverage.json`: the new
   requirements and their checks, in the sync commit.
3. `corpus/1.2.3/`: the new operation in `README.md`, and new cases and input documents.
4. `scripts/reference-resolver.ts` and `scripts/check-corpus.ts`: the reference resolver and the
   corpus checker prove the new cases without a binding.
5. `VERSION`: no change. It holds `0.11.0+oscal.1.2.3`, one minor step above the latest release
   `v0.10.0+oscal.1.2.3`, and this change is an addition.
6. Bindings: each binding implements the two new requirements after it moves its pin. Each binding
   gets an issue in its own tracker.
7. #175 can cite the new operation to read the leveraged SSP.

[REF-001]: ../../specs/reference-resolution/spec.md#requirement-ref-001-a-resolver-from-the-caller-reads-each-target
[REF-002]: ../../specs/reference-resolution/spec.md#requirement-ref-002-the-caller-gives-the-base-uri-of-a-document
[REF-003]: ../../specs/reference-resolution/spec.md#requirement-ref-003-an-href-resolves-against-the-base-uri
[REF-004]: ../../specs/reference-resolution/spec.md#requirement-ref-004-each-import-reference-allows-document-types
[REF-005]: ../../specs/reference-resolution/spec.md#requirement-ref-005-a-fragment-reference-names-a-back-matter-resource
[REF-007]: ../../specs/reference-resolution/spec.md#requirement-ref-007-the-bytes-of-a-candidate-are-its-content
[REF-008]: ../../specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink
[REF-009]: ../../specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-010]: ../../specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
[REF-011]: ../../specs/reference-resolution/spec.md#requirement-ref-011-resolve-a-link-to-a-back-matter-resource
