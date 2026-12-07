# Design

## Context

1. `formal/dafny/Spec.dfy` defines the failures of six kinds. Each kind has its own entry type and
   entry point. `Targets` gives the target nodes of one entry with each location once. [CNS-017]
   needs this property.
2. A Dafny string is a list of Unicode scalar values. The generation uses `--unicode-char=true`.
3. `Parser.dfy` already reads one pattern shape for the `match()` filter function.
   `PatternLiteral` accepts `lit(.|\n|\r)*` and rejects each other pattern. The meaning that the
   parser gives a text is not proved. `formal/REPORT.md` records it in the trusted base.
4. The target queries of the 24 `matches` entries use only filter forms that the parser accepts.
   Eight of them use the `match()` form of item 3, with and without `!`.
5. The manifest of release 1.2.3 has 24 `matches` entries with 15 different patterns:

   | Pattern | Entries | Reportable | In this change |
   |---|---|---|---|
   | `[0-9a-fA-F]{56}`, `{64}`, `{96}`, `{128}` (hash) | 4 | 4 | yes, class sequence |
   | `[A-Z]{2}` (country) | 1 | 1 | yes, class sequence |
   | `[+-]?[0-9]+` (priority) | 1 | 1 | yes, class sequence |
   | UUID pattern (`inherited-uuid`) | 2 | 2 | yes, class sequence |
   | `[a-zA-Z][a-zA-Z0-9+\-.]+:.*[^ \t\n\r]` (URI) | 5 | 5 | yes, class sequence |
   | `[^ \t\n\r](.*[^ \t\n\r])?` (URI reference) | 4 | 0 | yes, fixed pattern |
   | `(([0-9a-zA-Z._~/?!$&'()*+;=:@-]\|,)\|%[0-9A-F][0-9A-F])+` (fragment) | 1 | 1 | yes, fixed pattern |
   | Date, date-time, date-time with timezone | 4 | 4 | no |
   | IPv4 | 1 | 1 | no |
   | IPv6 | 1 | 1 | no |

6. Each of the 14 supported reportable entries occurs in `expected-constraints` of a corpus `parse`
   case. The four URI-reference entries are in `cannot-fail` of
   `manifest/1.2.3/constraint-exclusions.json`, and no corpus case expects them.
7. The harnesses build `kindIds` from the entries that they build. They compare only the expected
   failures with an identifier in `kindIds`. The six entries that are not supported have five
   identifiers, because `oscal-component-release-date-value-datatype` occurs on two definitions.
   Corpus cases expect failures of these five identifiers.
8. The large document has one back-matter resource for each group. A resource has a `uuid` and a
   `title`. Each reference link has an `href` that starts with `#`.
9. See proposal.md for the motivation and the scope. #193 holds the request.

## Goals / Non-Goals

**Goals:**

1. A Dafny definition of the failures of a `matches` entry, and a checker that Dafny proves equal
   to it.
2. A definition of the supported patterns that depends on the pattern only, not on the identifier
   of an entry.
3. A rejection of each pattern outside the supported set, with a check that the rejected set does
   not change silently.
4. The same corpus, directed-case, evaluator and large-document checks that the other six kinds
   have.
5. No change to the theorems or the call signatures of the other six kinds.

**Non-Goals:**

1. A regular-expression engine. Groups and alternation in the class-sequence form.
2. The date, date-time, IPv4 and IPv6 patterns.
3. Element mode.
4. A proof of the pattern parser. The parser remains in the trusted base.
5. A change to the `match()` filter form or to `PatternLiteral`.

## Decisions

### 1. A pattern is a class sequence or one of two fixed patterns

`Spec` gets these types:

```dafny
datatype Range = Range(lo: char, hi: char)
datatype CharClass = CharClass(negated: bool, ranges: seq<Range>)
datatype Item = Item(cls: CharClass, min: nat, max: Option<nat>)
datatype Pattern = PItems(items: seq<Item>) | PTrimmedLine | PFragment
```

