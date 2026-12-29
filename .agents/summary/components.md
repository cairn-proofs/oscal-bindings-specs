# Components

## Contract files and ownership

| Component | Path | Edit by hand? | Generator or check |
|---|---|---|---|
| Main specs | `openspec/specs/<capability>/spec.md` | Only via a change | `spec-ids` |
| Active changes | `openspec/changes/<change>/` | Yes | OpenSpec workflow |
| Archived changes | `openspec/changes/archive/` | Normally no | OpenSpec archive |
| Authoring rules | `openspec/config.yaml` | Yes | Then `templates:write` |
| Identifier ledger | `openspec/spec-ids.yaml` | Yes: a new prefix with its first requirement, all else in sync or archive commits | `spec-ids` |
| Requirement index | `openspec/requirements.json` | No | `requirements:write` |
| Scenario coverage | `openspec/coverage.json` | No | `coverage:write` |
| Scenario exceptions | `openspec/scenario-checks.yaml` | Yes | `coverage:check` |
| Conditional requirements | `openspec/conditional-requirements.yaml` | Yes | `requirements:check` |
| Departure ledger and schema | `openspec/oscal-departures.yaml`, `openspec/oscal-departures.schema.json` | Ledger yes | `departures:check` |
| Requirement classification | `openspec/oscal-classification.yaml` | Yes | `departures:check` |
| Departure report | `docs/oscal-departures.json`, `docs/oscal-departures.md` | No | `departures:write` |
| Traceability schema | `openspec/traceability.schema.json` | Yes | `traceability:self-test` |
| Vendored schemas | `schemas/<release>/` | Never | Digest and release checks |
| Vendored Metaschema | `metaschema/<release>/` | Never | Digest and release checks |
| Naming overrides | `manifest/<release>/overrides.json` | Yes | `names:write` |
| Naming manifest | `manifest/<release>/names.json` | No | `names:write` |
| Exclusions | `manifest/<release>/constraint-exclusions.json` | Yes | `constraints:write` |
| Constraint manifest | `manifest/<release>/constraints.json` | No | `constraints:write` |
| Corpus cases | `corpus/<release>/cases.json` | Yes, except generated cases | `corpus:check` |
| Corpus inputs | `corpus/<release>/` | Inputs in `documents/` and `elements/` | `corpus:check` |
| Corpus expected outputs | `corpus/<release>/expected/` | No | `corpus:write` |
| Required key pairs | `corpus/<release>/required-keys.json` | Yes | `corpus:check` |
| Shared rules and guides | `docs/` | Yes | `shipped:check` |
| Verified evaluator | `evaluator/` | No | `evaluator:write`. `evaluator/go/go.mod` is generated too |
| Binding templates | `templates/binding/` | Depends on the file | `templates:check` |
| Site sources | `site/` | Yes | `site:self-test`, `site:test` |
| Site output | `_site/` (not committed) | No | `site:build` |
| Site spec | `openspec/specs/spec-site/spec.md` | Only via a change | `spec-ids` |

`LICENSE`, `NOTICE` and `licenses/` hold the license text, the owner notice and the third-party
license text. `headers:check` fails when an owned source file lacks the header. `headers:fix`
inserts it.

`templates.ts` generates `templates/binding/bin/check-binding.mjs`,
`templates/binding/openspec/config.yaml` and `templates/binding/README.md`. Maintain
`templates/binding/AGENTS.md`, `bin/install.sh`, the hook, the empty ledger and the empty record by
hand.

## Script subsystems

```mermaid
graph TD
    subgraph identity[Identity and records]
        specMarkdown[spec-markdown.ts] --> specIds[spec-ids.ts]
        specIds --> checkSpecIds[check-spec-ids.ts]
        specIds --> requirements[requirements.ts]
        requirements --> departures[departures.ts]
        checkSpecIds --> bindingCheck[binding-check.ts]
        traceability[traceability.ts] --> bindingCheck
        bindingCheck --> templates[templates.ts]
    end
    subgraph manifests[Manifests]
        namesLib[names-lib.ts] --> names[names.ts]
        namesLib --> releases[check-releases.ts]
        metaschema[metaschema.ts] --> constraintsLib[constraints-lib.ts]
        translate[constraints-translate.ts] --> constraintsLib
        regex[constraints-regex.ts] --> constraintsLib
        constraintsLib --> constraints[constraints.ts]
        jsonPath[jsonpath.ts] --> manifestEval[constraints-manifest.ts]
    end
    subgraph references[Reference evaluators]
        metaschema --> metapath[metapath.ts]
        metapath --> reference[constraint-reference.ts]
        reference --> constraintsCheck[constraints-check.ts]
        manifestEval --> constraintsCheck
        reference --> corpusConstraints[corpus-constraints.ts]
        profile[profile-resolver.ts]
        resolver[reference-resolver.ts]
        yaml[yaml-reader.ts]
    end
    subgraph corpus[Corpus and coverage]
        corpusConstraints --> checkCorpus[check-corpus.ts]
        canonical[canonical-json.ts] --> checkCorpus
        yaml --> checkCorpus
        resolver --> checkCorpus
        profile --> checkCorpus
        checkCorpus --> corpusCases[corpus-constraint-cases.ts]
        coverage[coverage.ts]
        faults[coverage-faults.ts] --> manifestEval
    end
    subgraph site[Published site]
        siteLookup[site/lookup.ts] --> siteBuild[site.ts]
        sitePage[site/site.ts] --> siteBuild
        specIds2[spec-ids.ts] --> siteBuild
        siteBuild --> siteHarness[site-page-harness.ts]
        autolinks[autolinks.ts]
    end
    subgraph verified[Verified evaluator]
        bench[bench-evaluator.ts]
        formalCheck[formal-check.ts]
        evaluator[evaluator.ts] --> formalCheck
        evaluator --> evalCorpus[check-evaluator-corpus.ts]
        evaluator --> evalLarge[check-evaluator-large.ts]
        evaluator --> bench
        evaluator --> goModule[check-go-module.ts]
        largeDoc[evaluator-large-document.ts] --> evalLarge
    end
```

