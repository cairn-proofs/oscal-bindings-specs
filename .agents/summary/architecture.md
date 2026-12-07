# Architecture

## Model: one contract and one verified evaluator

The contract store publishes a versioned archive. Each binding lives in another repository, pins one
archive by its `sha256`, implements the requirements and runs the corpus. The store does not depend
on a binding.

The archive also carries the verified evaluator. Its Dafny source is in `formal/dafny/`. Generation
produces the JavaScript, Python and Go directories in `evaluator/`. This is the only runtime
implementation that the store ships. It checks seven kinds, with six entry points. For the
`matches` kind it checks only the entries with a supported pattern. Six entries of release 1.2.3 and
element mode stay with the bindings.

```mermaid
graph LR
    subgraph store[Contract store]
        specs[openspec/specs/]
        schemas[schemas/ and metaschema/]
        manifests[manifest/]
        corpus[corpus/]
        docs[docs/]
        templates[templates/binding/]
        evaluator[evaluator/]
        tools[scripts/ and formal/]
    end
    tools -->|generate and check| manifests
    tools -->|generate and check| corpus
    tools -->|generate and check| templates
    tools -->|generate and check| evaluator
    store -->|tag v VERSION| ci[GitHub Actions]
    ci -->|archive and SHA256SUMS| release[GitHub release]
    release -->|pin by sha256| bindingA[Language binding]
    release -->|pin by sha256| bindingB[Language binding]
    release -->|pin by sha256| bindingC[Language binding]
    specs -.->|OpenSpec reference for planning| bindingA
    specs -.->|OpenSpec reference for planning| bindingB
    specs -.->|OpenSpec reference for planning| bindingC
```

## Two ways a binding reads the store

1. **Planning context.** The binding adds an OpenSpec `references` entry with the store id and
   remote. The reference has no version. The checkout of the registered clone supplies the version.
2. **Builds and conformance.** The binding downloads the release archive and verifies its `sha256`.
   Only paths in `CONTENTS` of `scripts/build-archive.ts` are available to it.

The archive contains `LICENSE`, `VERSION`, `corpus`, `docs`, `evaluator`, `manifest`, `metaschema`,
the requirement index, the identifier ledger, binding-implemented specs, the traceability schema,
`schemas` and `templates`. `scripts/verify-release.sh` reads that literal list at each release tag.

## Boundary between the store and a binding

The store must not hold binding state:

1. Known defects, expected conformance failures or conformance results of one binding.
2. Versions that a binding supports or the status of a binding.
3. Links to individual binding issues or pull requests outside `openspec/changes/`.

Each binding keeps its own expected failures and traceability record. `npm run binding-links:check`
enforces the link rule. `templates/binding/AGENTS.md` states the boundary on the binding side.

## Generation pipeline

```mermaid
graph TD
    schema[Vendored complete JSON Schema] --> names[names.ts]
    overrides[overrides.json] --> names
    previous[Previous released names.json] --> names
    names --> namesOut[names.json]

    metaschema[Vendored Metaschema] --> constraints[constraints.ts]
    namesOut --> constraints
    schema --> constraints
    exclusions[constraint-exclusions.json] --> constraints
    constraints --> constraintsOut[constraints.json]

    constraintsOut --> cases[corpus-constraint-cases.ts]
    cases --> generatedCases[Generated constraint inputs and cases]
    corpusInputs[Corpus cases and inputs] --> corpus[check-corpus.ts]
    generatedCases --> corpus
    corpus --> expected[expected/]

    specs[openspec/specs/] --> requirements[requirements.ts]
    requirements --> requirementIndex[requirements.json]
    specs --> coverage[coverage.ts]
    cases --> coverage
    scenarioChecks[scenario-checks.yaml] --> coverage
    coverage --> coverageIndex[coverage.json]

    config[openspec/config.yaml] --> templates[templates.ts]
    bindingChecker[binding-check.ts] --> templates
    templates --> templateOut[Binding config, checker bundle and README]

    dafny[formal/dafny/] --> evaluator[evaluator.ts]
    evaluator --> js[evaluator/javascript/]
    evaluator --> python[evaluator/python/]
    evaluator --> go[evaluator/go/]
```

