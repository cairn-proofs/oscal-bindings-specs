# Design

## Context

See [proposal.md](proposal.md#why) for the motivation. The
[decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/245#issuecomment-7895115420)
of issue #245 fixes the approach. These facts of the repository shape the design:

1. `scripts/evaluator.ts` exports `GO_MODULE` (`github.com/cairn-proofs/oscal-bindings-go`) and
   `GO_PATH` (`internal/evaluator`). `translateOnce` passes `--go-module-name
   ${GO_MODULE}/${GO_PATH}` to `dafny translate go`. `editGo` writes the tree under `GO_PATH` of a
   scratch module, writes a `go.mod` for that scratch module only, and returns the tree without a
   `go.mod`.
2. Six files of `evaluator/go/` hold the binding path: `Api/Api.go`, `Data/Data.go`,
   `Impl/Impl.go`, `Parser/Parser.go`, `Spec/Spec.go` and `System_/System_.go`. The runtime
   `evaluator/go/dafny/` imports only packages of the Go standard library.
3. Three scripts build a Go copy in a scratch module with the module path `GO_MODULE`:
   `scripts/evaluator.ts` (self-test `STO-072.04`), `scripts/check-evaluator-corpus.ts`
   (`realLanguageRunner`) and `scripts/bench-evaluator.ts`. The Go programs that they build are
   `scripts/evaluator-corpus/run.go` and the 19 `.go` files of `scripts/evaluator-bench/`. These
   programs import `github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/...`.
   `scripts/bench-evaluator.ts` also strips that prefix from profile names, and one of its
   self-tests holds it.
4. The edits of the generation are in `editJavaScript`, `editPython` and `editGo`. They have no
   identifiers. Item 4 of "What the proof does not cover" in `docs/evaluator.md` describes them in
   prose.
5. `scripts/formal-check.ts` holds the pattern for a two-way check of a list against a section of
   `docs/evaluator.md`: `UNSUPPORTED_MATCHES`, `documentedUnsupported` and `checkDocumented`
   ([STO-077]).
6. The member `evaluator` of `openspec/traceability.schema.json` requires `language` (`javascript`,
   `python` or `go`) and `path`. `checkEvaluator` of `scripts/binding-check.ts` compares the
   directory of `path` with `evaluator/<language>/` of the pinned archive. The self-tests of
   [STO-076] in `scripts/templates.ts` copy `evaluator/go/` to `internal/evaluator`.
   `templates/binding/bin/check-binding.mjs` is the bundle of these scripts.
7. `scripts/verify-release.sh` checks each published `v*` release against its tag. It uses git,
   gh, gzip and shasum only. `.github/workflows/verify-release.yml` runs it when a release is
   published, every Monday and by hand. No `scripts/*.ts` file checks a published release.
8. `scripts/coverage.ts` counts a self-test only in `scripts/*.ts`, by a string literal that starts
   with the scenario identifier and `:` or a space.
9. `scripts/check-shipped.ts` ([STO-067]) fails when a Markdown or JSON file of the archive cites a
   contract-store requirement in square brackets. `docs/evaluator.md` and `templates/` are in the
   archive.
10. `VERSION` is `0.14.0+oscal.1.2.3`. The latest release is `v0.13.0+oscal.1.2.3`. The `next`
    numbers in `openspec/spec-ids.yaml` are 113 for `STO` and 23 for `SRF`.

## Goals / Non-Goals

**Goals:**

1. No file of `evaluator/` names a binding.
2. A Go binding gets the evaluator with `go get`, and the Go toolchain verifies the files by the
   Go checksum database.
3. A published check ties the module at the Go tag to `evaluator/go/` of the release archive.
4. Each edit of a translation is visible, and each edit that changes code after the proof is
   named in `docs/evaluator.md`.

**Non-Goals:**

1. The JavaScript and Python directories do not change. Their files are byte-identical before
   and after the change.
2. The binding checker does not compute a hash or ask the Go checksum database. It checks that the
   two `go.sum` lines of the module exist. Decision 8 gives the reason.
3. The store does not support a Go module version with a major version of 2 or more. Risk 3
   covers it.
4. The change does not regenerate `.agents/summary/`. The codebase-summary workflow does that.

## Decisions

1. **The module path is `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go`, and
   `evaluator/go/go.mod` holds `module <path>`, an empty line and `go 1.27`.** Source: item 1 of
   the decision comment. `go 1.27` is the directive that `editGo` writes today, and `mise.toml`
   pins Go 1.27.4. The runtime needs only the standard library, so the file has no `require`, and
   the directory has no `go.sum`.
2. **`scripts/evaluator.ts` exports `EVALUATOR_GO_MODULE` with that path, and `GO_MODULE` and
   `GO_PATH` go away.** Source: item 1 of the decision comment removes the two constants. The
   tooling still needs the module path in one place, and the new name holds no binding path.
3. **The generation passes `--go-module-name ${EVALUATOR_GO_MODULE}` to `dafny translate go`.
   `editGo` writes the tree at the root of the scratch module, with `go.mod` in it.** The
   replacement of `_dafny "dafny"` in `System_` uses `${EVALUATOR_GO_MODULE}/dafny`. `goimports`,
   `go vet ./...` and `go build ./...` run in that root. `readTree` of the root returns `go.mod`
   with the packages. Source: the module is the directory itself (decision 1), so its `go.mod` is
   a file of the generation, and [STO-073] compares it like each other file.
4. **The store builds a Go copy in a scratch main module that requires the evaluator module and
   replaces it with the directory.** `scripts/evaluator.ts` exports `writeGoCheckModule(dir, lib)`.
   It writes `dir/go.mod` with these lines:

   ```
   module example.com/evaluator-check

   go 1.27

   require github.com/cairn-proofs/oscal-bindings-specs/evaluator/go v0.0.0

   replace github.com/cairn-proofs/oscal-bindings-specs/evaluator/go => <absolute path of lib>
   ```

   The environment is `GOTOOLCHAIN=local`, `GOWORK=off`, `GOFLAGS=-mod=mod` and `GOPROXY=off`. The
   self-test `STO-072.04` runs `go build ${EVALUATOR_GO_MODULE}/...` and `go vet
   ${EVALUATOR_GO_MODULE}/...` in `dir`. `check-evaluator-corpus.ts` and `bench-evaluator.ts` call
   the same function and copy their programs to `cmd/...` of `dir` as now. Source: Go applies a
   `replace` directive of the main module, and a local test of this module layout built and
   vetted with no `go.sum` and no network. The old layout, a copy inside the scratch module, does
   not work: the import paths name the evaluator module, not the scratch module.
5. **The Go programs of `scripts/evaluator-corpus/` and `scripts/evaluator-bench/` import
   `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/...`.** `bench-evaluator.ts` strips
   that prefix from profile names, and its `parsePprofTop` self-test uses it. Source: decision 1.
6. **The module version of a release is `v` followed by the `MAJOR.MINOR.PATCH` of `VERSION`, and
   the Go tag is `evaluator/go/<module version>`.** For `0.14.0+oscal.1.2.3`, the module version is
   `v0.14.0` and the tag is `evaluator/go/v0.14.0`. Source: item 6 of the decision comment gives
   the tag form, and Go resolves a tag with build metadata to a pseudo-version, not to the tagged
   version (`cmd/go/internal/modfetch/coderepo.go` of Go 1.27.4).
7. **The traceability record gives the Go member as `{"language": "go", "version": "v0.14.0"}`.**
   The schema of `evaluator` becomes a `oneOf` of two objects, each with
   `"additionalProperties": false`:
   1. `language` is `javascript` or `python`, and `path` is a string of length 1 or more. Both are
      required.
   2. `language` is the constant `go`, and `version` matches
      `^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$`. Both are required.

   Source: item 4 of the decision comment. A Go member with a `path` fails the schema, so a
   binding cannot record a copy of the Go directory ([SRF-023.02]).
8. **For a Go member, the binding checker reads the record, and the `go.mod` and `go.sum` at the
   root of the binding repository.** `checkEvaluator` gets a Go branch. It reads
   the module path from the `module` line of `evaluator/go/go.mod` of the pinned archive, and the
   module version from `VERSION` of the pinned archive (decision 6). The `go.mod` parser has these
   rules:
   1. It removes each `//` comment, and the quotes around a quoted path.
   2. A `require` entry is a line `require <path> <version>`, or a line `<path> <version>` inside a
      `require (` block that ends at a line `)`.
   3. A `replace` entry is a line `replace <path> [<version>] => ...`, or the same form inside a
      `replace (` block. Only the path on the left of `=>` counts.

   The `go.sum` rule: each line has the fields `<path> <version> <hash>`, and the checker needs a
   line with the module path, the module version and a hash that starts with `h1:`, and a line with
   the same path, the version followed by `/go.mod`, and a hash that starts with `h1:`. It does not
   compare the hash with a value.

   The checker fails in the cases of [STO-115]. Source: [STO-076] makes the checker check the
   dependency of a binding, not only the record. For Go, the dependency is the `require` line
   (items 2 and 4 of the decision comment), and the `go.sum` hash is part of the pin (item 3 of the
   decision comment, [SRF-023]). The checker confirms that the hash lines exist and needs no Go
   toolchain. It does not compare the hash with a value: the Go command verifies it against the Go
   checksum database, and [STO-114] ties the hashed files to the archive.
9. **A record with a Go member and `SRF-023` `not-offered` fails `record-requirements`, and the
   rule for `SRF-020` applies to a member with `language` `javascript` or `python` only.** The rule
   is in `scripts/traceability.ts` (lines 238-240 today), which fails a member `evaluator` with
   `SRF-020` `not-offered`. The change limits that rule to the two copy languages and adds the
   `SRF-023` rule for `go`. A Go member puts no condition on the status of `SRF-020`, because
   [SRF-020] says that a Go binding uses a module. Source:
   [SRF-016] lets a binding give `not-offered` only to a conditional requirement for a feature that
   it does not offer. A Go member shows that the binding offers the feature of [SRF-023].
10. **[SRF-023] is conditional, and its classification is `false`.** Source: the feature of
    [SRF-023] is a Go binding that runs the evaluator, and each other binding does not offer it,
    as `openspec/conditional-requirements.yaml` defines. The module form is the contract's own
    packaging, and OSCAL defines no evaluator, so the change adds no departure.
11. **Each edit has an identifier and a kind in the constant `EDITS` of `scripts/evaluator.ts`,
    and each edit passes through `applyEdit`.** `editJavaScript`, `editPython` and `editGo` take
    the tree as a `ReadonlyMap` and change it only through `applyEdit(ctx, id, fn)`, where `ctx`
    holds the tree and the log of that run and `fn` returns the changed files. `applyEdit` throws
    when `EDITS` does not hold `id`, and the error names `id` ([STO-113.03]). Otherwise it applies
    `fn`, pushes `id` onto the log, and returns the new tree. The type checker thus rejects a
    change of the tree that skips `applyEdit`. A conditional edit always logs: `go-vet-removal`
    with zero removals and `js-spread-loop` with zero spreads push their identifier. Each edit
    function returns the tree and the log, and `generate` fails when the identifiers of the log
    differ from the identifiers of `EDITS` for that language, in each direction, and the error
    names each identifier ([STO-113.04]). The edits are:

    | Identifier | Language | Kind | What it does |
    |---|---|---|---|
    | `js-main` | JavaScript | `packaging` | Cuts the last line, which runs `Main` (entry point) |
    | `js-runtime` | JavaScript | `packaging` | Loads `./bignumber.js`, and adds `bignumber.js` and `LICENCE.md` (bundled runtime) |
    | `js-exports` | JavaScript | `packaging` | Appends the `module.exports` line (entry point) |
    | `js-package` | JavaScript | `packaging` | Adds `package.json` (package file) |
    | `js-spread-loop` | JavaScript | `code` | Replaces each spread of a sequence into call arguments with a loop |
    | `py-main` | Python | `packaging` | Cuts `__main__.py` (entry point) |
    | `py-imports` | Python | `packaging` | Makes each import of a module of the translation relative (import paths) |
    | `py-package` | Python | `packaging` | Adds `__init__.py`, and cuts the `.dtr` file (package files) |
    | `go-main` | Go | `packaging` | Cuts `formal.go`, which runs `Main` (entry point) |
    | `go-imports` | Go | `packaging` | Sets the module path in the `_dafny` import of `System_` (import paths) |
    | `go-module` | Go | `packaging` | Adds `go.mod`, and cuts the `.dtr` file (module file) |
    | `go-format` | Go | `packaging` | Runs `goimports` on each file (formatting) |
    | `go-vet-removal` | Go | `code` | Removes each line that `go vet` reports as unreachable code or self-assignment |

    The options of `dafny translate` are not edits, because the translator writes their output.
    Source: items 1 to 3 of the STO-073 part of the decision comment. The kind of a new edit is a
    review decision: no script can tell that a text change leaves the executable code the same.
    CODEOWNERS already requires code-owner review of `scripts/`.
12. **The check of [STO-113] compares `docs/evaluator.md` with the `code` edits of `EDITS`, in both
    directions, before each generation.** `scripts/evaluator.ts` exports `EDIT_HEADING` (`## What
    the proof does not cover`), `documentedEdits(text)` and `checkEditDocument(text)`.
    `documentedEdits` reads the section from the heading to the next heading of level 1 or 2, and
    returns each text in backticks that matches `^(js|py|go)-[a-z]+(-[a-z]+)*$`. `main` runs
    `checkEditDocument` for `--write` and for `--check`, before `generate`, and stops with exit
    code 1 on a message. Source: item 4 of the STO-073 part of the decision comment, and the
    pattern of [STO-077] in `scripts/formal-check.ts`. The check needs no toolchain, so it fails
    fast. `applyEdit` and the log comparison (decision 11) cover an edit that `EDITS` lacks and a
    listed edit that did not run.
13. **`scripts/check-go-module.ts` checks the module of each published release ([STO-114]).** It
    has these commands:
    1. `--check [tag...]`: the named `v*` releases, or each published `v*` release that
       `gh release list` gives.
    2. `--self-test`: the scenarios of [STO-114] on in-memory inputs, with an injected runner.

    For each release, the check runs these steps:
    1. It downloads the archive with `gh release download`, and reads `evaluator/go/` and
       `LICENSE` from it. When the archive has no `evaluator/go/go.mod`, it prints a notice and
       goes to the next release ([STO-114.06]).
    2. It derives the module version (decision 6). It fails when `git rev-parse
       refs/tags/evaluator/go/<version>^{commit}` gives no commit or another commit than the
       release tag.
    3. It runs `go mod download -json <module>@<version>` in an empty scratch directory with
       `GOMODCACHE` in the scratch directory, `GOFLAGS=-modcacherw`, `GOTOOLCHAIN=local`,
       `GOWORK=off`, `GOPROXY=https://proxy.golang.org`, `GOSUMDB=sum.golang.org`, and empty
       `GOPRIVATE`, `GONOPROXY`, `GONOSUMDB` and `GOINSECURE`. Go verifies the download
       against the Go checksum database. The check reads the `Dir` and `Sum` of the output.
    4. It compares the files of `Dir` with `evaluator/go/` of the archive, by name and bytes. It
       accepts a `LICENSE` in the module that `evaluator/go/` lacks when the file equals the
       `LICENSE` of the archive. Go adds the `LICENSE` of the repository root to the module of a
       subdirectory when the subdirectory has none (`coderepo.go` of Go 1.27.4).

    Source: item 3 of the decision comment. The check reads what a default Go setup downloads and
    verifies. It reads the release archive, not the Git tree, because the decision ties the module
    to the archive.
14. **A new job `go-module` of `.github/workflows/verify-release.yml` runs the check.** The job
    checks out the default branch with full history and no credentials, installs Go and Node with
    `jdx/mise-action` at the pinned commit and `install_args: "go node"`, runs `npm ci`, and runs
    `npm run go-module:check` with the same tag input as the job `verify`. `GH_TOKEN` is the
    workflow token. The job `verify` and `scripts/verify-release.sh` do not change. Source: the
    workflow runs on each published release and every week, which is when [STO-114] applies. A
    separate job keeps the rule of `verify-release.sh`, which installs no toolchain. A TypeScript
    script gets a self-test that `scripts/coverage.ts` counts.
15. **`package.json` gets `go-module:check` and `go-module:self-test`. `check:serial` gets
    `npm run go-module:self-test` directly after `npm run evaluator:check`.** `go-module:check`
    reads published releases and the network, so it is not in `npm run check`. Source: rules 5
    and 16 of `AGENTS.md`.
16. **The release steps push the Go tag with the release tag.** Step 2 of "Release" in
    `DEVELOPING.md` pushes `evaluator/go/v<MAJOR.MINOR.PATCH>` on the same commit as
    `v<VERSION>`, before the draft is published. The tag does not match the `v*` trigger of
    `build.yml`, so it starts no run. Source: item 6 of the decision comment.
17. **The specs are synced by hand, and the change is archived with `--skip-specs`.** The sync
    puts [STO-113] and [STO-114] directly below [STO-073], [STO-115] directly below [STO-076], and
    [SRF-023] directly below [SRF-020]. Source: the rules of `openspec/config.yaml` that a
    requirement cites only requirements above it in its file, and that a term is used only below
    the requirement that defines it. An automatic archive appends ADDED requirements at the end of
    the file. The sync commit sets `next` of `STO` to 116 and of `SRF` to 24.
18. **The scenario heading [STO-072.04] stays the same. Its steps change.** Source: the rule of
    `openspec/config.yaml` that a scenario cannot be renamed or removed in a change. The test
    still copies `evaluator/go/` to a directory and builds it in a module, so the heading stays
    true.
19. **The files of the archive cite the new contract-store requirements in parentheses, as
    `(STO-113)`, and never in square brackets.** Source: [STO-067]. `docs/evaluator.md` already
    writes `(STO-077)`.
20. **`VERSION` stays `0.14.0+oscal.1.2.3`.** Source: [STO-001] and [STO-004]. The change is a
    break. Semantic Versioning 2.0.0 lets anything change for a major version zero, and `0.14.0` is
    one minor step above the latest release.

### Validation of inputs

| Input | Where | Rule | On failure |
|---|---|---|---|
| Member `evaluator` of a record | Record schema | Decision 7 | `record-schema` failure that names `/evaluator` |
| `version` of a Go member | Binding checker | Equals the module version of the pinned archive | `[evaluator]` failure that names the version |
| `go.mod` at the binding root | Binding checker | Exists, has the `require` at that version, has no `replace` of the module | `[evaluator]` failure that names `go.mod` |
| `go.sum` at the binding root | Binding checker | Exists, has the two `h1:` lines of the module at that version | `[evaluator]` failure that names `go.sum` |
| Section of `docs/evaluator.md` | `scripts/evaluator.ts` | Names exactly the `code` edits of `EDITS` | Message for each identifier, exit 1 |
| Identifier of `applyEdit` | `scripts/evaluator.ts` | Is a key of `EDITS` | The generation throws, and the message names the identifier |
| Log of one language | `scripts/evaluator.ts` | Holds each identifier of `EDITS` for the language, and no other | The generation throws, and the message names each identifier |
| Tag argument of `--check` | `scripts/check-go-module.ts` | Starts with `v`, and `git` resolves it | Failure for that tag, exit 1 |

### Error handling

1. The binding checker reports each `[evaluator]` failure of a Go member and goes on with the other
   checks, as it does for a copy. The exit code is 1. A pinned archive with no
   `evaluator/go/go.mod` gives one failure for the member: `the pinned spec artifact has no
   evaluator/go/go.mod (SRF-023)`.
2. `scripts/evaluator.ts`: a message of `checkEditDocument` is printed to stderr with the prefix
   `evaluator:`, and the run exits with 1 before the translation. An error of `applyEdit` is an
   exception. `main` catches it, prints it with the prefix `evaluator:`, and exits with 1, as for
   each other error of the generation.
3. `scripts/check-go-module.ts`: each failure names the release tag and is printed as a GitHub
   `::error::` line. A failure of one release does not stop the check of the next. These
   conditions are failures: `gh` cannot download the archive, the Go tag is missing or names
   another commit, `go` does not start, `go mod download` exits with another code than 0 or its
   output has an `Error` member, and a file differs, is missing or is extra. The check prints the
   `Sum` of each module that matches. It exits with 1 when a failure exists, with 2 on a usage
   error, and with 0 otherwise. A release with no `evaluator/go/go.mod` gives a `::notice::` line.
4. A Go build of the store checks that fails (decision 4) is a failure of the check that builds,
   with the output of `go`, as now.

### Testability

Each new scenario gets a self-test whose name starts with its identifier:

1. `scripts/evaluator.ts`: [STO-072.04] and [STO-072.05] build or read the generated directory.
   [STO-113.01] and [STO-113.02] run `checkEditDocument` on edited texts of `docs/evaluator.md`.
   [STO-113.03] calls `applyEdit` with an identifier that `EDITS` lacks. [STO-113.04] compares a
   log that lacks one identifier of a language with `EDITS`.
2. `scripts/check-go-module.ts`: [STO-114.01] to [STO-114.06] run the check of one release with
   an injected runner. The runner gives the archive files, the commits of the tags and the output
   of `go mod download` from memory.
3. `scripts/traceability.ts`: [SRF-020.01], [SRF-020.02], [SRF-023.01], [SRF-023.02] and
   [SRF-023.03] run the record schema. Two further self-tests cover decision 9: a Go member with
   `SRF-023` `not-offered` fails, and a Go member with `SRF-020` `not-offered` passes.
4. `scripts/templates.ts`: [STO-076.01] to [STO-076.05] and [SRF-020.03] use a Python copy at
   `src/oscal/evaluator`, and the changed file of [STO-076.02] is `_dafny/__init__.py`.
   [STO-115.01] to [STO-115.05], [SRF-023.04], [SRF-023.05] and [SRF-023.06] run the binding
   checker on a fixture with a Go member, a `go.mod` and a `go.sum`. They need no Go toolchain.

The real check of a published module needs a release with the Go tag. The first release after the
merge is the first such release.

## Risks / Trade-offs

1. [The maintainer publishes a release and forgets the Go tag] → The job `go-module` fails on the
   published event, and again each week, and names the tag. Pushing the tag fixes it.
2. [The module proxy keeps the first module that it served for a version, and a moved tag does not
   change it] → The check compares the module that the proxy and the checksum database give with
   the archive. A difference fails the check, so the store sees it. A new release fixes it.
3. [A version with a major version of 2 or more needs the suffix `/v2` in the Go module path] →
   The store is at major version zero. A change for the first major version of 2 or more updates
   the module path. The check of [STO-114] then fails for a release whose `go.mod` lacks the
   suffix, so the gap cannot pass unseen.
4. [Two releases have the same `MAJOR.MINOR.PATCH` with other build metadata] → The second Go tag
   cannot be pushed, and the check of the second release fails because the tag names another
   commit. The maintainer releases the next patch version instead.
5. [The `go 1.27` directive needs Go 1.27 or later in a binding] → The Go command of a binding
   with an older version gets Go 1.27 by its toolchain rule, or fails with a clear message.
6. [A new edit gets the kind `packaging` but changes code] → Review is the control (decision 11).
   The list of edits in one table makes the review of a new edit simple. An edit that skips the
   list fails the type check and the log comparison, so only the kind is a review decision.

## Migration Plan

1. The change lands in one pull request: the generated evaluator, the tooling, the templates, the
   documents and the hand sync of the specs. `evaluator:check` passes only when `evaluator/go/`
   is generated again in the same commit as `scripts/evaluator.ts`.
2. At the next release, the maintainer pushes `v0.14.0+oscal.1.2.3` and `evaluator/go/v0.14.0` on
   the same commit. The job `go-module` checks the module when the release is published.
3. Each binding gets its pin-move issue. A Go binding that runs the evaluator requires the module
   and records its version. `oscal-bindings-go` runs no evaluator, so its code does not change.
4. Rollback: revert the pull request before a release. After a release, the Go tag stays, because
   the Go checksum database keeps the hash of the module version.

[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-067]: ../../specs/contract-store/spec.md#requirement-sto-067-no-file-of-the-spec-artifact-cites-a-requirement-that-the-contract-store-implements
[STO-072.04]: specs/contract-store/spec.md#scenario-sto-07204-a-go-copy-in-a-module-builds
[STO-072.05]: specs/contract-store/spec.md#scenario-sto-07205-the-go-module-names-no-binding
[STO-073]: ../../specs/contract-store/spec.md#requirement-sto-073-the-contract-store-generates-the-evaluator-from-the-dafny-source-with-a-pinned-toolchain
[STO-076]: specs/contract-store/spec.md#requirement-sto-076-the-binding-checker-checks-the-copy-of-the-evaluator-of-a-binding
[STO-076.01]: specs/contract-store/spec.md#scenario-sto-07601-an-identical-copy-passes
[STO-076.02]: specs/contract-store/spec.md#scenario-sto-07602-an-edited-file-fails
[STO-076.05]: specs/contract-store/spec.md#scenario-sto-07605-a-path-outside-the-repository-fails
[STO-077]: ../../specs/contract-store/spec.md#requirement-sto-077-the-contract-store-checks-the-matches-entries-that-the-evaluator-rejects
[STO-113]: specs/contract-store/spec.md#requirement-sto-113-each-edit-of-the-translation-changes-packaging-or-the-document-names-it
[STO-113.01]: specs/contract-store/spec.md#scenario-sto-11301-a-code-edit-that-the-document-does-not-name
[STO-113.02]: specs/contract-store/spec.md#scenario-sto-11302-the-document-names-an-identifier-that-is-not-a-code-edit
[STO-113.03]: specs/contract-store/spec.md#scenario-sto-11303-an-edit-with-an-unknown-identifier
[STO-113.04]: specs/contract-store/spec.md#scenario-sto-11304-a-listed-edit-that-the-generation-did-not-apply
[STO-114]: specs/contract-store/spec.md#requirement-sto-114-the-contract-store-publishes-the-go-evaluator-as-a-module-of-each-release
[STO-114.01]: specs/contract-store/spec.md#scenario-sto-11401-a-module-equal-to-the-archive-passes
[STO-114.06]: specs/contract-store/spec.md#scenario-sto-11406-a-release-without-the-module
[STO-115]: specs/contract-store/spec.md#requirement-sto-115-the-binding-checker-checks-the-go-module-that-a-binding-records
[STO-115.01]: specs/contract-store/spec.md#scenario-sto-11501-a-go-record-at-the-pinned-version-passes
[STO-115.04]: specs/contract-store/spec.md#scenario-sto-11504-a-replace-directive-fails
[STO-115.05]: specs/contract-store/spec.md#scenario-sto-11505-a-gosum-without-the-hashes-fails
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[SRF-020]: specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-020.01]: specs/binding-surface/spec.md#scenario-srf-02001-record-names-the-copy
[SRF-020.02]: specs/binding-surface/spec.md#scenario-srf-02002-member-without-a-path-is-invalid
[SRF-020.03]: specs/binding-surface/spec.md#scenario-srf-02003-a-copy-that-differs-from-the-pinned-directory
[SRF-023]: specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
[SRF-023.01]: specs/binding-surface/spec.md#scenario-srf-02301-record-names-the-module-version
[SRF-023.02]: specs/binding-surface/spec.md#scenario-srf-02302-a-go-member-with-a-path-is-invalid
[SRF-023.03]: specs/binding-surface/spec.md#scenario-srf-02303-a-go-member-without-a-version-is-invalid
[SRF-023.04]: specs/binding-surface/spec.md#scenario-srf-02304-a-version-of-another-release
[SRF-023.05]: specs/binding-surface/spec.md#scenario-srf-02305-a-replace-directive-for-the-module
[SRF-023.06]: specs/binding-surface/spec.md#scenario-srf-02306-a-gosum-without-the-hashes
