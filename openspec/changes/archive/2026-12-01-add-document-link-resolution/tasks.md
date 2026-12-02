# Tasks

Scope note: these tasks run in the contract store, `cairn-proofs/oscal-bindings-specs`, for the
reference-resolution part of #175. The work in each binding is out of scope.

## Task Dependency Graph

```
 1 (branch, plan) --> 2 (reference resolver) --> 3 (corpus operation) --> 4 (fixtures) --> 5 (sync)
```

Group 3 calls the resolver of group 2. Group 4 adds cases that the corpus runner of group 3 proves. Group 5
syncs the spec that the cases of group 4 cite. The groups run in order.

## 1. Branch and planning commit

- [x] 1.1 Create the feature branch from #175 with `gh issue develop 175 --base main`, with the
      user's approval, and switch to it. Commit the planning artifacts of this change as the first
      commit, with `#175` in the message. Verify `git branch --show-current` is not `main`,
      `openspec list` shows only this change, and
      `openspec validate add-document-link-resolution --strict` passes.

## 2. Reference resolver

- [x] 2.1 Add the document links of [D5] to `scripts/reference-resolver.ts`. Export a function that
      follows [REF-015] and [REF-016]. It takes the document, the Normalized Path of a `link`, the
      base URI or none, the resolver table and the YAML flag. It does these steps in order:
      1. It applies [REF-002] to the base URI ([D3]).
      2. It reports `access-error` for a `link` that is not a document link.
      3. It resolves the `href` with the existing code of [REF-003] and [REF-005] to [REF-010].
      4. It compares the type of the target with the allowed type.

      Verify `npm run typecheck` passes.
- [x] 2.2 Add self-tests to `npm run reference-resolver:self-test`:
      1. The OSCAL 1.2.3 metaschema gives one document link pattern, the `link` with the `rel`
         `system-security-plan` of a `leveraged-authorization`, with the allowed type
         `system-security-plan` ([D5]).
      2. A constraint target with a `doc()` call on `import-ssp/@href` gives no document link. The
         test uses the target as a string, because the metaschema holds that call in a comment.
      3. A relative base URI and a `link` that is not a document link give `reference-error`.

      Verify the self-test passes, and that it fails when the allowed type in test 1 changes.
- [x] 2.3 Commit group 2 with `#175` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 3. Corpus operation

- [x] 3.1 Add `resolve-document-link` to `OPERATIONS` and `RESOLUTION_OPERATIONS` in
      `scripts/check-corpus.ts`, with the fields of [D4]. Run the function of task 2.1 for each
      case, and fail when its result differs from the expected result or from
      `expected-requests`. Let `--write` write the `expected` file of a case, as for
      `resolve-import`. Add a self-test for each new rule of the script, and update the header
      comment. Verify `npm run corpus:check` passes with no case of the new operation.
- [x] 3.2 Update `corpus/1.2.3/README.md`:
      1. Add the operation to the operation list.
      2. State that its `reference` is the Normalized Path of the `link`.
      3. State that it has the other fields of a `resolve-import` case.
      4. Change each README statement that names only `resolve-import` and `resolve-link`, and is
         false for the new operation. Examples: the layout entry for `documents/resolution/`, the
         targets that `--write` writes, and the field rules 11 to 16 of the case list.

      Verify each operation in `OPERATIONS` has an entry in the README, and that no README
      statement is false for a `resolve-document-link` case.
- [x] 3.3 Commit group 3 with `#175` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 4. Corpus fixtures

- [x] 4.1 Add a hand-written SSP to `corpus/1.2.3/documents/resolution/` that meets the schema and
      the constraint manifest. It holds a leveraged authorization with these links:
      1. A `system-security-plan` link with an absolute `href`.
      2. A `system-security-plan` link with a fragment `href` to a resource whose `rlink` is
         relative.
      3. A link with the `rel` `reference`.

      One component holds a link with the `rel` `implements-policy`. Verify `npm run corpus:check`
      fails only because the file has no case.
- [x] 4.2 Add one case for each scenario of [REF-015] and [REF-016]. Each case cites the scenarios
      that it tests, and its `notes` name the rule. The targets are existing corpus documents where
      one fits: a valid SSP for [REF-015.01] and [REF-016.01], and the catalog for [REF-015.02].
      [REF-016.03], [REF-016.04] and [REF-016.05] have `expected-requests` `[]`. Run `npm run corpus:write` for
      each new expected file, and read each one by hand. Verify `npm run corpus:check` passes, and
      that each new scenario identifier is in the `requirements` of a case.
- [x] 4.3 Commit group 4 with `#175` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 5. Sync

- [x] 5.1 Sync the delta of this change into `openspec/specs/` without archiving the change. In the
      same commit, set `next: 17` for `REF` in `openspec/spec-ids.yaml`, and run
      `npm run requirements:write` and `npm run coverage:write`. Verify `npm run spec-ids` and
      `npm run coverage:check` pass, `openspec show reference-resolution --type spec` lists
      [REF-015] and [REF-016], and `openspec/requirements.json` holds the two new entries.
- [x] 5.2 Archive the change in the same pull request, after the required review. Verify
      `npm run check` passes and `openspec list` shows no active change.

## Workflow follow-up

These steps run after the pull request merges, so they are not tracked tasks.

- After the merge, tag the next release on `main`, with the user's approval. The release notes list
  [REF-015] and [REF-016].
- After the release, each binding gets a pin-move issue. Also open one issue in the tracker of each
  binding for the two new requirements, with the user's approval. The pin-move issue does not
  replace it.
- Comment on #175 that its evaluation can cite [REF-016] to read the leveraged SSP. Keep #175 open.

[D3]: design.md#d3-the-existing-href-rules-apply-with-no-change
[D4]: design.md#d4-a-new-corpus-operation
[D5]: design.md#d5-the-reference-resolver-reads-the-doc-calls-of-the-metaschema
[REF-003]: ../../specs/reference-resolution/spec.md#requirement-ref-003-an-href-resolves-against-the-base-uri
[REF-005]: ../../specs/reference-resolution/spec.md#requirement-ref-005-a-fragment-reference-names-a-back-matter-resource
[REF-010]: ../../specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
[REF-015]: specs/reference-resolution/spec.md#requirement-ref-015-a-document-link-allows-the-document-type-that-its-doc-call-names
[REF-016]: specs/reference-resolution/spec.md#requirement-ref-016-resolve-a-document-link
[REF-015.01]: specs/reference-resolution/spec.md#scenario-ref-01501-a-leveraged-authorization-links-a-system-security-plan
[REF-015.02]: specs/reference-resolution/spec.md#scenario-ref-01502-a-leveraged-authorization-links-a-catalog
[REF-016.01]: specs/reference-resolution/spec.md#scenario-ref-01601-an-absolute-href
[REF-016.03]: specs/reference-resolution/spec.md#scenario-ref-01603-a-link-of-a-leveraged-authorization-with-another-rel
[REF-016.04]: specs/reference-resolution/spec.md#scenario-ref-01604-a-link-of-a-component
[REF-016.05]: specs/reference-resolution/spec.md#scenario-ref-01605-a-relative-base-uri-and-a-link-that-is-not-a-document-link
