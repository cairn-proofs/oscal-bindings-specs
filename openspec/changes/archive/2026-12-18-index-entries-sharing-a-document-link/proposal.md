# Proposal

## Why

[Issue #217](https://github.com/cairn-proofs/oscal-bindings-specs/issues/217) asks what [CNS-028]
gives when the link queries of two `index` entries with a `remote` member select the same document
link. Two readings are possible. In the first, each entry adds the keys that its own target queries
select. In the second, only the first entry that selects the link adds keys. The specs do not name
one, so two bindings can give different failures for the same input.

The [research comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/217#issuecomment-7705676306)
shows that NIST, OSCAL and Metaschema do not address the case. The
[decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/217#issuecomment-7854767407)
selects the first reading ("per entry"). It also keeps the number of resolver calls for such a link
out of the contract.

The shipped manifest has one entry with a `remote` member, so no result changes today. A later
release can add a second entry.

## What Changes

1. [CNS-028] says that the operation adds the keys of the remote target nodes to "the index of its
   name", not "the index of the entry". [CNS-014] states that all entries with one name share one
   index.
2. A new scenario of [CNS-028] covers a document link that two entries with different `index-name`
   values select. It states the failures that the `index-has-key` entry of each index gives. It does
   not state how many times the operation calls the resolver for that link.
3. A self-test in `scripts/constraints.ts` checks the scenario on the manifest evaluator and the
   reference evaluator. A second self-test checks the case of two entries with the same
   `index-name`, which the decision comment also states. Three more self-tests check the failure paths
   of the scenario.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `constraint-validation`: [CNS-028] names the index of the entry's name, and gets the scenario
   `CNS-028.04` for a document link that two entries select.

## Impact

1. `openspec/specs/constraint-validation/spec.md`: the text of [CNS-028] and one new scenario, at
   the sync.
2. `scripts/constraints.ts`: five new self-tests. `openspec/coverage.json`: regenerated.
3. `openspec/requirements.json`: no change, because it holds the identifier and the title of
   [CNS-028] only.
4. `VERSION` stays `0.13.1+oscal.1.2.3`. The change makes the prose of [CNS-028] clearer and
   changes no required behavior, so it is a fix ([STO-001]).
5. No change to the manifest, the corpus, the evaluator, `formal/` or the templates. The two
   evaluators in `scripts/` already add keys per entry into the index of the entry's name.

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
