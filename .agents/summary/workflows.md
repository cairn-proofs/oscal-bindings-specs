# Workflows

## Change a requirement

Read `openspec/config.yaml` before you write an OpenSpec artifact. It requires the `asd-ste100`
skill, 100-column Markdown, numbered enumerations, stable identifiers and valid links.

```mermaid
flowchart TD
    start[Create OpenSpec change] --> artifacts[Proposal, design, delta specs and tasks]
    artifacts --> sync[Sync deltas into main specs]
    sync --> ledger[Update spec-ids.yaml in the sync commit]
    ledger --> requirements[npm run requirements:write]
    requirements --> scenario{Added a scenario?}
    scenario -->|yes| coveragePath[Add corpus case, self-test name or by-design reason]
    scenario -->|no| coverage[npm run coverage:write]
    coveragePath --> coverage
    coverage --> config{Changed config or identifier checks?}
    config -->|yes| templates[npm run templates:write]
    config -->|no| version[Set VERSION when needed]
    templates --> version
    version --> archive[Archive change in the same pull request]
    archive --> followup[Keep post-merge steps in Workflow follow-up]
```

1. One pull request carries the change from proposal to archive.
2. Add the prefix of a new capability to `openspec/spec-ids.yaml` with `spec-ids prefix add` in the
   commit that writes its first requirement. Make every other ledger change, such as `retire` and
   `sync`, in the sync or archive commit.
3. Run `npm run requirements:write` when main specs change.
4. Give every new scenario a corpus case, a self-test name that starts with its identifier, or a
   `by-design` reason.
5. Run `npm run coverage:write`. Do not add a `gap` entry.
6. Run `npm run templates:write` after a config change or a change to the identifier checks.
7. Set `VERSION` when the change needs an increment.
8. Put release tags, binding issues and pin moves in `## Workflow follow-up` of `tasks.md`.
9. Add each new requirement of a binding capability to `openspec/oscal-classification.yaml`. A
   requirement that states a property of an optional feature also goes in
   `openspec/conditional-requirements.yaml`.

## Record a departure from OSCAL

Follow `CONTRIBUTING.md`, "Find OSCAL facts", to fix the release, collect the NIST sources and
decide. Then:

1. Add an entry to `openspec/oscal-departures.yaml`. A requirement that OSCAL defines needs a
   `Source:` line, and the entry names only such requirements while it is open.
2. Run `npm run requirements:write`, then `npm run departures:write`.
3. After a constraint item, run the generation order of "Change constraints".
4. Edit `expected-constraints` and `expected-departures` of each affected `parse` case by hand. The
   message of `corpus:check` gives the expected value.
5. Never delete an entry. Change its `status` when the departure ends.

## Change a canonical name

1. Edit `manifest/<release>/overrides.json`.
2. Run `npm run names:write`.
3. Run `npm run constraints:write`, because element contexts use canonical names.
4. Regenerate the dependent corpus and coverage files when the naming change affects them.
5. Use a breaking `VERSION` increment when a released name changes.

## Change constraints

`docs/constraint-manifest.md` explains the generation and the checks behind these steps.

1. Edit `openspec/oscal-departures.yaml` to exclude or correct a constraint, or for a constraint
   that a contract rule makes unable to fail. Edit `manifest/<release>/constraint-exclusions.json`
   only for a constraint that the JSON Schema makes unable to fail.
2. Run `npm run constraints:write`.
3. Run `npm run corpus:cases`. This rewrites the generated constraint cases and inputs.
4. Run `npm run corpus:write`, then `npm run coverage:write`.
5. Run `npm run coverage:faults` to check that the corpus detects the evaluator faults.

The full generation order after naming or constraint input changes is `names:write`,
`constraints:write`, `corpus:cases`, `corpus:write`, `coverage:write`.

## Change the corpus

1. Add the input under `documents/` or `elements/`, and add its case to `cases.json`.
2. Cite the scenarios that the case proves in `requirements`.
3. Run `npm run corpus:write` to generate expected outputs.
4. Run `npm run coverage:write`.
5. Add hand-written cases before the generated constraint cases. `corpus:cases` replaces the
   generated suffix.

## Change the verified evaluator

```mermaid
flowchart TD
    edit[Edit formal/dafny/ source] --> formal[npm run formal:check]
    formal --> generate[npm run evaluator:write]
    generate --> evalCheck[npm run evaluator:check and evaluator:self-test]
    evalCheck --> corpus[npm run evaluator:corpus:check]
    corpus --> large[npm run evaluator:large:check]
    large --> docs[Update docs/evaluator.md and formal/REPORT.md]
    docs --> gate[Run npm run check]
```

1. Edit only `formal/dafny/`. Do not edit `evaluator/`.
2. Run `npm run formal:check`. It verifies the proofs and runs the JavaScript harness.
3. Run `npm run evaluator:write`. It verifies the source and regenerates all three language
   directories.
4. Run `npm run evaluator:check`, `npm run evaluator:self-test`, `npm run evaluator:corpus:check`
   and `npm run evaluator:large:check`.
