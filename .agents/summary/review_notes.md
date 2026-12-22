# Review notes

## Scope and method

This review compared the summaries with the root documents (`AGENTS.md`, `README.md`,
`CONTRIBUTING.md`, `DEVELOPING.md`), `package.json`, `mise.toml`, `openspec/spec-ids.yaml`,
`openspec/config.yaml`, `scripts/build-archive.ts`, `scripts/check-parallel.ts`, the headers of the
scripts that changed since the previous generation, the CI workflows (including `pages.yml`), the
`spec-site` spec, the files of `site/`, `docs/evaluator.md`, the
traceability and departure schemas and the binding templates. It used the supplied codebase overview
for the wider file inventory. It did not run `npm run check`, because this task changed
documentation only.

The previous generation predated the Pages site (#299, #300). This generation adds it: the
`spec-site` capability (prefix `SITE`), `site/`, `scripts/site.ts`, `scripts/autolinks.ts`, the
`pages.yml` workflow and the pin of the spek fork. The spec changes of #292 and #293 (departures of
the PRS requirements, one statement of each error-model and document-parsing rule) change
requirement text only. The summaries name no such requirement, so they need no other edit.

Earlier generations covered these changes, and the summaries still describe them:

1. The departure ledger, the requirement classification and the generated departure report.
2. The `command-line-validator` capability (prefix `CLI`) and the conditional requirements.
3. The Go module of the evaluator, its release tag and its check (STO-072, STO-114), the bound on
   translation edits (STO-113), and the Go branch of the binding checker (STO-115, STO-116, SRF-023,
   SRF-024).
4. The pin by release asset URL, the conformance report and the status `not-offered`.
5. The license header tooling, the tenet check and the CI flow (one build on `main`, a promotion on
   the tag, a `changes` job, a `go-module` job).

## Consistency findings

1. **The bottom line of `formal/REPORT.md` is out of date.** Its checks block still reports
   JavaScript and Python on 261 runs. An update note at the top covers the `matches` kind, and
   sections 13 and 14 cover `expect` and `matches`. The shipped evaluator also has a Go directory.
   Do not read an early section as a capability list.
2. **Quick-tier time differs between documents.** `formal/BENCHMARK.md` gives about 67 seconds for
   one quick-tier run. A comment in `evaluator-bench.yml` gives about 1 minute. Both are estimates
   for a fast machine.
3. **Release digest commands name one release.** `schemas:verify` and `metaschema:verify` in
   `package.json` name `1.2.3`. `DEVELOPING.md` states this. A second release needs a change.
4. **Two ledger prefixes have no spec directory.** `MDL` and `NAM` remain in
   `openspec/spec-ids.yaml` because prefix entries are permanent. The ledger has no comment that
   says so. `codebase_info.md` records the distinction.
5. **Root line widths differ from OpenSpec artifact line widths.** Root documents use about 120
   columns. `openspec/config.yaml` requires 100 columns for OpenSpec artifacts. The rule does not
   apply to root documents, so there is no conflict.
6. **The mandated `AGENTS.md` comment uses fixed text.** The STE linter flags the passive
   construction in the `Custom Instructions` marker comment. The consolidation rule requires that
   comment to stay exact, so the file keeps it unchanged.
7. **The list of rejected `matches` entries has three copies.** `docs/evaluator.md`,
   `UNSUPPORTED_MATCHES` in `scripts/formal-check.ts` and the entries that each shipped evaluator
   rejects must agree (STO-077). The checks enforce it. The summaries name the rule and do not copy
   the identifiers.
8. **The list of `code` edits has three copies.** `EDITS` in `scripts/evaluator.ts`, the section
   "What the proof does not cover" of `docs/evaluator.md` and the log of the applied edits must
   agree (STO-113). The generation and the checks enforce it.
9. **The previous summaries gave `internal/evaluator` as the Go path of a binding.** A Go binding
   now requires a module and keeps no copy, and a record with a Go `path` fails the JSON Schema
   (SRF-023). This generation removes the old text.

10. **The site is narrower than issue #148 planned.** The issue proposed a spek app for each
    release beside the one for `main`. The first change shipped `main` only (design decision 3 on
    the issue, SITE-004.02), and the summaries say so. No change or open issue tracks the release
    pages. A reader of the issue can expect `/v<version>/` pages that do not exist.
11. **The spek pin has two copies.** `pages.yml` names the fork commit in `uses:` and in
    `spek-version`. Nothing in `npm run check` compares them. The pull request run of the workflow
    builds with the pin, so a mismatch shows there.