A character is in a class when one range holds it and `negated` is false, or when no range holds
it and `negated` is true. A string matches `PItems(items)` when it divides into one part for each
item, in order. The part of an item holds only characters of its class. Its length is at least
`min` and at most `max`. An absent `max` gives no upper limit.

```dafny
ghost predicate ItemsMatch(items: seq<Item>, s: string) {
  if items == [] then s == []
  else exists k :: items[0].min <= k <= |s| && (items[0].max.None? || k <= items[0].max.v)
                   && (forall i :: 0 <= i < k ==> InClass(items[0].cls, s[i]))
                   && ItemsMatch(items[1..], s[k..])
}
```

This definition is the full-string rule of [CNS-010]. It permits each division, so it does not
depend on a greedy or a lazy reading of a count.

The two fixed patterns have these definitions:

1. `PTrimmedLine` uses `ItemsMatch`. `W` is the class `[^ \t\n\r]`, and `D` is the class of `.`.
   A string matches when it matches the one item `W`, or the three items `W`, `D*` and `W`. These
   are the two alternatives of the optional group of the pattern text.
2. `PFragment` matches a string that divides into one token or more. A token is one character of
   the class `[0-9a-zA-Z._~/?!$&'()*+;=:@,-]`, or `%` and two characters of `[0-9A-F]`.

Alternative: a recursive expression type with groups and alternation, and a matcher for it. That is
a regular-expression engine. It is outside the scope of this change.

Alternative: one named form for each of the ten patterns. The eight class-sequence patterns would
then need eight meanings that no rule connects to the pattern text. The class-sequence form gives
them one rule.

Alternative: give the class-sequence form an optional last group and a repeated alternation, so
that it also reads the two fixed patterns. Each addition serves one pattern, and the second one
needs nested groups. A fixed pattern is smaller, and item 3 of the Context is the precedent for it.

### 2. The parser reads the class-sequence subset of I-Regexp and two exact texts

`Parser.ParsePattern(text)` returns `Ok(pattern)` or `Err(message)`:

1. A text equal to `[^ \t\n\r](.*[^ \t\n\r])?` gives `PTrimmedLine`.
2. A text equal to the pattern of `oscal-metadata-link-resource-fragment-datatype` gives
   `PFragment`. Each of the two texts is a constant in `Parser.dfy`.
3. Each other text must be a sequence of items. An item is one character test and an optional
   count.
