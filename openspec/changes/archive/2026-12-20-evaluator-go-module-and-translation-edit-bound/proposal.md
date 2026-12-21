# Proposal

## Why

[Issue #245](https://github.com/cairn-proofs/oscal-bindings-specs/issues/245) states two problems
of how the contract store packages the evaluator. The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/245#issuecomment-7895115420)
decides both.

1. The import paths of `evaluator/go/` start with
   `github.com/cairn-proofs/oscal-bindings-go/internal/evaluator`. A copy works only at that path,
   in the module of one binding. The store thus depends on a binding, and tenet 2 says that
   dependencies run from a binding to the contract, never back.
2. The generation edits the Dafny translation after the proof, and no rule bounds these edits.
   Two of them change executable code. Tenet 5 says to prove what the contract claims, so each
   edit that the proof does not cover must be visible and checked.

The change must land before v1.0, because the new Go form is a break for a Go binding.

## What Changes

1. `evaluator/go/` becomes a Go module of its own, with a `go.mod` and the module path
   `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go`. The generated import paths use that
   path. No binding name is in the evaluator, and the constants `GO_MODULE` and `GO_PATH` of
   `scripts/evaluator.ts` go away. [STO-072] changes, and its scenario [STO-072.04] tests a module
   that requires the evaluator module.
2. **BREAKING** A Go binding requires the module in its `go.mod` and does not copy the files. It
   pins the module version and the `go.sum` hash. Its traceability record gives the module
   version, not a path. The JSON Schema of the record no longer accepts a Go member with a `path`.
   [SRF-020] keeps its rule for the JavaScript and Python copies. The new requirement [SRF-023]
   states the rule for Go.
3. The binding checker checks the Go member: the version is the module version of the pinned
   archive, the `go.mod` requires the module at that version with no `replace` directive, and the
   `go.sum` holds the two hash lines of the module.
   [STO-076] keeps its rule for a copy. The new requirement [STO-115] states the rule for Go.
4. Each release gets the Git tag `evaluator/go/v<MAJOR.MINOR.PATCH>` on the commit of the release
   tag. Go needs this tag to resolve a module in a subdirectory. The release checks fail when the
   module at that tag has other files than `evaluator/go/` of the release archive. The new
   requirement [STO-114] states this.
5. Each edit that the generation makes to a translation gets an identifier and a kind. A
   `packaging` edit changes only import paths, the entry point, the bundled runtime, the module and
   package files, or formatting. Each other edit is a `code` edit. `docs/evaluator.md` names each
   `code` edit by its identifier, under "What the proof does not cover". The checks fail when the
   names and the `code` edits differ. The new requirement [STO-113] states this. Two edits are
   `code` edits today: the loops that replace sequence spreads in the JavaScript output, and the
   removal of the lines that `go vet` reports in the Go output.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: [STO-072] and [STO-076] change. The new requirements are [STO-113],
   [STO-114] and [STO-115].
2. `binding-surface`: [SRF-020] changes. The new requirement is [SRF-023].

## Impact

1. Specs: `openspec/specs/contract-store/spec.md` and `openspec/specs/binding-surface/spec.md`, at
   the sync. `openspec/spec-ids.yaml`: `next` of `STO` goes from 113 to 116, and `next` of `SRF`
   goes from 23 to 24.
2. Generated evaluator: each file of `evaluator/go/` gets the new import paths, and
   `evaluator/go/go.mod` is new. The JavaScript and Python files do not change.
3. Contract files: `openspec/traceability.schema.json` (the Go member),
   `openspec/requirements.json` (regenerated), `openspec/conditional-requirements.yaml` and
   `openspec/oscal-classification.yaml` ([SRF-023]), and `openspec/coverage.json`
   (regenerated). Each new scenario gets a self-test, so `openspec/scenario-checks.yaml` does not
   change.
4. Store tooling: `scripts/evaluator.ts`, `scripts/check-evaluator-corpus.ts`,
   `scripts/bench-evaluator.ts`, the Go programs in `scripts/evaluator-corpus/` and
   `scripts/evaluator-bench/`, `scripts/binding-check.ts`, `scripts/traceability.ts`,
   `scripts/templates.ts`, a new `scripts/check-go-module.ts`, `package.json` and
   `.github/workflows/verify-release.yml`.
5. Binding templates: `templates/binding/AGENTS.md`, and the generated
   `templates/binding/README.md` and `templates/binding/bin/check-binding.mjs`.
6. Documents: `docs/evaluator.md`, `DEVELOPING.md` (Release) and `AGENTS.md`.
7. `VERSION` stays `0.14.0+oscal.1.2.3`. The change is a break. The latest release is
   `v0.13.0+oscal.1.2.3`, and for a major version zero, Semantic Versioning 2.0.0 lets a minor
   step carry a break.
8. Bindings: `oscal-bindings-go` does not use the evaluator, so no binding code breaks. A Go
   binding that later uses the evaluator requires the module and records its version.

[STO-072]: ../../specs/contract-store/spec.md#requirement-sto-072-the-spec-artifact-holds-the-verified-constraint-evaluator-for-each-language
[STO-072.04]: ../../specs/contract-store/spec.md#scenario-sto-07204-a-go-copy-in-a-module-builds
[STO-076]: ../../specs/contract-store/spec.md#requirement-sto-076-the-binding-checker-checks-the-copy-of-the-evaluator-of-a-binding
[STO-113]: specs/contract-store/spec.md#requirement-sto-113-each-edit-of-the-translation-changes-packaging-or-the-document-names-it
[STO-114]: specs/contract-store/spec.md#requirement-sto-114-the-contract-store-publishes-the-go-evaluator-as-a-module-of-each-release
[STO-115]: specs/contract-store/spec.md#requirement-sto-115-the-binding-checker-checks-the-go-module-that-a-binding-records
[SRF-020]: ../../specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-023]: specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
