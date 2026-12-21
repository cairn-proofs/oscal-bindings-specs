# Architecture

## Model: one contract and one verified evaluator

The contract store publishes a versioned archive. Each binding lives in another repository, pins one
archive by its `sha256`, implements the requirements and runs the corpus. The store does not depend
on a binding.

The archive also carries the verified evaluator. Its Dafny source is in `formal/dafny/`. Generation
produces the JavaScript, Python and Go directories in `evaluator/`. A JavaScript or Python binding
copies its directory. The Go directory is a Go module, and a Go binding requires it by version.
This is the only runtime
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

The archive contains `LICENSE`, `NOTICE`, `VERSION`, `corpus`, `docs` (without the generated
departure report), `evaluator`, `manifest`, `metaschema`, the requirement index, the identifier
ledger, binding-implemented specs, the traceability schema, `schemas` and `templates`.
`scripts/verify-release.sh` reads that literal list at each release tag. The pin of a binding names
the archive by the URL of its release asset. The path of a downloaded file is not part of the pin.

## The Go module of the evaluator

`evaluator/go/` has its own `go.mod`. Its module path is `EVALUATOR_GO_MODULE` in
`scripts/evaluator.ts`, a path under this repository that names no binding. A Go command resolves a
module in a subdirectory only through a Git tag, so each release has two tags on one commit:
`v<VERSION>` and `evaluator/go/v<MAJOR.MINOR.PATCH>`. A Go binding requires the module at that
version and does not copy the files (SRF-023). It also keeps no `go.work` file and no
`vendor/<module path>` directory at its root, because Go takes the code from either without
comparing it with `go.sum` (SRF-024). The binding checker rejects a `replace` directive, a second
version of the requirement, a missing `go.sum` hash line and each of those two sources
(STO-115, STO-116). The workflow "Verify releases" downloads each
module through the public proxy and compares it with `evaluator/go/` of the archive (STO-114).
Nothing in `npm run check` reads the network, so `go-module:check` is outside it.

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

    departureLedger[oscal-departures.yaml] --> departures[departures.ts]
    classification[oscal-classification.yaml] --> departures
    requirementIndex2[requirements.json] --> departures
    departures --> report[docs/oscal-departures.json and .md]
    departures --> exclusionItems[Constraint items for constraints.ts]
    departures --> notes[Departure section of release notes]

    dafny[formal/dafny/] --> evaluator[evaluator.ts]
    evaluator --> js[evaluator/javascript/]
    evaluator --> python[evaluator/python/]
    evaluator --> go[evaluator/go/]
```

`scripts/check-corpus.ts` also runs reference implementations. The corpus therefore has an expected
result before a binding runs it.

The departure ledger `openspec/oscal-departures.yaml` is the only record of a place where the
contract gives a result that NIST sources would not give (STO-092 to STO-099). Its constraint items
feed `constraints.ts`, and each corpus `parse` case states the departure of each failure
(STO-112). `oscal-classification.yaml` marks each requirement as OSCAL-defined or contract-own, and
the list of requirements without a `Source:` line can only shrink (STO-100 to STO-103).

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
7. **Edit bound of the translation.** `evaluator.ts` gives each edit to a Dafny translation an
   identifier and a kind in `EDITS` and runs it through `applyEdit`. The generation fails when the
   log of applied edits differs from `EDITS`, and the checks fail when the `code` edits differ
   from the list in `docs/evaluator.md` (STO-113).
8. **Verified evaluation.** Dafny proves each of the six entry points equal to its specification
   for seven kinds. The `matches` proof covers the supported patterns only. The pattern parser is
   outside the proof claim. `formal:check` runs the proofs and the JavaScript harness, and it
   compares the rejected `matches` entries with `UNSUPPORTED_MATCHES` and `docs/evaluator.md`
   (STO-077).
   `evaluator:corpus:check` and `evaluator:large:check` run all three language copies.
9. **Runtime benchmark.** `bench-evaluator.ts` measures the three copies. It gates nothing and is
   not part of `npm run check`.
10. **Repository hygiene.** `headers.ts` checks the license header of each owned source file and
    `.git-blame-ignore-revs`. `check-tenets.ts` checks that `README.md` and `openspec/config.yaml`
    publish the same tenets (STO-088). `check-binding-links.ts` enforces the boundary links.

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
    changes[changes: diff against the base] --> proofs[dafny-proofs]
    changes --> timing[evaluator-time-limit]
    check[contract-checks] --> build[build gate]
    proofs --> build
    timing --> build
    build -->|push to main| package[package: build archive and notes]
    package --> attest[attest: build provenance]
    attest --> spec[spec-artifact, 90 days]
    tag[tag v VERSION] --> promote[promote: verify, attest, draft release]
    spec --> promote
    promote --> publish[Maintainer publishes]
    publish --> verify[verify-release.yml]
    publish --> pins[Binding pin-move checks]
```

1. Pull requests to `main`, pushes to `main`, `v*` tags and manual runs trigger CI. A tag run
   runs only `promote`.
2. `contract-checks` runs the normal checks. `dafny-proofs` runs `formal:check`.
   `evaluator-time-limit` runs the large-document check on an otherwise idle runner. The job
   `changes` diffs a pull request against its base. It skips `dafny-proofs` when `formal/` is
   unchanged, and `evaluator-time-limit` when none of its inputs changed. A push to `main` and a
   manual run always run both.
3. The `build` job runs when the others finish. `changes` and `contract-checks` must pass.
   `dafny-proofs` and `evaluator-time-limit` must pass, or be skipped with a positive "unchanged"
   result from `changes`. The main ruleset requires `build`.
4. On a push to `main`, `package` builds the archive once and the departures section of the release
   notes, when the commit is a release candidate (its `VERSION` has no tag, or its tag is on this
   commit). `attest` signs the build provenance in a separate job, so that no npm code runs in a
   job that can mint the OIDC token. The files stay as the `spec-artifact` for 90 days.
5. A `v<VERSION>` tag must point to a commit of `main` and match `VERSION`. `promote` runs no
   check and no build. It downloads the `spec-artifact` of the push run for that commit, verifies
   its provenance, signs a promotion attestation under the tag and creates a draft release.
6. A maintainer pushes the Go module tag `evaluator/go/v<MAJOR.MINOR.PATCH>` on the same commit,
   reviews the draft and publishes it. Releases are immutable.
7. `verify-release.yml` has two jobs. `verify` rebuilds each release archive from its tag without
   running code from that tag. `go-module` runs `go-module:check` on each release whose archive
   holds `evaluator/go/go.mod`. Both take their checker from the default branch, not from the tag.
Both run on publish, every Monday and by hand.
8. Actions and toolchain installs use pinned versions or commit hashes.
9. `evaluator-bench.yml` runs only by hand. It compares the evaluator of a branch with
   `origin/main` and gates nothing.