5. Update `docs/evaluator.md`, `formal/REPORT.md`, the affected specs and the generated indexes.
   A change to a translation edit changes `EDITS` in `scripts/evaluator.ts` and the list of `code`
   edits in the section "What the proof does not cover" of `docs/evaluator.md`.
   A change to the supported `matches` patterns also changes `UNSUPPORTED_MATCHES` in
   `scripts/formal-check.ts` and the section of `docs/evaluator.md` that names the rejected entries.
   The checks fail when the three lists differ (STO-077).
6. Run `npm run evaluator:corpus:check` again after a naming or constraint input change.

The large-document check runs each language at 5 MB and 10 MB. It fails above 60 seconds or when
failures differ from the planted failures. The check reports the time ratio for the reader. The
ratio is not a limit.

## Benchmark the evaluator

1. Run `npm run evaluator:bench` after a change to the evaluator. This quick tier runs a 1 MB
   generated document and the corpus documents in all three languages, with the six entry points.
2. Run `npm run evaluator:bench -- --against origin/main` to compare the working tree with a ref.
   The same comparison runs from the manual `evaluator-bench.yml` workflow.
3. Use `--tier full` for a release or on demand, and `--profile` for CPU and allocation profiles.
   A ref from before `evaluator/go/` was a module has no `go.mod`. The run then builds a scratch
   Go module from a copy of it.
4. Read `formal/BENCHMARK.md` before you compare ratios. They hold for one machine only. A slow
   result never fails the benchmark. A wrong result or a program that does not run does.

## Change the published site

1. A change to the identifier URL, the version rule or the release list is a `SITE` requirement
   change. Use the workflow "Change a requirement". `SITE` has its own spec and prefix, and it is not
   in the requirement index.
2. Edit `site/` (the page, `lookup.ts` and `site.ts`) or `scripts/site.ts`. Run `npm run site:self-test`
   and `npm run site:test`. A self-test name that starts with a scenario identifier is that scenario's
   check.
3. A full local build needs the spek index and a release list. The pull request run of `pages.yml`
   builds both and runs the identifier check, so it is the integration test.
4. A change to the look of the spek app (title, header, banner) is a change in the fork
   `dfkunstler/spek`. Merge it to the fork's `master`, then change the commit in both `uses:` and
   `spek-version` of `pages.yml`.
5. A push to `main` that changes the specs, the docs, the site tooling, `VERSION` or the package files
   redeploys the site. A change to other paths, such as `corpus/` or `evaluator/`, does not.
6. Run `npm run autolinks` to see the autolinks. An administrator runs `npm run autolinks -- --apply`
   once to create the missing ones.

## Add a binding operation

1. Use an existing contract requirement when one defines the operation.
2. For a binding-local operation, meet `SRF-002`, use a binding prefix and record it in the binding
   repository.
3. Open an issue in the contract store when the operation does not meet `SRF-002`.
4. Promote the operation through an OpenSpec change when a second binding needs the same local
   operation.

## Release

```mermaid
sequenceDiagram
    participant M as Maintainer
    participant GH as GitHub main
    participant CI as build.yml
    participant R as GitHub release
    participant B as Binding
    M->>GH: Merge pull request with VERSION
    M->>GH: Push tag v VERSION
    GH->>CI: Check tag ancestry and VERSION
    CI->>CI: Run three check groups
    CI->>CI: Build and attest archive
    CI->>R: Create draft release
    M->>R: Review and publish
    B->>R: Scheduled pin-move check
    B->>B: Verify sha256, move pin and run install.sh
```

1. Merge the pull request that sets `VERSION`. The push run on `main` builds and attests the
   archive once.
2. Push `v<VERSION>` on that commit of `main`. The tag run promotes the archive of the push run.
3. Push `evaluator/go/v<MAJOR.MINOR.PATCH>` on the same commit. Go cannot resolve the module of a
   subdirectory without it.
4. Review and publish the draft release. Record the `sha256` in the notes. The publication also
   starts `pages.yml`, which redeploys the site so that the release list shows the new release. The
   site build fails when the release has no `SHA256SUMS` asset.
5. Open a pin-move issue for each binding that does not call `pin-move-check.yml`.
6. After the first release that holds `evaluator/go/go.mod`, confirm that the job `go-module` of
   "Verify releases" passes.

## Check a release

1. Check the archive against `SHA256SUMS`.
2. Check the GitHub build attestation.
3. Check the release asset attestation.
4. Run `scripts/verify-release.sh v<version>` in a clone with tags and a signed-in `gh`.
5. Run `npm run go-module:check -- v<version>` for a release that holds `evaluator/go/go.mod`.

`verify-release.sh` rebuilds from the tag with `git archive` and runs no code from that tag.

## Local verification

1. Run `mise install` and `npm ci`. `DEVELOPING.md` has the full setup.
2. Run `npm run check`. It runs the steps of `check:serial` at the same time and leaves out
   `formal:check` when `formal/` is unchanged from `origin/main`. `npm run check -- --formal` adds
   it. `npm run check:serial` runs every step in order.
3. Run `npm run check:parallel -- --group <group>` to run one CI job locally.
4. Set `SPEC_IDS_BASE=origin/main` to match a pull request base.
5. Run the large-document timing check on an idle machine when you investigate its result.
6. Run `npm run headers:fix` when `headers:check` reports a missing license header.
