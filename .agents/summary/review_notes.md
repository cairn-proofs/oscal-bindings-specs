# Review notes

## Scope and method

This review compared the summaries with the root documents (`AGENTS.md`, `README.md`,
`CONTRIBUTING.md`, `DEVELOPING.md`), `package.json`, `mise.toml`, `openspec/spec-ids.yaml`,
`scripts/build-archive.ts`, `scripts/check-parallel.ts`, the CI workflows, `docs/evaluator.md`,
`formal/README.md`, `formal/REPORT.md`, `formal/BENCHMARK.md` and the headers of the evaluator and
benchmark scripts. It used the supplied codebase overview for the wider file inventory. It did not
run `npm run check`, because this task changed documentation only.

## Consistency findings

1. **`formal/BENCHMARK.md` names three entry points.** Its first paragraph lists `Api.Check`,
   `Api.CheckCardinality` and `Api.CheckIsUnique`. The header of `scripts/bench-evaluator.ts`,
   `docs/evaluator.md` and `formal/README.md` give five: they add `Api.CheckIndexes` and
   `Api.CheckExpect`.
2. **The bottom line of `formal/REPORT.md` is out of date.** Its title names six kinds. The bottom
   line still says the evaluator compiles to JavaScript and Python and agrees on 261 runs.
   The shipped evaluator also has a Go copy. Sections 10 and later and `docs/evaluator.md` give the
   current behavior. Do not read an early section as a capability list.
3. **Quick-tier time differs between documents.** `formal/BENCHMARK.md` gives about 70 seconds. A
   comment in `evaluator-bench.yml` gives about 1 minute. Both are estimates for a fast machine.
4. **Release digest commands name one release.** `schemas:verify` and `metaschema:verify` in
   `package.json` name `1.2.3`. `DEVELOPING.md` states this. A second release needs a change.
5. **Two ledger prefixes have no spec directory.** `MDL` and `NAM` remain in
   `openspec/spec-ids.yaml` because prefix entries are permanent. The ledger does not say so in a
   comment. `codebase_info.md` records the distinction.
6. **Root line widths differ from OpenSpec artifact line widths.** Root documents use about 120
   columns. `openspec/config.yaml` requires 100 columns for OpenSpec artifacts. The rule does not
   apply to root documents, so there is no conflict.
7. **The mandated `AGENTS.md` comment uses fixed text.** The STE linter flags the passive
   construction in the `Custom Instructions` marker comment. The consolidation rule requires that
   comment to stay exact, so the file keeps it unchanged.

## Completeness gaps

1. `docs/` has no index. `data_models.md` lists the shared documents and their subjects.
2. `scripts/` has no README. Each script header is its reference, and `components.md` gives the
   subsystem map.
3. `bench-evaluator.ts` has no unit-level summary. Its header and `formal/BENCHMARK.md` are the
   references. `workflows.md` gives the commands.
4. The repository has agent-tooling directories that this knowledge base does not describe in
   detail: `.kiro/` (agents, skills, settings and the threat-model workflow), `.claude/` and
   `.agents/skills/`. `DEVELOPING.md` has a Threat model section.
5. `tmp/`, `dist/` and `semantic-review/` hold scratch or generated output. Their content does not
   belong in the knowledge base.
6. `.agents/summary/artifacts/` is available for supporting analysis artifacts. This generation
   produced none, because the documents use Mermaid source.

## Language support

The analysis read Markdown, JSON, YAML, XML, TypeScript, shell, Dafny, JavaScript, Python and Go
sources directly or through the supplied codebase overview. The analysis supports every language.
The generated evaluator directories were not read line by line. Their source of truth is
`formal/dafny/`, and `evaluator:check` compares each directory with a fresh translation.

## Corrections made in this generation

1. Changed the evaluator description from two kinds to six kinds and five entry points
   (`allowed-values`, `has-cardinality`, `is-unique`, `index`, `index-has-key`, `expect`).
2. Added the entry builders, key-field and index values, and the new manifest members
   (`key-fields`, `index-name`, `partial`, `test`).
3. Added the evaluator benchmark: `bench-evaluator.ts`, `scripts/evaluator-bench/`,
   `formal/BENCHMARK.md`, `evaluator-bench.yml` and a workflow section.
4. Added `DEVELOPING.md` and `formal/README.md` to the primary sources, because the README split
   moved the develop and release steps there.
5. Added the benchmark tools to the dependencies.

## Recommendations

1. Update the first paragraph of `formal/BENCHMARK.md` to name all five entry points.
2. Add the six-kind and Go status to the bottom line of `formal/REPORT.md`, or mark the section as
   a pilot record.
3. Parameterize `schemas:verify` and `metaschema:verify` before adding another OSCAL release.
4. Add a short comment to `openspec/spec-ids.yaml` that marks `MDL` and `NAM` as prefixes without a
   current spec.
5. Re-run this summary after a new capability, OSCAL release, record format, evaluator kind or CI
   job.
