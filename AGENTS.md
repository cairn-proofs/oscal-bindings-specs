# AGENTS.md

This file tells an agent what this contract store is, how language bindings consume it, and where each kind of change goes.
[README.md](README.md) and [CONTRIBUTING.md](CONTRIBUTING.md) hold the details. This file points to them and does not
copy them. A longer knowledge base is in `.agents/summary/index.md` when it is present.

## Contents

1. [What this contract store is](#what-this-contract-store-is): the contract, and no runtime code except the verified evaluator.
2. [Who consumes the contract store](#who-consumes-the-contract-store): the bindings, and the two ways they read the contract store.
3. [The boundary between the contract store and a binding](#the-boundary-between-the-contract-store-and-a-binding): what the contract store must
   not hold.
4. [Where a change goes](#where-a-change-goes): contract store, binding tracker, or pin-move issue.
5. [Find your way](#find-your-way): directories, generated files, regeneration order, and the checks that surprise
   agents.
6. [Custom Instructions](#custom-instructions): maintained by people and agents.

## What this contract store is

<!-- tags: scope, contract, openspec-store -->

This repository is an OpenSpec store. It holds the language-neutral contract for OSCAL data bindings:

1. The capability specs, in `openspec/specs/`.
2. The vendored NIST OSCAL JSON Schema, in `schemas/<release>/`.
3. The naming manifest, in `manifest/<release>/`.
4. The conformance corpus, in `corpus/<release>/`.
5. The binding templates, in `templates/binding/`: an OpenSpec config, a ledger, a traceability record, a pre-commit
   hook, an agent guide, and a generated binding checker that each binding runs ([STO-055]). The agent guide,
   `templates/binding/AGENTS.md`, is the binding side of this file.

The contract store holds no binding and no runtime code except one implementation: the verified constraint evaluator
in `evaluator/`. It holds no implementation of any other operation. The evaluator is generated from the proved Dafny source in `formal/dafny/`.
Do not edit it by hand. The TypeScript in `scripts/` is contract store tooling only. It checks and generates contract
files, and it is not part of the release archive. The binding checker in the archive is a bundle that
`npm run templates:write` builds from `scripts/`. Do not add an implementation of another operation here. One kind of
file looks like an exception: a reference oracle, such as `metapath.ts`, `yaml-reader.ts` or `reference-resolver.ts`.
The corpus checker runs it to prove a corpus case without a binding. It is not part of the archive, and no binding
calls it.

## Who consumes the contract store

<!-- tags: consumers, bindings, pinning -->

The consumers are the bindings in [Known implementations](README.md#known-implementations). That list is the only list
of bindings. Do not copy it. `scripts/check-binding-links.ts` reads it.

A binding reads the contract store in two ways ([README.md, Use the contract store](README.md#use-the-contract-store)):

1. For planning context, the binding adds an OpenSpec `references` entry for this contract store in its `openspec/config.yaml`.
   The entry cannot name a version. The checkout of the registered clone sets it
   ([README.md, Use the contract store](README.md#use-the-contract-store)).
2. For builds and conformance runs, the binding pins the tagged release archive by its `sha256` ([VER-005]).
   `scripts/build-archive.ts` (`CONTENTS`) lists the paths in the archive. A binding can rely on those paths only.

See also [Where a change goes](#where-a-change-goes) for what follows a release.

## The boundary between the contract store and a binding

<!-- tags: boundary, binding-state, ver-006, ver-007 -->

Dependencies go from a binding to the contract store, never back ([STO-003]). The contract store must not hold binding state:

1. Known defects, expected conformance failures, or conformance results of a binding.
2. The versions that a binding supports, or the status of a binding.
3. A link to an individual issue or pull request in a binding repository.

Each binding keeps these in its own repository:

1. Its expected conformance failures ([VER-007]). The corpus states one expected result for every binding.
2. Its traceability record. The record conforms to `openspec/traceability.schema.json` ([SRF-003], [STO-054]).

`npm run binding-links:check` fails when a tracked file outside `openspec/changes/` links a binding issue or pull
request. This rule applies to this file. The contract store can link a binding repository or its issue tracker. An OpenSpec
change can name a binding issue.

## Where a change goes

<!-- tags: routing, workflow, releases -->

1. A change to the contract goes through an OpenSpec change in `openspec/changes/` in this contract store. One pull request
   carries the change from proposal to archive. See [CONTRIBUTING.md](CONTRIBUTING.md#change-a-requirement).
2. Work that is specific to one binding goes to the issue tracker of that binding. Examples: a defect, an expected
   failure, a binding-local operation that meets [SRF-002], or a pin update. Do not edit a binding from this
   repository.
3. A binding operation that the contract does not define follows
   [CONTRIBUTING.md](CONTRIBUTING.md#add-an-operation-to-a-binding). To promote an operation that two bindings share,
   open an issue in this contract store ([CONTRIBUTING.md](CONTRIBUTING.md#promote-a-binding-local-operation)).
4. After a contract store release, each binding gets a pin-move issue in its tracker. The binding moves its pin and applies the
   new release. A binding that calls `.github/workflows/pin-move-check.yml` gets the issue from that workflow. For any
   other binding, open it by hand. Put this step in `## Workflow follow-up` of the change's `tasks.md`, not in a
   tracked task. The pin-move issue does not replace the binding issues that a change opens for its requirements.

The release steps are in [README.md, Release](README.md#release).

## Find your way

<!-- tags: navigation, generated-files, checks, gotchas -->

| Path | What it holds | Edit by hand? |
|---|---|---|
| `openspec/specs/<capability>/spec.md` | The normative requirements | Only through an OpenSpec change |
| `openspec/config.yaml` | Authoring rules for OpenSpec artifacts | Yes. Read it before you write a change. This file does not copy its rules. |
| `openspec/spec-ids.yaml` | Identifier ledger | Yes, in the commit that syncs or archives a change |
| `openspec/requirements.json` | Requirement index | No. Run `npm run requirements:write`. |
| `openspec/coverage.json` | The methods that check each scenario | No. Run `npm run coverage:write`. |
| `openspec/scenario-checks.yaml` | The `by-design` reasons and `gap` issues of scenarios with no check | Yes |
| `manifest/<release>/overrides.json` | Naming input | Yes |
| `manifest/<release>/names.json` | Naming manifest that bindings read | No. Run `npm run names:write`. |
| `manifest/<release>/constraints.json` | Constraint manifest that bindings read | No. Run `npm run constraints:write`. |
| `manifest/<release>/constraint-exclusions.json` | Excluded and cannot-fail constraints | Yes |
| `corpus/<release>/cases.json`, `documents/`, `elements/`, `required-keys.json` | Corpus cases and inputs, and the key pairs that the valid corpus must use ([STO-005]) | Yes |
| `corpus/<release>/expected/` | Canonical expected outputs | No. Run `npm run corpus:write`. |
| `schemas/<release>/` | NIST schema files, byte-for-byte | Never |
| `metaschema/<release>/` | NIST Metaschema modules and the datatypes XSD, byte-for-byte | Never |
| `evaluator/javascript/`, `evaluator/python/`, `evaluator/go/` | The translated, proved evaluator of the `allowed-values` and `has-cardinality` kinds, one directory for each language. It is in the archive. | No. Run `npm run evaluator:write`. |
| `docs/` | Rule documents that specs cite, shipped in the archive | Yes |
| `formal/` | Dafny pilot of a verified checker of the `allowed-values` and `has-cardinality` kinds, with JS and Python harnesses. `npm run formal:check` runs it in `npm run check` and CI. It is not part of the archive. Read `formal/REPORT.md` first. | Yes. Dafny is pinned in `mise.toml`. |
| `templates/binding/bin/check-binding.mjs`, `templates/binding/openspec/config.yaml`, `templates/binding/README.md` | The binding checker, the binding config and its README | No. Run `npm run templates:write`. |
| `templates/binding/openspec/spec-ids.yaml`, `openspec/traceability.json`, `hooks/pre-commit`, `AGENTS.md`, `bin/install.sh` | The empty ledger, the empty record, the hook, the agent guide and the install script of a binding | Yes. A change to the boundary or to the rules of a binding changes the agent guide too. |

The directories group files by the kind of content, not by the source repository. Each `SOURCE.md` records the
source of each file ([README.md, Layout](README.md)).

These rules are not obvious from the code:

1. `npm run releases:check` reads git tags and `origin/main`. It fails in a shallow clone or in a clone without tags.
2. `SPEC_IDS_BASE` sets the base ref for the vanished-scenario check, the coverage base rule, and the name diff. The
   default is `HEAD`. CI sets it to the target branch of the pull request.
3. A changed released name needs a breaking `VERSION` increment ([STO-029]). The PR template has a naming section for
   a change to `manifest/`.
4. `scripts/verify-release.sh` reads `CONTENTS` in `build-archive.ts` as text. Keep `CONTENTS` a literal array of
   double-quoted strings that ends with `];`.
5. Most scripts have a `--self-test` mode. A rule change in a script needs a self-test case.
6. CODEOWNERS requires code-owner review for the specs, corpus, docs, manifest, schemas, scripts, binding templates,
   CI, pins, and `VERSION`.
7. A change to `openspec/config.yaml`, or to the identifier checks in `scripts/`, needs `npm run templates:write` in the
   same commit. `npm run templates:check` fails until then ([STO-058]).
8. The generated files depend on each other. After a naming or constraint input changes, regenerate in this order:
   `names:write`, `constraints:write`, `corpus:cases`, `corpus:write`, `coverage:write`. `corpus:cases` rewrites
   `documents/invalid/constraints/` and the constraint cases at the end of `cases.json`.
9. A self-test name that starts with a scenario identifier and `:` or a space, such as `"STO-006.02: ..."`, is the
   check of that scenario in `openspec/coverage.json`. Renaming such a test can fail `coverage:check`.
10. The store has two constraint evaluators that must agree: the Metapath reference (`metapath.ts`,
    `constraint-reference.ts`) and the RFC 9535 manifest evaluator (`constraints-manifest.ts`). `coverage-faults.ts`
    patches the text of `constraints-manifest.ts`, and a patch that does not match exactly once fails the run. An edit
    to that file can need an edit to the faults.
11. The ledger keeps the prefixes `MDL` and `NAM`, but their capabilities have no spec. Prefix entries are permanent.
    Requirements that the contract store itself runs or publishes use `STO`.
12. `schemas:verify` and `metaschema:verify` in `package.json` name the release `1.2.3`. A new OSCAL release needs
    them changed.
13. `npm run formal:check` verifies `formal/dafny/` and runs the JavaScript harness on the corpus,
    so a change to `constraints-manifest.ts` or to the corpus failure format fails there when it
    touches the `allowed-values` or `has-cardinality` kind. It fails on a machine without `dafny`.
    The Python harness, `formal/harness/run.py`, is the only part that stays manual.
14. `evaluator/` comes from `formal/dafny/`, not from the manifests. After a change to a file in `formal/dafny/`, run
    `npm run evaluator:write` and commit `evaluator/` with it. `npm run evaluator:check` fails until then ([STO-073]).
    Then run `npm run evaluator:corpus:check` and `npm run evaluator:large:check`. After a naming or constraint input
    changes, run the order of note 8 first and `npm run evaluator:corpus:check` last. The tools that edit the
    translation use the Go, `goimports` and Python versions of `mise.toml`.

[STO-073]: openspec/specs/contract-store/spec.md#requirement-sto-073-the-contract-store-generates-the-evaluator-from-the-dafny-source-with-a-pinned-toolchain
[STO-055]: openspec/specs/contract-store/spec.md#requirement-sto-055-the-spec-artifact-holds-the-binding-templates
[STO-005]: openspec/specs/contract-store/spec.md#requirement-sto-005-the-valid-corpus-uses-each-listed-key-pair
[STO-058]: openspec/specs/contract-store/spec.md#requirement-sto-058-the-template-config-follows-the-contract-store-config
[VER-005]: openspec/specs/schema-versioning/spec.md#requirement-ver-005-spec-artifacts-are-distributed-pinned-and-hash-verified
[STO-003]: openspec/specs/contract-store/spec.md#requirement-sto-003-dependencies-run-from-bindings-to-the-contract-store-never-back
[VER-007]: openspec/specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[SRF-002]: openspec/specs/binding-surface/spec.md#requirement-srf-002-a-binding-local-operation-adds-no-contract-behavior
[SRF-003]: openspec/specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[STO-054]: openspec/specs/contract-store/spec.md#requirement-sto-054-the-contract-store-publishes-a-json-schema-for-the-traceability-record
[STO-029]: openspec/specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment

## Custom Instructions
<!-- This section is for human and agent-maintained operational knowledge.
     Add repo-specific conventions, gotchas, and workflow rules here.
     This section is preserved exactly as-is when re-running codebase-summary. -->
