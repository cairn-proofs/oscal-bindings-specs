# Interfaces

The store runs no server. Its interfaces are release files, command-line tools, reusable workflows,
the language API of the verified evaluator and the static site on GitHub Pages.

## Release files that a binding reads

| File | Use in a binding |
|---|---|
| `openspec/specs/*/spec.md` | Normative requirements for capabilities that a binding implements |
| `openspec/requirements.json` | Requirement identifiers and titles for record validation |
| `openspec/spec-ids.yaml` | Prefix collision checks in the binding checker |
| `openspec/traceability.schema.json` | JSON Schema of the binding record |
| `manifest/<release>/names.json` | Canonical names, kinds and schema pointers |
| `manifest/<release>/constraints.json` | Constraint entries and RFC 9535 queries |
| `schemas/<release>/` | OSCAL JSON Schema |
| `metaschema/<release>/` | Metaschema source and datatypes |
| `corpus/<release>/` | Conformance cases, inputs and expected outputs |
| `docs/` | Rule documents and the evaluator guide |
| `evaluator/javascript/`, `evaluator/python/`, `evaluator/go/` | Verified evaluator copies |
| `templates/binding/` | Binding installation and check files |
| `VERSION`, `LICENSE`, `NOTICE` | Artifact version, license and owner notice |

A binding can rely only on paths in `CONTENTS`. Tooling, active changes, coverage and CI
configuration stay out of the archive.

## Verified evaluator API