4. A character test is one of these:
   1. A normal character, as `NormalChar` defines it. It gives a class with that character only.
   2. A single-character escape of RFC 9485: `\` and one of `( ) * + - . ? [ \ ] ^ n r t { | }`.
   3. `.`, which gives the negated class of line feed and carriage return.
   4. A class expression `[...]` or `[^...]`. A member is a character, a single-character escape or
      a range of two of them. A `-` directly after the start or directly before `]` is a
      character.
5. A count is one of `?`, `*`, `+`, `{n}`, `{n,}` and `{n,m}`. An item with no count has `min` 1 and
   `max` 1. A count `{n,m}` with `m` below `n` is an error.
6. Each other text gives `Err`. This includes a text with `(`, `|` or a category escape such as
   `\p{L}`. The message names the pattern.

`Parser.BuildMatchesEntry(id, docContext, target, pattern)` parses the two query lists with
`ParseAll` and the pattern with `ParsePattern`.

The parser tries the two exact texts first, because the class-sequence rules reject them.

### 3. A matches entry tests each target node independently

`Spec` gets this entry type:

```dafny
datatype MatchesEntry = MatchesEntry(id: Option<string>, docContext: seq<Query>,
                                      target: seq<Query>, pattern: Pattern)
```

`MatchesAsEntry` is a compiled function. It gives the `docContext` and `target` queries to the
existing query machinery, as `ExpectAsEntry` does.

A target node passes when its value is `JStr(s)` and `s` matches the pattern. Each other target
node gives one failure at its location. This includes a number, a boolean, `null`, an array and an
object. `MatchesEntryFailures` tests `Targets(MatchesAsEntry(e), doc)`, so each target location
occurs once. `MatchesFailures` joins the failures in entry order, and then in target order.

### 4. The checker tries the counts of each item with positions

`Impl` gets these compiled definitions:

1. `InClassI`, which tests one character against a class.
2. `ItemsMatchI(items, s, pos)`, which Dafny proves equal to `ItemsMatch(items, s[pos..])`. It
   finds the longest run of class characters from `pos`, limited by `max`. It then tries each count
   from `min` to that run, and it calls itself for the other items at the new position. It stops at
   the first count that succeeds.
3. `FragmentI`, one loop over the string. `PTrimmedLine` needs no code of its own. The checker
   calls `ItemsMatchI` for each of its two item sequences.
4. `MatchesEntryFailuresI` and `CheckMatchesI`, which follow `ExpectEntryFailuresI` and
   `CheckExpectI`.

`ItemsMatchI` uses a position and makes no copy of a part of the string. The recursion depth is
the number of items, not the length of the string. This matters for Python.

The cost of `ItemsMatchI` depends on the pattern. For each pattern of the Context, at most one
count of an item lets the next item start, or the next item is the last one and has a fixed
count. Thus the cost is linear in the length of the value for these patterns. The large-document
check measures the time.

`Api.CheckMatches(entries, doc)` returns `Spec.MatchesFailures(entries, doc)`, and its `ensures`
line states that equality. The other entry points do not change. `Data.dfy` does not change.

Alternative: keep a set of the positions that each item can reach. That bounds the cost for each
possible class sequence, but the proof is larger. The patterns of the release do not need it.

### 5. SpecProps proves the failure invariant and the meaning of the common shapes

`SpecProps.dfy` gets these lemmas:

1. `MatchesAtMostOneFailurePerLocation`: one `matches` entry gives at most one failure for one
   target location.
2. `MatchesNonString`: a target node that holds no string gives one failure.
3. `SingleItemExact`: a string matches one item with `min` and `max` equal to `n` exactly when its
   length is `n` and each character is in the class. This connects the hash and country patterns to
   their plain meaning.
4. `ItemsMatchAppend`: a string matches `a + b` exactly when it divides into a part that matches
   `a` and a part that matches `b`. This shows that the definition does not depend on the grouping
   of the items.
5. `FragmentNeverEmpty` and `FragmentAppend`: the empty string does not match `PFragment`, and two
   strings that match it give a string that matches it.

### 6. One list of rejected entries, parsed patterns and pattern cases

`scripts/formal-check.ts` exports the constant `UNSUPPORTED_MATCHES`. It holds the five identifiers
of item 7 of the Context. No other file holds this list as code. The checks use it as follows:

1. `run.js` and `run.py` call `BuildMatchesEntry` for each of the 24 entries. They hold no list.
   They report the identifiers that the builder rejects as `matchesRejected`.
2. `scripts/formal-check.ts` fails when `matchesRejected` is not exactly `UNSUPPORTED_MATCHES`. The
   message names each entry that differs.
3. `scripts/formal-check.ts` reads the section of `docs/evaluator.md` that names the entries that
   the evaluator does not support. It fails when the identifiers in that section are not exactly
   `UNSUPPORTED_MATCHES`. This check needs no Dafny.

The harnesses add the 18 built entries to `kindIds` and call `CheckMatches` in `checkAll`. They
report `matchesEntries`, `matchesExercised` and `matchesReportable`. The checks must exercise all
14 supported reportable entries.

The parsed-filter check of the harnesses covers the six other kinds, and it accepts a `match()`
test only with no `!` above it. The check gets the `matches` kind. Eight `matches` target queries
use `match()`: the four URI-reference queries without `!`, and four of the URI queries below `!`.
The check requires `StartsWith("#")` on `href` in each of the eight, with the expected polarity of
each one. The `startsWith` count becomes 13. The stub parser of `scripts/formal-check.ts` gives
the four URI queries the negated form.

The harnesses compare the parsed form of each of the ten supported patterns with an expected value.
The expected value holds each item with its class ranges, its `negated` flag, `min` and `max`, or
the name of the fixed pattern.

The target queries of the manifest limit the values that an entry can test. Each URI-reference
target selects only an `href` that starts with `#`. Thus the harnesses also test each pattern
without a manifest entry. `formal/harness/pattern-cases.json` holds, for each of the ten patterns,
the pattern text and a list of JSON values with the expected result of each one. The harness
builds one entry for each pattern, with a target query that selects each value of an array. It
runs `CheckMatches` on the array and compares the failures with the expected results.

The expected results come from [CNS-010] and a cross-check with the TypeScript manifest evaluator
on the same entry. That evaluator uses a host I-Regexp engine. The file holds at least these
values:

| Pattern | Values that match | Values that do not match |
|---|---|---|
| Hash, each of the four lengths | the exact count of digits | one digit less, one digit more, one `g`, the number 5 |
| Country | `US` | `us`, `USA`, `U`, the empty string |
| Priority | `5`, `+5`, `-12` | `-`, `5.0`, ` 5`, `5 `, the empty string, the number 5 |
| UUID | lower case, upper case | version digit `3`, variant digit `c`, one digit less, one digit more |
| URI | `ab:c`, `a1:b:c`, `ab:x y`, `a+-.:c` | `a:c`, `ab:`, `ab:c `, `1b:c`, `ab:x`, LF, `y`, and the same with CR |
| URI reference | `#`, `a`, `a b`, `a`, tab, `b` | the empty string, ` a`, `a `, a tab only, `a`, LF, `b`, and the same with CR |
| Fragment | each character of the class in one string, `a%2F`, `%00` | the empty string, `a b`, `a%2f`, `a%2`, `%`, `#`, `"`, `<`, `[`, `\`, `é` |

The values with one character more or one character less find a matcher that tests a part of the
value only. A line feed or a carriage return inside a value finds a wrong class for `.`. The
fragment string with each character of the class finds a class with a missing character.

The existing directed cases of `extra-cases.json` can gain `matches` failures when `CheckMatches`
joins `checkAll`. Keep their documents, and add the failures that the TypeScript manifest evaluator
gives for the 18 supported entries.

The `STUB` of `scripts/formal-check.ts` gets the functions `BuildMatchesEntry` and `CheckMatches`,
the expected pattern forms, `STUB_MATCHES_DROP`, `STUB_MATCHES_REJECT_HASH` and
`STUB_MATCHES_ACCEPT_ALL`. The stub call counter moves to `CheckMatches`, because the harness calls
it last. The self-tests are:

1. A stub that drops a `matches` failure. The self-test checks the case name.
2. A stub builder that rejects the hash pattern. The self-test checks the entry name.
3. A stub builder that rejects no pattern. The self-test checks the name of an entry of
   `UNSUPPORTED_MATCHES`.
4. A copy of `docs/evaluator.md` without one of the five identifiers. The self-test checks the
   identifier.
5. A stub parser that gives a negated `match()` target of a `matches` entry no `!`. The self-test
   checks the entry name.

### 7. The shipped evaluator and the large document cover matches

`npm run evaluator:write` generates `CheckMatches` and `BuildMatchesEntry` in JavaScript, Python
and Go. The test programs in `scripts/evaluator-corpus/` build the `matches` entries and call the
sixth entry point. They hold no list. They report the identifiers that the
builder rejects. `scripts/check-evaluator-corpus.ts` imports `UNSUPPORTED_MATCHES`. It fails when
the rejected identifiers of a language are not exactly that list, and it names the entry and the
language. Its `inputSet` selects the expected failures of the supported entries.

The large document gets a `MATCHES_ENTRY` constant for `oscal-check-hash-length-SHA2-3-256`. Each
back-matter resource gets one `rlinks` item with an `href` and one `hashes` item with the algorithm
`SHA-256`. The value has 64 hexadecimal digits. In every fourth group, the value has 63 digits, and
the document records one `MATCHES_ENTRY` failure for it. The reference links already make the entry
`oscal-metadata-link-reference-href-datatype-uri-reference` test one value for each group. The
other three URI-reference entries select no node of a catalog.

The second control of each group gets a link with the `rel` `reference` and an `href` with a
scheme, which does not start with `#`. The entry `oscal-metadata-link-reference-href-datatype-uri`
tests it and gives no failure. Thus the check measures the URI pattern, which is the only supported
pattern with two items of variable count.

The self-test compares all planted failures with the TypeScript manifest evaluator. The check
measures the time of all six entry points together.

`scripts/bench-evaluator.ts`, the programs of `scripts/evaluator-bench/` and `formal/BENCHMARK.md`
get `CheckMatches` in the way that they hold `CheckExpect`. The benchmark gates nothing.

### 8. The documents state the supported patterns and the six entries

`docs/evaluator.md` gets:

1. The `matches` kind in the list of kinds, with `Api.CheckMatches` and the `ensures` line.
2. The supported patterns, in the words of decisions 1 and 2.
3. One section that names the five identifiers of the six entries of release 1.2.3 that the
   evaluator does not support. The text states that `BuildMatchesEntry` returns `Err` for them and
   that a binding checks them with its own code. Item 3 of decision 6 reads this section.
4. `Spec.MatchesEntry` and its builder in the list of values, and the call in each example.

`README.md`, `AGENTS.md`, `formal/README.md`, `docs/constraint-manifest.md` and
`scripts/templates.ts` name the seven kinds and six entry points. Each states that `matches` covers
the supported patterns only. `npm run templates:write` regenerates the binding README.

`formal/REPORT.md` gets a section for the `matches` kind. The report records:

1. The entry point, the failure rule, the pattern types, the proof size and the verification time.
2. The pattern parser and the two exact texts in the trusted base.
3. The corpus runs, the exercised entries, the rejected entries and the pattern cases.
4. The large-document times of the six calls.
5. The four entries that cannot fail, and why no schema-conforming harness input fails them.

`VERSION` stays at `0.11.0+oscal.1.2.3`, because no release tag holds that version.

## Risks / Trade-offs

1. [The parser gives a pattern a wrong meaning] → Compare the parsed form of each supported pattern
   with an expected value. Run the pattern cases in both directions. Cross-check the expected
   failures with the TypeScript manifest evaluator. Record the parser in the trusted base.
2. [A fixed pattern has a wrong definition] → `PTrimmedLine` uses the proved `ItemsMatch`
   definition. The pattern cases of decision 6 test `PFragment` with each character of its class
   and with characters outside it. The TypeScript manifest evaluator gives the expected results.
3. [A later release changes one of the two exact texts] → The builder then rejects the entry, and
   the check of the rejected set fails and names it. The entry does not get a silent wrong result.
4. [A binding does not check the six entries] → `docs/evaluator.md` lists them, and the builder
   returns `Err` for them. The corpus cases of these entries stay in the conformance corpus, so a
   binding that skips them fails its conformance run.
5. [The existential definition makes the proof of `ItemsMatchI` slow or unstable] → Keep the item
   loop in its own method. Use `{:opaque}` and `{:isolate_assertions}` as the previous changes did.
   Do not weaken a theorem. If the proof still fails, stop and report.
6. [A later pattern makes `ItemsMatchI` slow] → The cost statement of decision 4 covers the
   patterns of release 1.2.3 only. Record this limit in `formal/REPORT.md`. The large-document
   check measures the time.
7. [The large document exceeds 60 seconds in one language] → Measure all three languages with all
   six calls. Report the time and stop if a language exceeds the limit. Do not raise the limit.
8. [The corpus exposes a difference between the Dafny definition and the TypeScript evaluator] →
   Stop and identify the pattern and the value. A difference needs a contract decision before the
   implementation continues.

[CNS-010]: ../../specs/constraint-validation/spec.md#requirement-cns-010-a-matches-entry-checks-the-full-value-against-its-pattern
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
