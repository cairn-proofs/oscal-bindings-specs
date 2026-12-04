# Proposal

## Why

A binding must implement each kind of constraint by hand. Only tests show that the implementation
meets the Dafny specification. #142 makes that specification normative and keeps a verified checker
as store tooling. #152 asks the contract store to ship a verified evaluator that bindings run.

The checker of the pilot cannot be that evaluator. A spike translated it to Go and ran it. It agreed
with the corpus on 272 of 272 runs, but its run time grows about as the square of the document size.
The SP 800-53 rev5 catalog (10.4 MB) did not finish in 9 minutes. The checker is superlinear in each
language, and it uses `set` and `map` keyed by location. The Go runtime of Dafny stores both as
lists. The small corpus documents do not show this.

## What Changes

1. The checker is rewritten with linear-time data structures: nodes numbered in document order, and
   arrays in place of `set` and `map` keyed by location. Dafny proves that the new checker gives the
   failures that the Dafny specification defines.
2. The spec artifact holds the evaluator, translated by the contract store into JavaScript (for the
   TypeScript binding), Python and Go. Each language has one directory in `evaluator/`. A binding
   copies the directory unchanged.
3. The contract store generates the evaluator with one pinned Dafny and Z3. `npm run check` fails
   when a shipped file differs from a fresh translation. The contract store fixes the Go translation
   faults once (import paths, the runtime import, `goimports`, `go vet`).
4. `npm run check` runs each shipped evaluator on the corpus, and on a generated document of at
   least 10 MB with a time limit.
5. A binding that runs the evaluator names the language and the directory of its copy in its
   traceability record. The binding checker fails when a file of the copy differs from the archive.
6. The evaluator checks a document against the `allowed-values` kind. Each of #144 to #147 adds its
   kind to the evaluator. Until then, a binding checks the other kinds, and an element of any kind,
   with its own code.
7. AGENTS.md and the documents that say "holds no runtime code" state that the contract store ships
   one implementation: the verified constraint evaluator. The contract store ships no implementation
   of the other operations.

This change builds on the pilot that PR #178 put in `formal/`. Its generation and checks need the
Dafny and Z3 pins of #143. It does not need #142. If #142 lands first, task 5.1 extends the wording
that #142 leaves in AGENTS.md.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: the archive holds the evaluator, the contract store generates it and checks it,
   and the binding checker checks the copy of a binding.
2. `binding-surface`: a binding that runs the evaluator keeps its files unchanged and records them.

## Impact

1. `scripts/build-archive.ts` (`CONTENTS`) gains `evaluator`. `scripts/` gains the generation and
   the check of the evaluator. `formal/` gains the linear-time checker.
2. `openspec/traceability.schema.json` gains the optional member `evaluator`.
   `npm run templates:write` rebuilds the binding checker.
3. `mise.toml` and `mise.lock` pin the Go toolchain that the checks of the evaluator need. #143 pins
   Dafny and Z3.
4. `AGENTS.md`, `README.md` and `templates/binding/AGENTS.md` change. `docs/` gains one document
   about the evaluator.
5. The release is a minor version increment of `VERSION`. After the release, each binding gets a
   pin-move issue. A binding that adopts the evaluator opens its own issue. See `tasks.md`,
   `## Workflow follow-up`.
6. #151 (a binding publishes only what it built, tested and signed) does not change. A binding that
   vendors the evaluator still builds its own package around the unchanged files.
