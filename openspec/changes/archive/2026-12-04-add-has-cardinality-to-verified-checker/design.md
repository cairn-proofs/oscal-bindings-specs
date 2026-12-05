# Design

## Context

1. `formal/dafny/` holds the specification (`Spec.dfy`), the proofs about it (`SpecProps.dfy`), the
   checker (`Impl.dfy`, `Data.dfy`), the manifest parser (`Parser.dfy`) and the entry point
   (`Api.dfy`). The theorem is `Api.Check(entries, doc) == Spec.Failures(entries, doc)` for
   `allowed-values` entries. `npm run evaluator:write` translates `Api.dfy` into `evaluator/`.
2. `Spec.Entry` has the fields `id`, `docContext`, `target`, `values` and `allowOther`. The
   specification computes the context nodes (`ContextNodes`) and the target nodes of a context node
   (`TargetsOf`) from `docContext` and `target` only. `Impl.dfy` has a matching program for each
   (`ContextNodesI`, `TargetsOfI`), and Dafny proves that each equals its definition.
3. A `has-cardinality` entry of the manifest has the same `context` and `target` queries. It has
   `min-occurs` and `max-occurs` in place of `values` and `allow-other`. An entry can omit either
   bound ([CNS-011]). The 7 entries of release 1.2.3 omit `max-occurs` in 4 cases and have
   `min-occurs` 1 in 6 cases.
4. The corpus holds a failing case for each of the 7 entries. See proposal.md for the motivation and
   for the earlier decision that each kind issue adds its kind to the evaluator.

## Goals / Non-Goals

**Goals:**

1. A Dafny definition of the failures of `has-cardinality` entries. A checker that Dafny proves
   equal to it. The same checks against the corpus that `allowed-values` has.
2. No change to the theorem, the proofs or the call signatures of `allowed-values`.

**Non-Goals:**

1. A single entry point for all kinds. Decision 1 explains why this change does not add one.
2. Sharing the walk of the document between two entry points. Decision 5 explains this.
3. Element mode, and the kinds of #145 to #147.

## Decisions

### 1. The kind has its own entry type and its own entry point

`Spec` gets the type `CardEntry(id, docContext, target, min, max)`, with `min` and `max` of type
`Option<nat>`. `Spec.CardFailures(entries, doc)` defines the failures. `Api.CheckCardinality`
returns them, and its `ensures` line says it equals `Spec.CardFailures`. `Parser.BuildCardEntry`
builds an entry from the fields of a manifest entry. A binding calls `Api.Check` for the
`allowed-values` entries and `Api.CheckCardinality` for the `has-cardinality` entries.

Alternative 1: make `Entry` a datatype with one constructor for each kind, and let `Api.Check` take
all entries. This shape can be better if the number of kinds grows. It changes every `Entry` field
access in `Impl.dfy` and its proofs, which is a larger change than this kind needs. The manifest
has 7 kinds, so one entry point for each kind stays manageable. The two kinds do not interact: the
applicable set of [CNS-008] holds `allowed-values` entries only. A per-kind entry point therefore
gives the same results.

Alternative 2: add the bounds to `Entry`, and ignore `values` for a `has-cardinality` entry. It
keeps one entry point, and it makes an entry that has no meaning possible (`allowOther` on a
cardinality entry).

### 2. The specification reuses the definitions of the context nodes and the target nodes

`Spec` gets the function `AsEntry(e: CardEntry): Entry`, which keeps `id`, `docContext` and `target`
and gives `values` the empty list and `allowOther` true. The specification states, for a context
node `c` of `e`:

1. `Count(e, c)` is `|TargetsOf(AsEntry(e), c)|`. The list has each node once ([CNS-006],
   [CNS-024]).
2. The failure of `c` is `Failure(e.id, c.path)` when `Count(e, c)` is below `e.min` or above
   `e.max`. A bound that is `None` does not apply. Otherwise there is no failure.
3. `CardFailures` joins the failures of `ContextNodes(AsEntry(e), doc)` in order, for each entry in
   order. The context nodes come from `Dedup`, so their locations differ.

`SpecProps.dfy` gets a lemma that an entry of `CardFailures` gives at most one failure for one
location. Its proof is that the context nodes have different locations, and each gives at most one
failure. This is the [CNS-017] rule for the new kind.

`AsEntry` is a compiled `function`, not a ghost one. The implementation passes its result to
`ContextNodesI` and `TargetsOfI`, and Dafny compiles both methods. The header of `Spec.dfy` says
that the file computes nothing at run time, and task 1.2 changes that sentence.

The implementation calls `ContextNodesI` and `TargetsOfI` on `AsEntry(e)`, and counts the result.
The proof of `Check` then needs no new fact about queries. `BuildQIndexI` takes the mapped entries,
so the walk of the document is the one that `allowed-values` uses.

