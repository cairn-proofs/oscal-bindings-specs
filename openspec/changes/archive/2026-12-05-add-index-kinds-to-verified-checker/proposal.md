# Proposal

## Why

The verified checker in `formal/` covers the `allowed-values`, `has-cardinality` and `is-unique`
kinds. A binding must implement `index` and `index-has-key` by hand, and only tests show that the
implementation meets [CNS-014] and [CNS-015]. #146 and #147 add these two kinds. The manifest of
release 1.2.3 holds 20 `index` entries, all reportable, and 22 `index-has-key` entries, of which 21
are reportable. An `index-has-key` entry reads the index that the `index` entries of its name
define. This change therefore adds the two kinds together.

## What Changes

1. `formal/dafny/Spec.dfy` defines the index of a name and the failures of an `index` entry, as
   [CNS-014] and [CNS-017] state. The index holds the keys of the target nodes of each `index`
   entry with that name, over the whole document. The order of the nodes with the same key is the
   order of locations of [CNS-026]. An index is partial when an `index` entry of its name states it.
2. `Spec.dfy` defines the failures of an `index-has-key` entry, as [CNS-015] and [CNS-017] state.
   Each key of a target node that is not in the index of its name gives one failure. An entry whose
   index is partial gives no failure.
3. The query language of `Spec.dfy` gets two filter tests that the `index-has-key` entries use:
   1. `match(@['name'], '<literal>(.|\n|\r)*')`. The test is true when the member is a string that
      starts with the literal. The parser accepts only this form of `match()`. Four entries use it,
      each with the literal `#`.
   2. `@['name'][*]`. The test is true when the member has one item or more. One entry uses it.
4. `formal/dafny/Impl.dfy` computes the failures of the two kinds, and Dafny proves that the result
   equals the specification. `formal/dafny/SpecProps.dfy` proves the scenarios of [CNS-014] and
   [CNS-015] that no corpus case can test.
5. `formal/dafny/Parser.dfy` and `formal/dafny/Api.dfy` give the checker one entry point for the
   two kinds. The entry points of the other three kinds, and their theorems, do not change.
6. The harnesses `formal/harness/run.js` and `run.py` compare the failures of the two kinds with
   the corpus. `npm run formal:check` fails when they differ.
7. The shipped evaluator in `evaluator/` gets the new entry point, because the contract store
   generates it from the same Dafny source. The corpus check of the evaluator, the large-document
   check and `docs/evaluator.md` cover the two kinds in all three languages.
8. [STO-070] and [STO-074] get two scenarios each. One scenario is for a mistake in the order of
   locations of an index. The other is for an `index-has-key` failure that the checker does not
   give.
9. `README.md`, `AGENTS.md`, `templates/binding/README.md` and `formal/REPORT.md` name the five
   kinds.

This change does not change the prose requirements of the `constraint-validation` capability. It
does not add the operation of [CNS-028], which reads the documents that a document links to. It
does not add element mode, because [CNS-018] excludes the two kinds from it.

The Dafny definition makes two choices that the prose does not make. No entry of release 1.2.3
reaches them:

1. A target node of two `index` entries with the same name is in the index once. Its keys come
   from the key fields of the first of these entries in the manifest, and its failure has the `id`
   of that entry. In release 1.2.3, each name has one `index` entry.
2. A member of an index with several keys, of which several are keys of earlier members, gives one
   failure. The TypeScript manifest evaluator gives one failure for each such key. In release
   1.2.3, each key field of an `index` entry selects one value or none.

The definition also follows two rules that the prose states. The first differs from the
TypeScript manifest evaluator, and valid documents reach the second:

1. The index of a name is partial when an `index` entry of that name states it ([CNS-014]). An
   entry whose index is partial gives no failure ([CNS-015]). The manifest also gives each
   `index-has-key` entry its own partial flag. The definition ignores that flag. The TypeScript
   manifest evaluator reads it. In release 1.2.3 the two flags agree.
2. A key that one target node of an `index-has-key` entry gives twice, and that is not in the
   index, gives one failure ([CNS-015], [CNS-017]). Valid documents of release 1.2.3 reach this
   rule, because a list of `party-uuids` can hold one value twice.

`formal/REPORT.md` records the two choices and the two rules. It also records that the parser,
which is not proved, gives the meaning of the two new filter tests. No result of release 1.2.3
depends on that meaning. When a test is false, the key field of its entry gives no key.

#142 asks to make the Dafny specification normative. It is open, and this change does not need it.
The changes of #144 and #145 made the same decision.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: the checks of the checker and of the shipped evaluator get scenarios for the
   two kinds ([STO-070], [STO-074]).

## Impact

1. `formal/dafny/` (all files except `Data.dfy`), `formal/harness/`, `formal/REPORT.md`.
2. `evaluator/javascript/`, `evaluator/python/` and `evaluator/go/`, regenerated by
   `npm run evaluator:write`.
3. `scripts/evaluator-corpus/` (three test programs), `scripts/check-evaluator-corpus.ts`,
   `scripts/evaluator-large-document.ts`, `scripts/check-evaluator-large.ts`,
   `scripts/formal-check.ts` and `scripts/templates.ts`. `npm run templates:write` rebuilds
   `templates/binding/README.md`.
4. `docs/evaluator.md`, `README.md`, `AGENTS.md`.
5. The evaluator API gets one entry point and builders for the two entry types. The filter
   evaluator of the checker gets two tests. `VERSION` stays at `0.11.0+oscal.1.2.3`, because no
   release has that version yet.

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-018]: ../../specs/constraint-validation/spec.md#requirement-cns-018-an-element-meets-the-manifest-when-no-entry-that-it-can-decide-fails
[CNS-026]: ../../specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[STO-070]: ../../specs/contract-store/spec.md#requirement-sto-070-the-contract-store-checks-the-dafny-files-and-the-checker-on-the-corpus
[STO-074]: ../../specs/contract-store/spec.md#requirement-sto-074-each-shipped-evaluator-gives-the-expected-failures-of-the-corpus
