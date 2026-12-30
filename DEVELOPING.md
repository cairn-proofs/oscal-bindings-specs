# Develop

How to build, check and release this contract store. [CONTRIBUTING.md](CONTRIBUTING.md) covers how to change a
requirement and which `VERSION` increment a change needs. [README.md](README.md) covers what the store is and how a
binding uses it.

## Set up

[mise](https://mise.jdx.dev) pins Node, the OpenSpec CLI, the Dafny verifier, Go, `goimports` and Python. `mise.lock`
records the checksum of each tool, and `package-lock.json` pins the npm dependencies.

1. `mise install`
2. `npm ci`
3. `npm run check`

The evaluator checks need the Go, `goimports`, Python and Node tools of `mise.toml`. They fail on a machine without
them. `npm run formal:check` needs the pinned Dafny and Z3.

To make local `git blame` skip the commit that inserted the license headers, run this once in your clone. GitHub's
blame view reads `.git-blame-ignore-revs` without configuration.

```sh
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## Repository layout

1. `openspec/`: the capability specs (`specs/`), the changes (`changes/`), the config, the identifier ledger
   `spec-ids.yaml`, and the requirement index `requirements.json`. `npm run requirements:write` generates the index
   from the main specs. It lists the identifier, capability, and title of each requirement of a capability that a
   binding implements. The ledger says, for each capability, if a binding or the contract store implements it
   (`implemented-by`). The archive holds the specs of the capabilities that a binding implements, and no other spec.
   `traceability.schema.json` is the JSON Schema of the traceability record that each binding keeps (see
   [binding-surface](openspec/specs/binding-surface/spec.md)). The requirements of each spec are in reading order,
   not in identifier order. Find a requirement by its identifier with search or `openspec/requirements.json`.
2. `schemas/<release>/`: the NIST OSCAL JSON Schema files of one release, byte-for-byte, with `sha256` sums.
3. `metaschema/<release>/`: the NIST OSCAL Metaschema modules of one release and the Metaschema datatypes XSD,
   byte-for-byte, with `sha256` sums. The constraint manifest comes from these files. The directories group files by
   the kind of content that they hold, not by the repository that the content comes from. The modules and the JSON
   Schema files come from the same OSCAL release. The datatypes XSD comes from `usnistgov/metaschema`. `SOURCE.md` in
   each directory records the source of each file.
4. `manifest/<release>/`: the manifests. `names.json` is the generated naming manifest. It holds the canonical name,
   kind, and schema pointers of each type. `overrides.json` is the hand-edited naming input. `constraints.json` is the
   generated constraint manifest. It holds the Metaschema constraints that the JSON Schema cannot state, as queries
   that a binding runs. The departure ledger `openspec/oscal-departures.yaml` names the constraints that the manifest
   leaves out or corrects, and the entries that cannot fail because a requirement is stricter than NIST.
   `constraint-exclusions.json` is the hand-edited list of the entries that the JSON Schema guarantees cannot fail.
   These entries are not departures. See
   [docs/constraint-manifest.md](docs/constraint-manifest.md#two-lists-of-constraints-that-cannot-fail).
   `manifest/*.schema.json` are the JSON Schemas of these files (see
   [manifest/1.2.3/README.md](manifest/1.2.3/README.md)).
5. `corpus/<release>/`: the conformance corpus (see [corpus/1.2.3/README.md](corpus/1.2.3/README.md)).
6. `docs/`: shared documents that the specs cite, such as
   [canonical JSON for conformance comparison](docs/canonical-json.md). It also holds the
   [README sticker for bindings](docs/sticker.md): one badge that shows the pin, the share of requirements that the
   binding implements, and the share of corpus cases that it passes.
7. `templates/binding/`: the files that a binding starts from. Some are generated (see
   [Generated files](#generated-files)).
8. `scripts/`: the contract store tooling. The header of each script is its reference. Reference oracles such as
   `metapath.ts`, `yaml-reader.ts`, `reference-resolver.ts` and `profile-resolver.ts` let the corpus checker prove a
   case without a binding. They are not binding implementations.
9. `site/`: the sources of the website that GitHub Pages publishes, with the identifier lookup. `scripts/site.ts`
   builds it into `_site/` (not committed). The workflow `.github/workflows/pages.yml` runs the build and deploys it.
10. `formal/` and `evaluator/`: see [The verified evaluator](#the-verified-evaluator).

[AGENTS.md](AGENTS.md) has a table of every path and whether to edit it by hand.

## Run the checks

`npm run check` runs every check at the same time, and it is the gate to run before a pull request.
`npm run check:parallel` is the same command, and CI runs it with `--group` on each pull request. `npm run check:serial`
runs the same steps one after another, in a fixed order. The runner reads the steps from the `check:serial` script of
`package.json`, so the list exists in one place. Use that script as the complete list of checks. The runner prints
one line as each step ends. A step that fails stops the start of new steps, and the output of each failed step follows
the last line. The output of a step that passes stays hidden. `npm run check -- --verbose` prints it, and
`npm run check -- --jobs <n>` limits the steps that run at once. The large-document check runs alone, after the other
steps pass.

`npm run lint` runs oxlint on `scripts/`, `site/` and `formal/harness/`. `.oxlintrc.json` sets the `correctness` rules to errors,
and `--deny-warnings` fails the step on any finding. Generated files are not linted. Silence a rule for one line with
`// oxlint-disable-next-line <rule> -- <reason>`.

`npm run check` leaves out `formal:check`, the Dafny proofs, when no file under `formal/` differs from `origin/main`
(committed, edited or untracked). It prints a line that says so. `npm run check -- --formal` runs the proofs anyway,
`npm run check:serial` always runs them. CI skips the proofs job on a pull request that changes nothing under `formal/`,
and always runs it on a push to main.

CI runs three groups as three jobs. The longest group sets the wall time of CI. The job `build` passes only when the
three jobs pass, and the main ruleset requires it. A pull request can skip two of them, and the job `changes` decides
that from the diff against the base branch. `dafny-proofs` is skipped when the diff leaves `formal/` unchanged.
`evaluator-time-limit` is skipped when the diff leaves unchanged all of `evaluator/`, `formal/`, `scripts/`,
`manifest/`, `mise.toml`, `mise.lock`, `.mise/`, `package.json`, `package-lock.json` and `.github/workflows/build.yml`.
`build` accepts a skip only on that positive result. If a diff fails, the job runs. A push to main and a manual run
always run both jobs.

1. `--group contract-checks`: all steps except the two below.
2. `--group dafny-proofs`: `npm run formal:check`.
3. `--group evaluator-time-limit`: `npm run evaluator:large:check`. It measures time against a limit, so a parallel
   run starts it alone, after the other steps pass, and it needs an idle machine.

Most checks have a `--self-test` mode. A change to a rule needs a self-test case. These groups of checks need extra
care:

1. **Identifiers and index.** `spec-ids` checks the ledger. `requirements:check` fails when
   `openspec/requirements.json` differs from the generator output.
2. **Release and version.** `version:check` and `releases:check` read git tags and history, so they fail in a shallow
   clone or a clone without tags. `releases:check` also lists each name change against the base ref (`SPEC_IDS_BASE`,
   default `HEAD`), and CI writes that list to the job summary. A released name that changes needs a breaking
   `VERSION` increment, and a released `schemas/<release>/` file must not change.
3. **Vendored sources.** `schemas:verify` and `metaschema:verify` check the `sha256` sums. They name release `1.2.3`,
   so a new OSCAL release needs them changed.
4. **Manifests.** `names:check` and `constraints:check` fail when a generated manifest differs from the generator
   output. `constraints:check` also compares the manifest with the Metapath reference evaluator (see
   [docs/constraint-manifest.md](docs/constraint-manifest.md)). `exclusions:check` checks the constraint items of the
   ledger and of the exclusion list, and `departures:check` checks the ledger, the classification of
   the requirements and the departure report, and checks the JSON report against
   `docs/oscal-departures.schema.json` (see [docs/oscal-departures.md](docs/oscal-departures.md)).
5. **Corpus.** `corpus:check` runs every case with the reference oracles. `coverage:check` fails when a scenario has
   no corpus case, no self-test, and no entry in `openspec/scenario-checks.yaml`. `coverage:faults` runs the corpus
   against faulty copies of the manifest evaluator, and it fails when no case detects a fault.
6. **Archive.** `archive:self-test` builds the archive from `HEAD` and checks that it holds each path of `CONTENTS` in
   `scripts/build-archive.ts`. `shipped:check` fails when a Markdown or JSON file of the archive cites a requirement
   of a capability that the contract store implements, or links to or names the path of its spec.
7. **Binding boundary.** `binding-links:check` fails when a tracked file outside `openspec/changes/` links an
   individual issue or pull request in a binding repository (see the
   [boundary rules](AGENTS.md#the-boundary-between-the-contract-store-and-a-binding)).
8. **Templates.** `templates:check` fails when a generated file in `templates/binding/` differs from its generator.
9. **Tenets.** `tenets:check` fails when the section `## Tenets` of `README.md` and of the `context` of
   `openspec/config.yaml` differ.
10. **Formal and evaluator.** See [The verified evaluator](#the-verified-evaluator).
11. `openspec validate --all --strict`.

## Generated files

Do not edit a generated file by hand. Run its generator and commit both the input and the output.

| Change | Run |
|---|---|
| A canonical name in `manifest/<release>/overrides.json` | `npm run names:write` |
| A requirement added, renamed or removed in the main specs | `npm run requirements:write` |
| A scenario added to the main specs | `npm run coverage:write` |
| The identifier checks | `npm run templates:write` |
| `formal/dafny/` | `npm run evaluator:write` |
| Corpus inputs, cases or `document-register.yaml` | `npm run corpus:write` |
| `openspec/oscal-departures.yaml`, the title of a requirement that it names, the lists of STO-093 and STO-096, or `scripts/oscal-departures.template.md` | `npm run requirements:write`, then `npm run departures:write` |

After a change to naming or constraint inputs, regenerate in this order: `names:write`, `constraints:write`,
`corpus:cases`, `corpus:write`, `coverage:write`. A constraint item of the departure ledger is a constraint input.
After a ledger edit, run `requirements:write` before `corpus:write`, because the corpus check reads the committed
index. A ledger edit can change the departure that a `parse` case states. `corpus:cases` writes `departure` in the
generated cases. In each other `parse` case, edit `departure` in `expected-constraints` and the list
`expected-departures` by hand. The message of `corpus:check` gives the expected value.

## The verified evaluator

`formal/dafny/` holds the Dafny specification (`Spec.dfy`), the implementation and its proofs (`Impl.dfy`, `Data.dfy`),
the query parser (`Parser.dfy`) and the entry points (`Api.dfy`). The parser is outside the proved claim.
[formal/README.md](formal/README.md) states the theorem and its limits. [formal/REPORT.md](formal/REPORT.md) gives the design, the trusted base, the proof effort and the measured times. Read
it before you edit a `.dfy` file. [docs/evaluator.md](docs/evaluator.md) states the API that bindings call.

1. `npm run formal:check` scans `formal/dafny/` for `assume`, `{:axiom}`, `{:verify false}` and `{:extern`, verifies
   every Dafny file with the pinned Dafny, and runs the compiled checker on the corpus. It fails when `dafny` is
   missing. `formal/harness/run.py` stays a manual check.
2. After a change to `formal/dafny/`, run `npm run evaluator:write`. Then run the evaluator self-tests, the corpus check
   and the large-document check. `npm run evaluator:check` fails until `evaluator/` matches a fresh translation.
3. `npm run evaluator:corpus:check` runs each language copy on the corpus. `npm run evaluator:large:check` runs each
   copy on a large document against a time limit.
4. `npm run evaluator:bench` is a runtime benchmark that gates nothing. The manual workflow `evaluator-bench.yml` runs
   it. Read [formal/BENCHMARK.md](formal/BENCHMARK.md) before you compare ratios.

## Release

1. Merge the pull request that sets the new version in `VERSION`. See
   [CONTRIBUTING.md, Version](CONTRIBUTING.md#version).
2. Push the tag `v<VERSION>` on that commit of `main`, for example `v0.1.0+oscal.1.2.3`. Push the tag
   `evaluator/go/v<MAJOR.MINOR.PATCH>` on the same commit, for example `evaluator/go/v0.1.0`. The Go command needs it to
   resolve the module `evaluator/go`, and the numbers are those of `VERSION` with no build metadata. The workflow
   "Verify releases" checks the module: it fails when the Go tag is missing or names another commit, or when the module
   at that tag differs from `evaluator/go/` of the archive.
3. The archive is built once, by the push run for that commit on `main`, after the checks pass. That run is a release
   candidate when `VERSION` has no tag yet, or its tag is on that commit. The run attests the build provenance and keeps
   the archive as the `spec-artifact` for 90 days. The tag run runs no check and no build. It downloads the
   `spec-artifact` of the push run, verifies its provenance, signs a release promotion attestation under the tag, and
   attaches those same files to a draft GitHub release. It fails when the tag is not on `main`, does not match
   `VERSION`, or has no passing push run with an artifact. If the push run has not finished, re-run the failed job
   after it passes. If the artifact has expired, merge a new commit.
4. Review the draft and publish it. Record the archive `sha256` in the release notes.
5. Each binding that calls `pin-move-check.yml` gets its pin-move issue on its next scheduled run. Open the issue by
   hand for a binding that does not call it.

To check a published release, see [Verify a release](README.md#verify-a-release).

## Threat model

This repo's threat model is a [Threat Composer](https://github.com/awslabs/threat-composer) `.tc.json` file, kept in
a separate private repo, `oscal-bindings-specs-threat-models`, rather than in this repo. Access to it is optional: you
do not need it to build, test or contribute.

If you have access, clone it **beside** this repo, not inside it:

```
gh repo clone cairn-proofs/oscal-bindings-specs-threat-models ../oscal-bindings-specs-threat-models
```

Open the `.tc.json` file there with the Threat Composer VS Code extension or web app.