A JavaScript or Python binding copies one language directory without edits. A Go binding requires
the Go module instead (see [The Go module](#the-go-module)). A binding builds entries with the `Parser.Build*`
functions, converts a JSON document to `Spec.Json`, and calls six functions in `Api`. Each function
has a theorem that equates its result with a specification function.

```dafny
method Check(entries: seq<Spec.Entry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.Failures(entries, doc)
```

| Function | Kinds | Entry builders |
|---|---|---|
| `Api.Check` | `allowed-values` | `Parser.BuildEntry` |
| `Api.CheckCardinality` | `has-cardinality` | `Parser.BuildCardEntry` |
| `Api.CheckIsUnique` | `is-unique` | `Parser.BuildUniqEntry`, `Parser.BuildKeyField` |
| `Api.CheckIndexes` | `index` and `index-has-key` together | `Parser.BuildIndexEntry`, `Parser.BuildHasKeyEntry`, `Parser.BuildKeyField` |
| `Api.CheckExpect` | `expect` | `Parser.BuildExpectEntry` |
| `Api.CheckMatches` | `matches`, for a supported pattern | `Parser.BuildMatchesEntry` |

1. A builder returns `Ok(entry)` or `Err(message)`.
2. Each failure has an optional identifier and a location. A location is a list of `SKey` and `SIdx`
   steps.
3. A binding calls the six functions for a document and joins the six failure lists. An
   `index-has-key` entry reads the index that the `index` entries of its name define. For that
   reason one function takes both kinds.
4. A binding calls `Api.CheckIndexes` for a document only, because an element check does not
   include `index` and `index-has-key` (CNS-018).
5. `Parser.BuildMatchesEntry` returns `Err(message)` for a pattern that is not supported. The
   binding does not pass such an entry to `CheckMatches` and checks it with its own code. In release
   1.2.3 these are six entries with five identifiers. `docs/evaluator.md` names them, and
   `UNSUPPORTED_MATCHES` in `scripts/formal-check.ts` must hold the same identifiers (STO-077).
6. The evaluator does not handle element mode. The binding checks an element with its own code.

| Language | Archive path | In the binding | Runtime |
|---|---|---|---|
| JavaScript | `evaluator/javascript/` | A copy at any path, such as `src/evaluator/` | Bundled runtime |
| Python | `evaluator/python/` | A copy at a package path, such as `<package>/evaluator/` | `_dafny` runtime |
| Go | `evaluator/go/` | A `require` of the module. No copy | `dafny` package tree inside the module |

`docs/evaluator.md` gives complete host-language examples. A binding that copies the evaluator
records this member in its traceability record:

```json
{ "evaluator": { "language": "python", "path": "src/pkg/evaluator" } }
```

`SRF-020` requires the copy to stay unchanged. The binding checker compares it with the pinned
directory (STO-076).

### The Go module

A Go binding records the module version, not a path:

```json
{ "evaluator": { "language": "go", "version": "v0.14.0" } }
```

1. The module path is `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go`. It is in
   `EVALUATOR_GO_MODULE` of `scripts/evaluator.ts` and in `evaluator/go/go.mod`.
2. The version is `v` plus `MAJOR.MINOR.PATCH` of `VERSION` of the pinned archive. The module has the
   Git tag `evaluator/go/<version>` on the commit of the release tag.
3. The binding `go.mod` requires the module at that version only, has no `replace` directive for it,
   and `go.sum` holds the two hash lines of the module (SRF-023, STO-115). The root of the binding
   repository holds no `go.work` file and no `vendor/<module path>` directory (SRF-024, STO-116).
   A `vendor/` directory with other modules passes.
4. The module has no `require` of its own, so a binding adds no other dependency.

## Binding tools

```mermaid
sequenceDiagram
    participant Dev as Binding developer
    participant Install as install.sh
    participant Hook as pre-commit hook
    participant Checker as check-binding.mjs
    participant OpenSpec as openspec CLI
    Dev->>Install: Install with archive and sha256, or move an existing pin
    Install->>Install: Verify archive and write pin, config, hook and guide
    Dev->>Hook: git commit
    Hook->>Hook: Read staged pin and verify archive
    Hook->>Checker: Check binding against extracted contract store
    Checker-->>Hook: 0 pass, 1 rule failure, 2 usage error
    Hook->>OpenSpec: openspec validate --all --strict
```

1. `install.sh [--archive <tar.gz>] [--sha256 <hex>] [--record <path>] [--hooks-dir <dir>]
   [--openspec [--store-dir <dir>]]` installs or updates a binding. The first install takes
   `--sha256`. A pin move edits `pin.sha256` in the record and gives the new archive. It verifies the
   archive before it writes a file, then writes the config and hook, preserves the binding guide
   notes and refreshes the badge. `--openspec` also extracts the archive to the store directory and
   registers it as an OpenSpec store.
2. `hooks/pre-commit` reads `pin.archive` (the URL of the release asset) and `pin.sha256` from the
   staged record. It does not download the archive. `OSCAL_SPECS_ARCHIVE` names the archive file,
   and the hook fails when it is not set. `OSCAL_SPECS_RECORD` overrides the record path. `install.sh`
   reads `OSCAL_SPECS_ARCHIVE` when it has no `--archive`.
3. `check-binding.mjs` needs Node and git. `SPEC_IDS_BASE` sets the base for the vanished-scenario
   rule.
4. `check-binding.mjs --write` updates the badge and writes the conformance report to the path in
   the member `report` of the record (default `docs/conformance.md`). With `--results <file>`, it
   also updates the corpus result. The checker fails when the report is missing or differs from the
   record (STO-108, STO-109, STO-064).

## Reusable pin-move workflow

`pin-move-check.yml` uses `workflow_call`. It reads the caller's record through the contents API and
compares its `pin.sha256` with the `SHA256SUMS` of the latest release. It opens one issue in the
caller repository when the pin is old. It needs `contents: read` and `issues: write`. The caller
uses its own `GITHUB_TOKEN` and pins the workflow by commit SHA.

## The published site

The site root is `https://cairn-proofs.github.io/oscal-bindings-specs/`. A binding or an issue can
link it, but a binding does not depend on it (STO-003). It is not in the archive.

| URL or file | Content |
|---|---|
| `/?id=<ID>` | Opens the heading of the live requirement or scenario `<ID>` under `main/`. The identifier can be in any letter case and can omit leading zeros (SITE-002) |
| `/?id=<ID>&v=<version>` | `v` is `main`, or a release version without the leading `v` and without build metadata, such as `0.14.0`. The full version also works, with `+` or a space (SITE-004) |
| `/main/index.html` | The spek app of `main`. Each page states that it is unreleased (SITE-001) |
| `/versions.json` | Releases in descending precedence, with archive URL and `sha256`, and the manifest and corpus links at each tag |
| `/ids/main.json` | Live identifiers with their heading fragments, and the retired identifiers with reason and replacement |

1. A retired identifier shows its reason and links its replacement (SITE-005). An identifier that is
   not live and not retired, or a value that is not an identifier, gets a message and no redirect
   (SITE-002).
2. `npm run site:build -- --spek-index <file> --releases <file> --out _site --banner <text>` writes
   the root files. It reads no network. The workflow gathers the inputs first. It exits 1 with
   `[site]` messages for an identifier or release-list failure, and 2 for an unknown option.
3. `npm run autolinks [-- --apply] [-- --repo <owner/name>]` prints, or with `--apply` creates, one
   numeric GitHub autolink for each prefix of the ledger. `--apply` needs `gh` with repository
   administrator permission. It never changes or deletes an autolink and stops on a conflict.
4. The action inputs of the fork that `pages.yml` sets are `output-path`, `id-index-path`,
   `link-base`, `banner`, `project` and `title`.

## Store-internal interfaces

1. `npm run <script>`: see [components.md](components.md). `npm run check` is the serial gate.
2. `npm run check:parallel -- --group <group>`: runs `contract-checks`, `dafny-proofs` or
   `evaluator-time-limit`.
3. `SPEC_IDS_BASE`: base ref for vanished scenarios, coverage base rules and name diffs.
4. `scripts/verify-release.sh v<version>`: verifies a published release in a clone with tags and a
   signed-in `gh`.
5. `npm run go-module:check [-- <tag>...]`: checks the Go module of each published release. It
   needs `gh` with `GH_TOKEN`, `git`, `tar`, `go`, the release tags and the network. It is outside
   `npm run check`. CI runs it in the job `go-module` of `verify-release.yml`.
6. `npm run departures:notes -- --out <file>`: writes the "Departures from OSCAL" section of the
   draft release notes. `build.yml` runs it.
7. `npm run evaluator:bench`: runtime benchmark for the three evaluator copies. It gates nothing.
   Options include `--tier full`, `--against <ref>` and `--profile`. See `formal/BENCHMARK.md`.
8. `CONTENTS` in `build-archive.ts`: keep a literal array of double-quoted strings that ends with
   `];`.
9. `Z3_BUILD` in `scripts/formal-check.ts`: names the Z3 build in the pinned Dafny installation.

## Failure-prone interfaces

1. `releases:check` needs tags, full history and `origin/main`.
2. `schemas:verify` and `metaschema:verify` name `1.2.3` directly. A new OSCAL release needs an
   edit.
3. `templates:check` fails after config or identifier-check changes until `templates:write` runs.
4. `coverage:check` fails when a scenario has no corpus case, self-test or `by-design` reason.
5. `formal:check` fails when `dafny` or the required Z3 build is missing.
6. `evaluator:check` fails after Dafny changes until `evaluator:write` runs.
7. `evaluator:corpus:check` and `evaluator:large:check` need the Go, Python and Node tools from
   `mise.toml`.
8. The exclusive large-document check must not share CPU with other steps when it measures the time
   limit.
9. `go-module:check` has not run against a published module until a release holds
   `evaluator/go/go.mod`. It fails when the Go tag is missing or on another commit.
10. `evaluator:check` also fails when the edits that the generation applied differ from `EDITS`, or
    when the `code` edits differ from the list in `docs/evaluator.md` (STO-113).
11. `site:build` fails when the spek app and the specs disagree on an identifier, when
    `_site/main/index.html` lacks the banner text, or when a published release lacks its archive or
    its `SHA256SUMS` asset. A published release without `SHA256SUMS` therefore stops the Pages
    deployment.
12. The `pages.yml` pin of the spek fork has two values that must match: the commit in `uses:` and
    `spek-version`.
