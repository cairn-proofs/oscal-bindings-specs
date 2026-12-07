# Review notes

## Scope and method

This review compared the summaries with the root documents (`AGENTS.md`, `README.md`,
`CONTRIBUTING.md`, `DEVELOPING.md`), `package.json`, `mise.toml`, `openspec/spec-ids.yaml`,
`scripts/build-archive.ts`, `scripts/check-parallel.ts`, the CI workflows, `docs/evaluator.md`,
`formal/README.md`, `formal/REPORT.md`, `formal/BENCHMARK.md`, `scripts/formal-check.ts` and the
headers of the evaluator and benchmark scripts. It used the supplied codebase overview for the wider
file inventory. It did not run `npm run check`, because this task changed documentation only.

The previous generation predated the change that added the `matches` kind to the verified checker
(#193). This generation corrects the summaries for that change.

## Consistency findings

1. **The bottom line of `formal/REPORT.md` is out of date.** Its title names seven kinds and
   sections 13 and 14 cover `expect` and `matches`. The bottom line still says the evaluator
   compiles to JavaScript and Python and agrees on 261 runs. The shipped evaluator also has a Go
   copy and a sixth entry point. Do not read an early section as a capability list.
2. **Quick-tier time differs between documents.** `formal/BENCHMARK.md` gives about 67 seconds for
   one quick-tier run. A comment in `evaluator-bench.yml` gives about 1 minute. Both are estimates
   for a fast machine. `formal/BENCHMARK.md` states that only section 7.3 holds values of the
   six-call benchmark.
3. **Release digest commands name one release.** `schemas:verify` and `metaschema:verify` in
   `package.json` name `1.2.3`. `DEVELOPING.md` states this. A second release needs a change.
4. **Two ledger prefixes have no spec directory.** `MDL` and `NAM` remain in
   `openspec/spec-ids.yaml` because prefix entries are permanent. The ledger does not say so in a
   comment. `codebase_info.md` records the distinction.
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

## Completeness gaps

1. `docs/` has no index. `data_models.md` lists the shared documents and their subjects.
2. `scripts/` has no README. Each script header is its reference, and `components.md` gives the
   subsystem map.
3. `bench-evaluator.ts` has no unit-level summary. Its header and `formal/BENCHMARK.md` are the
   references. `workflows.md` gives the commands.
4. The knowledge base does not describe the pattern parser of `formal/dafny/Parser.dfy`.
   `docs/evaluator.md` (the sections "Supported patterns" and "The `matches` entries that the
   evaluator does not check") and `formal/REPORT.md` section 14 are the references.
5. The repository has agent-tooling directories that this knowledge base does not describe in
   detail: `.kiro/` (agents, skills, settings and the threat-model workflow), `.claude/` and
   `.agents/skills/`. `DEVELOPING.md` has a Threat model section.
6. `tmp/`, `dist/` and `semantic-review/` hold scratch or generated output. Their content does not
   belong in the knowledge base.
7. `.agents/summary/artifacts/` is available for supporting analysis artifacts. This generation
   produced none, because the documents use Mermaid source.

## Language support

The analysis read Markdown, JSON, YAML, XML, TypeScript, shell, Dafny, JavaScript, Python and Go
sources directly or through the supplied codebase overview. The analysis supports every language.
The generated evaluator directories were not read line by line. Their source of truth is
`formal/dafny/`, and `evaluator:check` compares each directory with a fresh translation.

## Corrections made in this generation

1. Changed the evaluator description from six kinds and five entry points to seven kinds and six
   entry points. Added `matches`, `Api.CheckMatches`, `Parser.BuildMatchesEntry`,
   `Spec.MatchesEntry` and `Spec.MatchesFailures`.
2. Replaced the statement that the `matches` kind stays with the bindings. The evaluator checks the
   entries with a supported pattern. The bindings check the other entries and element mode.
3. Added `UNSUPPORTED_MATCHES`, STO-077 and `formal/harness/pattern-cases.json`.
4. Added the `pattern` member of the constraint manifest to `data_models.md`.
5. Added the agent-tooling directories to `codebase_info.md`.
6. Removed a finding that no longer applies: `formal/BENCHMARK.md` now names all six entry points.

## Recommendations

1. Add the seven-kind and Go status to the bottom line of `formal/REPORT.md`, or mark the section as
   a pilot record.
2. Parameterize `schemas:verify` and `metaschema:verify` before adding another OSCAL release.
3. Add a short comment to `openspec/spec-ids.yaml` that marks `MDL` and `NAM` as prefixes without a
   current spec.
4. Re-run this summary after a new capability, OSCAL release, record format, evaluator kind or CI
   job.
