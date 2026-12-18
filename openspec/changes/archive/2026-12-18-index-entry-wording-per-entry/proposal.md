# Proposal

## Why

The change `index-entries-sharing-a-document-link` states in [CNS-028] that each entry adds the
keys of its own remote target nodes to the index of its name. A [review comment on pull request
#276](https://github.com/cairn-proofs/oscal-bindings-specs/pull/276#issuecomment-7855620984) shows
that three other texts still use the wording "per document link". These texts are [CNS-015],
scenario `CNS-015.03` and [CNS-029]. A binding author can read them as a rule that the keys of one
link go to every index that the link feeds. That reading gives a different failure for the same
input than [CNS-028] and scenario `CNS-028.04`. It conflicts with the decision in [issue
#217](https://github.com/cairn-proofs/oscal-bindings-specs/issues/217#issuecomment-7854767407).

## What Changes

1. [CNS-015] says that the operation adds the keys of the remote target nodes of each entry of
   [CNS-027]. It no longer says that the operation adds the remote target nodes of each
   document link.
2. Scenario `CNS-015.03` states the same condition in the same words.
3. [CNS-029] says that the operation adds the key of each remote target node to the index of the
   name of the entry that selects the node.

The change adds no requirement, no scenario and no behavior. The two evaluators in `scripts/`
already add the keys of each entry to the index of the name of that entry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `constraint-validation`: the text of [CNS-015], the text of scenario `CNS-015.03` and the text
   of [CNS-029].

## Impact

1. `openspec/specs/constraint-validation/spec.md`: the three texts, at the sync.
2. `VERSION` stays `0.13.1+oscal.1.2.3`. The change makes the prose clearer and changes no
   required behavior, so it is a fix ([STO-001]). The release of `0.13.1` is not yet published, so
   no other increment is necessary.
3. No change to `scripts/`, the manifest, the corpus, the evaluator, `formal/`, the templates,
   `openspec/spec-ids.yaml` or `openspec/requirements.json`. The requirement index holds the
   identifier and the title of each requirement, and no title changes.

[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[CNS-027]: ../../specs/constraint-validation/spec.md#requirement-cns-027-an-index-entry-that-reads-another-document-holds-the-queries-of-that-part
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[CNS-029]: ../../specs/constraint-validation/spec.md#requirement-cns-029-a-remote-node-adds-a-key-and-gives-no-other-result
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
