# Codebase information

## Identity

1. Name: `oscal-bindings-specs`. Remote: `https://github.com/cairn-proofs/oscal-bindings-specs`.
2. Store registration: `.openspec-store/store.yaml` names the store `oscal-bindings-specs`.
3. Kind: an OpenSpec store, called the contract store. It holds a language-neutral contract and no
   language binding.
4. License: Apache-2.0. `package.json` is private. The npm package is not published.
5. Artifact version: `VERSION` uses `MAJOR.MINOR.PATCH+oscal.<release>`. The OSCAL release is
   Semantic Versioning build metadata.
6. Vendored OSCAL release: `1.2.3`. Per-release directories use the release as their key.

## Content types

| Content | Location | Role |
|---|---|---|
| Normative Markdown | `openspec/specs/*/spec.md` | Requirements and scenarios |
| OpenSpec changes | `openspec/changes/` | Proposals, designs, deltas and tasks |
| JSON and JSON Schema | Per-release directories and `openspec/` | Vendored data and indexes |
| XML and XSD | `metaschema/<release>/` | Vendored Metaschema modules and datatypes |
| YAML | `openspec/`, corpus inputs | Rules, ledgers (identifiers, departures, classification) and corpus inputs |
| TypeScript | `scripts/*.ts` | Contract store tooling. It is not shipped in the archive |
| Dafny | `formal/dafny/` | Proved evaluator source and its specification |
| Benchmark programs | `scripts/evaluator-bench/`, `scripts/evaluator-corpus/` | JavaScript, Python and Go programs that the evaluator checks and the benchmark run. Not shipped |
| Generated JavaScript | `evaluator/javascript/` and binding `bin/` | Evaluator and checker |
| Generated Python and Go | `evaluator/python/`, `evaluator/go/` | Python package and Go module of the evaluator |
| POSIX sh and Bash | Binding files and `verify-release.sh` | Installer, hook and release checks |
| Site sources | `site/` | HTML page and browser TypeScript of the published site (identifier lookup). Not in the archive |
| GitHub Actions YAML | `.github/workflows/` | CI, release verification, pin-move notification and the Pages deployment |
| License files | `LICENSE`, `NOTICE`, `licenses/`, `.git-blame-ignore-revs` | Apache-2.0 text, owner notice, third-party license text and the revisions that blame skips. `headers:check` enforces the header of each owned source file |
| Agent tooling | `.agents/skills/`, `.kiro/`, `.claude/` | OpenSpec skills, and the agents and workflow of the threat-model run. Not part of the contract. The `.kiro/` and `.claude/` threat-model files are untracked in the working tree at this analysis |

## Directory map

```mermaid
graph TD
    root[oscal-bindings-specs] --> openspec[openspec/]
    root --> schemas[schemas/release/]
    root --> metaschema[metaschema/release/]
    root --> manifest[manifest/]
    root --> corpus[corpus/release/]
    root --> docs[docs/]
    root --> templates[templates/binding/]
    root --> scripts[scripts/]
    root --> formal[formal/]
    root --> evaluator[evaluator/]
    root --> site[site/]
    root --> gh[.github/]
    root --> rootdocs[README.md, CONTRIBUTING.md and DEVELOPING.md]

    openspec --> specs[specs/]
    openspec --> changes[changes/]
    openspec --> config[config.yaml]
    openspec --> ledger[spec-ids.yaml]
    openspec --> indexes[requirements.json and coverage.json]
    openspec --> record[traceability.schema.json]
    openspec --> checks[scenario-checks.yaml]
    openspec --> departures[oscal-departures.yaml and oscal-classification.yaml]

    manifest --> names[names.json]
    manifest --> constraints[constraints.json]
    manifest --> overrides[overrides.json]
    manifest --> exclusions[constraint-exclusions.json]

    corpus --> cases[cases.json]
    corpus --> inputs[documents/ and elements/]
    corpus --> expected[expected/]

    formal --> dafny[dafny/]
    formal --> harness[harness/]
    formal --> report[README.md, REPORT.md and BENCHMARK.md]

    evaluator --> js[javascript/]
    evaluator --> py[python/]
    evaluator --> go[go/ and its go.mod]

    templates --> checker[bin/check-binding.mjs]
    templates --> installer[bin/install.sh]
    templates --> hook[hooks/pre-commit]
    templates --> guide[AGENTS.md]

    site --> lookup[lookup.ts and site.ts]
    site --> page[index.html]
```

The repository ignores `_site/`, `dist/`, `tmp/`, `node_modules/`, `formal/build/`, `formal/node_modules/`,
`semantic-review/`, `.agents/reviews` and `.agents/tasks`. Benchmark output goes to
`tmp/evaluator-bench/`.
Git tracks `evaluator/` because the archive ships it. Do not edit it directly.

## Capabilities and identifier prefixes

`openspec/spec-ids.yaml` is the authority for this table. Prefix entries are permanent.

| Prefix | Capability | Implemented by | Subject |
|---|---|---|---|
| BMB | backmatter-builders | binding | Back-matter builders |
| SRF | binding-surface | binding | Public operations and records |
| CNS | constraint-validation | binding | Constraint semantics and failure behavior |
| STO | contract-store | contract store | Artifact, generation, checks, templates and release |
| CLI | command-line-validator | binding | Optional command-line validator of a binding |
| FAC | document-facade | binding | Uniform document facade |
| PRS | document-parsing | binding | Parse operations, typed parsing, formats and limits |
| ELV | element-validation | binding | Standalone element validation |
| ERR | error-model | binding | Error categories |
| REF | reference-resolution | binding | Import and link resolution |
| PRR | profile-resolution | binding | Profile import, merge, change and resolved-catalog identity |
| GEN | generated-models | binding | Model generation from the naming manifest |
| VER | schema-versioning | binding | Namespace scope and pinning |
| SER | serialization | binding | JSON serialization |
| YML | yaml-documents | binding | Optional YAML support |
| SITE | spec-site | contract store | The published site of the specs and its identifier URL |
| MDL | model-derivation | contract store | Prefix retained. Requirements moved to STO |
| NAM | naming-manifest | contract store | Prefix retained. Requirements moved to STO |

`SITE` is a store-only capability with its own spec directory. `MDL` and `NAM` have no current
spec directory. Their `implemented-by` value remains `contract-store` in the ledger. `STO`
requirements describe what the contract store publishes or runs, and `SITE` requirements describe the
published site. The other live prefixes describe binding behavior.

## Technology stack

1. Node and the OpenSpec CLI provide the store tooling runtime and validation.
2. TypeScript runs through `tsx`. `tsconfig.json` includes `scripts/**/*.ts` and `site/**/*.ts`.
3. `mise.toml` and `mise.lock` pin Node, OpenSpec, Dafny, Go, `goimports` and Python.
   `openspec/config.yaml` takes shared authoring rules from the `cairn-spec-driven` preset of
   `cairn-proofs/openspec`, pinned by commit.
4. `esbuild` bundles the browser code of `site/` and the binding checker. The site workflow builds
   the spek app of `main` with the action of a pinned commit of the fork `dfkunstler/spek`.
   npm dependencies are exact and locked. `.npmrc` disables install scripts and enforces the Node
   engine.
5. Dafny verifies the evaluator. Z3 comes from the pinned Dafny installation.
6. The generated evaluator uses its bundled runtime. Only the JavaScript copy includes
   `bignumber.js`. The Go directory is a Go module with no `require`.

See [dependencies.md](dependencies.md) for package roles and external data.
