# Proposal

## Why

A review of [PR #291](https://github.com/cairn-proofs/oscal-bindings-specs/pull/291) found that a Go
binding can pass the binding checker and build evaluator code other than the pinned module. The
`go.mod` and `go.sum` stay correct, but Go takes the code from another place:

1. A `go.work` file can `use` or `replace` the module with a local directory. A module that it
   uses can also raise the selected version.
2. A `vendor/` copy of the module replaces the module. Go does not compare the copy with `go.sum`.

Each route defeats the pin of [SRF-023].

## What Changes

1. **BREAKING** A Go binding that runs the evaluator has no `go.work` file at the root of its
   repository and no `vendor/` copy of the evaluator module. The new requirement [SRF-024] states
   this.
2. The binding checker fails on each of the two. The new requirement [STO-116] states this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `binding-surface`: the new requirement is [SRF-024].
2. `contract-store`: the new requirement is [STO-116].

## Impact

1. Specs and ledger: `openspec/spec-ids.yaml`, `openspec/requirements.json`,
   `openspec/conditional-requirements.yaml`, `openspec/oscal-classification.yaml` and
   `openspec/coverage.json`.
2. Tooling: `scripts/binding-check.ts`, `scripts/traceability.ts` and `scripts/templates.ts`.
3. Shipped files: `templates/binding/AGENTS.md`, `docs/evaluator.md` and the generated
   `templates/binding/bin/check-binding.mjs`.
4. `VERSION` stays `0.14.0+oscal.1.2.3`. No release holds the Go module yet.
5. Bindings: a Go binding that runs the evaluator cannot use `go mod vendor` or a root `go.work`.

[SRF-023]: ../../specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
[SRF-024]: specs/binding-surface/spec.md#requirement-srf-024-a-go-binding-keeps-no-other-source-of-the-evaluator-module
[STO-116]: specs/contract-store/spec.md#requirement-sto-116-the-binding-checker-fails-another-source-of-the-go-module