`scripts/check-corpus.ts` also runs reference implementations. The corpus therefore has an expected
result before a binding runs it.

## Independent checks and reference implementations

1. **Constraint evaluation.** `metapath.ts` and `constraint-reference.ts` evaluate Metaschema
   constraints through a Metapath reference. `constraints-manifest.ts` evaluates the generated
   manifest through RFC 9535. The store checks agreement between them.
2. **Fault detection.** `coverage-faults.ts` patches the manifest evaluator and requires corpus
   cases to detect each fault.
3. **Schema validation.** `check-corpus.ts` uses Ajv with the vendored schema and the datatype
   rules.
4. **YAML.** `yaml-reader.ts` supplies a reference reader for YAML corpus cases.
5. **Reference resolution.** `reference-resolver.ts` implements import and link resolution for the
   corpus.
6. **Profile resolution.** `profile-resolver.ts` implements the profile-resolution contract for
   corpus checks. `docs/resolved-catalog-uuid.md` documents the resolved-catalog UUID rule.
7. **Verified evaluation.** Dafny proves each of the six entry points equal to its specification
   for seven kinds. The `matches` proof covers the supported patterns only. The pattern parser is
   outside the proof claim. `formal:check` runs the proofs and the JavaScript harness, and it
   compares the rejected `matches` entries with `UNSUPPORTED_MATCHES` and `docs/evaluator.md`
   (STO-077).
   `evaluator:corpus:check` and `evaluator:large:check` run all three language copies.
8. **Runtime benchmark.** `bench-evaluator.ts` measures the three copies. It gates nothing and is
   not part of `npm run check`.

These reference implementations are tooling. The only binding-facing implementation in the archive
is `evaluator/`.

## Design patterns in the tooling

1. **Generate, then check by regeneration.** A generated file has a `:write` mode and a check mode.
2. **Self-tests named by scenario.** A self-test name starts with its scenario identifier.
   `coverage.ts` maps it in `openspec/coverage.json`.
3. **Rule-named failures.** Checkers prefix failures with a stable rule name.
4. **One source for each list.** `check-parallel.ts` reads steps from the `check` script.
   `verify-release.sh` reads `CONTENTS` as text. `check-binding-links.ts` reads the binding list
   from README.
5. **Shared binding checks.** `binding-check.ts` imports the store identifier and record checks.
   `templates.ts` bundles them for bindings.
6. **Generated evaluator, checked source.** `evaluator.ts` translates Dafny, formats the output and
   edits only the integration details. `evaluator:check` compares a fresh translation with
   `evaluator/`.

## CI and release

```mermaid
graph TD
    check[npm run check:parallel -- --group contract-checks] --> build[build gate]
    proofs[npm run check:parallel -- --group dafny-proofs] --> build
    timing[npm run check:parallel -- --group evaluator-time-limit] --> build
    build -->|tag only| archive[Build and attest archive]
    archive --> draft[Draft GitHub release]
    draft --> publish[Maintainer publishes]
    publish --> verify[verify-release.yml]
    publish --> pins[Binding pin-move checks]
```

1. Pull requests to `main`, pushes to `main`, `v*` tags and manual runs trigger CI.
2. `contract-checks` runs the normal checks. `dafny-proofs` runs `formal:check`.
   `evaluator-time-limit` runs the large-document check on an otherwise idle runner.
3. The `build` job requires all three jobs to succeed. The main ruleset requires `build`.
4. A `v<VERSION>` tag must point to `main` and match `VERSION`. CI builds and attests the archive,
   then creates a draft release.
5. A maintainer publishes the draft. Releases are immutable.
6. `verify-release.yml` rebuilds each release archive from its tag without running code from that
   tag.
7. Actions and toolchain installs use pinned versions or commit hashes.
8. `evaluator-bench.yml` runs only by hand. It compares the evaluator of a branch with
   `origin/main` and gates nothing.
