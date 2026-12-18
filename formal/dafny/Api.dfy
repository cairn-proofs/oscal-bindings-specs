// Copyright 2026 Always August, LLC
// SPDX-License-Identifier: Apache-2.0
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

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
 * `CheckCardinality`, `CheckIsUnique`, `CheckIndexes`, `CheckExpect` and `CheckMatches` have the same theorem
 * for has-cardinality, is-unique, index and index-has-key, expect, and matches entries, with
 * `Spec.CardFailures`, `Spec.UniqFailures`, `Spec.IndexFailures`, `Spec.ExpectFailures` and
 * `Spec.MatchesFailures`. Each kind except `index` and
 * `index-has-key` has its own entry point and its own entry type. Those two kinds share one entry point,
 * because an `index-has-key` entry reads the index of the `index` entries of its name. The six groups of kinds
 * do not interact (CNS-008).
 *
 * Dafny proves this before it compiles anything. `Impl.CheckAllowedValues`, `Impl.CheckHasCardinality`,
 * `Impl.CheckIsUnique`, `Impl.CheckIndexes`, `Impl.CheckExpectI` and `Impl.CheckMatchesI` carry the same
 * promises, and Impl.dfy holds the proofs.
 *
 * What the theorem does NOT cover (see REPORT.md, "Trusted base"):
 *   1. Parser.dfy, which turns manifest text into `Spec.Entry`, `Spec.CardEntry`, `Spec.KeyField`,
 *      `Spec.UniqEntry`, `Spec.IndexEntry`, `Spec.HasKeyEntry`, `Spec.ExpectEntry` and `Spec.MatchesEntry`
 *      values. It is not proved.
 *      In particular, it gives the form `match(@['name'], 'lit(.|\n|\r)*')` the meaning "the member `name` is a
 *      string that starts with `lit`", and it rejects each other use of `match()`. It gives the form
 *      `@['name'][?filter]` the meaning "the member `name` has a child that passes the filter". The harnesses
 *      check the parsed filter of the expect test that uses this form (REPORT.md).
 *      It gives the pattern text of a `matches` entry a `Spec.Pattern`: a class sequence, or one of two fixed
 *      patterns for two exact texts. It rejects each other pattern. The theorem of `CheckMatches` starts from
 *      the `Spec.Pattern`, not from the text. The harnesses check the parsed form of each supported pattern.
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

  // The same, for expect entries: the failures are exactly `Spec.ExpectFailures(entries, doc)`.
  method CheckExpect(entries: seq<Spec.ExpectEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
    ensures out == Spec.ExpectFailures(entries, doc)
  {
    out := Impl.CheckExpectI(entries, doc);
  }

  // The same, for matches entries: the failures are exactly `Spec.MatchesFailures(entries, doc)`. The pattern of
  // an entry is a `Spec.Pattern`. `Parser.BuildMatchesEntry` gives an error for a pattern text that has none.
  method CheckMatches(entries: seq<Spec.MatchesEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
    ensures out == Spec.MatchesFailures(entries, doc)
  {
    out := Impl.CheckMatchesI(entries, doc);
  }

  method Main() {}
}
