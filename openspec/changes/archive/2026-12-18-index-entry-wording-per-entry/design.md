# Design

## Context

See [proposal.md](proposal.md#why). The change `index-entries-sharing-a-document-link` made
[CNS-028] state the reading "per entry" for a document link that two `index` entries select. The
[review of pull request
#276](https://github.com/cairn-proofs/oscal-bindings-specs/pull/276#issuecomment-7855620984)
found three texts that still use the reading "per document link".

1. The change is wording only. It changes the text of [CNS-015], of scenario `CNS-015.03` and of
   [CNS-029]. It changes no code, manifest, corpus, evaluator, Dafny source or template.
2. The two evaluators in `scripts/` add the keys of each entry to the index of the name of that
   entry. The self-tests `CNS-028.04` and the same-name test already check this on both
   evaluators. So the change needs no new test.
3. [CNS-014] states that all entries with one name share one index. So "the index of the name of
   the entry" is the same index as "the index of the entry" in the cases of one name.

## Goals / Non-Goals

**Goals:**

1. [CNS-015], scenario `CNS-015.03` and [CNS-029] use the same reading as [CNS-028]: each entry
   adds the keys that its own target queries select.

**Non-Goals:**

1. A new requirement, scenario or behavior.
2. A change to `scripts/`, the manifest, the corpus or the evaluator.

## Decisions

### 1. The three texts name the entry, not the document link

1. [CNS-015] ends with "after it adds the keys of the remote target nodes of each entry of
   [CNS-027]". The text keeps the exception for an operation that a later requirement
   defines. It stays at 500 characters or fewer.
2. Scenario `CNS-015.03` uses the same words in its `WHEN` line. The identifier and the heading
   do not change.
3. [CNS-029] adds "of the name of the entry that selects the node" after "the index". It keeps
   the rule that a remote node gives no other result and that the operation does not read a
   document link of a resolved target.

The alternative was to leave the three texts as they are, because [CNS-028] already states the
reading. A reader of [CNS-015] or [CNS-029] alone can still read "per document link", so the
alternative leaves the gap open.

### 2. The change is a delta of the three requirements

The delta holds the full text of [CNS-015] and [CNS-029] with all their scenarios, as the
archive step requires for a modified requirement. No scenario is renamed or removed. The change
adds no requirement, so `next` of `CNS` in `openspec/spec-ids.yaml` stays 31.

### 3. The version stays

`VERSION` stays `0.13.1+oscal.1.2.3`. The text becomes clearer and no required behavior changes,
which [STO-001] (scenario STO-001.05) calls a fix. `0.13.1` is one fix step above the release
`v0.13.0+oscal.1.2.3`, so it meets STO-004.

## Testing

1. Spec: `npm run spec-ids`, `npm run requirements:check` and `npm run validate` pass after the
   archive. The text of [CNS-015] has 500 characters or fewer.
2. Coverage: `npm run coverage:check` passes. No scenario identifier changes.
3. Existing tests: `npm run constraints:self-test` still passes. No test changes.

## Risks / Trade-offs

1. [A reader finds the new wording of [CNS-015] less direct than the old one] → The new wording
   uses the terms of [CNS-027] and [CNS-028]: "entry" and "remote target nodes".

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[CNS-027]: ../../specs/constraint-validation/spec.md#requirement-cns-027-an-index-entry-that-reads-another-document-holds-the-queries-of-that-part
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[CNS-029]: ../../specs/constraint-validation/spec.md#requirement-cns-029-a-remote-node-adds-a-key-and-gives-no-other-result
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