Alternative: repeat the definitions of the context nodes and the target nodes for `CardEntry`. It
gives two statements of one rule ([CNS-007]) that can drift, and it needs new proofs.

### 3. The harnesses select entries by kind, and directed cases fill the corpus gaps

`run.js` and `run.py` build both lists of entries, call both entry points, and compare the failures
of both kinds with `expected-constraints`. The set of identifiers is that of the `allowed-values`
and `has-cardinality` entries of the manifest. `formal/harness/extra-cases.json` gets directed
documents for the rule that the corpus does not isolate:

1. A context node with a count at a bound gives no failure, for the minimum and the maximum.
2. A count above the maximum, with the minimum met.
3. A count of 0 with a minimum of 1 for a context node with other members.
4. Two target queries of one entry that select different nodes, and a count of their union.

### 4. The shipped evaluator covers the new kind in the three languages

1. `npm run evaluator:write` generates the new entry point. It needs no change to
   `scripts/evaluator.ts`. The `Spec` and `Api` modules are already exported.
2. The three test programs in `scripts/evaluator-corpus/` build the `has-cardinality` entries from
   the manifest and call `CheckCardinality`. They print the failures of both kinds in one list.
   `scripts/check-evaluator-corpus.ts` selects the expected failures of both kinds.
3. `docs/evaluator.md` documents `CheckCardinality` and `BuildCardEntry`, and its three examples run
   both kinds. A bound is `Option<nat>`. The host builds the `nat` in the way of its language, and
   the document shows it: in JavaScript `_dafny.ZERO.plus(n)`, in Python an `int`, and in Go
   `_dafny.IntOfInt64(n)`. A bound that the manifest omits is `Option.None`.
4. The test programs time both calls together, so that the limit of [STO-075] covers both entry
   points. The comments of the three programs and of `scripts/check-evaluator-large.ts` say this.
5. [SRF-020] names the kinds by reference to `docs/evaluator.md`. A later kind then changes that
   document and no requirement.

### 5. The large-document check plants a has-cardinality failure

The document of [STO-075] is a catalog. `scripts/evaluator-large-document.ts` adds `locations` to
the metadata of the catalog, in proportion to the size. Most locations have a title. Planted
locations have none of `title`, `address`, `email-addresses` and `telephone-numbers`, so that the
entry `oscal-metadata-location-title-address-email-address-telephone-cardinality` fails for each.
The time limit then covers the new entry point on a document with many context nodes. Each entry
point walks the document once. A binding that calls both walks it twice, which is still linear. A
shared walk is not needed to meet the limit of 60 seconds. If the measured time shows otherwise,
report it and do not raise the limit.

## Risks / Trade-offs

1. [The proof of `CheckCardinality` does not close, or the proofs of `allowed-values` become
   unstable] → The new methods are separate from `CheckAllowedValues`. `Data.dfy` and the existing
   proofs do not change. Run `formal/build.sh` with the pinned Z3 and check the times of the
   existing methods. See `formal/REPORT.md`, section 9.4. If a proof needs `{:opaque}` or
   `{:isolate_assertions}`, use them as that section describes. Do not weaken the theorem.
2. [The `AsEntry` conversion hides a difference between the two kinds] → The two kinds share the
   query rules only. `AsEntry` drops every field that is not a query. The directed cases of
   decision 3 and the 9 corpus cases check the count.
3. [Writing the specification shows that [CNS-011] reads two ways] → Stop and report. The prose is
   a change to `constraint-validation` and the user decides. The pilot did this for `allowed-values`
   and found 12 prose decisions (`formal/REPORT.md`, section 8).
4. [A trade-off of decision 1: one call for each kind] → Each later kind adds one function. If the
   number of kinds makes this heavy, a single entry point is a separate change.
5. [The new locations in the large document change the existing checks] → The self-test of
   `scripts/evaluator-large-document.ts` compares the planted failures with the TypeScript
   manifest evaluator. A mistake in the planted list fails there.

[CNS-006]: ../../specs/constraint-validation/spec.md#requirement-cns-006-a-binding-evaluates-the-queries-of-the-manifest-as-rfc-9535-defines
[CNS-007]: ../../specs/constraint-validation/spec.md#requirement-cns-007-a-binding-runs-each-query-of-an-entry-on-its-own-input
[CNS-008]: ../../specs/constraint-validation/spec.md#requirement-cns-008-an-allowed-values-entry-checks-the-value-against-its-applicable-set
[CNS-011]: ../../specs/constraint-validation/spec.md#requirement-cns-011-a-has-cardinality-entry-counts-the-target-nodes-of-each-context-node
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-024]: ../../specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node
[STO-075]: ../../specs/contract-store/spec.md#requirement-sto-075-each-shipped-evaluator-checks-a-large-document-within-a-time-limit
[SRF-020]: ../../specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
