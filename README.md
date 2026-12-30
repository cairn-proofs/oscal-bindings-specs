# OSCAL bindings specs

<p align="center">
  <a href="https://github.com/cairn-proofs/oscal-bindings-specs/actions/workflows/build.yml"><img alt="CI" src="https://github.com/cairn-proofs/oscal-bindings-specs/actions/workflows/build.yml/badge.svg?branch=main" /></a>
  <img alt="Proofs" src="https://img.shields.io/github/check-runs/cairn-proofs/oscal-bindings-specs/main?nameFilter=dafny-proofs&label=Proofs" />
  <a href="https://github.com/cairn-proofs/oscal-bindings-specs/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/cairn-proofs/oscal-bindings-specs?label=Latest+release" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/cairn-proofs/oscal-bindings-specs" /></a>
  <a href="https://github.com/cairn-proofs/oscal-bindings-specs/actions/workflows/verify-release.yml"><img alt="Verified releases" src="https://github.com/cairn-proofs/oscal-bindings-specs/actions/workflows/verify-release.yml/badge.svg?branch=main" /></a>
</p>


The language-neutral contract for OSCAL data bindings: OpenSpec capability specs, the vendored NIST OSCAL JSON Schema
and Metaschema, the naming manifest, the conformance corpus, and a formally verified constraint evaluator. Each language
binding implements the contract and passes the corpus.

The specs are also on the web at <https://cairn-proofs.github.io/oscal-bindings-specs/>. The link
`https://cairn-proofs.github.io/oscal-bindings-specs/?id=BMB-001` opens one requirement or scenario by its identifier.

