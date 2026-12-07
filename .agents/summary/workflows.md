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
2. Update `openspec/spec-ids.yaml` only in the sync or archive commit. Add prefixes and advance
   `next` values there.
3. Run `npm run requirements:write` when main specs change.
4. Give every new scenario a corpus case, a self-test name that starts with its identifier, or a
   `by-design` reason.
5. Run `npm run coverage:write`. Do not add a `gap` entry.
6. Run `npm run templates:write` after a config change or a change to the identifier checks.
7. Set `VERSION` when the change needs an increment.
8. Put release tags, binding issues and pin moves in `## Workflow follow-up` of `tasks.md`.

## Change a canonical name

1. Edit `manifest/<release>/overrides.json`.
2. Run `npm run names:write`.
3. Run `npm run constraints:write`, because element contexts use canonical names.
4. Regenerate the dependent corpus and coverage files when the naming change affects them.
5. Use a breaking `VERSION` increment when a released name changes.

## Change constraints

`docs/constraint-manifest.md` explains the generation and the checks behind these steps.

1. Edit `manifest/<release>/constraint-exclusions.json` for an exclusion or a cannot-fail
   constraint.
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
4. Read `formal/BENCHMARK.md` before you compare ratios. They hold for one machine only. A slow
   result never fails the benchmark. A wrong result or a program that does not run does.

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

1. Merge the pull request that sets `VERSION`.
2. Push `v<VERSION>` on that commit of `main`.
3. Review and publish the draft release.
4. Open a pin-move issue for each binding that does not call `pin-move-check.yml`.

## Check a release

1. Check the archive against `SHA256SUMS`.
2. Check the GitHub build attestation.
3. Check the release asset attestation.
4. Run `scripts/verify-release.sh v<version>` in a clone with tags and a signed-in `gh`.

The last command rebuilds from the tag with `git archive` and runs no code from that tag.

## Local verification

1. Run `mise install` and `npm ci`. `DEVELOPING.md` has the full setup.
2. Run `npm run check` for the serial gate.
3. Run `npm run check:parallel` to match the CI execution model.
4. Set `SPEC_IDS_BASE=origin/main` to match a pull request base.
5. Run the large-document timing check on an idle machine when you investigate its result.
