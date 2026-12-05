# Review notes

## Scope and method

This review compared the generated summaries with the root documents, `package.json`,
`openspec/spec-ids.yaml`, `openspec/traceability.schema.json`, `scripts/build-archive.ts`,
`mise.toml`, CI workflows and the evaluator and formal sources. It used the supplied codebase
overview for the wider file inventory. It did not run `npm run check`, because this task changed
documentation only.

## Consistency findings

1. **The README check list is selective.** `README.md`, Develop, says that `npm run check` runs the
   listed checks. The `check` script in `package.json` also runs checks that the list does not name.
   These include the constraint exclusions, the constraint manifest, the profile-resolver self-test
   and the template checks. The README correctly says that `check-parallel.ts` reads the `check`
   script. Use `package.json` as the complete list.
2. **The formal report mixes current and historical sections by design.** `formal/REPORT.md` has
   update notes, and its early sections keep the measurements of the pilot. Its bottom line still
   names JavaScript and Python only, while the current evaluator also ships Go. Section 10 and
   `docs/evaluator.md` give the current behavior. A reader must not treat an early section as a
   current capability list.
3. **Release digest commands name one release.** `schemas:verify` and `metaschema:verify` in
   `package.json` name `1.2.3`. The repository currently has only that release. A second release
   needs a change to these commands.
4. **Two ledger prefixes have no spec directory.** `MDL` and `NAM` remain in
   `openspec/spec-ids.yaml` because prefix entries are permanent. The ledger does not state this in
   a comment. The prefix table in `codebase_info.md` records the distinction.
5. **Root line widths differ from OpenSpec artifact line widths.** Root documents use about 120
   columns. `openspec/config.yaml` requires 100 columns for OpenSpec artifacts. The rule does not
   apply to root documents, so there is no conflict.
6. **The mandated `AGENTS.md` comment uses fixed text.** The STE linter flags the passive
   construction in the `Custom Instructions` marker comment. The consolidation rule requires that
   comment to stay exact. The file keeps it unchanged.

## Completeness gaps

1. `docs/` has no index. `data_models.md` now lists the shared documents and their subjects.
2. `scripts/` has no README. Each script header is its reference, and `components.md` gives the
   subsystem map.
3. `formal/` has no dedicated benchmark suite. `evaluator:large:check` is a pass/fail limit check,
   not a benchmark suite. Issue #187 tracks a runtime-only benchmark suite that starts with
   evaluator runtimes.
4. `tmp/` and `dist/` hold scratch or generated output. Their content does not belong in the
   knowledge base.
5. `.agents/summary/artifacts/` is available for supporting analysis artifacts. This generation
   produced no binary or generated diagram files because the documents use Mermaid source.

## Language support

The analysis read Markdown, JSON, YAML, XML, TypeScript, shell, Dafny, JavaScript, Python and Go
sources directly or through the supplied codebase overview. The analysis supports every language.
The generated evaluator directories were not read line by line. Their source of truth is
`formal/dafny/`, and `evaluator:check` compares each directory with a fresh translation.

## Corrections made in this generation

1. Added `evaluator/` to the archive contents and documented its JavaScript, Python and Go APIs.
2. Replaced the old “optional pilot outside CI” description with the current `formal:check`,
   evaluator checks and three-job CI model.
3. Added the `PRR` capability, `profile-resolver.ts` and `docs/resolved-catalog-uuid.md`.
4. Updated the traceability record with its optional `evaluator` member.
5. Updated the toolchain description to use `mise.toml` for Dafny, Go, `goimports`, Python and Z3.
6. Added the new evaluator corpus, large-document and self-test commands to the component and
   workflow maps.

## Recommendations

1. Make the README check list explicitly selective, or replace it with a pointer to the `check`
   script. The latter avoids another copy of the command list.
2. Parameterize `schemas:verify` and `metaschema:verify` before adding another OSCAL release.
3. Add a short comment to `openspec/spec-ids.yaml` that marks `MDL` and `NAM` as prefixes without a
   current spec.
4. Keep the historical notes in `formal/REPORT.md`, but make the current evaluator capability
   visible in the bottom line. The report already points readers to section 10.
5. Implement the runtime benchmark suite in issue #187. Keep it outside the required checks until
   its measurements are stable.
6. Re-run this summary after a new capability, OSCAL release, record format, evaluator kind or CI
   job.
