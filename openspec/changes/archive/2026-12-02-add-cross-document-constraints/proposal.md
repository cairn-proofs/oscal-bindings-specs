## Why

A binding checks each document alone (#175). The OSCAL 1.2.3 metaschema has one constraint that
also selects nodes in another document: the `index` entry `oscal-ssp-by-component-uuid-index`. It
indexes the `by-component` objects of an SSP, and the `by-component` objects of the leveraged SSP
that a `link` of the SSP names. The manifest marks the entry and the `index-has-key` entry that
uses its index as partial, so a binding checks only the local half. The entry
`oscal-by-component-uuid-index` then never fails, also when a `provided-by` link names a
`by-component` that no document holds. The operation that reads a leveraged SSP exists
([REF-016]). Nothing yet uses it to complete the index.

## What Changes

1. The manifest entry of a partial `index` gets a member `remote`. It holds the queries that
   select the document links of the entry, and the queries that select the target nodes in the
   document that a link names. The contract store generates the member from the `doc()` part of
   the metaschema target, and the manifest JSON Schema requires it for a partial `index` entry.
2. A new operation checks the entries that read another document. It takes a document, a base
   URI or none, a resolver, and a strict flag. It resolves each document link as [REF-016]
   states, adds the keys of the remote target nodes to the index, and returns the failures of the
   `index-has-key` entries of that index.
3. A document link that does not resolve leaves the index partial, and the operation then returns
   no failure for those entries. With the strict flag set, the operation reports the error of the
   resolution instead.
4. Remote nodes add keys to the index, and give no failure of an `index` entry. The operation
   reads the leveraged SSP as evidence and does not read its own document links.
5. The corpus gets a new operation, `check-remote-constraints`, with cases for each scenario.
6. The parse operation, the validity check and the element operations do not change. They take no
   resolver, so they keep the partial index.

Out of scope: failures for identifier clashes between the importing and the imported document. NIST
has not written these constraints (usnistgov/OSCAL#1290), and the vendored metaschema has none.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `constraint-validation`: three new requirements, and changes to [CNS-014] and [CNS-015] that state
   the exception for an index that remote keys complete.
2. `contract-store`: one new requirement for the `remote` member of the manifest, and a change to
   [STO-011] that states why the entry stays not reportable.

## Impact

1. `openspec/specs/constraint-validation/spec.md` and `openspec/specs/contract-store/spec.md`:
   the new and changed requirements, after sync.
2. `openspec/spec-ids.yaml`, `openspec/requirements.json` and `openspec/coverage.json`: the new
   requirements and their checks, in the sync commit.
3. `manifest/constraints.schema.json` and `manifest/1.2.3/constraints.json`: the `remote` member.
4. `scripts/constraints-lib.ts`, `scripts/constraint-reference.ts`,
   `scripts/constraints-manifest.ts` and `scripts/check-corpus.ts`: the generator, the two
   evaluators and the corpus checker.
5. `corpus/1.2.3/`: the operation in `README.md`, and new cases and input documents.
6. `VERSION`: no change. It holds `0.11.0+oscal.1.2.3`, one minor step above the latest release
   `v0.10.0+oscal.1.2.3`, and this change adds a member and an operation.
7. Bindings: each binding implements the new requirements after it moves its pin. Each binding
   gets an issue in its own tracker.

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[STO-011]: ../../specs/contract-store/spec.md#requirement-sto-011-an-entry-is-reportable-unless-it-cannot-fail
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[REF-016]: ../../specs/reference-resolution/spec.md#requirement-ref-016-resolve-a-document-link
