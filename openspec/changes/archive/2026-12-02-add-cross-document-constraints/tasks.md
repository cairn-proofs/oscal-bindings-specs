# Tasks

Scope note: these tasks run in the contract store, `cairn-proofs/oscal-bindings-specs`, for the
evaluation part of #175. The work in each binding is out of scope.

## Task Dependency Graph

```
 1 (branch, plan) --> 2 (manifest) --> 3 (evaluators) --> 4 (corpus operation) --> 5 (fixtures) --> 6 (sync)
```

Group 3 reads the `remote` member of group 2. Group 4 calls the functions of group 3. Group 5
adds cases that the runner of group 4 proves. Group 6 syncs the specs that the cases of group 5
cite. The groups run in order.

## 1. Branch and planning commit

- [x] 1.1 Create the feature branch from #175 with `gh issue develop 175 --base main`, with the
      user's approval, and switch to it. Commit the planning artifacts of this change as the first
      commit, with `#175` in the message. Verify `git branch --show-current` is not `main`,
      `openspec list` shows only this change, and
      `openspec validate add-cross-document-constraints --strict` passes.

## 2. The remote member of the manifest

- [x] 2.1 Add the member `remote` to `manifest/constraints.schema.json`, with `link` and `target`
      as lists of queries. Require it for an `index` entry with `partial` true, and forbid it
      for each other entry ([STO-069]). Add self-tests for both rules to the script that checks
      the schema. Name the test of the second rule `STO-069.02: ...`. Verify `npm run constraints:check` fails only because `constraints.json` has no
      `remote` member.
- [x] 2.2 Write the member in `scripts/constraints-lib.ts` as [D2] states. Keep the `localPart`
      of `scripts/metapath.ts` unchanged. Add self-tests to `npm run constraints:self-test`:
      1. `STO-069.01: ...`: the OSCAL 1.2.3 manifest has `remote` on
         `oscal-ssp-by-component-uuid-index` only.
      2. The link queries select the `link` of [CNS-027.01] on a document that the test builds.
      3. The target queries select the two nodes of [CNS-027.02].
      4. A `doc()` call with a shape that the generation cannot translate fails the generation
         and names the call.

      Name the tests of items 2 and 3 with the scenario identifier and `:`, as the coverage
      check needs. Verify the self-test fails when the generation drops the final step of the
      link argument.
- [x] 2.3 Add `remote.link` and `remote.target` to `queriesOf` in `scripts/constraints.ts`, so that
      `checkManifest` compiles them and checks their patterns as [STO-059] states. Apply the `$`
      rule of [CNS-024] to `remote.target` if it applies to `target`. Add a self-test in which a
      `remote` query that is not RFC 9535 fails `checkManifest`.
- [x] 2.4 Regenerate in the documented order: `npm run constraints:write`, `npm run corpus:cases`,
      `npm run corpus:write`, `npm run coverage:write`. Read the diff of `constraints.json` by hand:
      only the one entry changes, and the `reportable` flags do not change. Commit group 2 with `#175` in the message, and state that
      `npm run check` passed. Verify `npm run check` passes before the commit.

## 3. Evaluators

- [x] 3.1 Add the check of [CNS-028] to the manifest evaluator in
      `scripts/constraints-manifest.ts`. It takes the document, the base URI, the resolver table,
      and the strict flag. It runs the `remote` queries, calls the function of
      `scripts/reference-resolver.ts` that resolves a document link, and applies [CNS-029] and
      [CNS-030]. Verify `npm run typecheck` passes.
- [x] 3.2 Add the same check to the reference evaluator in `scripts/constraint-reference.ts` as
      [D5] states. Add a `doc()` function to `scripts/metapath.ts` that takes a resolved
      target. Verify the `doc()` call of the metaschema no longer throws in that path, and that
      each other caller of the evaluator keeps its result.
- [x] 3.3 Add a self-test for each scenario of [CNS-028], [CNS-029] and [CNS-030], and for
      [CNS-015.03]. Name each with the scenario identifier and `:`. Add a test that the two
      evaluators agree on each of these cases. Check `coverage-faults.ts` and add a fault patch if
      the new function in `scripts/constraints-manifest.ts` needs one. Verify each self-test
      fails when its rule changes.
- [x] 3.4 Commit group 3 with `#175` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 4. Corpus operation

- [x] 4.1 Add `check-remote-constraints` to `OPERATIONS` and `RESOLUTION_OPERATIONS` in
      `scripts/check-corpus.ts`, with the fields of [D6]. Run the check of group 3 with both
      evaluators for each case. Fail when a result differs from `expected-constraints`, from
      `expected-category`, or from `expected-requests`. Let `--write` write nothing for it, as no
      expected file exists. Add a self-test for each new rule, and update the header comment.
      Verify `npm run corpus:check` passes with no case of the new operation.
- [x] 4.2 Update `corpus/1.2.3/README.md`:
      1. Add the operation to the operation list, with its fields.
      2. Change each statement that names only the existing resolution operations and is false for
         the new operation. Examples: the layout entry for `documents/resolution/`, the field
         rules for `base-uri`, `resolver` and `expected-requests`, and the rule that a case without
         `reference` is not valid.

      Verify each operation in `OPERATIONS` has an entry in the README.
