## Context

See [proposal.md](proposal.md#why) for the motivation (#175). These facts shape the approach:

1. The metaschema target of `oscal-ssp-by-component-uuid-index` is a union:
   `control-implementation/implemented-requirement//by-component | doc(<link argument>)/system-security-plan/control-implementation/implemented-requirement//by-component`.
   The link argument is
   `system-implementation/leveraged-authorization/link[@rel='system-security-plan']/@href`. Its
   key field is `@uuid`. The path after `/system-security-plan` equals the local path.
2. `localPart` in `scripts/metapath.ts` drops the `doc()` branch, and
   `scripts/constraints-lib.ts` marks the entry `partial`. It also marks the `index-has-key` entry
   `oscal-by-component-uuid-index` as `partial`, and not reportable ([STO-011]). Only these two of
   the entries of OSCAL 1.2.3 are partial.
3. [REF-015] and [REF-016] resolve one document link. [REF-016] reports the access-error category
   for a `link` that is not a document link, and the base URI check of [REF-002] comes first.
4. `scripts/metapath.ts` throws on a `doc()` call. The two evaluators of the store, the Metapath
   reference (`scripts/constraint-reference.ts`) and the manifest evaluator
   (`scripts/constraints-manifest.ts`), both give no failure for an entry with a partial index.
5. The parse operation, the validity check and the element operations of the contract have no
   resolver and no base URI.

## Goals / Non-Goals

**Goals:**

1. Two bindings return the same failures of `oscal-by-component-uuid-index` for a document and its
   leveraged SSP, and the same error for a link that does not resolve in strict mode.
2. The corpus checker proves each new case with the reference evaluator and the reference
   resolver, with no binding.

**Non-Goals:**

1. Failures for identifier clashes between the importing and the imported document. NIST has not
   written these constraints (usnistgov/OSCAL#1290), and the vendored metaschema has none.
2. A resolver or a base URI in the parse operation. See [D1].
3. A chain of document links. The operation reads the leveraged SSP of the document, and no
   leveraged SSP of that SSP.
4. Validation of the leveraged SSP. The operation reads it as evidence for the index.

## Decisions

### D1. A separate operation

The operation of [CNS-028] is new. The parse operation, the validity check and the element
operations keep their inputs and their results. The alternatives were:

1. A resolver and a base URI as optional inputs of the parse operation. Each caller of the parse
   operation then sees a new input, and a parse error can then come from a network read. A
   parse of a document needs no other document, and it does not read one today.
2. A separate operation that takes the document that a parse returned. A caller that needs the
   check calls it after the parse. A caller that does not need it sees no change.

The second alternative is smaller and keeps the parse free of reads. It means that a document with
a `provided-by` link to the leveraged SSP is valid for the parse, and the new operation decides
the cross-document failures.

### D2. The manifest holds the remote queries

The `index` entry holds a member `remote` ([CNS-027]). The alternatives were:

1. A rule in the spec that names the leveraged-authorization link and the path in the leveraged
   SSP. It restates the metaschema, and it goes stale when NIST adds a second `doc()` call.
2. A binding that reads the metaschema. The bindings read the manifest, not the metaschema.

The generation writes the member from the `doc()` call:

1. The link queries come from the argument of the call without its last step, `@href`. The
   queries then select the `link` nodes that [REF-016] takes as input. The queries are relative
   to the definition of the entry, as the target queries are.
2. The target queries come from the path after the `doc()` call. The step after the call is the
   root key of the target, `system-security-plan`. The path after that step is relative to the
   definition that the root key names, and the queries run on the value of the root key.

A self-test checks that the link queries select the `link` that [REF-015] names. For OSCAL 1.2.3 it
also checks that the queries select the same location patterns as the document link pattern of
`scripts/reference-resolver.ts`. If a second `doc()` call needs a different shape, that change
adds its own requirement.

### D3. The remote nodes give keys, and no failure

The operation reports failures of the `index-has-key` entries only. A remote node adds its key to
the index. The `index` entry gives no failure for a remote node, because the failure location
would be in another document, and none for a local node with the key of a remote node. NIST
reached consensus that such clashes are failures, but no constraint states them
(usnistgov/OSCAL#1290), so a clash is outside this change. [CNS-029.01] fixes this
result.

### D3a. The reportable flag stays false

[STO-011] makes `oscal-by-component-uuid-index` not reportable, because no check without a
resolver can fail it. The flag stays false. The corpus rule that each reportable entry has a failing
parse case ([STO-014]) then does not apply to it, and the cases of `check-remote-constraints` hold
its failing case ([CNS-028.02]). This change amends item 3 of [STO-011] to state the condition.

### D4. An unresolved link gives no failure, and strict mode gives the error

The operation falls back to the partial index for each error of [REF-016]: not found, read error,
access error, document-type mismatch, and a parse error of the target. This keeps the result of
the parse operation and of the new operation the same for a caller that has no network, and a link
that only some callers can read. The strict flag turns the fall-back into the first error of the
document links, in the order of [CNS-026]. A wrong base URI is a fault of the caller, so it reports
the reference-error category with no fall-back.

With one link that resolves and one that does not, the index lacks the keys of the second, so the
`index-has-key` entries give no failure. A failure with a missing index would be a false failure.

A document with no document link has a complete index: the `doc()` branch selects no node. The
operation then gives failures that the parse operation does not give ([CNS-028.03]).

### D5. The reference evaluator evaluates the `doc()` branch

`scripts/constraint-reference.ts` evaluates the Metapath of the metaschema. It gets a `doc()`
function that takes the resolved target of each document link, with the resolver table of the
corpus case. The reference evaluator and the manifest evaluator both gain a function for the
operation:

1. The reference evaluator evaluates the argument of each `doc()` call on the context node,
   resolves each result with `scripts/reference-resolver.ts`, and evaluates the rest of the path
   on each target.
2. The manifest evaluator runs the `remote` queries of the entry.

The corpus checker runs both and fails when their results differ. `coverage-faults.ts` patches the
text of `scripts/constraints-manifest.ts`, so a new function there can need a new fault patch.

### D6. A new corpus operation

`check-remote-constraints` has the fields of a `resolve-document-link` case, with no `reference`,
and with a `strict` flag. Its result is `expected-constraints` or `expected-category`. The
alternative was to extend `parse`. A `parse` case has no resolver, and each existing case keeps its
fields if the operation is new.

## Risks / Trade-offs

1. [The remote queries come from the shape of one `doc()` call] → OSCAL 1.2.3 has one. A new
   release that adds another shape fails the generation, which names the call that it cannot
   translate, as it fails for a target that it cannot translate today.
2. [A document is valid for the parse and not for the new operation] → This is intended. The parse
   reads no other document.
3. [Order of failures] → The operation returns only locations of the document, so [CNS-026]
   orders them as for the other entries.

[CNS-026]: ../../specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
[CNS-027]: specs/constraint-validation/spec.md#requirement-cns-027-an-index-entry-that-reads-another-document-holds-the-queries-of-that-part
[CNS-028]: specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[CNS-028.03]: specs/constraint-validation/spec.md#scenario-cns-02803-a-document-with-no-document-link
[CNS-029.01]: specs/constraint-validation/spec.md#scenario-cns-02901-a-local-node-with-the-key-of-a-remote-node
[D1]: #d1-a-separate-operation
[CNS-028.02]: specs/constraint-validation/spec.md#scenario-cns-02802-a-reference-that-no-document-satisfies
[STO-014]: ../../specs/contract-store/spec.md#requirement-sto-014-the-corpus-has-a-failing-case-for-each-reportable-entry
[REF-002]: ../../specs/reference-resolution/spec.md#requirement-ref-002-the-caller-gives-the-base-uri-of-a-document
[REF-015]: ../../specs/reference-resolution/spec.md#requirement-ref-015-a-document-link-allows-the-document-type-that-its-doc-call-names
[REF-016]: ../../specs/reference-resolution/spec.md#requirement-ref-016-resolve-a-document-link
[STO-011]: ../../specs/contract-store/spec.md#requirement-sto-011-an-entry-is-reportable-unless-it-cannot-fail
