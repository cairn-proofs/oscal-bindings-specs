# Tasks

Scope note: these tasks run in the contract store, `cairn-proofs/oscal-bindings-specs` (issue #167).
The work in each binding is out of scope (design.md, Non-Goals 5).

## Task Dependency Graph

```
 1 (branch, plan) --> 2 (reference resolver) --> 3 (corpus operations) --> 4 (fixtures) --> 5 (sync)
```

Group 3 calls the resolver of group 2. Group 4 adds cases that the checks of group 3 prove. Group 5
syncs the specs that the cases of group 4 cite. The groups run in order.

## 1. Branch and planning commit

- [x] 1.1 Create the feature branch from #167 with `gh issue develop 167 --base main`, with the
      user's approval, and check it out. Commit the planning artifacts of this change as the first
      commit, with `#167` in the message. Verify `git branch --show-current` is not `main`,
      `openspec list` shows only this change, and
      `openspec validate add-reference-resolution --strict` passes.

## 2. Reference resolver

- [x] 2.1 Add `scripts/reference-resolver.ts` (design.md, [D9]). It exports one function that takes
      the document, the Normalized Path of the reference, the base URI or none, the resolver table
      of [D7], and the YAML flag. It returns the parsed target, its base URI and the list of
      requested URIs, or an error category with the list of requested URIs. It follows [REF-001]
      to [REF-011], [REF-013] and [REF-014]. It resolves an `href` by RFC 3986, Section 5.2, with a
      strict parser in its own code, and not with the WHATWG `URL` parser. It parses JSON and YAML
      targets with the parsers that `scripts/check-corpus.ts` already uses. Verify
      `npm run typecheck` passes.
- [x] 2.2 Add `--self-test` to the resolver, and the script `reference-resolver:self-test` to
      `package.json` before `corpus:check` in `npm run check`. The self-test covers the normal and
      the abnormal examples of RFC 3986, Sections 5.4.1 and 5.4.2, with `http:g` as the strict
      example, the base URI check of [REF-002], the media-type rule of [REF-014] with a parameter
      and with uppercase letters, a `base64` value without padding and one with pad bits that are
      not zero, the first-byte rule of [REF-009] with a byte order mark before `{`, and a SHA-256
      hash in lowercase and in uppercase digits. It also covers [REF-011.02] with a test whose name
      starts with `REF-011.02`, on a document that it builds in memory, because a corpus case cannot
      hold a document that fails the constraint manifest. Verify
      `npm run reference-resolver:self-test` passes, and that it fails when one expected result of
      RFC 3986, Section 5.4.2 changes.
- [x] 2.3 Add the resolver self-test to the check list in `README.md`. Verify each command that the
      README names exists in `package.json`.
- [x] 2.4 Commit group 2 with `#167` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 3. Corpus operations

- [x] 3.1 Add `resolve-import` and `resolve-link` to `OPERATIONS` in `scripts/check-corpus.ts`, with
      the fields of [D7]. For each case, run the reference resolver and fail when its result differs
      from the expected result or from `expected-requests`. Count each `input` of a resolver table
      as a file that a case uses. Accept the `yaml` field only for the two new operations. Run a
      case with no `yaml` field with both YAML flag values, and fail when the results or the
      request lists differ. Make these other changes of [D7]:
      1. Check each case `input`, and each table `input` that a case returns as its target,
         against the schema and the constraint manifest.
      2. Check the `sha256` of each `source` of a case of the new operations.
      3. Let `--write` write the `expected` file of a `resolve-import` case.
      4. Allow `expected-element` in a `resolve-link` case. Today the script allows it only in a
         builder case.

      Add a self-test for each new rule of the script, and update the header comment. Verify
      `npm run corpus:check` passes with no case of the new operations.
- [x] 3.2 Update `corpus/1.2.3/README.md`. Verify each operation in `OPERATIONS` has an entry in the
      README, and that no README statement is false for a resolution case:
      1. Add the two operations to the operation list, with the resolver table of [D7].
      2. Add the fields `reference`, `base-uri`, `resolver`, `yaml`, `expected-base-uri` and
         `expected-requests` to the case fields. State that `expected-base-uri` is `null` when the
         target has no base URI.
      3. State that a runner skips a case whose `yaml` field does not match the binding.
      4. Add `documents/resolution/` to the layout list.
- [x] 3.3 Commit group 3 with `#167` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 4. Corpus fixtures

- [x] 4.1 Copy `nist.gov/SP800-53/rev5/json/NIST_SP-800-53_rev5_LOW-baseline_profile.json` from
      `usnistgov/oscal-content` at commit `78650f02ad9321bb7b817846f8fbd4f2bcd620de` into
      `corpus/1.2.3/documents/resolution/`, with its `source` and `sha256`. Add the
      `resolve-import` case of [D8] item 1. Its `notes` state that the table maps the catalog URI to
      the corpus `catalog.json` as a stand-in. Verify `npm run corpus:check` reports no failure for
      the case.
- [x] 4.2 Add the cases of [D8] items 2 to 4, with the existing corpus documents and a short XML
      file in `documents/resolution/`. In the same task, add `reference-error` to `categories` in
      `corpus/1.2.3/cases.json`, because the case of item 2 is its first case. Verify
      `npm run corpus:check` reports no failure.
- [x] 4.3 Add the hand-written documents and cases for each other new scenario of the two delta
      specs, except [REF-011.02] and [REF-012.01]. Each case cites the scenarios that it tests, and
      its `notes` name the rule. Compute each hash with `sha256sum` and record the command in the
      `notes`. Add `integrity-error` to `categories` in the same step as the first case of
      [REF-008.02]. Run `npm run corpus:write` for each new expected file, and read each one by
      hand. Verify `npm run corpus:check` passes, and that each new scenario identifier, except
      [REF-011.02] and [REF-012.01], is in the `requirements` of a case.
- [x] 4.4 Commit group 4 with `#167` in the message, and state that `npm run check` passed. Verify
      `npm run check` passes before the commit.

## 5. Sync

- [x] 5.1 Sync the deltas of this change into `openspec/specs/` without archiving the change. In the
      same commit:
      1. Add the prefix `REF` for `reference-resolution` with `next: 15` and
         `implemented-by: binding` to `openspec/spec-ids.yaml`, and set `next: 16` for `ERR`.
      2. Add `"openspec/specs/reference-resolution"` to `CONTENTS` in `scripts/build-archive.ts`,
         so that the archive ships the spec.
      3. Add [REF-012.01] to `openspec/scenario-checks.yaml` as `by-design`, because each binding
         offers its own resolvers and no store script can observe them.
      4. Run `npm run requirements:write` and `npm run coverage:write`.

      Verify `npm run spec-ids`, `npm run archive:self-test` and `npm run coverage:check` pass,
      `openspec show reference-resolution --type spec` lists [REF-001] to [REF-014], and
      `openspec/requirements.json` holds the sixteen new entries.
- [x] 5.2 Search the tracked files outside `openspec/changes/` for a count of the error categories,
      for example "eight error categories", and update each one to ten. Update the capability list
      and count in `.agents/summary/codebase_info.md`. Verify `npm run check` passes, including
      `releases:check`. `VERSION` stays `0.11.0+oscal.1.2.3`.
- [ ] 5.3 Archive the change in the same pull request, after the required review. Verify
      `npm run check` passes and `openspec list` shows no active change.

## Workflow follow-up

These steps run after the pull request merges, so they are not tracked tasks.

- After the merge, tag the next release on `main`, with the user's approval. The release notes list
  the new capability and the two new error categories. The upgrade notes state that a binding
  implements [REF-001] to [REF-014] and reports the two new categories.
- After the release, each binding gets a pin-move issue. Also open one issue in the tracker of each
  binding for the new capability, with the user's approval. The pin-move issue does not replace it.
- Comment on #161 and #169 that they can cite the capability, and close #167 with the pull request.

[D7]: design.md#d7-the-corpus-describes-the-resolver
[D8]: design.md#d8-the-cases-use-nist-content-where-it-exists
[D9]: design.md#d9-a-reference-resolver-in-the-store
[REF-001]: specs/reference-resolution/spec.md#requirement-ref-001-a-resolver-from-the-caller-reads-each-target
[REF-002]: specs/reference-resolution/spec.md#requirement-ref-002-the-caller-gives-the-base-uri-of-a-document
[REF-009]: specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-011]: specs/reference-resolution/spec.md#requirement-ref-011-resolve-a-link-to-a-back-matter-resource
[ERR-014.01]: specs/error-model/spec.md#scenario-err-01401-a-reference-error-is-not-a-parse-error
[ERR-015.01]: specs/error-model/spec.md#scenario-err-01501-an-integrity-error-is-not-a-parse-error
[REF-012.01]: specs/reference-resolution/spec.md#scenario-ref-01201-a-refused-scheme
[REF-008.02]: specs/reference-resolution/spec.md#scenario-ref-00802-a-hash-that-differs
[REF-012]: specs/reference-resolution/spec.md#requirement-ref-012-a-resolver-that-a-binding-offers-reports-a-refused-uri-as-a-read-error
[REF-013]: specs/reference-resolution/spec.md#requirement-ref-013-an-earlier-component-definition-import-resolves-when-the-search-reaches-it
[REF-014]: specs/reference-resolution/spec.md#requirement-ref-014-a-media-type-names-json-or-yaml
[REF-011.02]: specs/reference-resolution/spec.md#scenario-ref-01102-a-reference-link-with-no-resource