- [x] 4.3 Commit group 4 with `#175` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 5. Corpus fixtures

- [x] 5.1 Add hand-written documents to `corpus/1.2.3/documents/resolution/` that meet the schema:
      1. A system security plan with a leveraged authorization link and `provided-by` links that
         name the keys of the scenarios of [CNS-028].
      2. A leveraged SSP with a `by-component` for the key of [CNS-028.01], a `by-component` with
         the key of a local node ([CNS-029.01]), and a leveraged authorization link
         ([CNS-029.02]).
      3. A system security plan with no leveraged authorization ([CNS-028.03]).

      Verify `npm run corpus:check` fails only because the files have no case.
- [x] 5.2 Add one case for each scenario of [CNS-028], [CNS-029] and [CNS-030]. Each case cites the
      scenarios that it tests, and its `notes` name the rule. Cases for [CNS-030.01] and
      [CNS-030.02] use the same input with the strict flag unset and set. [CNS-030.05] and
      [CNS-030.06] use a plan with two document links. Verify
      `npm run corpus:check` passes, and that each new scenario identifier is in the
      `requirements` of a case.
- [x] 5.3 Commit group 5 with `#175` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 6. Sync

- [x] 6.1 Sync the deltas of this change into `openspec/specs/` without archiving the change. The
      deltas modify CNS-014, CNS-015 and STO-011. Put
      [CNS-027] below CNS-014 and above CNS-015, and [CNS-028] to [CNS-030] below CNS-015. In
      the same commit, set `next: 31` for `CNS` and `next: 70` for `STO` in
      `openspec/spec-ids.yaml`, and run `npm run requirements:write` and
      `npm run coverage:write`. Verify `npm run spec-ids` and `npm run coverage:check` pass, and
      that each synced requirement is 500 characters or fewer after the sync.
- [x] 6.2 Archive the change in the same pull request, after the required review. Verify
      `npm run check` passes and `openspec list` shows no active change.

## Workflow follow-up

These steps run after the pull request merges, so they are not tracked tasks.

- After the merge, tag the next release on `main`, with the user's approval. The release notes list
  [CNS-027] to [CNS-030] and the `remote` member.
- After the release, each binding gets a pin-move issue. Also open one issue in the tracker of each
  binding for the new requirements, with the user's approval. The pin-move issue does not replace
  it.
- Close #175 with the pull request.

[CNS-015.03]: specs/constraint-validation/spec.md#scenario-cns-01503-a-reference-into-a-leveraged-system-with-the-remote-keys
[CNS-027]: specs/constraint-validation/spec.md#requirement-cns-027-an-index-entry-that-reads-another-document-holds-the-queries-of-that-part
[CNS-027.01]: specs/constraint-validation/spec.md#scenario-cns-02701-the-link-queries-of-the-system-security-plan-entry
[CNS-027.02]: specs/constraint-validation/spec.md#scenario-cns-02702-the-target-queries-of-the-system-security-plan-entry
[CNS-028]: specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[CNS-028.01]: specs/constraint-validation/spec.md#scenario-cns-02801-a-reference-that-the-leveraged-ssp-satisfies
[CNS-028.03]: specs/constraint-validation/spec.md#scenario-cns-02803-a-document-with-no-document-link
[CNS-029]: specs/constraint-validation/spec.md#requirement-cns-029-a-remote-node-adds-a-key-and-gives-no-other-result
[CNS-029.01]: specs/constraint-validation/spec.md#scenario-cns-02901-a-local-node-with-the-key-of-a-remote-node
[CNS-029.02]: specs/constraint-validation/spec.md#scenario-cns-02902-a-leveraged-ssp-with-a-leveraged-ssp
[CNS-030]: specs/constraint-validation/spec.md#requirement-cns-030-an-unresolved-document-link-gives-no-failure-or-an-error-in-strict-mode
[CNS-030.01]: specs/constraint-validation/spec.md#scenario-cns-03001-a-target-that-the-resolver-does-not-find
[CNS-030.02]: specs/constraint-validation/spec.md#scenario-cns-03002-a-target-that-the-resolver-does-not-find-in-strict-mode
[CNS-030.05]: specs/constraint-validation/spec.md#scenario-cns-03005-one-document-link-resolves-and-one-does-not
[CNS-030.06]: specs/constraint-validation/spec.md#scenario-cns-03006-two-document-links-that-do-not-resolve-in-strict-mode
[CNS-024]: ../../specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node
[STO-059]: ../../specs/contract-store/spec.md#requirement-sto-059-the-manifest-selects-nodes-with-rfc-9535-queries
[D2]: design.md#d2-the-manifest-holds-the-remote-queries
[D5]: design.md#d5-the-reference-evaluator-evaluates-the-doc-branch
[D6]: design.md#d6-a-new-corpus-operation
[STO-069]: specs/contract-store/spec.md#requirement-sto-069-a-partial-index-entry-holds-the-queries-of-its-remote-part
