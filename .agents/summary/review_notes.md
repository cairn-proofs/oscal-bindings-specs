# Review notes

## Consistency

1. **README check list is incomplete.** `README.md`, section Develop, says `npm run check` "runs these checks" and lists
   16 items. The `check` script in `package.json` runs more steps. The list does not name these: `exclusions:self-test`
   and `exclusions:check`, `reference:self-test`, `constraints:self-test`, `content:self-test`,
   `datatype-rules:self-test`, `corpus:cases:self-test`, and `templates:self-test` and `templates:check`.
   `constraints:check` and `check:parallel:self-test` appear only in prose.
2. **README Layout omits `templates/`.** The Layout list names `openspec/`, `schemas/`, `metaschema/`, `manifest/`,
   `corpus/`, `docs/` and `scripts/`. `templates/binding/` is in the archive and is described only under "Use the
   contract store". The list also does not name `openspec/coverage.json` or `openspec/scenario-checks.yaml`.
3. **Hard-coded release in digest checks.** `schemas:verify` and `metaschema:verify` in `package.json` name
   `1.2.3` directly. The other checks loop over each release. A second OSCAL release would not have its sums checked.
4. **Ledger prefixes without a spec.** `openspec/spec-ids.yaml` keeps `MDL` (`model-derivation`) and `NAM`
   (`naming-manifest`). Neither capability has a directory in `openspec/specs/`, and no requirement uses either prefix.
   This is correct (prefix entries are permanent), but nothing in the ledger says that the capability has no spec. A
   reader can take them for live capabilities, as the earlier version of this summary did.
5. **Partial rename to "contract store".** Commit `9137907` renamed the term in prose. Some script comments and data
   still say "store" alone, for example "Store tooling only" in `metapath.ts` and `metaschema.ts`, and "no store
   script" in `openspec/scenario-checks.yaml`. The meaning is clear, so this is cosmetic.
6. **Line width.** `openspec/config.yaml` asks for 100 columns in OpenSpec artifacts. The root documents wrap at 120.
   The rule applies to artifacts only, so this is not a conflict.

## Completeness

1. `docs/` has no index of which requirements cite each document.
2. `scripts/` has no README. The header comment of each script is the reference. `components.md` gives the map.
3. `formal/` is described in `formal/REPORT.md`, with a pointer in `README.md` Layout and `AGENTS.md`. It is outside `tsconfig.json`, `npm run check`, CI and the archive, so no check catches drift between
   the pilot and a change to `constraints-manifest.ts` or to the corpus failure format. `REPORT.md` carries an update
   note for the corpus change of #140, and its sections below that note keep the older counts.
4. `tmp/` holds scratch files and logs. It is ignored.

## Language support

Every content type (TypeScript, POSIX sh, Bash, Markdown, JSON, YAML, XML, GitHub Actions) was read directly. The Dafny files in `formal/dafny/` were not read line by line. They are described from `formal/REPORT.md` and file headers. No gap
comes from language support. The analysis read script headers, `package.json`, CI files and data samples. It did not
run `npm run check`, so check behavior is stated from those sources, not from a run.

## Recommendations

1. Fix Consistency items 1 to 3 in one small docs-and-tooling PR. Item 1 could be removed for good by having the
   README point at the `check` script, since `check-parallel.ts` already treats that script as the one list.
2. Add a comment to `openspec/spec-ids.yaml` that marks `MDL` and `NAM` as prefixes with no spec.
3. Keep `AGENTS.md` a pointer document. Do not copy README lists into it.
4. `formal/` has a README pointer and no CI job. Decided: no CI job for now.
5. Re-run this summary after a change adds a capability, an OSCAL release, a script, or a new record format.
