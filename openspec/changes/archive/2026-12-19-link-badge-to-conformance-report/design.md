# Design

## Context

See [proposal.md](proposal.md#why), [issue
#263](https://github.com/cairn-proofs/oscal-bindings-specs/issues/263) and its [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/263#issuecomment-7872704424).
This design gives the form of the report, the path rules, and the changes to the checker and its
tests.

1. `scripts/binding-check.ts` is the binding checker. `npm run templates:write` bundles it into
   `templates/binding/bin/check-binding.mjs` with esbuild. The bundle needs no installed package
   ([STO-055]), and it already holds `ajv`, `yaml` and `github-slugger`.
2. `scripts/traceability.ts` holds the pure record rules: `badgeText()` and `checkRecord()`. Its
   self-test runs the rules on in-memory records. `checkRecord()` reads no file of the binding.
3. `scripts/binding-check.ts` holds the rules that read the file system of the binding:
   `checkEvaluator()` ([STO-076]) checks a path from the record, and rejects a path outside the
   repository, also through a symbolic link.
4. With `--write`, the checker first checks the shape of the record as the write would leave it
   (`[record-schema]` and `[record-format]` only). Only a record of the right shape gets a new
   `badge`. The checker then runs all checks on the result.
5. The requirement index `openspec/requirements.json` gives `id`, `capability` and `title` for each
   requirement. The heading of a requirement is `### Requirement: <id> <title>`. The anchor of the
   heading is its github-slugger slug, as `anchors()` in `scripts/spec-markdown.ts` computes it.
6. A release tag is `v<VERSION>`, and a URL writes its `+` as `%2B` ([SRF-021]).
7. `checkSpecIds()` reads every Markdown file under `docs/` of a binding that has a ledger. A
   citation such as `[PRS-001]` in such a file must name a live or retired requirement of a
   capability that a binding implements ([STO-056]). A link with a scheme is not checked.
8. The pre-commit hook runs the checker in a checkout of the staged files, from the root of that
   checkout. The CI of a binding runs the checker from the root of the repository.
9. `VERSION` is `0.14.0+oscal.1.2.3`. The latest release is `v0.13.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Two runs of the checker on the same record and the same pinned archive write the same report,
   byte for byte.
2. A reader of the README of a binding reaches the requirements and the cases behind the badge
   with one click.

**Non-Goals:**

1. A proof that the binding ran the corpus. The issue puts it out of scope.
2. The badge text. [SRF-017] does not change, and the report does not repeat the badge.
3. A change to a binding. Each binding change goes to the tracker of that binding.
4. The knowledge base in `.agents/summary/`. Its own workflow regenerates it.

## Decisions

1. **Two new requirements hold the report: [STO-108] for the path and [STO-109] for the
   content.** Source: the 500-character limit of `openspec/config.yaml` and decision 4 of the
   decision comment. One requirement with the path rules and the five content items has 623
   characters. [STO-062], [STO-063] and [STO-064] cite the two requirements. The change adds no
   behavior that the decision comment does not state.
2. **The new requirements go in `contract-store`, and `binding-surface` does not change.** Source:
   the decision comment, which names [STO-062], [STO-063] and [STO-064] as the requirements to
   change. The checker writes and checks the report, and the contract store implements the
   checker. The `binding-surface` rule of `openspec/config.yaml` also forbids a binding spec to
   depend on a `contract-store` requirement.
3. **The record keeps `format` 2.** Source: [SRF-015] requires `format` 2, and the decision comment
   does not change [SRF-015]. The new member is optional, so each record of format 2 that conforms
   to the old schema also conforms to the new schema.
4. **The record schema defines `report` as a string with this pattern.** Source: decision 1 of the
   decision comment (the file name is `conformance.md`) and [STO-108] (relative, no `.` or `..`
   segment). The pattern is:

   ```text
   ^(?:(?:[^./\\][^/\\]*|\.[^./\\][^/\\]*|\.\.[^/\\]+)/)*conformance\.md$
   ```

   The pattern has no lookahead, so the RE2 engine of Go and the `re` module of Python accept it,
   as Ajv does. A binding that validates its record with the validator of its own language gets the
   same result (tenet 1). The pattern rejects `/conformance.md`, `../conformance.md`,
   `a/./conformance.md`, a backslash and `docs/report.md`. It accepts `conformance.md`,
   `doc/conformance.md` and `..vendor/conformance.md`. `MEMBERS` in `scripts/binding-check.ts` does
   not get `report`, so a write keeps the member after `badge`, as it keeps `evaluator`.
5. **The report path is relative to the root of the repository, not to the record.** Source: the
   decision comment gives `docs/conformance.md` as a path in the repository, and `evaluator.path`
   ([SRF-020]) uses the same base. The checker resolves it from its working directory, as it does
   for `evaluator.path` (context items 3 and 8).
6. **The checker rejects a report path that leads out of the repository through a symbolic
   link.** Source: [STO-108] ("stays in the repository") and the precedent of `checkEvaluator()`.
   One resolver function holds the rules. It tests the report path and each existing directory
   component with `fs.lstatSync(path, { throwIfNoEntry: false })`, not with `fs.existsSync`,
   because `existsSync` follows links and counts a dangling link as absent. When an entry is a
   symbolic link, its target must resolve, and its real path must be inside the real root. A
   dangling link fails. When the file does not exist, the checker takes the real path of its
   nearest existing parent directory. A real path is inside the root when it equals the real root
   or is below it (`p === root || below(root, p)`). The equality case matters: when `docs/` does
   not exist, the nearest existing parent of `docs/conformance.md` is the root itself
   ([STO-063.04]), and `below()` of `scripts/binding-check.ts` returns `false` for the root. A
   write must not reach a file outside the repository.
7. **The checker produces the report in a pure function `reportText()` in
   `scripts/traceability.ts`.** Its inputs are the record, the index and `VERSION`. It reads no
   file, so its self-test runs on in-memory records, as `badgeText()` does. `RequirementIndex` gets
   the members `capability` and `title`, which the index already holds.
8. **The report has this exact form.** Source: decision 4 of the decision comment for the
   content. The form is the choice of this design, because the checker defines the bytes. Each line
   ends with `\n`, and the file ends with one `\n`. `<V>` is `VERSION`, and `<T>` is
   `encodeURIComponent(VERSION)`.

   ```markdown
   # Conformance report

   This report restates the traceability record of this binding. It does not prove that the
   binding ran the corpus. The binding checker of the [OSCAL bindings
   contract](https://github.com/cairn-proofs/oscal-bindings-specs) writes this file with `--write`,
   and fails when the file differs from the record. Do not edit this file.

   ## Pin

   1. Spec artifact version: `<V>`
   2. Archive `sha256`: `<pin.sha256>`

   ## Requirements

   ### implemented (<count>)

   1. [<id>](https://github.com/cairn-proofs/oscal-bindings-specs/blob/v<T>/openspec/specs/<capability>/spec.md#<anchor>) <title>

   ### not-implemented (<count>)

   None.

   ### not-offered (<count>)

   None.

   ## Corpus

   1. Cases: <corpus.cases>
   2. Failed cases: <number of corpus.failed>
   3. Expected failures: <number of corpus.expected>

   ### Failed cases

   1. `<case id>`

   ### Expected failures

   None.
   ```

   1. The three status groups are always present, in the order `implemented`, `not-implemented`,
      `not-offered`. Every empty list holds the line `None.`: an empty group, an empty list of
      failed cases and an empty list of expected failures. A reader then sees that a list is
      empty, and does not have to infer it.
   1a. Items of a numbered list count `1.`, `2.`, `3.` in order. The template shows `1.` once per
      list only.
   2. In a group, the requirements are in ascending order of identifier (JavaScript string
      comparison). The record is a JSON object, so its member order carries no meaning.
   3. `<anchor>` is `slug()` of github-slugger for `Requirement: <id> <title>`, with each backtick
      removed. That is the anchor of `anchors()` in `scripts/spec-markdown.ts` (context item 5).
   4. A status for an identifier that the index does not hold gets the line `1. <id>`, with no link
      and no title. `[record-requirements]` already fails such a record ([SRF-016]), so the report
      does not need a second rule for it.
   5. The failed cases and the expected failures are in the order of the record. `--results` writes
      that order, and the report restates the record.
   6. Without `corpus`, the section `## Corpus` holds only the line
      `The record has no corpus result.`
   7. Each link of a requirement is a citation `[<id>]` of a live requirement of a capability that a
      binding implements. So the identifier check of [STO-056] passes for a report under `docs/`
      (context item 7).
   8. The requirement title is the link context. It comes from the pinned index, so it adds no
      claim to the record.
9. **The write order is: resolve the report path, then the record, then the report.** The report
   reads `corpus` after `--results` rewrites it. The checker writes the report only when the shape
   check of context item 4 passes, so a record of the wrong shape changes no file. The checker
   resolves and validates the report path (decision 6) before the first write. No write happens
   when the report path fails resolution, so the record stays as it was. The write creates the parent directories of the
   report (`mkdirSync` with `recursive`), because a binding can have no `docs/` directory
   ([STO-063.04]).
10. **The check compares the text after it replaces each `\r\n` with `\n` in the committed file.**
    Source: [STO-064] item 5 and tenet 1. `core.autocrlf` and `git checkout-index` can write CRLF
    line endings in a checkout on Windows. A byte comparison then fails a correct report.
11. **The report rule is `[report]`, in a new function `checkReport()` in
    `scripts/binding-check.ts`.** It runs only when the record has no `[record-schema]` or
    `[record-format]` failure, as `checkEvaluator()` runs only on a member of the right shape. It
    does not run when the checker has no pinned specs.
12. **The checker takes no new option, and the hook and the install script do not change their
    commands.** Source: decision 2 of the decision comment. The install script already runs the
    checker with `--write`, so a first install writes the report. Its text and its comments name the
    report, so that the binding commits it.
13. **`docs/sticker.md` links the badge to
    `https://github.com/<owner>/<repo>/blob/<branch>/docs/conformance.md`.** Source: decision 5
    of the decision comment. The sticker says to replace `docs/conformance.md` with the path in
    `report` for another path. The `report` pattern accepts characters such as `#`, `?`, `%`
    and a space in a segment, and these break a link. So the sticker tells the binding to
    percent-encode each segment: `report.split("/").map(encodeURIComponent).join("/")`. For
    `docs/claims#2026/conformance.md` the link path is `docs/claims%232026/conformance.md`. The
    record path in the query of the Shields URL keeps its own encoding.
14. **The sync places [STO-108] and [STO-109] directly above [STO-062], in that order.** Source:
    the rule of `openspec/config.yaml` that a requirement cites only requirements above it.
    [STO-109] cites [STO-108]. [STO-062], [STO-063] and [STO-064] cite both. The sync is by hand,
    so that it controls the position, as decision 15 of the change `define-optional-cli-validator`
    did. The archive step then uses `openspec archive --skip-specs`. The sync commit sets `next` of
    `STO` to 110 in `openspec/spec-ids.yaml`.
15. **`VERSION` stays `0.14.0+oscal.1.2.3`.** Source: [STO-004] and [STO-029]. A record at the new
    pin fails the checker until the binding writes its report, so the change is breaking. With
    major 0, a minor step is a breaking increment. `0.14.0` is one minor step above the latest
    release `v0.13.0+oscal.1.2.3`, so it already marks the change.
16. **Each new scenario has a self-test whose name starts with its identifier.** Source: note 9 of
    `AGENTS.md`. `npm run coverage:write` then records each check. No scenario needs a `by-design`
    reason.

### Error handling

| Operation | Failure | Kind | Result | Output |
|---|---|---|---|---|
| Schema check of `report` | Not a string, or the pattern does not match | Fatal for the record | `[record-schema] /report ...`, exit 1. No file is written. | stderr |
| Resolve the report path | Outside the root, also through a symbolic link | Fatal | `[report] <path> is not a file inside the repository of the binding (STO-108)`, exit 1. No file is written, also with `--write`. | stderr |
| Write the report | `mkdirSync` or `writeFileSync` throws, for example `EACCES` or `EISDIR` | Fatal | `[report] cannot write <path>: <message>`, exit 1. The record write before it stays, because the path resolved. | stderr |
| Read the report | The file does not exist | Fatal | `[report] <path> does not exist. Run the binding checker with --write.`, exit 1 | stderr |
| Read the report | The path is a directory | Fatal | `[report] <path> is not a file inside the repository of the binding (STO-108)`, exit 1 | stderr |
| Compare the report | The text differs | Fatal | `[report] <path> differs from the report that the record gives. Run the binding checker with --write.`, exit 1 | stderr |
| Write success | None | Not a failure | `wrote <path>` | stdout |

`<path>` is the report path as the record gives it, or `docs/conformance.md`. Each failure goes in
the list of failures, so the checker reports it with the other failures of the run. None of them
is a usage error, so none gives exit 2.

### Tests

1. Unit tests in the self-test of `scripts/traceability.ts`, on in-memory records:
   1. `STO-109.01` to `STO-109.07`, with `reportText()`.
   2. `STO-108.02` to `STO-108.04`, with `checkRecord()` and the committed record schema.
   3. A test for the sticker rule (see item 4 of decision 13): the encoding example of
      `docs/sticker.md` equals `encodeURIComponent` of each segment of `docs/claims#2026/conformance.md`.
   4. A test without a scenario identifier: for each entry of the committed index, the anchor of
      `reportText()` is in `anchors()` of the committed spec of its capability. The test fails
      when the slug rule and the headings disagree.
2. Integration tests of the bundle in the self-test of `scripts/templates.ts`, in temporary git
   repositories:
   1. `STO-108.01`, `STO-108.05` (it snapshots the repository files before and after the run, and
      shows that no file changed), a test without a scenario identifier for a dangling symbolic
      link at the report path, a test that a missing `docs/conformance.md` passes the path check
      when `docs/` does not exist, `STO-063.04`, `STO-063.05` and `STO-064.06` to `STO-064.08`.
   2. `fixture()` writes `docs/conformance.md` with `reportText()` after it runs `mutate`, from the
      final record, so a `mutate` that changes `pin`, `requirements` or `corpus` (for example
      `hookDir()`) does not make the report stale. It skips the write when the record is not valid
      JSON of the right shape, as in the `write-malformed-*` tests. An option `noReport`, or a
      `mutate` that removes `docs/`, serves `STO-063.04` and `STO-064.06`, which need no
      `docs/conformance.md`.
   3. The install test `install: a first install writes each template file and activates the hook`
      adds `docs/conformance.md` to `installed`.
3. `STO-062.03` in the self-test of `scripts/build-archive.ts`, next to `STO-062.02`.

## Risks / Trade-offs

1. [Each binding fails its checker at the new pin until it commits a report] → The pin-move
   issue of each binding states the one `--write` run (decision 6 of the decision comment).
2. [A link of the report names a tag that does not exist, because the pinned archive is not a
   release] → [SRF-021] requires the pin to name a release asset. So the tag exists for a
   conforming record.
3. [The checker compares the bytes of the report form. A change of the form makes each committed
   report stale] → The form changes only in a release of the contract store. A
   binding gets the new form at a pin move, when it runs `--write` anyway.
4. [A large record gives a long report: 197 requirements today] → The report is a numbered list in
   three groups. A reader reaches a group by its heading.

## Migration Plan

1. The release of this change carries the new checker, the schema and the sticker together, as
   decision 2 of the decision comment requires.
2. At the pin move, a binding runs the install script of the new archive. The script runs the
   checker with `--write`, which writes the report. The binding commits the report and updates the
   badge link of its README from the new `docs/sticker.md`.
3. Rollback: a binding that moves its pin back gets the old checker and the old schema. The old
   schema does not define `report`, so the binding removes `report` from its record, if it set it.
   The report file can stay, because the old checker does not read it.

[SRF-015]: ../../specs/binding-surface/spec.md#requirement-srf-015-the-traceability-record-holds-the-pin-the-statuses-the-badge-and-a-corpus-result
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[SRF-017]: ../../specs/binding-surface/spec.md#requirement-srf-017-the-badge-text-states-the-version-the-implemented-share-and-the-pass-share
[SRF-020]: ../../specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-021]: ../../specs/binding-surface/spec.md#requirement-srf-021-the-pin-names-the-archive-by-the-url-of-its-release-asset
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-029]: ../../specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment
[STO-055]: ../../specs/contract-store/spec.md#requirement-sto-055-the-spec-artifact-holds-the-binding-templates
[STO-056]: ../../specs/contract-store/spec.md#requirement-sto-056-the-binding-checker-applies-the-identifier-rules-to-the-specs-of-a-binding
[STO-062]: ../../specs/contract-store/spec.md#requirement-sto-062-the-contract-store-publishes-one-readme-sticker-for-bindings
[STO-063]: ../../specs/contract-store/spec.md#requirement-sto-063-the-binding-checker-writes-the-derived-members-of-the-record
[STO-063.04]: specs/contract-store/spec.md#scenario-sto-06304-write-creates-the-report-at-the-default-path
[STO-064]: ../../specs/contract-store/spec.md#requirement-sto-064-the-binding-checker-checks-the-derived-members-of-the-record
[STO-076]: ../../specs/contract-store/spec.md#requirement-sto-076-the-binding-checker-checks-the-copy-of-the-evaluator-of-a-binding
[STO-108]: specs/contract-store/spec.md#requirement-sto-108-the-traceability-record-names-the-path-of-the-conformance-report
[STO-109]: specs/contract-store/spec.md#requirement-sto-109-the-conformance-report-restates-the-claims-of-the-record