12. **The Pages deployment redeploys on fewer paths than the content it shows.** The `paths` filter
    covers the specs, the docs, the site tooling, `VERSION` and the package files. A change to
    `corpus/` or `manifest/` does not redeploy, although the links of `main` name those files. The
    links point at the branch, so the target is current anyway.

## Completeness gaps

1. `docs/` has no index. `data_models.md` lists the shared documents and their subjects.
2. `scripts/` has no README. Each script header is its reference, and `components.md` gives the
   subsystem map.
3. `bench-evaluator.ts` has no unit-level summary. Its header and `formal/BENCHMARK.md` are the
   references. `workflows.md` gives the commands.
4. The knowledge base does not describe the pattern parser of `formal/dafny/Parser.dfy`.
   `docs/evaluator.md` (the sections "Supported patterns" and "The `matches` entries that the
   evaluator does not check") and `formal/REPORT.md` section 14 are the references.
5. The knowledge base lists the departure entries by rule only. `docs/oscal-departures.md` is the
   current list, and the ledger is the source.
6. The repository has agent-tooling directories that this knowledge base does not describe in
   detail: `.kiro/` (agents, skills, settings and the threat-model workflow), `.claude/`, `.mcp.json`
   and `.agents/skills/`. `.kiro/` and `.claude/` threat-model files are untracked at this analysis.
   `DEVELOPING.md` has a Threat model section, and the model itself lives in a separate private
   repository.
7. `tmp/`, `dist/` and `semantic-review/` hold scratch or generated output. Their content does not
   belong in the knowledge base.
8. `go-module:check` has not run against a real release, because no published release holds
   `evaluator/go/go.mod` yet. The summaries describe its design from the script header and the
   specs. The first release after the change that added the module confirms it.
9. `DEVELOPING.md` describes `site/` and `pages.yml` in one list item. It has no section on the Pages
   setup: the Pages source set to GitHub Actions, the environment `github-pages` that lets only
   `main` deploy, the autolink permission and the spek pin. `architecture.md` states the workflow
   from `pages.yml` and its comments.
10. `.agents/summary/artifacts/` is available for supporting analysis artifacts. This generation
   produced none, because the documents use Mermaid source.

## Language support

The analysis read Markdown, JSON, YAML, XML, TypeScript, shell, Dafny, JavaScript, Python and Go
sources directly or through the supplied codebase overview. The analysis supports every language.
The generated evaluator directories were not read line by line. Their source of truth is
`formal/dafny/`, and `evaluator:check` compares each directory with a fresh translation. The
overview listed 100 of 113 files, so the files at the end of `scripts/`, `site/` and `evaluator/`
were read from the file system listing and their headers instead. The spek app is built by the
fork, outside this repository, and the analysis did not read its source. It checked the live site
over HTTP only and ran no browser.

## Corrections made in this generation

1. Added the Go module, its tags, its record form and its check to `architecture.md`,
   `interfaces.md`, `data_models.md`, `workflows.md`, `dependencies.md` and `AGENTS.md`.
2. Replaced the CI and release description with the current flow: build once on `main`, promote on
   the tag, the `changes` job, the `go-module` job and the Go tag step.
3. Added the departure ledger, the classification, the conditional requirements and the generated
   report, with the workflow to record a departure.
4. Added the `CLI` prefix, the `NOTICE` file, the license header and tenet checks, `fast-check`
   and the OpenSpec preset.
5. Replaced the record description: pin by release asset URL, the `report` member, the status
   `not-offered`, and the Go `version` member.
6. Added the edit identifiers and the edit bound to the evaluator workflow and data model.
7. Added the published site: the `SITE` prefix, the site URL and files, the Pages workflow and its
   pin, the autolink script, the change workflow and the new dependencies. Added `site/` to the
   directory map and `_site/` to the ignored paths.

## Recommendations

1. Add the seven-kind and Go status to the bottom line of `formal/REPORT.md`, or mark the section as
   a pilot record.
2. Parameterize `schemas:verify` and `metaschema:verify` before adding another OSCAL release.
3. Add a short comment to `openspec/spec-ids.yaml` that marks `MDL` and `NAM` as prefixes without a
   current spec.
4. After the first release that holds `evaluator/go/go.mod`, confirm the `go-module` job and update
   item 8 of the completeness gaps.
5. Open an issue for the per-release spek pages, or state on issue #148 that they are out of scope.
6. Add a Pages section to `DEVELOPING.md` (completeness gap 9).
7. Re-run this summary after a new capability, OSCAL release, record format, evaluator kind or CI
   job.
