## Why

The contract checks each OSCAL document alone. No capability defines how a binding follows a
reference to another document or to a back-matter resource, so two bindings can read different
targets for the same `href`. Profile resolution (#161) and SSP parameter values (#169) both start by
following an import. This change defines how a binding follows a reference once, for every reference
(#167).

## What Changes

1. Add the `reference-resolution` capability, with the prefix `REF`. A binding implements it.
2. Define a resolver. The caller gives the resolver to each resolution. The resolver takes an
   absolute URI and returns the bytes at that URI and the URI that it read them from, or a
   not-found or read error. A binding reads a target only through the resolver. The contract has no
   default resolver, so a caller decides which URIs a document can reach. A binding can offer
   resolvers, and each one reports a URI that it refuses as a read error.
3. Define the base URI of a document, and resolve a relative `href` against it by RFC 3986,
   Section 5. NIST requires this for profile imports, and the metaschema states it for each `href`.
4. Define how a fragment `#<uuid>` names a back-matter resource:
   1. A profile import searches the back-matter of the profile, as the NIST Profile Resolution
      specification requires.
   2. An import of an SSP, an assessment plan, a POA&M or assessment results searches the
      back-matter of its own document. These documents have one import, so the import cannot search
      the document that it names.
   3. A component definition import also searches the documents of the earlier imports. The
      metaschema remark on each import `href` names "an imported document". The remark states no
      order, so this change searches only earlier imports, in document order. An earlier import
      resolves only when the search reaches it.
5. Define which content of a resource a binding reads. The candidates are the `rlink` objects whose
   `media-type` names JSON or is absent, then those that name YAML, each in document order, and
   then the `base64` object. The binding reads the first candidate. NIST lets a tool use any of
   them, so this rule makes every binding use the same one.
6. Define how a binding detects JSON or YAML from the bytes of a target.
7. Check each hash of an `rlink` against the bytes that the resolver returns, when the binding
   supports the algorithm of the hash. A hash that differs is an error.
8. Require the target of each import to be of a document type that the vendored metaschema names
   for that import. For example, an SSP imports a profile or a catalog. The requirement cites the
   metaschema and does not copy its list.
9. Add two operations: resolve an import reference to a parsed document, and resolve a link
   `#<uuid>` to a back-matter resource.
10. **BREAKING** for each binding: [ERR-001] gets two new categories. A reference error is a
    reference that cannot give a URI. An integrity error is a hash that does not match. A binding
    must report them.
11. Add corpus cases with two new operations, `resolve-import` and `resolve-link`. Each case gives
    the base URI and a table that the runner uses as the resolver. The cases include the NIST
    SP 800-53 rev5 low baseline profile, and the NIST example SSP, assessment plan, assessment
    results and POA&M that the corpus already holds.

## Capabilities

### New Capabilities

1. `reference-resolution`: the resolver, the base URI, the resolution of an `href` and of a
   fragment, the content of a resource that a binding reads, the hash check, the document type that
   each import allows, and the two resolution operations.

### Modified Capabilities

1. `error-model`: [ERR-001] lists ten categories. Two new requirements state that the
   reference-error and the integrity-error categories have no parent category.

## Impact

1. `openspec/specs/reference-resolution/spec.md`: a new capability, after sync.
2. `openspec/specs/error-model/spec.md`: a changed requirement and two new requirements, after sync.
3. `openspec/spec-ids.yaml`, `openspec/requirements.json` and `openspec/coverage.json`: the new
   prefix, the new requirements and their checks, in the sync commit.
4. `corpus/1.2.3/`: two new categories in `cases.json`, the new cases and their input documents, and
   the new operations and case fields in `README.md`.
5. `scripts/`: a reference resolver that proves each new corpus case without a binding, with a
   self-test, and the checks of the two new operations in `scripts/check-corpus.ts`.
   `scripts/build-archive.ts` lists the new spec in `CONTENTS`, so that the archive ships it.
6. `VERSION`: no change. It already holds `0.11.0+oscal.1.2.3`, one break step above the latest
   release `v0.10.0+oscal.1.2.3`.
7. Bindings: each binding implements the new capability and the two new error categories after it
   moves its pin. Each binding gets an issue in its own tracker.
8. Profile resolution (#161) and SSP parameter values (#169) can cite this capability.
9. Upstream: usnistgov/OSCAL#2307 asks NIST to state once where a fragment on an import resolves.
   Item 4 follows the NIST text that applies to each import today. If the NIST answer changes a rule
   of item 4, a later change follows the answer.

[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