A **binding** is a library for one programming language that lets programs read, check, change and write OSCAL
documents as native objects (classes, structs or typed values) instead of raw JSON, YAML or XML. This repo defines what
every binding must do. It holds no binding itself (see [Known implementations](#known-implementations)).

## Why this exists

[OSCAL](https://pages.nist.gov/OSCAL/) is a standard format from NIST for writing down security and compliance
information in a form computers can read: what a system is, which security controls it uses, and how well it meets
them. Organizations exchange these documents with auditors, agencies, and each other.

The point of OSCAL is interoperability: content written by one tool must mean the same thing to every other tool.
OSCAL's Metaschema spec enables that, but in practice, OSCAL tools use JSON and YAML, and much of it validates
against the JSON Schema alone. That schema fixes the shape of a document but leaves hundreds of names, constraints
and errors open to interpretation. So independent libraries in different languages make different choices, breaking
interoperability between the tools that adopt them, before the first document is produced. To close that gap,
implementers need to agree on how to apply OSCAL's rules in JSON. This repo is that agreement, written so that a
machine can check it.

Without an agreement, OSCAL adopters need to overcome several problems:

1. **The same document produces different results.** One library accepts it and another rejects it, or both accept
   it and read it differently. Two organizations then disagree about whether the same compliance record is correct.
2. **The same thing gets different names.** Each library invents its own names for the parts of a document. Code and
   terminology do not align from one language to another, worsening interoperability between people and agents.
3. **Nobody can prove conformance.** Without a shared yardstick, "OSCAL compatible" is a claim that anyone
   can make and nobody can measure.

This repo fixes this by holding the rules once, in a form that does not depend on any programming language:

1. **A written contract** that says what every library must do and how it must report problems.
2. **One list of names** that gives each part of OSCAL a single name that every library uses.
3. **A shared set of test documents** with the expected result for each. A library passes when it gives these results.
4. **A copy of the official NIST schema and Metaschema**, unchanged, so everyone works from the same source.
5. **A verified constraint evaluator**, so the hardest rules need no reimplementation in each language (see
   [Formally verified constraints](#formally-verified-constraints)).

Libraries that read and write OSCAL (see [Known implementations](#known-implementations)) should follow this contract and
prove it by passing the test documents. Releases are numbered and signed, so a library can name the exact version of the
rules it follows and anyone can check it (see [Verify a release](#verify-a-release)).

## Tenets

The project has five tenets. They state the purpose of the contract and act as tie-breakers and
decision aids.

1. **Same input, same result.** Interoperability is the purpose of this initiative. The contract's
   job is to simplify complexity and clarify ambiguity, not to extend, override or restate
   standards.
2. **Govern only what we must.** The contract governs only what every binding must do the same,
   and only what a consumer can observe: what a binding offers, how it behaves, and its evidence
   of conformance. The rest is up to its maintainers. Consumers in every language get the same
   capabilities and behavior, in the idiom of their language. Dependencies run from a binding to
   the contract, never back. The contract keeps no binding state.
3. **Smallest durable change.** Prefer the smallest change that is a durable solution.
4. **Close gaps now.** When upstream has a defect or inconsistency, close the interoperability gap
   by the standard's intent, then report it upstream. Don't wait for upstream to respond or to
   update the standard.
5. **Proof.** Security compliance is about proof. Prove what we can formally, and generate from the
   proven source. Ship only what a consumer can verify cryptographically. Where we can't prove
   something yet, build it so we can prove it later.

The tenets are not ordered.

## Formally verified constraints

Some OSCAL rules fit in its schema. The rest (allowed values, cardinality, uniqueness, key indexes, `expect` tests,
patterns) live only in its source specification (Metaschema), but every binding has to enforce them. A bug silently accepts a
bad compliance document or rejects a good one, and traditional tests can only show that the inputs you tried come
out right. That is too low a bar for security compliance.

This repo ships an evaluator for those rules that is not only tested, but **mathematically proved correct**. It is written
in [Dafny](https://dafny.org), and the verifier proves that the fast implementation returns exactly the failures that a
short, readable specification defines, for every possible document. Every binding gets the same checked behavior, and
none of them has to reimplement and re-test it.

1. **314 of 320** constraints in OSCAL 1.2.3 are covered (98%), across all 7 constraint kinds. The other 6 are
   `matches` constraints with a date, date-time or IP address pattern, which a binding checks with its own code.
2. **3 languages**: the proved checker is translated to JavaScript, Python and Go. A binding copies one directory.
3. **Zero** `assume`, `axiom` or `extern` escape hatches in about 6,700 lines of Dafny. CI fails if one appears.
4. **Benchmarked**: CI runs each language on a large document against a time limit.
5. **Cross-checked**: every translated copy also passes the whole conformance corpus.

[formal/README.md](formal/README.md) states the theorem, what is and is not covered, and what the proof assumes.

## What is in this repo

| Path | What it holds |
|---|---|
| `openspec/` | The capability specs, the changes, the identifier ledger and the requirement index |
| `schemas/<release>/`, `metaschema/<release>/` | The NIST JSON Schema and Metaschema of one OSCAL release, byte-for-byte |
| `manifest/<release>/` | The naming manifest and the constraint manifest ([how it is produced](docs/constraint-manifest.md)) |
| `corpus/<release>/` | The conformance corpus: documents, cases and expected results |
| `evaluator/` | The verified constraint evaluator in JavaScript, Python and Go (generated) |
| `formal/` | The Dafny specification, the implementation and the proofs that `evaluator/` comes from |
| `templates/binding/` | The files that a binding starts from: ledger, traceability record, checker, hook |
| `docs/` | Rule documents that the specs cite, and the [README sticker for bindings](docs/sticker.md) |
| `site/` | The website sources of the [published specs](https://cairn-proofs.github.io/oscal-bindings-specs/). It is not part of the release archive |
| `scripts/` | The contract store tooling. It is not part of the release archive |

[DEVELOPING.md](DEVELOPING.md#repository-layout) describes each directory in full.

## Known implementations

1. `oscal-bindings-python`, in Python: [repository](https://github.com/cairn-proofs/oscal-bindings-python),
   [issue tracker](https://github.com/cairn-proofs/oscal-bindings-python/issues).
2. `oscal-bindings-typescript`, in TypeScript: [repository](https://github.com/cairn-proofs/oscal-bindings-typescript),
   [issue tracker](https://github.com/cairn-proofs/oscal-bindings-typescript/issues).
3. `oscal-bindings-go`, in Go: [repository](https://github.com/cairn-proofs/oscal-bindings-go),
   [issue tracker](https://github.com/cairn-proofs/oscal-bindings-go/issues).
4. `oscal-bindings-rust`, in Rust: [repository](https://github.com/cairn-proofs/oscal-bindings-rust),
   [issue tracker](https://github.com/cairn-proofs/oscal-bindings-rust/issues).

Each binding keeps its own expected conformance failures, in its own repository. This contract store holds no data about
the state of a binding (see [schema-versioning](openspec/specs/schema-versioning/spec.md)).
`npm run binding-links:check` reads this list.

## Verify a release

Pin the archive by the `sha256` in `SHA256SUMS`, not by the tag. Before you pin or update a pin, check the archive you
downloaded. In the commands below, `<version>` is the release version, for example `0.8.0+oscal.1.2.3`.

1. The archive matches `SHA256SUMS`:

   ```
   shasum -a 256 -c SHA256SUMS
   ```

2. This repo's CI released the archive under the tag, and the archive is the one that CI built and attested from the
   tagged commit on `main` (a signed attestation, logged in the public Sigstore transparency log). The release job
   signs only after it verifies the build provenance of the archive for that commit:

   ```
   gh attestation verify oscal-bindings-specs-<version>.tar.gz --repo cairn-proofs/oscal-bindings-specs \
     --cert-identity "https://github.com/cairn-proofs/oscal-bindings-specs/.github/workflows/build.yml@refs/tags/v<version>" \
     --predicate-type "https://github.com/cairn-proofs/oscal-bindings-specs/attestation/release-promotion/v1"
   ```

   The predicate names the tag, the commit, the archive with its sha256, and the CI run that built it. This applies to
   releases after `v0.11.0+oscal.1.2.3`. Earlier releases carry SLSA build provenance signed at the tag instead, so
   leave out `--predicate-type`.

3. The archive is the asset published in the release (GitHub release attestation):

   ```
   gh release verify-asset v<version> oscal-bindings-specs-<version>.tar.gz --repo cairn-proofs/oscal-bindings-specs
   ```

4. The archive holds exactly the tagged files. In a clone of this repo with its tags, run
   `scripts/verify-release.sh v<version>`. It rebuilds the archive with `git archive` from the tag, compares it with
   the published archive, and runs checks 1 to 3, skipping a check the release cannot pass (see below). It runs no
   code from the tag. It needs `gh` signed in.

Older releases cannot pass every check. Releases up to and including `v0.7.0+oscal.1.2.3` were built before CI
attested provenance, so check 2 fails for them. `v0.1.0+oscal.1.2.3` and `v0.2.0+oscal.1.2.3` are not immutable
releases, so check 3 fails for them. Checks 1 and 4 pass for every release.

These checks show that the archive matches the tagged commit. They do not show that the tagged commit is free of
unwanted changes.

## Use the contract store

A binding pins the release archive by its `sha256`, and runs the install script of that archive. Builds and
conformance runs read only the pinned archive.

To plan against the contract store, a binding uses OpenSpec:

1. Run the install script with `--openspec`. It registers the archive as an
   [OpenSpec store](https://github.com/Fission-AI/OpenSpec/blob/main/docs/stores-beta/user-guide.md), and prints the
   store id. For `0.13.0+oscal.1.2.3`, the id is `oscal-bindings-specs-0-13-0-oscal-1-2-3`.
2. In the binding repo, add the store id to `openspec/config.yaml`:

   ```yaml
   references:
     - id: oscal-bindings-specs-0-13-0-oscal-1-2-3
   ```

A reference is planning context only. It cannot name a version, so its `id` names the store of one release. The
store holds the same `openspec/specs/` as the archive. To plan against another release, such as the next release
before a pin move, register the archive of that release under its own id. `templates/binding/README.md` gives the
commands.

A git clone of this repo serves only the planning of unreleased work on `main`: clone it, run
`openspec store register <clone>`, and reference `oscal-bindings-specs`.

The archive holds `templates/binding/`: an empty identifier ledger, an empty traceability record of format 2, the
binding checker, a pre-commit hook, and an agent guide (`AGENTS.md`) that states how a binding relates to the
contract store. The install script writes the guide as a marked block, and keeps the notes of the binding outside
it. The pin of a binding is in `pin` of its record. The hook reads it there, verifies the pinned archive by its
`sha256`, and runs the binding checker on the staged files before each commit. When the staged files hold
`openspec/spec-ids.yaml`, it also runs `openspec validate --all --strict`. So a binding finds a bad identifier,
citation, status or record entry before it commits it. To move the pin, a binding edits `pin` and runs the install
script of the new archive. `templates/binding/README.md` gives the install steps.

To get a GitHub issue when a newer release is published, a binding calls the reusable workflow
[`pin-move-check.yml`](.github/workflows/pin-move-check.yml) on a schedule. The workflow reads `pin.sha256` of the
record through the API and compares it with the `SHA256SUMS` of the latest release, so a pin move does not change the
call. A binding whose record has no pin (format 1) passes the version in `pinned-version` instead. The workflow opens
one issue, "Move the spec pin to v<version>", in the binding's tracker. It runs with the binding's own
`GITHUB_TOKEN` and needs no secret. The header of the workflow file shows the caller.

## Contribute and develop

1. [CONTRIBUTING.md](CONTRIBUTING.md): change a requirement, choose the `VERSION` increment, and add or promote a
   binding operation.
2. [DEVELOPING.md](DEVELOPING.md): set up the toolchain, run the checks, regenerate files, work on the Dafny proofs,
   cut a release, and find the threat model.
3. [AGENTS.md](AGENTS.md): a short guide for coding agents.
