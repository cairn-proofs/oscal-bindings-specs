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
 * `CheckCardinality` and `CheckIsUnique` have the same theorem for has-cardinality and is-unique entries, with
 * `Spec.CardFailures` and `Spec.UniqFailures`. Each kind has its own entry point and its own entry type. The
 * kinds do not interact (CNS-008).
 *
 * Dafny proves this before it compiles anything. `Impl.CheckAllowedValues`, `Impl.CheckHasCardinality` and
 * `Impl.CheckIsUnique` carry the same promises, and Impl.dfy holds the proofs.
 *
 * What the theorem does NOT cover (see REPORT.md, "Trusted base"):
 *   1. Parser.dfy, which turns manifest text into `Spec.Entry`, `Spec.CardEntry`, `Spec.KeyField` and
 *      `Spec.UniqEntry` values. It is not proved.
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

  method Main() {}
}
