# AGENTS.md

This file tells an agent what this contract store is, how language bindings consume it, and where
each kind of change goes. [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md) and
[DEVELOPING.md](DEVELOPING.md) hold the operational details. This file points to them and does not copy them. Use
[.agents/summary/index.md](.agents/summary/index.md) as the task-oriented knowledge base for
architecture, components, interfaces, data models, workflows and dependencies.

## Contents

<!-- tags: contents, navigation -->

1. [What this contract store is](#what-this-contract-store-is): the contract and its one runtime
   implementation.
2. [Who consumes the contract store](#who-consumes-the-contract-store): the bindings and the two
   ways they read it.
3. [The boundary between the contract store and a
   binding](#the-boundary-between-the-contract-store-and-a-binding): the state that the store must
   not hold.
4. [Where a change goes](#where-a-change-goes): contract store, binding tracker or pin-move issue.
5. [Find your way](#find-your-way): directories, generated files and repository-specific rules.
6. [Knowledge base](#knowledge-base): where to find deeper summaries.
7. [Custom Instructions](#custom-instructions): maintained by people and agents.

## What this contract store is

<!-- tags: scope, contract, openspec-store, evaluator -->

This repository is an OpenSpec store. It holds the language-neutral contract for OSCAL data
bindings:

1. Capability specs in `openspec/specs/`.
2. Vendored NIST OSCAL JSON Schema in `schemas/<release>/` and Metaschema in
   `metaschema/<release>/`.
3. Naming and constraint manifests in `manifest/<release>/`.
4. The conformance corpus in `corpus/<release>/`.
5. Shared rule documents in `docs/`.
6. Binding templates in `templates/binding/`: a ledger, traceability record, pre-commit hook,
   agent guide and generated binding checker ([STO-055]).
7. One runtime implementation: the verified evaluator in `evaluator/`, generated from
   `formal/dafny/`.
8. The site on GitHub Pages: `site/`, built by `scripts/site.ts` and deployed by
   `.github/workflows/pages.yml`. It is not in the release archive ([SITE-001]).

The evaluator checks the `allowed-values`, `has-cardinality`, `is-unique`, `index`,
`index-has-key`, `expect` and `matches` kinds, with six entry points. For the `matches` kind, it
checks the entries with a supported pattern only. `docs/evaluator.md` names the other `matches`
entries, and `UNSUPPORTED_MATCHES` in `scripts/formal-check.ts` must hold the same identifiers
([STO-077]). It is available in JavaScript, Python and Go. A JavaScript or Python binding copies its
directory. The Go directory is a Go module of its own, and a Go binding requires it by version
([SRF-023]). Do not edit `evaluator/` by hand. Run `npm run evaluator:write` after a change to
`formal/dafny/`.

The TypeScript in `scripts/` is contract store tooling. It is not part of the release archive.
Reference oracles such as `metapath.ts`, `yaml-reader.ts`, `reference-resolver.ts` and
`profile-resolver.ts` let the corpus checker prove a case without a binding. They are not binding
implementations.

## Who consumes the contract store

<!-- tags: consumers, bindings, pinning -->

The consumers are the bindings in [Known implementations](README.md#known-implementations). That
list is the only list of bindings. Do not copy it. `scripts/check-binding-links.ts` reads it.

A binding reads the contract store in two ways:

1. **Planning context.** The binding runs the install script with `--openspec`, which registers
   the pinned archive as an OpenSpec store. It adds a `references` entry with the store id to its
   `openspec/config.yaml`. The entry cannot name a version, so the id names the store of one
   release.
2. **Builds and conformance.** The binding pins the tagged release archive by its `sha256`
   ([VER-005]). `scripts/build-archive.ts` (`CONTENTS`) lists the available paths. A binding can
   rely on those paths only.

See [Where a change goes](#where-a-change-goes) for the steps that follow a release.

## The boundary between the contract store and a binding

<!-- tags: boundary, binding-state, ver-006, ver-007 -->

Dependencies go from a binding to the contract store, never back ([STO-003]). The contract store
must not hold:

1. Known defects, expected conformance failures or conformance results of a binding.
2. Versions that a binding supports or the status of a binding.
3. A link to an individual issue or pull request in a binding repository.

Each binding keeps these in its own repository:

1. Its expected conformance failures ([VER-007]). The corpus states one expected result for every
   binding.
2. Its traceability record, which conforms to `openspec/traceability.schema.json` ([SRF-003],
   [STO-054]).
3. The language and path of its JavaScript or Python evaluator copy ([SRF-020]), or the module version of its Go
   evaluator ([SRF-023]), when it uses one. A Go binding keeps no `go.work` file and no `vendor/` copy of
   the module ([SRF-024]).

`npm run binding-links:check` fails when a tracked file outside `openspec/changes/` links a binding
issue or pull request. This rule applies to this file. The store can link a binding repository or
its issue tracker. An OpenSpec change can name a binding issue.

## Where a change goes

<!-- tags: routing, workflow, releases -->

1. A contract change goes through an OpenSpec change in `openspec/changes/` in this repository. One
   pull request carries it from proposal to archive. See [Change a
   requirement](CONTRIBUTING.md#change-a-requirement).
2. Work for one binding goes to that binding's tracker. Examples are a defect, an expected failure,
   a binding-local operation and a pin update. Do not edit a binding from this repository.
3. A binding-local operation that meets [SRF-002] stays in the binding. Promote an operation that
   two bindings share through an issue and then a contract change. See [Promote a binding-local
   operation](CONTRIBUTING.md#promote-a-binding-local-operation).
4. After a release, each binding gets a pin-move issue. A binding that calls
   `.github/workflows/pin-move-check.yml` gets the issue from that workflow. Open it by hand for any
   other binding. Put this step in `## Workflow follow-up` of the change's `tasks.md`, not in a
   tracked task.

The release steps are in [DEVELOPING.md, Release](DEVELOPING.md#release).

## Find your way

<!-- tags: navigation, generated-files, checks, gotchas -->

| Path | What it holds | Edit by hand? |
|---|---|---|
| `openspec/specs/<capability>/spec.md` | Normative requirements | Only through an OpenSpec change |
| `openspec/config.yaml` | OpenSpec authoring rules | Yes. Read it before you write a change |
| `openspec/spec-ids.yaml` | Identifier ledger | Yes. A new prefix with the first requirement of its capability, all else in the sync or archive commit |
| `openspec/requirements.json` | Requirement index | No. Run `npm run requirements:write` |
| `openspec/coverage.json` | Scenario coverage | No. Run `npm run coverage:write` |
| `openspec/scenario-checks.yaml` | `by-design` reasons and `gap` issues | Yes |
| `openspec/conditional-requirements.yaml` | Conditional requirements ([STO-087]) | Yes |
| `manifest/<release>/overrides.json` | Naming input | Yes |
| `manifest/<release>/names.json` | Naming manifest | No. Run `npm run names:write` |
| `manifest/<release>/constraints.json` | Constraints | No. `npm run constraints:write` |
| `manifest/<release>/constraint-exclusions.json` | Constraints that cannot fail by the JSON Schema. They are not departures: see `docs/constraint-manifest.md` | Yes |
| `openspec/oscal-departures.yaml` | Departures from OSCAL, the only record of one | Yes. Read `CONTRIBUTING.md`, "Find OSCAL facts" |
| `openspec/oscal-classification.yaml` | The `true` or `false` value of each requirement, and `missing-source` | Yes |
| `docs/oscal-departures.json`, `docs/oscal-departures.md` | The departure report | No. Run `npm run departures:write` |
| `corpus/<release>/cases.json` | Cases | Yes, except generated constraint cases |
| `corpus/<release>/documents/`, `elements/` | Inputs | Yes, except generated constraint inputs |
| `corpus/<release>/required-keys.json` | Key pairs ([STO-005]) | Yes |
| `corpus/<release>/expected/` | Canonical expected outputs | No. Run `npm run corpus:write` |
| `corpus/<release>/document-register.yaml` | Use, origin and fault of each document, and the limits of the corpus | Yes |
| `corpus/<release>/documents/**/README.md`, `corpus/<release>/elements/README.md` | Generated index of each directory | No. Run `npm run corpus:write` |
| `schemas/<release>/` | NIST schema files, byte-for-byte | Never |
| `metaschema/<release>/` | NIST Metaschema and datatypes XSD, byte-for-byte | Never |
| `evaluator/` | `javascript/`, `python/`, `go/`. Generated evaluator | No. See note 14 |
| `docs/` | Rule documents, evaluator guide, constraint manifest guide and resolved-catalog identifier note | Yes |
| `formal/` | Dafny specification, proofs and harnesses | Yes. Read `formal/REPORT.md` first |
| `templates/binding/bin/check-binding.mjs` | Generated checker | No. See note 7 |
| `templates/binding/README.md` | Generated file | No. See note 7 |
| `templates/binding/AGENTS.md` | Binding agent guide | Yes |
| `templates/binding/bin/install.sh`, `hooks/pre-commit` | Installer and hook | Yes |
| `templates/binding/openspec/spec-ids.yaml` | Empty ledger | Yes |
| `templates/binding/openspec/traceability.json` | Empty record | Yes |
| `site/` | Website sources: the page and the identifier lookup of the published site | Yes |
| `_site/` | Generated site output. It is not committed | No. Run `npm run site:build` |
| `.github/workflows/pages.yml` | Site build and deploy | Yes. See note 20 |
| `.agents/summary/` | Generated knowledge base | Regenerate with the codebase-summary workflow |

The directories group files by content, not by source repository. Each `SOURCE.md` records its
sources.

These rules are not obvious from the file names:

1. `npm run releases:check` reads git tags and `origin/main`. It fails in a shallow clone or a clone
   without tags.
2. `SPEC_IDS_BASE` sets the base ref for vanished scenarios, coverage and name diffs. CI sets it for
   a pull request.
3. A changed released name needs a breaking `VERSION` increment ([STO-029]).
4. `scripts/verify-release.sh` reads `CONTENTS` as text. Keep it a literal array of double-quoted
   strings that ends with `];`.
5. Most scripts have a `--self-test` mode. A rule change needs a self-test case.
6. CODEOWNERS requires code-owner review for the contract, tooling, templates, CI, pins and
   `VERSION`.
7. A change to the identifier checks needs `npm run templates:write` in the same commit
   ([STO-055]).
8. After naming or constraint input changes, regenerate in this order: `names:write`,
   `constraints:write`, `corpus:cases`, `corpus:write`, `coverage:write`.
9. A self-test name that starts with a scenario identifier and `:` or a space counts as that
   scenario's check. Renaming it can break `coverage:check`.
10. The two constraint evaluators must agree: the Metapath reference and the RFC 9535 manifest
    evaluator. `coverage-faults.ts` patches the text of `constraints-manifest.ts`. A patch must
    match exactly once.
11. The ledger keeps `MDL` and `NAM`, but neither capability has a current spec directory. Prefix
    entries are permanent. A capability that only the contract store implements can have its own spec
    and prefix, with `implemented-by` `contract-store`. `STO` holds the general rules of the contract
    store, and `SITE` (`spec-site`) holds the rules of the published site.
12. `schemas:verify` and `metaschema:verify` name release `1.2.3`. A new OSCAL release needs them
    changed.
13. `npm run formal:check` verifies the Dafny source and runs the JavaScript harness. It needs the
    pinned Dafny and Z3 tools. `formal/harness/run.py` remains a manual harness.
14. After a `formal/dafny/` change, run `npm run evaluator:write`, then the evaluator self-tests,
    corpus check and large-document check. `evaluator:check` fails until the generated directories
    match ([STO-073]). The generation also fails when its edits to the translation differ from
    `EDITS` in `scripts/evaluator.ts` or from the list in `docs/evaluator.md` ([STO-113]).
15. The evaluator checks need the Go, `goimports`, Python and Node tools from `mise.toml`. The
    large-document check needs an idle machine because it measures time.
16. `npm run check` runs the steps of the `check:serial` script at the same time, and `npm run check:parallel` is the
    same command. `npm run check:serial` runs them one at a time. A new step goes in `check:serial`. `npm run check`
    leaves out `formal:check` when `formal/` is unchanged from `origin/main`; `--formal` includes it.
17. `npm run evaluator:bench` measures runtime and gates nothing. It is not in `npm run check`.
    Read `formal/BENCHMARK.md` before you compare its ratios. Only a person starts the
    `evaluator-bench.yml` workflow.
18. Each release has two tags on one commit: `v<VERSION>` and `evaluator/go/v<MAJOR.MINOR.PATCH>`. The
    Go command needs the second one. `npm run go-module:check` reads published releases and the
    network, so `npm run check` does not run it. CI runs it in "Verify releases" ([STO-114]).
19. Each owned source file needs the license header. `npm run headers:fix` inserts it. The section
    `## Tenets` of `README.md` must equal the one in the `context` of `openspec/config.yaml`.
20. The site is a pre-built static spek app of `main`, not a live server. `pages.yml` redeploys it on
    a push to `main` that changes `openspec/`, `docs/`, `site/`, the site scripts, `VERSION` or the
    package files, and when a release is published. Releases have no spek pages of their own yet
    ([SITE-004]). The spek fork commit is in `uses:` and in `spek-version`, and the two must match.
    A change to the look of the app is a change in the fork `dfkunstler/spek`, then a new pin.
    `npm run autolinks -- --apply` needs repository administrator permission.

[SITE-001]: openspec/specs/spec-site/spec.md#requirement-site-001-the-contract-store-publishes-the-specs-of-main-on-one-site
[SITE-004]: openspec/specs/spec-site/spec.md#requirement-site-004-the-version-parameter-names-main-or-one-release
[STO-087]: openspec/specs/contract-store/spec.md#requirement-sto-087-the-requirement-index-marks-each-conditional-requirement
[STO-077]: openspec/specs/contract-store/spec.md#requirement-sto-077-the-contract-store-checks-the-matches-entries-that-the-evaluator-rejects
[STO-073]: openspec/specs/contract-store/spec.md#requirement-sto-073-the-contract-store-generates-the-evaluator-from-the-dafny-source-with-a-pinned-toolchain
[STO-055]: openspec/specs/contract-store/spec.md#requirement-sto-055-the-spec-artifact-holds-the-binding-templates
[STO-005]: openspec/specs/contract-store/spec.md#requirement-sto-005-the-valid-corpus-uses-each-listed-key-pair
[VER-005]: openspec/specs/schema-versioning/spec.md#requirement-ver-005-a-binding-pins-the-spec-artifact-by-its-content-hash
[STO-003]: openspec/specs/contract-store/spec.md#requirement-sto-003-dependencies-run-from-bindings-to-the-contract-store-never-back
[VER-007]: openspec/specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[STO-113]: openspec/specs/contract-store/spec.md#requirement-sto-113-each-edit-of-the-translation-changes-packaging-or-the-document-names-it
[STO-114]: openspec/specs/contract-store/spec.md#requirement-sto-114-the-contract-store-publishes-the-go-evaluator-as-a-module-of-each-release
[SRF-020]: openspec/specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-023]: openspec/specs/binding-surface/spec.md#requirement-srf-023-a-go-binding-requires-the-evaluator-module-at-the-pinned-version
[SRF-024]: openspec/specs/binding-surface/spec.md#requirement-srf-024-a-go-binding-keeps-no-other-source-of-the-evaluator-module
[SRF-002]: openspec/specs/binding-surface/spec.md#requirement-srf-002-a-binding-local-operation-adds-no-contract-behavior
[SRF-003]: openspec/specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[STO-054]: openspec/specs/contract-store/spec.md#requirement-sto-054-the-contract-store-publishes-a-json-schema-for-the-traceability-record
[STO-029]: openspec/specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment

## Knowledge base

<!-- tags: knowledge-base, references -->

Use [.agents/summary/index.md](.agents/summary/index.md) first when a task crosses subsystems. It
routes to these files:

1. `codebase_info.md`: identity, content types, directory map and capability prefixes.
2. `architecture.md`: store boundary, generation pipeline, independent checks and release flow.
3. `components.md`: contract files, script ownership, evaluator components and CI jobs.
4. `interfaces.md`: release files, binding tools, evaluator API and workflow interfaces.
5. `data_models.md`: identifiers, records, manifests, corpus and evaluator values.
6. `workflows.md`: requirement, manifest, corpus, evaluator and release workflows.
7. `dependencies.md`: toolchain, npm packages, external data and actions.
8. `review_notes.md`: current consistency findings, gaps and recommendations.

## Custom Instructions
<!-- This section is for human and agent-maintained operational knowledge.
     Add repo-specific conventions, gotchas, and workflow rules here.
     This section is preserved exactly as-is when re-running codebase-summary. -->

Read the [contract tenets](README.md#tenets) when a rule leaves a decision unclear. They
are the tie-breakers.
