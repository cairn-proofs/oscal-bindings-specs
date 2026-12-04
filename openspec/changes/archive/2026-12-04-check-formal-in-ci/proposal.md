# Proposal

## Why

`formal/` holds a Dafny specification of the `allowed-values` constraint kind and a checker that
Dafny proves correct. No check in `npm run check` or in CI reads it (#143). A change can break a
proof, or make the checker disagree with the corpus, and every check still passes. The Dafny and Z3
versions that produced the pilot were the versions installed at the time, not chosen versions.
The pilot is in `main` (#178), so the checks can use it now.

## What Changes

1. A new script, `npm run formal:check`, that does three things:
   1. It verifies every Dafny file of `formal/dafny/`, including the files that `Api.dfy` includes.
   2. It fails when a Dafny file holds `assume`, `{:axiom}`, `{:verify false}` or an `{:extern`
      attribute.
   3. It runs the compiled checker on the corpus cases that `formal/harness/run.js` selects, and
      fails when the `allowed-values` failures differ from the expected failures of the case.
2. `npm run check` runs `formal:check`, and so does CI through `npm run check:parallel`.
3. The Dafny toolchain is a pinned tool of the store. `mise.toml` and `mise.lock` pin Dafny.
   The Z3 version is the one that the Dafny release provides. The pins are the newest
   stable versions that pass `formal:check`.
4. A machine that is not CI and has no Dafny skips the verification and the checker run, and
   prints why. CI fails when Dafny is missing. The scan for `assume` and the other constructs
   needs no toolchain, so it runs everywhere.
5. The Dafny build passes `--unicode-char=true` and no longer depends on the default of Dafny
   (#142).
6. `README.md` and `AGENTS.md` no longer say that no check or CI job runs `formal/`, and
   `formal/REPORT.md` points to `mise.toml` for the toolchain.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: two new requirements. The first states what the formal checks cover and
   when they fail. The second states what they do when the toolchain is missing.

## Impact

1. New file `scripts/formal-check.ts`. Changed files: `package.json`, `mise.toml`, `mise.lock`,
   `formal/build.sh`, `README.md`, `AGENTS.md`, `formal/REPORT.md` and `scripts/check-parallel.ts`
   (a comment).
   `.github/workflows/build.yml` changes only if the job needs a step.
2. CI installs a larger toolchain. The `build` job time limit stays at 15 minutes unless the
   measured time needs more.
3. `VERSION` does not change. `formal/` is not in the release archive, and the change adds no
   file to it.
4. The change does not make the Dafny specification normative and does not add other constraint
   kinds. Those are #142 and #144 to #147.
