/*
 * ===========================================================================================================
 * The entry point, and the theorem
 * ===========================================================================================================
 *
 * `Check` is what the JavaScript and Python harnesses call. Its `ensures` line is the main result of this
 * directory:
 *
 *     For EVERY list of allowed-values entries and EVERY JSON document, the failures that `Check` returns
 *     are exactly `Spec.Failures(entries, doc)`: the failures that Spec.dfy defines.
 *
 * `CheckCardinality`, `CheckIsUnique` and `CheckIndexes` have the same theorem for has-cardinality, is-unique,
 * and index and index-has-key entries, with `Spec.CardFailures`, `Spec.UniqFailures` and `Spec.IndexFailures`.
 * Each of the first three kinds has its own entry point and its own entry type. The `index` and `index-has-key`
 * kinds share one entry point, because an `index-has-key` entry reads the index of the `index` entries of its
 * name. The three groups of kinds do not interact (CNS-008).
 *
 * Dafny proves this before it compiles anything. `Impl.CheckAllowedValues`, `Impl.CheckHasCardinality`,
 * `Impl.CheckIsUnique` and `Impl.CheckIndexes` carry the same promises, and Impl.dfy holds the proofs.
 *
 * What the theorem does NOT cover (see REPORT.md, "Trusted base"):
 *   1. Parser.dfy, which turns manifest text into `Spec.Entry`, `Spec.CardEntry`, `Spec.KeyField`,
 *      `Spec.UniqEntry`, `Spec.IndexEntry` and `Spec.HasKeyEntry` values. It is not proved. In particular, it
 *      gives the form `match(@['name'], 'lit(.|\n|\r)*')` the meaning "the member `name` is a string that starts
 *      with `lit`", and it rejects each other use of `match()`. No result of release 1.2.3 depends on that
 *      meaning, because a false test only removes a key (REPORT.md).
 *   2. The harness code that turns parsed JSON into `Spec.Json` values.
 *   3. The Dafny compilers to JavaScript and Python, and their runtimes.
 *   4. Whether Spec.dfy says what the prose means. That is checked by review, by the corpus, and by the
 *      properties in SpecProps.dfy.
 *
 * `Main` is empty. It exists because the Dafny translators expect a program to have one.
 */
include "Impl.dfy"
include "Parser.dfy"

module Api {
  import Spec
  import Impl
  import Parser

  method Check(entries: seq<Spec.Entry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
    ensures out == Spec.Failures(entries, doc)
  {
    out := Impl.CheckAllowedValues(entries, doc);
  }

  // The same, for has-cardinality entries: the failures are exactly `Spec.CardFailures(entries, doc)`.
  method CheckCardinality(entries: seq<Spec.CardEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
    ensures out == Spec.CardFailures(entries, doc)
  {
    out := Impl.CheckHasCardinality(entries, doc);
  }

  // The same, for is-unique entries: the failures are exactly `Spec.UniqFailures(entries, doc)`.
  method CheckIsUnique(entries: seq<Spec.UniqEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
    ensures out == Spec.UniqFailures(entries, doc)
  {
    out := Impl.CheckIsUnique(entries, doc);
  }

  // The same, for `index` and `index-has-key` entries: the failures are exactly
  // `Spec.IndexFailures(indexEntries, hasKeyEntries, doc)`. The two kinds share one entry point because an
  // `index-has-key` entry reads the index that the `index` entries of its name define.
  method CheckIndexes(ixs: seq<Spec.IndexEntry>, hks: seq<Spec.HasKeyEntry>, doc: Spec.Json)
      returns (out: seq<Spec.Failure>)
    ensures out == Spec.IndexFailures(ixs, hks, doc)
  {
    out := Impl.CheckIndexes(ixs, hks, doc);
  }

  method Main() {}
}
