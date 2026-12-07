# Interfaces

The store has no network service. Its interfaces are release files, command-line tools, reusable
workflows and the language API of the verified evaluator.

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
| `VERSION`, `LICENSE` | Artifact version and license |

A binding can rely only on paths in `CONTENTS`. Tooling, active changes, coverage and CI
configuration stay out of the archive.

## Verified evaluator API

A binding copies one language directory without edits. It builds entries with the `Parser.Build*`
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

| Language | Archive path | Required binding path | Runtime |
|---|---|---|---|
| JavaScript | `evaluator/javascript/` | Any path, such as `src/evaluator/` | Bundled runtime |
| Python | `evaluator/python/` | A package path, such as `<package>/evaluator/` | `_dafny` runtime |
| Go | `evaluator/go/` | `internal/evaluator/` in the Go binding module | `dafny` package tree |

`docs/evaluator.md` gives complete host-language examples. A binding that uses the evaluator records
this member in its traceability record:

```json
{
  "evaluator": {
    "language": "go",
    "path": "internal/evaluator"
  }
}
```

`SRF-020` requires the copy to stay unchanged. The binding checker compares it with the pinned
directory.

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

1. `install.sh [--archive <tar.gz> --sha256 <hex>] [--record <path>] [--hooks-dir <dir>]` installs
   or updates a binding. It writes the config and hook, preserves the binding guide notes and
   refreshes the badge.
2. `hooks/pre-commit` reads `pin.archive` and `pin.sha256` from the staged record.
   `OSCAL_SPECS_RECORD` overrides the record path.
3. `check-binding.mjs` needs Node and git. `SPEC_IDS_BASE` sets the base for the vanished-scenario
   rule.
4. `check-binding.mjs --write` updates the badge. With `--results <file>`, it also updates the
   corpus result.

## Reusable pin-move workflow

`pin-move-check.yml` uses `workflow_call`. It reads the caller's record through the contents API and
compares its `pin.sha256` with the `SHA256SUMS` of the latest release. It opens one issue in the
caller repository when the pin is old. It needs `contents: read` and `issues: write`. The caller
uses its own `GITHUB_TOKEN` and pins the workflow by commit SHA.

## Store-internal interfaces

1. `npm run <script>`: see [components.md](components.md). `npm run check` is the serial gate.
2. `npm run check:parallel -- --group <group>`: runs `contract-checks`, `dafny-proofs` or
   `evaluator-time-limit`.
3. `SPEC_IDS_BASE`: base ref for vanished scenarios, coverage base rules and name diffs.
4. `scripts/verify-release.sh v<version>`: verifies a published release in a clone with tags and a
   signed-in `gh`.
5. `npm run evaluator:bench`: runtime benchmark for the three evaluator copies. It gates nothing.
   Options include `--tier full`, `--against <ref>` and `--profile`. See `formal/BENCHMARK.md`.
6. `CONTENTS` in `build-archive.ts`: keep a literal array of double-quoted strings that ends with
   `];`.
7. `Z3_BUILD` in `scripts/formal-check.ts`: names the Z3 build in the pinned Dafny installation.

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
