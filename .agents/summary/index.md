# Knowledge base index: oscal-bindings-specs

## How to use this knowledge base

1. Read this file first. Use the routing table to select the smallest useful file.
2. Treat the repository files as the source of truth. These summaries describe the repository. They
   do not replace the normative specs.
3. Read `openspec/specs/<capability>/spec.md` for a requirement. Read `openspec/config.yaml` before
   you author an OpenSpec artifact.
4. Read `AGENTS.md` for agent navigation and repository-specific constraints.
5. When a summary and a repository file disagree, follow the repository file. Record the difference
   in `review_notes.md`.

## Repository in one paragraph

This repository is an OpenSpec store, called the contract store. It holds the language-neutral
contract for OSCAL bindings. The contract contains capability specs, vendored NIST JSON Schema and
Metaschema files. It also contains naming and constraint manifests, a conformance corpus, shared
rule documents and binding templates. A departure ledger records each place where the contract
differs from NIST. TypeScript tooling in `scripts/` generates and checks the derived files. The
release archive is the interface that a binding pins. The store also ships one
runtime implementation: a verified evaluator for seven constraint kinds (`allowed-values`,
`has-cardinality`, `is-unique`, `index`, `index-has-key`, `expect` and `matches`) with six entry
points. For `matches`, it checks the entries with a supported pattern only. Dafny
source in `formal/dafny/` defines that evaluator. Generation produces JavaScript, Python and Go
directories in `evaluator/`. A JavaScript or Python binding copies its directory. The Go directory
is a Go module of its own, and each release has a Git tag for it. The other `matches` entries and
element mode stay with the bindings. The store holds no binding implementation or binding state.

The store also publishes a static site on GitHub Pages: the spek app of `main`, a release list and
the identifier URL `?id=<ID>`. The site is a pre-built snapshot, redeployed on a push to `main` that
changes the specs, the docs or the site tooling, and when a release is published. It is not in the
archive. Releases have no spek pages of their own yet.

## Routing table

1. [codebase_info.md](codebase_info.md): Identity, content types, directory map, capability prefixes
   and stack. Tags: `scope`, `layout`, `identifiers`, `stack`. Consult it for: "Where is X?", "Which
   prefix belongs to a capability?"

2. [architecture.md](architecture.md): Store/binding boundary, archive interface, generation
   pipeline, independent checks, CI, release and the Pages site and workflow. Tags: `architecture`,
   `boundary`, `generation`, `release`, `site`. Consult it for: "How do the pieces fit?", "Can the
   store hold this data?", "What does the Pages site show, and when does it deploy?"

3. [components.md](components.md): Contract files, script ownership, generated files, evaluator
   components and CI jobs. Tags: `components`, `scripts`, `generated-files`, `formal`. Consult it
   for: "Which script checks X?", "May I edit this file?"

4. [interfaces.md](interfaces.md): Archive contents, binding tools, evaluator API and Go module,
   the published site URL and files, workflow interface and environment variables. Tags:
   `interfaces`, `bindings`, `evaluator-api`, `ci`, `site`.
   Consult it for: "What does a binding consume?", "How do I call the evaluator?", "What does the
   identifier URL accept?"

5. [data_models.md](data_models.md): Identifiers, ledger, requirement index, coverage, departure
   ledger, traceability record, manifests, corpus and evaluator values. Tags: `data`, `schemas`, `identifiers`, `corpus`.
   Consult it for: "What fields does X have?", "Which schema defines this?"

6. [workflows.md](workflows.md): Requirement, departure, manifest, corpus, evaluator and release
   workflows, with the steps to change the published site.
   Tags: `workflows`, `openspec`, `verification`, `release`. Consult it for: "How do I change X?",
   "Which generators must run?"

7. [dependencies.md](dependencies.md): Pinned tools, npm packages, external data and GitHub Actions.
   Tags: `dependencies`, `toolchain`, `pins`, `supply-chain`. Consult it for: "Why is this
   dependency here?", "Where is its pin?"

8. [review_notes.md](review_notes.md): Consistency findings, completeness gaps, language coverage
   and recommendations. Tags: `review`, `gaps`, `recommendations`. Consult it for: "What is
   inconsistent or not documented?"

## Relationships

```mermaid
graph TD
    index[index.md] --> info[codebase_info.md]
    info --> arch[architecture.md]
    arch --> comp[components.md]
    arch --> intf[interfaces.md]
    comp --> data[data_models.md]
    intf --> data
    comp --> wf[workflows.md]
    data --> wf
    comp --> dep[dependencies.md]
    wf --> dep
    index --> review[review_notes.md]
    info --> review
    arch --> review
    comp --> review
    intf --> review
    data --> review
    wf --> review
    dep --> review
```

## Primary sources in the repository

1. [AGENTS.md](../../AGENTS.md): agent entry point, directory ownership and repository constraints.
2. [README.md](../../README.md): purpose, verified constraints, layout, binding use, known
   implementations and release verification.
3. [CONTRIBUTING.md](../../CONTRIBUTING.md): requirement changes, "Find OSCAL facts" (how to
   record a departure), version steps and binding operations.
4. [DEVELOPING.md](../../DEVELOPING.md): setup, repository layout, checks, generated files, the
   verified evaluator, release and threat model.
5. `openspec/config.yaml`: normative OpenSpec authoring rules.
6. `openspec/spec-ids.yaml`: capability prefixes, next identifiers and retired identifiers.
7. `corpus/1.2.3/README.md`: corpus layout, case fields, operations and input forms.
8. `manifest/1.2.3/README.md`: manifest files and naming changes.
9. `templates/binding/README.md` and `templates/binding/AGENTS.md`: binding installation and the
   binding side of the boundary.
10. `docs/evaluator.md`: evaluator API, language layouts, the Go module, the edits that the
    generation makes and examples. `docs/constraint-manifest.md`: how the constraint manifest is
    generated and checked. `docs/oscal-departures.md`: the generated departure report.
11. `formal/README.md`: the theorem, the verified kinds and the limits of the proof.
12. `formal/REPORT.md`: Dafny design, verification results, runtime measurements and historical
    pilot notes.
13. `formal/BENCHMARK.md`: the evaluator runtime benchmark, its commands and its baseline.
14. Header comments in `scripts/`: script behavior and usage. `scripts/site.ts` and
    `scripts/autolinks.ts` are the references for the site build and the autolinks.
    `openspec/specs/spec-site/spec.md` holds the `SITE` requirements, and
    `.github/workflows/pages.yml` holds the deployment.
15. Archived `design.md` files in `openspec/changes/archive/`: decisions that scripts cite.

## Question examples

1. “Which files may an agent edit by hand?” Read `components.md`.
2. “What does a release contain?” Read `interfaces.md`, then `../../scripts/build-archive.ts`.
3. “How do I add a requirement scenario?” Read `workflows.md`, then `../../CONTRIBUTING.md`.
4. “How does a binding call the verified evaluator?” Read `interfaces.md`, then
   `../../docs/evaluator.md`.
5. “Which dependencies does the store use?” Read `dependencies.md`.
6. “Where does the contract differ from OSCAL?” Read `data_models.md`, then
   `../../docs/oscal-departures.md`.
7. “How does a Go binding get the evaluator?” Read `interfaces.md`, then `../../docs/evaluator.md`.
8. “Why does the Pages site not show my change?” Read `architecture.md` ("The Pages workflow"), then
   `../../.github/workflows/pages.yml`.
