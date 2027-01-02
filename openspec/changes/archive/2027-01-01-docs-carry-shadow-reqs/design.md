# Design

Source: [issue #331](https://github.com/cairn-proofs/oscal-bindings-specs/issues/331), its
[analysis](https://github.com/cairn-proofs/oscal-bindings-specs/issues/331#issuecomment-8262839135),
its four decision comments and the
[answer](https://github.com/cairn-proofs/oscal-bindings-specs/issues/331#issuecomment-8289517670)
to them.

## Context

See [proposal.md](proposal.md#why) for the motivation. The answer to the decision comments sets
these rules:

1. A statement is a binding duty only when it changes a result or a claim of the binding. A step of
   a tool stays guide text (decision 1, option A).
2. The change also moves each binding duty that only a `contract-store` requirement states into a
   capability that a binding implements (decision 2, option A).
3. The change reviews `docs/` and `templates/binding/` one time. The new `contract-store`
   requirement has a `by-design` reason and no script (decision 3, option A).
4. No requirement tells a binding to run the binding checker in its CI. Step 3 of
   `docs/sticker.md` stays guide text (decision 4, option C).

The code that the change touches:

1. `scripts/traceability.ts` holds the pure record rules: `badgeText()`, `reportText()` and
   `checkRecord()`, and `DEFAULT_REPORT`. Its self-test (`npm run traceability:self-test`) runs
   them on in-memory input.
2. `scripts/binding-check.ts` holds the rules that read the files of the binding: `reportPath()`,
   `resolveReport()`, `checkReport()` and `checkEvaluator()`. `main()` runs `checkReport()` only
   when the record has no `[record-schema]` or `[record-format]` failure. Each failure is one line
   on stderr that starts with the rule name in brackets. The exit code is 1 on a failure.
3. `npm run templates:write` bundles `scripts/binding-check.ts` into
   `templates/binding/bin/check-binding.mjs`, and writes `templates/binding/README.md` from
   `generateReadme()` in `scripts/templates.ts`. The self-test of `scripts/templates.ts` runs the
   bundle in temporary binding repositories (`fixture()`, `run()`, `write()`).
4. `proseLines()` and `withoutCode()` of `scripts/spec-markdown.ts` leave out fenced code blocks
   and inline code spans.
5. The pre-commit hook runs the checker in a checkout of all staged files
   (`git checkout-index --all`), from the root of that checkout. A staged `README.md` is in it.
6. The record is at `openspec/traceability.json`, or at the path of `--record`, relative to the
   working directory of the checker.

### Result of the review

The review read each file of `docs/` and `templates/binding/`, and each requirement of
`contract-store` that names a binding. It found these binding duties with no requirement of a
binding capability:

1. The sticker links to the conformance report at the report path (`docs/sticker.md` step 2, and
   [STO-062.03]). [SRF-018] condition 3 states it.
2. The image of the sticker reads `$.badge` from the record of the binding (`docs/sticker.md`
   step 2). [SRF-018] condition 3 states it ([D2]).
3. The binding keeps the conformance report, with the file name `conformance.md`, at the report
   path, and the file equals the report of the record (`docs/sticker.md` step 1, the agent guide,
   the template README, [STO-108] and [STO-064]). [SRF-025] states it ([D1]).

The review classed each other statement in one of these groups:

1. A requirement of a binding capability already states the duty. Examples: the record members
   ([SRF-015], [SRF-016], [SRF-017], [SRF-019]), the evaluator copy and module ([SRF-020],
   [SRF-023], [SRF-024]), the expected failures ([VER-007]), the pin ([VER-005]) and the departure
   of a failure (`docs/evaluator.md`, "The manifest entry of a failure", [PRS-029]).
2. The statement explains a way to meet such a requirement. The agent guide rule "Do not copy a
   contract file of the contract store into this binding and edit it" is in this group: a binding
   that edits its copy no longer holds the pinned content, which [VER-005] fixes by `sha256`. Other
   examples: the two ways to find the
   manifest entry of a failure, `sys.setrecursionlimit`, the Normalized Path conversion, and the
   `__pycache__` directories of a Python copy.
3. The statement is a step of a tool. Examples: "Commit the report", "Do not skip the hook with
   `--no-verify`", the steps of a pin move, the install options, `OSCAL_SPECS_ARCHIVE`, the
   identifier rules that the checker applies to the specs of a binding, and step 3 of
   `docs/sticker.md`.
4. The statement describes the record that the install script writes. Example: "`pin.archive` is
   the URL of the release asset". [SRF-015] states that `pin.sha256`, not that URL, fixes the
   content, so a binding that writes another URL claims the same pin.

[STO-108] is the only `contract-store` requirement whose text states a binding duty: "The
conformance report of a binding SHALL be a Markdown file `conformance.md`".

## Goals / Non-Goals

**Goals:**

1. The requirement index states each duty that a shipped file gives a binding.
2. The binding checker fails a README sticker that links to the contract store.

**Non-Goals:**

1. A script that finds a binding duty in English text. Decision 3 rejects it.
2. A check of the owner, the repository or the branch in the sticker URLs. The record holds none of
   them.
3. A change to a binding repository. Each binding gets a pin-move issue after the release.
4. The knowledge base in `.agents/summary/`. Its own workflow regenerates it.

## Decisions

### D1. The report duty is a new requirement of binding-surface for every binding

[SRF-025] states the report path and the duty to keep the report there. [STO-108] keeps the rule
of the record JSON Schema for `report`, and states where the checker reads and writes the report.
Its scenarios stay unchanged, because they state the results of the schema and of the checker, and
self-tests of `scripts/templates.ts` and `scripts/traceability.ts` name them.

The duty applies to each binding, not only to a binding that shows the sticker. Source: the text
of [STO-108] gives the duty to "a binding" with no condition, and decision 2 moves the duty with no
change of scope.

Alternatives:

1. A fourth condition of [SRF-018]. Rejected: it limits the duty to a binding that shows the
   sticker, so it changes the scope of the duty that [STO-108] states.
2. A new sentence in [SRF-015]. Rejected: the description then has more than 500 characters, and
   [SRF-015] states the schema of the record, not a file next to it.
3. Remove [STO-108] and move its scenarios to [SRF-025]. Rejected: the symbolic link rule and the
   schema pattern are rules of the checker and of the schema, which the contract store implements
   ([STO-130]).

### D2. Condition 3 of SRF-018 covers the image and the link of the sticker

Condition 3 states that each sticker reads `badge` from the record and links to the report. It
names `docs/sticker.md` for the exact URL forms, as the config rule for binding specs allows.
Source: decision 1. A sticker whose image reads another file shows another claim, and step 2 of
`docs/sticker.md` is the only text that states the record path of the image URL. Without it, the
scan of the first "Done when" item of the issue still finds a doc-only duty.

Alternative: the link target only, as the analysis names it. Rejected for the reason above.

### D3. The checker checks the image URL and the link target

The checker fails when the `url` of a sticker does not name the record, and when the link does not
name the report path. Source: item 3 of the proposal of the issue ("check what a script can
check"), read with [D2]. The analysis gives the sticker definition and the link check. It defines
a sticker as an image link with the Shields URL "that reads the `badge` member of the record", with
the label `oscal-bindings-specs`. This design reads that phrase as the parameter `query` `$.badge`,
and adds the check of the parameter `url`, which uses the same parse.

Alternative: the link target only. Rejected: condition 3 then has a part that a script can check
and that no script checks.

### D4. The checker matches one Markdown line with regular expressions

The checker reads `README.md` line by line with `proseLines()`, and removes inline code with
`withoutCode()`. It does not add a Markdown parser. Source: [STO-055] requires a bundle that needs
no installed package, and the sticker of `docs/sticker.md` is one line.

The rules, in this order:

1. An image is a match of
   `!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)`. Group 1 is the image URL.
2. An image is a sticker candidate when `new URL()` accepts its URL, the protocol is `https:`, the
   host is `img.shields.io`, the path is `/badge/dynamic/json` and `label` is `oscal-bindings-specs`.
   `URLSearchParams` decodes the parameters. Each other image is not a sticker, also when `new URL()`
   throws. A candidate whose `query` is not `$.badge`, or has none, is a failure (item 6 of
   [Error handling](#error-handling)). Source: a wrong `query` is the same defect as a wrong `url`,
   so it must not hide the sticker.
3. `encodePath(p)` is the function of step 2 of `docs/sticker.md`:
   `p.split("/").map((s) => encodeURIComponent(s).replace(/[()]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/")`.
4. The image rule: the decoded `url` matches
   `^https://raw\.githubusercontent\.com/[^/?#]+/[^/?#]+/[^?#]+/` followed by the escaped
   `encodePath(record path)` and `$`. The branch part `[^?#]+` can hold `/`.
5. The image is the text of a link when the character before the image is `[`, and the text after
   the image matches `^\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)`. Group 1 is the link target.
   Only such an image with a candidate URL of rule 2 is a sticker. Source: the analysis defines a
   sticker as an image link. An image with no link is not a sticker, and gets no failure.
   The HTML form is a match of
   `<a\s[^>]*?href\s*=\s*(["'])(.*?)\1[^>]*>\s*<img\s[^>]*?src\s*=\s*(["'])(.*?)\3[^>]*>\s*</a>`
   on one line. Group 2 is the link target and group 4 is the image URL. Each `&amp;` in both is
   replaced by `&` before use. Rules 2 to 4 and 6 apply to both forms. Source: the four shipped
   bindings write the sticker in this form, and two of them link to the contract store, the defect
   of issue 331.
6. The link rule: the target matches
   `^https://github\.com/[^/?#]+/[^/?#]+/blob/[^?#]+/` followed by the escaped
   `encodePath(report path)` and `$`. The target is compared as written, with no decoding.

The record path is the path of `--record`, relative to the working directory, with `/` as the
separator and with no `./` segment (`path.relative(cwd, path.resolve(cwd, record))`). The report
path is `reportPath(record)`.

`docs/sticker.md` now tells a binding to percent-encode a record path "in place of
`openspec%2Ftraceability.json`". For a segment with `#`, that text gives a URL that breaks. Step 2
of the file changes to state rule 4: encode each segment of the record path as for the report
path, then percent-encode the result in the `url` parameter. For the default path, the result is
the same.

Alternatives:

1. A Markdown parser, such as `markdown-it`, in the bundle. Rejected: a new dependency of the
   bundle for a one-line form.
2. A failure for an image of the sticker with no link. Rejected: the analysis defines a sticker as
   an image link, and reports no failure for a README with no sticker.

### D5. A pure function holds the sticker rules, and the checker reads the file

`scripts/traceability.ts` exports `encodePath(p: string): string` and
`stickerFailures(readme: string, recordPath: string, reportPath: string): string[]`. The function
reads no file. `scripts/binding-check.ts` adds `checkSticker(record, recordPath, cwd)`, which reads
`README.md` and calls `stickerFailures()`. `main()` calls it under the same condition as
`checkReport()`, because the report path needs a record of the right shape. Source: the precedent
of `badgeText()` and `reportText()`, whose self-tests run on in-memory input.

Alternative: all rules in `scripts/binding-check.ts`. Rejected: each test then needs a temporary
repository and a run of the bundle.

### D6. The sync is by hand and puts each requirement where the reading order needs it

The build syncs the deltas into the main specs by hand, as the change `ship-departure-record` did:

1. [SRF-025] goes directly above [SRF-018], because condition 3 of [SRF-018] cites it and uses its
   term "report path".
2. [STO-129] and [STO-130] go directly below [STO-003], the rule of the boundary between the
   contract store and a binding. [STO-130] cites [STO-129].
3. [STO-131] goes directly below [STO-064], the other check of the checker on the files of a
   binding.
4. [SRF-018] and [STO-108] are replaced in place.

`spec-ids sync` then raises `next` of `SRF` to 26 and of `STO` to 132. The config forbids a hand
edit of the ledger.

Alternative: the sync of `openspec archive`. Rejected: it adds a new requirement at the end of its
spec, and [SRF-018] would then cite a requirement below it.

### D7. The authoring rule goes in the config and in CONTRIBUTING.md

`openspec/config.yaml` gets one rule under `rules.specs`, and the section "Change a requirement" of
`CONTRIBUTING.md` gets one paragraph. Both state [STO-129] and [STO-130]. Source: decision 3 names
"an authoring rule for later changes" that reviewers apply. `AGENTS.md` names the config as the
file of the OpenSpec authoring rules, and `CONTRIBUTING.md` is the file that a reviewer of a change
reads.

Alternative: `CONTRIBUTING.md` only. Rejected: an agent that writes a spec reads the rules of the
config, not `CONTRIBUTING.md`.

## Error handling

1. `README.md` does not exist, is a dangling symbolic link, or is not a regular file:
   `fs.statSync(file, { throwIfNoEntry: false })` gives `undefined` or an entry that is not a file.
   The checker checks no sticker and reports no failure. This is the normal case of a binding with
   no README.
2. `README.md` exists and cannot be read, for example for a permission error: one failure
   `[sticker] cannot read README.md: <message>`. The exit code is 1.
3. A sticker breaks the image rule: one failure
   `[sticker] README.md:<line>: the badge reads <url>, not the record <record path> (SRF-018)`.
   With no `url` parameter, `<url>` is `no url`.
4. A sticker breaks the link rule: one failure
   `[sticker] README.md:<line>: the badge links to <target>, not to the report path <report path> (SRF-018)`.
5. The record has a `[record-schema]` or `[record-format]` failure: the checker checks no sticker,
   because it has no report path. The record failure is the failure to fix first.

6. A sticker candidate has a `query` other than `$.badge`, or none: one failure
   `[sticker] README.md:<line>: the badge query is <query>, not $.badge (SRF-018)`. With no `query`,
   `<query>` is `no query`.

Each failure is a line on stderr, and the checker continues with the next sticker. `--write`
changes no README. The checker reports the failures of the README after a write, as for the
report.

## Testing

1. Unit tests in the self-test of `scripts/traceability.ts`, on in-memory text: [STO-131.02] to
   [STO-131.12]. [STO-131.04] reads the sticker line of `docs/sticker.md` and fills in the
   placeholders. Tests with no scenario name: a sticker with a link title passes, a README with
   CRLF line endings passes, and a sticker in inline code is not checked.
2. Integration tests of the bundle in the self-test of `scripts/templates.ts`, in temporary binding
   repositories: [STO-131.01], [SRF-018.03] to [SRF-018.05], and [SRF-025.01] to [SRF-025.05].
3. [STO-129] and [STO-130] get `by-design` reasons in `openspec/scenario-checks.yaml`, as
   decision 3 states.
4. The existing tests of [STO-062], [STO-063], [STO-064] and [STO-108] stay, and must pass
   unchanged.

## Risks / Trade-offs

1. [Risk] A README that writes the sticker as a reference link, as HTML on more than one line, or
   as an image with no link has no sticker for the checker. → Such a form is not the form of `docs/sticker.md`. Condition 3
   still applies to it, and a reviewer of the binding sees it.
2. [Risk] A binding that shows a wrong sticker fails the checker after its next pin move. → The
   pin-move issue of each binding names the new check. The change is a break for such a binding,
   and `VERSION` is already `0.15.0+oscal.1.2.3`, one minor step above the release
   `v0.14.0+oscal.1.2.3`.
3. [Risk] A later change adds a doc-only duty, and its review does not see it. → The config rule
   and `CONTRIBUTING.md` state the rule for each later change. Decision 3 accepts this risk.

## Migration Plan

1. A binding that shows the sticker of `docs/sticker.md` with the default record path and the
   default report path needs no change.
2. A binding whose sticker links to another target, or reads another file, changes the line in its
   README at its next pin move, and the checker then passes.
3. Rollback: revert the commit. The record format does not change, so no record needs a change.

[D1]: #d1-the-report-duty-is-a-new-requirement-of-binding-surface-for-every-binding
[D2]: #d2-condition-3-of-srf-018-covers-the-image-and-the-link-of-the-sticker
[SRF-015]: ../../specs/binding-surface/spec.md#requirement-srf-015-the-traceability-record-conforms-to-the-traceability-schema
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[SRF-017]: ../../specs/binding-surface/spec.md#requirement-srf-017-the-badge-text-states-the-version-the-implemented-share-and-the-pass-share
[SRF-018]: specs/binding-surface/spec.md#requirement-srf-018-a-binding-shows-the-sticker-only-when-it-meets-the-sticker-conditions
[SRF-018.03]: specs/binding-surface/spec.md#scenario-srf-01803-badge-links-to-the-report-of-the-binding
[SRF-018.05]: specs/binding-surface/spec.md#scenario-srf-01805-badge-reads-another-file
[SRF-019]: ../../specs/binding-surface/spec.md#requirement-srf-019-the-corpus-result-names-only-cases-of-the-pinned-corpus
[SRF-020]: ../../specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-023]: ../../specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
[SRF-024]: ../../specs/binding-surface/spec.md#requirement-srf-024-a-go-binding-keeps-no-other-source-of-the-evaluator-module
[SRF-025]: specs/binding-surface/spec.md#requirement-srf-025-a-binding-keeps-its-conformance-report-at-the-report-path-of-its-record
[SRF-025.01]: specs/binding-surface/spec.md#scenario-srf-02501-report-at-the-default-path
[SRF-025.05]: specs/binding-surface/spec.md#scenario-srf-02505-report-with-other-line-endings
[VER-005]: ../../specs/schema-versioning/spec.md#requirement-ver-005-a-binding-pins-the-spec-artifact-by-its-content-hash
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[PRS-029]: ../../specs/document-parsing/spec.md#requirement-prs-029-a-constraint-failure-carries-the-departure-of-its-manifest-entry
[STO-003]: ../../specs/contract-store/spec.md#requirement-sto-003-dependencies-run-from-bindings-to-the-contract-store-never-back
[STO-055]: ../../specs/contract-store/spec.md#requirement-sto-055-the-spec-artifact-holds-the-binding-templates
[STO-062]: ../../specs/contract-store/spec.md#requirement-sto-062-the-contract-store-publishes-one-readme-sticker-for-bindings
[STO-062.03]: ../../specs/contract-store/spec.md#scenario-sto-06203-badge-links-to-the-conformance-report
[STO-063]: ../../specs/contract-store/spec.md#requirement-sto-063-the-binding-checker-writes-the-derived-members-of-the-record
[STO-064]: ../../specs/contract-store/spec.md#requirement-sto-064-the-binding-checker-checks-the-derived-members-of-the-record
[STO-108]: specs/contract-store/spec.md#requirement-sto-108-the-traceability-record-names-the-path-of-the-conformance-report
[STO-129]: specs/contract-store/spec.md#requirement-sto-129-a-binding-duty-that-a-shipped-doc-states-has-a-requirement-of-a-binding-capability
[STO-130]: specs/contract-store/spec.md#requirement-sto-130-a-requirement-that-the-contract-store-implements-states-no-binding-duty
[STO-131]: specs/contract-store/spec.md#requirement-sto-131-the-binding-checker-checks-the-readme-sticker-of-a-binding
[STO-131.01]: specs/contract-store/spec.md#scenario-sto-13101-repository-without-a-readme
[STO-131.02]: specs/contract-store/spec.md#scenario-sto-13102-readme-without-a-sticker
[STO-131.04]: specs/contract-store/spec.md#scenario-sto-13104-sticker-of-the-sticker-file
[STO-131.09]: specs/contract-store/spec.md#scenario-sto-13109-record-at-another-path
[STO-131.12]: specs/contract-store/spec.md#scenario-sto-13112-html-sticker-that-links-to-the-report