The graph shows the main relationships. Read the header of a script before you use its internal
functions.

## Script ownership

1. **Spec identifiers:** `spec-markdown.ts`, `spec-ids.ts`, `check-spec-ids.ts`: `spec-ids`,
   `spec-ids:self-test`

2. **Requirement index:** `requirements.ts`: `requirements:write`, `requirements:check`,
   `requirements:self-test`

   **Departures:** `departures.ts`: `departures:check`, `departures:write`, `departures:notes`,
   `departures:self-test`. `check-constraint-exclusions.ts` reads the constraint items of the ledger

3. **Traceability:** `traceability.ts`, `binding-check.ts`: `traceability:self-test`. The Go
   branch of `binding-check.ts` reads `go.mod` and `go.sum` of the binding and looks for `go.work` and
   `vendor/<module path>` at its root (STO-115, STO-116)

4. **Binding templates:** `templates.ts`: `templates:write`, `templates:check`,
   `templates:self-test`

5. **Version:** `version-lib.ts`, `check-version.ts`: `version:check`, `version:self-test`

6. **Releases:** `check-releases.ts`: `releases:check`, `releases:self-test`

7. **Naming:** `names-lib.ts`, `names.ts`: `names:write`, `names:check`, `names:self-test`

8. **Metaschema input:** `metaschema.ts`, `check-metaschema-digests.ts`: `metaschema:self-test`

9. **Constraint translation:** `metapath.ts`, `constraints-translate.ts`, `constraints-regex.ts`,
   `constraints-lib.ts`, `jsonpath.ts`

10. **Constraint evaluation:** `constraint-reference.ts`, `constraints-manifest.ts`,
    `constraints-check.ts`, `location-order.ts`

11. **Constraint manifest:** `constraints.ts`: `constraints:write`, `constraints:check`,
    `constraints:self-test`

12. **Constraint exclusions:** `check-constraint-exclusions.ts`: `exclusions:check`,
    `exclusions:self-test`

13. **Reference resolution:** `reference-resolver.ts`: `reference-resolver:self-test`

14. **Profile resolution:** `profile-resolver.ts`: `profile-resolver:self-test`

15. **Corpus:** `canonical-json.ts`, `datatype-rules.ts`, `yaml-reader.ts`, `corpus-constraints.ts`,
    `check-corpus.ts`. `oscal-version.ts` holds the major-number rule of `oscal-version` that the
    corpus checker and both resolvers share (PRS-025)

16. **Corpus generation:** `corpus-constraint-cases.ts`, `constraints-docs.ts`: `corpus:cases`,
    `corpus:cases:self-test`

17. **Corpus commands:** `corpus:check`, `corpus:write`, `corpus:self-test`

18. **Coverage:** `coverage.ts`: `coverage:write`, `coverage:check`, `coverage:self-test`

19. **Coverage faults:** `coverage-faults.ts`: `coverage:faults`, `coverage:faults:self-test`

20. **Boundary links:** `check-binding-links.ts`: `binding-links:check`, `binding-links:self-test`

21. **Archive:** `build-archive.ts`: `archive`, `archive:self-test`

22. **Shipped-file rules:** `check-shipped.ts`: `shipped:check`, `shipped:self-test`

23. **Parallel gate:** `check-parallel.ts`: `check:parallel`, `check:parallel:self-test`

24. **Formal checker:** `formal-check.ts`: `formal:check`, `formal:self-test`. It also holds
    `UNSUPPORTED_MATCHES`

