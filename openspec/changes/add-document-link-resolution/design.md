## Context

See [proposal.md](proposal.md#why) for the motivation. These facts shape the approach:

1. The vendored metaschema of OSCAL 1.2.3 has one `doc()` call in effect. It is in the target of
   the `index` constraint `oscal-ssp-by-component-uuid-index`, on `system-security-plan`:
   `doc(system-implementation/leveraged-authorization/link[@rel='system-security-plan']/@href)/system-security-plan/...`.
   The assessment-plan module has a second call, `doc(import-ssp/@href)/metadata/role`, inside an
   XML comment. It is not a constraint, and its argument is the `href` of an import, which
   [REF-010] already resolves.
2. The `leveraged-authorization` assembly allows both forms of the `href` of that `link`. The
   constraint `oscal-leveraged-authorization-link-rel-ssp-datatype-uri` requires an `href` that does
   not start with `#` to be a `uri`. The constraint
   `oscal-leveraged-authorization-index-back-matter-resource-ssp` requires a fragment to name a
   back-matter resource.
3. [REF-003] and [REF-005] already apply to the `href` of a `link`. [REF-011] is the only operation
   that takes a `link`, and it reads no target.
4. `scripts/metapath.ts` parses a `doc()` call (`callsDoc`) and evaluates Metapath on a JSON
   document. `scripts/reference-resolver.ts` proves the `resolve-import` and `resolve-link` corpus
   cases. `allowedTypes` in that file reads the import types of [REF-004] from the vendored
   metaschema.

## Goals / Non-Goals

**Goals:**

1. Two bindings give the same URIs to the resolver and return the same target or the same error
   category, for each `resolve-document-link` corpus case.
2. The corpus checker proves each new case with the reference resolver.

**Non-Goals:**

1. Cross-document constraint evaluation. #175 uses the new operation and adds it.
2. A chain of document links. The operation resolves one link. #175 decides whether its evaluation
   follows a document link of a leveraged SSP.
3. A change to [REF-011] or to the `resolve-link` corpus operation.

## Decisions

### D1. The metaschema defines which links are document links

[REF-015] defines a document link as a `link` whose `href` a `doc()` call of the vendored
metaschema reads. The spec does not name the location. This follows [REF-004], which takes the
types of an import from the metaschema. A new OSCAL release that adds a `doc()` call on a `link`
then needs no spec change. A `doc()` call on the `href` of an import, such as `import-ssp/@href`,
reads an import, not a `link`, so the definition excludes it.

The alternatives were:

1. A requirement that names the `leveraged-authorization` link. It restates the metaschema, and it
   goes stale when NIST adds a `doc()` call.
2. A new member of the constraint manifest that lists the document links. #175 can need the
   manifest to describe the `doc()` part of a target. That decision belongs to #175.

### D2. The path after the doc() call names the allowed type

The step after the `doc()` call is the root key of a document type, for example
`system-security-plan`. [REF-015] takes the allowed type from it. A target of another type reports
the document-type mismatch category, as [REF-004] does for an import.

The alternative was no type check. The Metapath path then selects no node in a target of another
type. The evaluation of #175 then cannot tell a wrong link from a leveraged SSP with no
`by-component`.

### D3. The existing href rules apply with no change

The operation adds no rule for an `href`. A fragment names a resource by [REF-005], and the binding
reads its first candidate by [REF-006] and [REF-007]. Each other `href` resolves by [REF-003]. The
base URI check of [REF-002] runs before any other step, also before the check that the `link` is a
document link. The base URI of the target follows [REF-010] items 1 and 2.

### D4. A new corpus operation

A case of `resolve-document-link` has the fields of a `resolve-import` case. Its `reference` is the
Normalized Path of the `link`, as for `resolve-link`. The alternatives were:

1. Extend `resolve-link`. Its cases have no resolver and no base URI, and they expect a resource.
2. Extend `resolve-import`. Its `reference` is the `href` of an import, and the checker selects the
   rules of an import from that path.

A new operation keeps each existing case as it is.

### D5. The reference resolver reads the doc() calls of the metaschema

The reference resolver finds the document links of a document as follows:

1. It parses each constraint target of the vendored metaschema with `scripts/metapath.ts`, and keeps
   each `doc()` call whose argument ends in the `href` flag of a `link`.
2. It evaluates the argument from each node of the definition that declares the constraint, and
   takes the location of the `link` of each `href` that it selects.
3. It takes the allowed type from the name of the step after the `doc()` call.

A self-test checks that the OSCAL 1.2.3 metaschema gives one document link location pattern, the
`link` with the `rel` `system-security-plan` of a `leveraged-authorization`, with the allowed type
`system-security-plan`.

## Risks / Trade-offs

1. [A binding must read the metaschema to find the document links] → In OSCAL 1.2.3 there is one.
   The corpus has a case for it and for a `link` that is not a document link. A binding that names
   the location in its code passes until a new OSCAL release adds a `doc()` call. [REF-004] has
   the same property.

[REF-002]: ../../specs/reference-resolution/spec.md#requirement-ref-002-the-caller-gives-the-base-uri-of-a-document
[REF-003]: ../../specs/reference-resolution/spec.md#requirement-ref-003-an-href-resolves-against-the-base-uri
[REF-004]: ../../specs/reference-resolution/spec.md#requirement-ref-004-each-import-reference-allows-document-types
[REF-005]: ../../specs/reference-resolution/spec.md#requirement-ref-005-a-fragment-reference-names-a-back-matter-resource
[REF-006]: ../../specs/reference-resolution/spec.md#requirement-ref-006-the-binding-reads-the-first-candidate-of-a-resource
[REF-007]: ../../specs/reference-resolution/spec.md#requirement-ref-007-the-bytes-of-a-candidate-are-its-content
[REF-010]: ../../specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
[REF-011]: ../../specs/reference-resolution/spec.md#requirement-ref-011-resolve-a-link-to-a-back-matter-resource
[REF-015]: specs/reference-resolution/spec.md#requirement-ref-015-a-document-link-allows-the-document-type-that-its-doc-call-names
