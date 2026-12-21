# Review notes

## Scope and method

This review compared the summaries with the root documents (`AGENTS.md`, `README.md`,
`CONTRIBUTING.md`, `DEVELOPING.md`), `package.json`, `mise.toml`, `openspec/spec-ids.yaml`,
`openspec/config.yaml`, `scripts/build-archive.ts`, `scripts/check-parallel.ts`, the headers of the
scripts that changed since the previous generation, the CI workflows, `docs/evaluator.md`, the
traceability and departure schemas and the binding templates. It used the supplied codebase overview
for the wider file inventory. It did not run `npm run check`, because this task changed
documentation only.

The previous generation predated these changes. This generation corrects the summaries for them:

1. The departure ledger, the requirement classification and the generated departure report.
2. The `command-line-validator` capability (prefix `CLI`) and the conditional requirements.
3. The Go module of the evaluator, its release tag and its check (STO-072, STO-114), the bound on
   translation edits (STO-113), and the Go branch of the binding checker (STO-115, STO-116, SRF-023,
   SRF-024). The benchmark builds a scratch Go module when `--against` names a ref from before
   `evaluator/go/` had a `go.mod`.
4. The pin by release asset URL, the conformance report and the status `not-offered`.
5. The license header tooling, the tenet check and the new CI flow (one build on `main`, a promotion
   on the tag, a `changes` job, a `go-module` job).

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
9. `.agents/summary/artifacts/` is available for supporting analysis artifacts. This generation
   produced none, because the documents use Mermaid source.

## Language support

The analysis read Markdown, JSON, YAML, XML, TypeScript, shell, Dafny, JavaScript, Python and Go
sources directly or through the supplied codebase overview. The analysis supports every language.
The generated evaluator directories were not read line by line. Their source of truth is
`formal/dafny/`, and `evaluator:check` compares each directory with a fresh translation. The
overview listed 100 of 105 files, so a few files at the end of `scripts/` and `evaluator/` were
read from the file system listing instead.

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

## Recommendations

1. Add the seven-kind and Go status to the bottom line of `formal/REPORT.md`, or mark the section as
   a pilot record.
2. Parameterize `schemas:verify` and `metaschema:verify` before adding another OSCAL release.
3. Add a short comment to `openspec/spec-ids.yaml` that marks `MDL` and `NAM` as prefixes without a
   current spec.
4. After the first release that holds `evaluator/go/go.mod`, confirm the `go-module` job and update
   item 8 of the completeness gaps.
5. Re-run this summary after a new capability, OSCAL release, record format, evaluator kind or CI
   job.
