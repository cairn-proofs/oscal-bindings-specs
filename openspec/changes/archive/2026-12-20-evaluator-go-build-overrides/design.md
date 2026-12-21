# Design

## Context

See [proposal.md](proposal.md#why). The binding checker reads the record, `go.mod` and `go.sum` of a
Go binding. It reads no file outside the pinned store and the repository, and it starts no tool.

Go 1.27.4 confirms the three routes in scratch modules: a `go.work` `use`, a `go.work` `replace` and
an edited `vendor/` file each replaced the code of a required module.

## Goals / Non-Goals

**Goals:**

1. A repository that passes the checker holds no file at its root that makes a default Go build take
   the evaluator from another place than the pinned module version.

**Non-Goals:**

1. The checker does not control the build command or its environment, such as `GOWORK`, `GOFLAGS`,
   `-modfile` and `-overlay`.
2. The checker does not read a `go.work` above or below the root of the repository.
3. The checker does not check the module cache. `go mod verify` does that.

## Decisions

1. **Each `go.work` at the root fails.** A check of its `use` and `replace` entries is not enough: a
   module that the workspace uses can require a higher evaluator version. That module can be outside
   the repository, where the checker does not read. The Go documentation advises not to commit
   `go.work`.
2. **A vendored copy of the module fails, with no comparison of bytes.** `go mod vendor` copies only
   the imported packages, so a comparison needs a second rule for a partial copy. The Go command
   verifies the module cache against `go.sum`, but not `vendor/`.
3. **The rule is in new requirements [SRF-024] and [STO-116].** [SRF-023] and [STO-115] have no
   space in their 500 characters. [SRF-024] is conditional and its classification is `false`, as
   [SRF-023] is.
4. **A record with a Go member and [SRF-024] `not-offered` fails `record-requirements`.** This is
   the rule that [SRF-023] has: the member shows that the binding offers the feature.

## Risks / Trade-offs

1. [A binding cannot vendor its dependencies, because `go mod vendor` copies all of them] → The
   documentation states it. A `vendor/` directory of a library has no effect on its users.
2. [A developer with a local `go.work` that git ignores gets a failure in the pre-commit hook] → The
   local build can differ from the pin, so the failure is correct. The developer removes the file or
   moves it above the repository.

[SRF-023]: ../../specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
[SRF-024]: specs/binding-surface/spec.md#requirement-srf-024-a-go-binding-keeps-no-other-source-of-the-evaluator-module
[STO-115]: ../../specs/contract-store/spec.md#requirement-sto-115-the-binding-checker-checks-the-go-module-that-a-binding-records
[STO-116]: specs/contract-store/spec.md#requirement-sto-116-the-binding-checker-fails-another-source-of-the-go-module