25. **Evaluator generation:** `evaluator.ts`: `evaluator:write`, `evaluator:check`,
    `evaluator:self-test`. It holds `EDITS` and `EVALUATOR_GO_MODULE`

    **Go module check:** `check-go-module.ts`: `go-module:check` (reads releases and the network,
    not part of `npm run check`), `go-module:self-test`

26. **Evaluator corpus:** `check-evaluator-corpus.ts`: `evaluator:corpus:check`,
    `evaluator:corpus:self-test`

27. **Evaluator timing:** `evaluator-large-document.ts`, `check-evaluator-large.ts`:
    `evaluator:document:self-test`, `evaluator:large:check`, `evaluator:large:self-test`

28. **Content survey:** `evaluate-content.ts`: `content:evaluate`, `content:self-test`

29. **Release verification:** `verify-release.sh`

30. **Evaluator benchmark:** `bench-evaluator.ts`: `evaluator:bench`, `evaluator:bench:self-test`

31. **Repository hygiene:** `headers.ts`, `headers-arbitraries.ts`, `headers.property.ts`:
    `headers:check`, `headers:fix`, `headers:self-test`, `headers:property`. `check-tenets.ts`:
    `tenets:check`, `tenets:self-test`

32. **Published site:** `site.ts` (with `site/lookup.ts` and `site/site.ts`): `site:build`,
    `site:self-test`. The tests `site.test.ts`, `site-build.test.ts` and `site-page.test.ts` (with
    the helper `site-page-harness.ts`) run as `site:test`. `autolinks.ts`: `autolinks`,
    `autolinks:self-test`. `npm run lint` and `tsconfig.json` cover `site/` too

`scripts/evaluator-corpus/` holds the JavaScript, Python and Go test programs that the evaluator
checks run. `scripts/evaluator-bench/` holds the programs that the benchmark runs, with Go variants
that select which entry points and phases compile. These programs are store tooling and are not
shipped.

## Formal source and generated evaluator

| Path | Role |
|---|---|
| `formal/dafny/Spec.dfy` | Datatypes and the failure specification for the seven verified kinds |
| `formal/dafny/SpecProps.dfy` | Proven properties, including the one-failure-per-location rule |
| `formal/dafny/Impl.dfy` | Compiled checker and its proofs |
| `formal/dafny/Data.dfy` | Mutable buffer and hash table used for linear-time behavior |
| `formal/dafny/Parser.dfy` | Parser and entry builders. The parser is outside the proof claim |
| `formal/dafny/Api.dfy` | `Check`, `CheckCardinality`, `CheckIsUnique`, `CheckIndexes`, `CheckExpect`, `CheckMatches` and their theorems |
| `formal/harness/run.js`, `run.py` | Corpus comparison for the verified kinds |
| `formal/harness/extra-cases.json` | Directed cases for rules that the corpus does not isolate |
| `formal/harness/pattern-cases.json` | Directed cases for the supported `matches` patterns |
| `formal/harness/xcheck-ts.ts` | Cross-check against the manifest evaluator |
| `formal/build.sh`, `count-lines.py`, `mutants.sh` | Build, counts and mutation experiments |
| `formal/README.md` | The theorem, verified kinds, proof limits and layout |
| `formal/REPORT.md` | Design, proof results, runtime measurements and historical notes |
| `formal/BENCHMARK.md`, `benchmark-baseline.json` | Benchmark commands, method and baseline measurements |
| `evaluator/javascript/` | Generated evaluator with its Dafny runtime and `bignumber.js` |
| `evaluator/python/` | Generated Python package with its Dafny runtime |
| `evaluator/go/` | Generated Go package tree with its Dafny runtime |

## CI and repository configuration

| File | Purpose |
|---|---|
| `.github/workflows/build.yml` | Runs check groups, forms the `build` gate, builds and attests the archive on `main` and promotes it on a tag |
| `.github/workflows/evaluator-bench.yml` | Manual comparison of the evaluator with `origin/main`. Gates nothing |
| `.github/workflows/pages.yml` | Builds the site on a pull request, and deploys it to GitHub Pages on a push to `main`, by hand and after a release is published |
| `.github/workflows/verify-release.yml` | Checks archives and the Go module of each release on publish, weekly and by hand |
| `.github/workflows/pin-move-check.yml` | Reusable scheduled pin check for binding repositories |
| `.github/CODEOWNERS` | Code-owner review for contract, tooling and `site/` paths |
| `.oxlintrc.json` | Lint rules for `scripts/`, `site/` and `formal/harness/` |
| `.git-blame-ignore-revs` | Revisions that blame skips, such as the header insertion |
| `.github/pull_request_template.md` | Pull request summary, naming section and tests |
| `mise.toml`, `mise.lock` | Toolchain pins and checksums |
| `.npmrc` | Exact installs, no install scripts and strict engine checks |
| `tsconfig.json` | Type checking for `scripts/**/*.ts` and `site/**/*.ts` |
