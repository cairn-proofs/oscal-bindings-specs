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
 * Parser from the query strings of the manifest to the AST of Spec.dfy, and the entry builder the harness calls.
 * The last part of the file is the parser from the pattern text of a `matches` entry to a `Spec.Pattern`.
 *
 * OUTSIDE THE TRUSTED CLAIM: there is no postcondition that relates a string to its AST. Dafny only checks that
 * this code terminates and does not index out of range. A query outside the subset gives an error, not a guess.
 *
 * Accepted (a subset of RFC 9535): `$` then segments `[sel]` and `..[sel]`, where sel is a single-quoted name
 * (escapes \' and \\ only), `*`, a non-negative integer without leading zeros, or `?` and a filter. A filter has
 * `||`, `&&`, `!` before an existence test or a parenthesis, parentheses, existence tests `@['k']` and `==`
 * between operands that are single-quoted literals or `@['k']`, the member-child test `@['k'][?filter]`, and the
 * member-item test `@['k'][*]`. In the member-child test, the filter has the same grammar as a whole filter.
 * Blank space is allowed between tokens, but not inside `[*]` or between `@['k']` and `[?`.
 *
 * WHY IT IS NOT PROVED
 *
 * Proving a parser correct needs a formal grammar of the query text to prove it against, and RFC 9535's
 * grammar is large. Instead, the parser is checked by use: it parses all 494 queries of the allowed-values
 * entries, the 18 queries of the 7 has-cardinality entries, the 151 queries of the 47 is-unique entries and
 * their key fields, the queries of the 5 expect entries, and the queries and the patterns of the 18 supported
 * matches entries, and the results agree with the corpus in JavaScript
 * and Python. A wrong parse would make the theorem in Api.dfy talk about the wrong query, so
 * this file is part of what must be trusted. The member-child test is in that trusted base: the harnesses check
 * the complete parsed filter of the one expect test that uses it, and directed documents (formal/REPORT.md).
 *
 * HOW IT WORKS
 *
 * Each `ParseX(s, i)` function reads the text `s` starting at position `i`. It returns either
 *   POk(value, next)   the parsed value, and the position just after it, or
 *   PErr(message)      a description of what was wrong.
 * The caller continues from `next`. The `ensures ... i < r.next` lines prove that each successful step moves
 * forward, which is how Dafny knows the parser always stops.
 *
 * Filters are read by precedence, lowest first, as in RFC 9535:
 *
 *     ParseOr     a || b || ...      (OrTail repeats for each further `||`)
 *     ParseAnd    a && b && ...      (AndTail repeats for each further `&&`)
 *     ParseBasic  !x, (x), a == b, @['k'], @['k'][*], or @['k'][?filter]
 *
 * So `!@['ns'] || @['ns'] == 'x' && @['a']` reads as `(!@['ns']) || ((@['ns'] == 'x') && @['a'])`.
 *
 * The pairs in lines such as `decreases |s| - i, 1` tell Dafny why these functions, which call each other,
 * stop: either the position moves forward, or the position stays and the call goes to a function with a
 * smaller second number. They do not affect what is parsed.
 *
 * EXAMPLE
 *
 *     ParseQuery("$[0]['parts'][?@['name'] == 'objective']")
 *       == Ok([ Child(SelIndex(0)),
 *               Child(SelName("parts")),
 *               Child(SelFilter(LEq(ORel("name"), OLit("objective"))))) ])
 */
include "Spec.dfy"

module Parser {
  import opened Spec

  // The result of parsing a whole query, and the result of one parsing step (see "How it works").
  datatype Result<T> = Ok(value: T) | Err(msg: string)
  datatype PR<T> = POk(v: T, next: nat) | PErr(msg: string)

  // Skips blank space: the first position at or after i that is not a space, tab or line break.
  function Ws(s: string, i: nat): (j: nat)
    requires i <= |s|
    ensures i <= j <= |s|
    decreases |s| - i
  {
    if i < |s| && (s[i] == ' ' || s[i] == '\t' || s[i] == '\n' || s[i] == '\r') then Ws(s, i + 1) else i
  }

  // Whether the text t appears in s at position i.
  predicate At(s: string, i: nat, t: string) {
    i + |t| <= |s| && s[i..i + |t|] == t
  }

  // A single-quoted string starting at s[i] == '\''. Returns the unescaped text and the position after the quote.
  function StrBody(s: string, i: nat, acc: string): PR<string>
    requires i <= |s|
    ensures StrBody(s, i, acc).POk? ==> i < StrBody(s, i, acc).next <= |s|
    decreases |s| - i
  {
    if i >= |s| then PErr("unterminated string")
    else if s[i] == '\'' then POk(acc, i + 1)
    else if s[i] == '\\' then
      if i + 1 >= |s| then PErr("unterminated escape")
      else if s[i + 1] == '\'' || s[i + 1] == '\\' then StrBody(s, i + 2, acc + [s[i + 1]])
      else PErr("unsupported escape")
    else if s[i] < ' ' then PErr("control character in string")
    else StrBody(s, i + 1, acc + [s[i]])
  }

  // A single-quoted string such as 'objective', with its quotes removed.
  function ParseStr(s: string, i: nat): (r: PR<string>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if i < |s| && s[i] == '\'' then StrBody(s, i + 1, "") else PErr("expected a single-quoted string")
  }

  // `@['name']`
  function ParseRel(s: string, i: nat): (r: PR<string>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if !(i < |s| && s[i] == '@') then PErr("expected @")
    else
      var j := Ws(s, i + 1);
      if !(j < |s| && s[j] == '[') then PErr("only @['name'] is supported")
      else
        var k := Ws(s, j + 1);
        match ParseStr(s, k)
        case PErr(m) => PErr(m)
        case POk(name, e) =>
          var f := Ws(s, e);
          if f < |s| && s[f] == ']' then POk(name, f + 1) else PErr("expected ]")
  }

  // The characters that I-Regexp (RFC 9485) reads as themselves: each character except `( ) * + . ? [ \ ] { | }`.
  predicate NormalChar(c: char) {
    !(c == '(' || c == ')' || c == '*' || c == '+' || c == '.' || c == '?' || c == '[' || c == '\\' ||
      c == ']' || c == '{' || c == '|' || c == '}')
  }

  predicate AllNormal(s: string) {
    forall i :: 0 <= i < |s| ==> NormalChar(s[i])
  }

  // The end of the only pattern that `match()` accepts: any string, because `.` matches each character except
  // line feed and carriage return, and `\n` and `\r` add those two back. As text it is `(.|\n|\r)*`, with a
  // backslash before the `n` and before the `r`.
  const PatternTail: string := "(.|\\n|\\r)*"

  // The literal of a pattern `lit(.|\n|\r)*`, where `lit` holds one character or more, and each character of it is a
  // normal character. Each other pattern gives None. A string that matches the pattern is a string that starts with
  // `lit`, because `.` of I-Regexp matches each character except line feed and carriage return.
  function PatternLiteral(pat: string): Option<string> {
    if |pat| > |PatternTail| && pat[|pat| - |PatternTail|..] == PatternTail && AllNormal(pat[..|pat| - |PatternTail|])
    then Some(pat[..|pat| - |PatternTail|])
    else None
  }

  // `match(@['name'], 'lit(.|\n|\r)*')`, read as the test "the member `name` is a string that starts with `lit`".
  // Each other use of `match()` is an error. The meaning that this function gives the text is not proved (see
  // REPORT.md, "Trusted base").
  function ParseMatch(s: string, i: nat): (r: PR<LogExpr>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if !At(s, i, "match") then PErr("expected match")
    else
      var j := Ws(s, i + 5);
      if !(j < |s| && s[j] == '(') then PErr("expected ( after match")
      else
        var k := Ws(s, j + 1);
        match ParseRel(s, k)
        case PErr(m) => PErr(m)
        case POk(name, e) =>
          var c := Ws(s, e);
          if !(c < |s| && s[c] == ',') then PErr("expected , in match")
          else
            var l := Ws(s, c + 1);
            match ParseStr(s, l)
            case PErr(m) => PErr(m)
            case POk(pat, f) =>
              var g := Ws(s, f);
              if !(g < |s| && s[g] == ')') then PErr("expected ) after the pattern of match")
              else
                match PatternLiteral(pat)
                case None => PErr("only a literal followed by (.|\\n|\\r)* is supported in match")
                case Some(lit) => POk(LExists(name, StartsWith(lit)), g + 1)
  }

  // One side of `==`: either @['name'] or a quoted literal.
  function ParseOperand(s: string, i: nat): (r: PR<Operand>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if i < |s| && s[i] == '@' then
      match ParseRel(s, i)
      case POk(n, j) => POk(ORel(n), j)
      case PErr(m) => PErr(m)
    else
      match ParseStr(s, i)
      case POk(l, j) => POk(OLit(l), j)
      case PErr(m) => PErr(m)
  }

  // basic := '!' (paren | existence) | paren | comparison-or-existence | member-item | member-child
  //
  // The member-child form `@['k'][?filter]` reads the filter with `ParseOr`, so it has the grammar of a whole
  // filter. It becomes `HasChild(filter)` in a test of the member `k`. The text must follow `@['k']` with no
  // blank space, as for `[*]`.
  function ParseBasic(s: string, i: nat): (r: PR<LogExpr>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
    decreases |s| - i, 1
  {
    if i < |s| && s[i] == '!' then
      var j := Ws(s, i + 1);
      if j < |s| && s[j] == '(' then
        match ParseParen(s, j)
        case POk(e, k) => POk(LNot(e), k)
        case PErr(m) => PErr(m)
      else if j < |s| && s[j] == '@' then
        match ParseRel(s, j)
        case POk(n, k) => POk(LNot(LExists(n, Present)), k)
        case PErr(m) => PErr(m)
      else PErr("! applies to a parenthesis or an existence test")
    else if i < |s| && s[i] == '(' then ParseParen(s, i)
    else if At(s, i, "match") then ParseMatch(s, i)
    else
      match ParseOperand(s, i)
      case PErr(m) => PErr(m)
      case POk(a, j) =>
        var k := Ws(s, j);
        if a.ORel? && At(s, j, "[*]") then POk(LExists(a.name, HasItem), j + 3)
        else if a.ORel? && At(s, j, "[?") then
          var m := Ws(s, j + 2);
          match ParseOr(s, m)
          case PErr(msg) => PErr(msg)
          case POk(f, e) =>
            var c := Ws(s, e);
            if c < |s| && s[c] == ']' then POk(LExists(a.name, HasChild(f)), c + 1)
            else PErr("expected ] after the filter of a member test")
        else if At(s, k, "==") then
          var l := Ws(s, k + 2);
          match ParseOperand(s, l)
          case PErr(m) => PErr(m)
          case POk(b, e) => POk(LEq(a, b), e)
        else
          match a
          case ORel(n) => POk(LExists(n, Present), j)
          case OLit(_) => PErr("a literal is not a test")
  }

  // A filter in parentheses: ( ... ).
  function ParseParen(s: string, i: nat): (r: PR<LogExpr>)
    requires i < |s| && s[i] == '('
    ensures r.POk? ==> i < r.next <= |s|
    decreases |s| - i, 0
  {
    var j := Ws(s, i + 1);
    match ParseOr(s, j)
    case PErr(m) => PErr(m)
    case POk(e, k) =>
      var l := Ws(s, k);
      if l < |s| && s[l] == ')' then POk(e, l + 1) else PErr("expected )")
  }

  // One or more basic tests joined by &&. The result groups to the left: a && b && c is (a && b) && c.
  function ParseAnd(s: string, i: nat): (r: PR<LogExpr>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
    decreases |s| - i, 2
  {
    match ParseBasic(s, i)
    case PErr(m) => PErr(m)
    case POk(l, j) => AndTail(s, j, l, i)
  }

  function AndTail(s: string, j: nat, acc: LogExpr, start: nat): (r: PR<LogExpr>)
    requires start < j <= |s|
    ensures r.POk? ==> start < r.next <= |s|
    decreases |s| - j, 1
  {
    var k := Ws(s, j);
    if At(s, k, "&&") then
      var l := Ws(s, k + 2);
      match ParseBasic(s, l)
      case PErr(m) => PErr(m)
      case POk(r2, e) => AndTail(s, e, LAnd(acc, r2), start)
    else POk(acc, j)
  }

  // One or more &&-groups joined by ||. This is a whole filter.
  function ParseOr(s: string, i: nat): (r: PR<LogExpr>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
    decreases |s| - i, 4
  {
    match ParseAnd(s, i)
    case PErr(m) => PErr(m)
    case POk(l, j) => OrTail(s, j, l, i)
  }

  function OrTail(s: string, j: nat, acc: LogExpr, start: nat): (r: PR<LogExpr>)
    requires start < j <= |s|
    ensures r.POk? ==> start < r.next <= |s|
    decreases |s| - j, 5
  {
    var k := Ws(s, j);
    if At(s, k, "||") then
      var l := Ws(s, k + 2);
      match ParseAnd(s, l)
      case PErr(m) => PErr(m)
      case POk(r2, e) => OrTail(s, e, LOr(acc, r2), start)
    else POk(acc, j)
  }

  function IsDigit(c: char): bool { '0' <= c <= '9' }

  // The number written by the digits at position i, and the position after the last digit.
  function Digits(s: string, i: nat, acc: nat): (r: (nat, nat))
    requires i <= |s|
    ensures i <= r.1 <= |s|
    decreases |s| - i
  {
    if i < |s| && IsDigit(s[i]) then Digits(s, i + 1, acc * 10 + (s[i] as int - '0' as int)) else (acc, i)
  }

  // The selector inside brackets, and the position of the closing bracket.
  function ParseSelector(s: string, i: nat): (r: PR<Selector>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if i >= |s| then PErr("expected a selector")
    else if s[i] == '*' then POk(SelWild, i + 1)
    else if s[i] == '\'' then
      match ParseStr(s, i)
      case POk(n, j) => POk(SelName(n), j)
      case PErr(m) => PErr(m)
    else if s[i] == '?' then
      var j := Ws(s, i + 1);
      match ParseOr(s, j)
      case POk(e, k) => POk(SelFilter(e), k)
      case PErr(m) => PErr(m)
    else if IsDigit(s[i]) then
      var (n, j) := Digits(s, i, 0);
      if s[i] == '0' && j > i + 1 then PErr("leading zero")
      else if j > i then POk(SelIndex(n), j) else PErr("unreachable")
    else PErr("unsupported selector")
  }

  // The segments of a query, one after another, until the text ends. `acc` holds the segments read so far.
  // `..[` starts a descendant segment; `[` alone starts a child segment.
  function ParseSegments(s: string, i: nat, acc: Query): Result<Query>
    requires i <= |s|
    decreases |s| - i
  {
    var j := Ws(s, i);
    if j == |s| then Ok(acc)
    else
      var desc := At(s, j, "..");
      var b := if desc then j + 2 else j;
      if !(b < |s| && s[b] == '[') then PErr'("expected a bracketed segment")
      else
        var k := Ws(s, b + 1);
        match ParseSelector(s, k)
        case PErr(m) => PErr'(m)
        case POk(sel, e) =>
          var f := Ws(s, e);
          if f < |s| && s[f] == ']' then
            ParseSegments(s, f + 1, acc + [if desc then Desc(sel) else Child(sel)])
          else PErr'("expected ]")
  }

  // A failed result for a whole query. (A named helper only so that the `match` arms above have one type.)
  function PErr'(m: string): Result<Query> { Err(m) }

  // A whole query: `$` followed by its segments.
  function ParseQuery(s: string): Result<Query> {
    if |s| >= 1 && s[0] == '$' then ParseSegments(s, 1, []) else Err("a query starts with $")
  }

  // ---------------------------------------------------------------------------------------------------------
  // What the harness calls to build an entry from the strings of a manifest entry.
  // ---------------------------------------------------------------------------------------------------------
  // Parses a list of queries. The first error stops it, and the message names the query that failed.
  function ParseAll(qs: seq<string>): Result<seq<Query>>
    decreases |qs|
  {
    if |qs| == 0 then Ok([])
    else
      match ParseAll(qs[..|qs| - 1])
      case Err(m) => Err(m)
      case Ok(done) =>
        match ParseQuery(qs[|qs| - 1])
        case Err(m) => Err("in query " + qs[|qs| - 1] + ": " + m)
        case Ok(q) => Ok(done + [q])
  }

  // Builds a Spec.Entry from the fields of one manifest entry: the id, the two lists of query strings, the
  // allowed values and allow-other.
  function BuildEntry(id: Option<string>, docContext: seq<string>, target: seq<string>,
                      values: seq<string>, allowOther: bool): Result<Entry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) => Ok(Entry(id, dc, tg, values, allowOther))
  }

  // Builds a Spec.CardEntry from the fields of one has-cardinality entry of the manifest: the id, the two lists
  // of query strings, and the bounds min-occurs and max-occurs. A bound that the entry omits is None.
  function BuildCardEntry(id: Option<string>, docContext: seq<string>, target: seq<string>,
                          min: Option<nat>, max: Option<nat>): Result<CardEntry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) => Ok(CardEntry(id, dc, tg, min, max))
  }
  // Builds a Spec.KeyField from the query strings of one key field of a manifest entry, and its prefix. A prefix
  // that the key field omits is None.
  function BuildKeyField(target: seq<string>, prefix: Option<string>): Result<KeyField>
  {
    match ParseAll(target)
    case Err(m) => Err(m)
    case Ok(tg) => Ok(KeyField(tg, prefix))
  }
  // Builds a Spec.IndexEntry from the fields of one index entry of the manifest: the id, the index name, the two
  // lists of query strings, its key fields, which BuildKeyField built, and whether the index is partial.
  function BuildIndexEntry(id: Option<string>, name: string, docContext: seq<string>, target: seq<string>,
                           keyFields: seq<KeyField>, partial: bool): Result<IndexEntry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) => Ok(IndexEntry(id, name, dc, tg, keyFields, partial))
  }
  // Builds a Spec.HasKeyEntry from the fields of one index-has-key entry of the manifest. The entry has no
  // partial flag: the flag of the index decides (CNS-015).
  function BuildHasKeyEntry(id: Option<string>, name: string, docContext: seq<string>, target: seq<string>,
                            keyFields: seq<KeyField>): Result<HasKeyEntry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) => Ok(HasKeyEntry(id, name, dc, tg, keyFields))
  }
  // Builds a Spec.ExpectEntry from the fields of one expect entry of the manifest: the id, the two lists of query
  // strings, and the test query. A query outside the supported subset gives an error, and the error names the
  // query.
  function BuildExpectEntry(id: Option<string>, docContext: seq<string>, target: seq<string>,
                            test: string): Result<ExpectEntry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) =>
        match ParseQuery(test)
        case Err(m) => Err("in query " + test + ": " + m)
        case Ok(tq) => Ok(ExpectEntry(id, dc, tg, tq))
  }
  // Builds a Spec.UniqEntry from the fields of one is-unique entry of the manifest: the id, the two lists of query
  // strings, and its key fields, which BuildKeyField built.
  function BuildUniqEntry(id: Option<string>, docContext: seq<string>, target: seq<string>,
                          keyFields: seq<KeyField>): Result<UniqEntry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) => Ok(UniqEntry(id, dc, tg, keyFields))
  }

  // ---------------------------------------------------------------------------------------------------------
  // The pattern of a `matches` entry (Spec section 13).
  //
  // OUTSIDE THE TRUSTED CLAIM, as the query parser is: no postcondition relates a pattern text to its
  // `Spec.Pattern`. A text outside the supported set gives an error, not a guess. The harnesses compare the
  // parsed form of each supported pattern of the manifest with an expected form (formal/REPORT.md).
  //
  // Accepted (a subset of I-Regexp, RFC 9485):
  //   1. The two exact texts `TrimmedLineText` and `FragmentText`.
  //   2. A class sequence: a sequence of items. An item is one character test and an optional count.
  //      A character test is a normal character, a single-character escape, `.`, or a class expression
  //      `[...]` or `[^...]`. A count is `?`, `*`, `+`, `{n}`, `{n,}` or `{n,m}`.
  // A text with a group `(`, an alternation `|` or a category escape such as `\p{L}` gives an error.
  // ---------------------------------------------------------------------------------------------------------

  // The pattern text that gives `PTrimmedLine`. As text it is `[^ \t\n\r](.*[^ \t\n\r])?`, with a backslash
  // before each `t`, `n` and `r`.
  const TrimmedLineText: string := "[^ \\t\\n\\r](.*[^ \\t\\n\\r])?"

  // The pattern text that gives `PFragment`.
  const FragmentText: string := "(([0-9a-zA-Z._~/?!$&'()*+;=:@-]|,)|%[0-9A-F][0-9A-F])+"

  // The character of a single-character escape of RFC 9485: the character after the backslash. `n`, `r` and `t`
  // give line feed, carriage return and tab. Each of `( ) * + - . ? [ \ ] ^ { | }` gives itself. Each other
  // character gives None.
  function EscapedChar(c: char): Option<char> {
    if c == 'n' then Some('\n')
    else if c == 'r' then Some('\r')
    else if c == 't' then Some('\t')
    else if c == '(' || c == ')' || c == '*' || c == '+' || c == '-' || c == '.' || c == '?' || c == '[' ||
            c == '\\' || c == ']' || c == '^' || c == '{' || c == '|' || c == '}' then Some(c)
    else None
  }

  // The class that holds one character.
  function OneChar(c: char): CharClass { CharClass(false, [Range(c, c)]) }

  // One character of a class expression: a single-character escape, or a character other than `-`, `[`, `\`
  // and `]`.
  function ParseClassChar(s: string, i: nat): (r: PR<char>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if i >= |s| then PErr("unterminated class expression")
    else if s[i] == '\\' then
      if i + 1 >= |s| then PErr("unterminated escape")
      else
        match EscapedChar(s[i + 1])
        case Some(c) => POk(c, i + 2)
        case None => PErr("unsupported escape")
    else if s[i] == '[' || s[i] == ']' || s[i] == '-' then PErr("unexpected character in a class expression")
    else POk(s[i], i + 1)
  }

  // The members of a class expression, up to the closing `]`, and the position after it. A member is a character
  // or a range of two characters. A `-` directly before `]` is a character. `acc` holds the ranges read so far.
  function ClassMembers(s: string, i: nat, acc: seq<Range>): (r: PR<seq<Range>>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
    decreases |s| - i
  {
    if i >= |s| then PErr("unterminated class expression")
    else if s[i] == ']' then
      if |acc| == 0 then PErr("empty class expression") else POk(acc, i + 1)
    else if s[i] == '-' then
      if i + 1 < |s| && s[i + 1] == ']' then POk(acc + [Range('-', '-')], i + 2)
      else PErr("unexpected - in a class expression")
    else
      match ParseClassChar(s, i)
      case PErr(m) => PErr(m)
      case POk(lo, j) =>
        if j + 1 < |s| && s[j] == '-' && s[j + 1] != ']' then
          match ParseClassChar(s, j + 1)
          case PErr(m) => PErr(m)
          case POk(hi, k) =>
            if hi < lo then PErr("range with its ends out of order")
            else ClassMembers(s, k, acc + [Range(lo, hi)])
        else ClassMembers(s, j, acc + [Range(lo, lo)])
  }

  // A class expression `[...]` or `[^...]`. A `-` directly after the start is a character.
  function ParseClass(s: string, i: nat): (r: PR<CharClass>)
    requires i < |s| && s[i] == '['
    ensures r.POk? ==> i < r.next <= |s|
  {
    var negated := i + 1 < |s| && s[i + 1] == '^';
    var j := if negated then i + 2 else i + 1;
    var dash := j < |s| && s[j] == '-';
    match ClassMembers(s, if dash then j + 1 else j, if dash then [Range('-', '-')] else [])
    case PErr(m) => PErr(m)
    case POk(ranges, k) => POk(CharClass(negated, ranges), k)
  }

  // One character test: a class expression, `.`, a single-character escape or a normal character. `.` gives
  // `Spec.Dot`: each character except line feed and carriage return.
  function ParseCharTest(s: string, i: nat): (r: PR<CharClass>)
    requires i <= |s|
    ensures r.POk? ==> i < r.next <= |s|
  {
    if i >= |s| then PErr("expected a character test")
    else if s[i] == '[' then ParseClass(s, i)
    else if s[i] == '.' then POk(Dot, i + 1)
    else if s[i] == '\\' then
      if i + 1 >= |s| then PErr("unterminated escape")
      else
        match EscapedChar(s[i + 1])
        case Some(c) => POk(OneChar(c), i + 2)
        case None => PErr("unsupported escape")
    else if NormalChar(s[i]) then POk(OneChar(s[i]), i + 1)
    else PErr("groups and alternation are not supported")
  }

  // The count after a character test: the minimum, the optional maximum, and the position after the count. No
  // count gives the minimum 1 and the maximum 1.
  function ParseCount(s: string, i: nat): (r: PR<(nat, Option<nat>)>)
    requires i <= |s|
    ensures r.POk? ==> i <= r.next <= |s|
  {
    if i < |s| && s[i] == '?' then POk((0, Some(1)), i + 1)
    else if i < |s| && s[i] == '*' then POk((0, None), i + 1)
    else if i < |s| && s[i] == '+' then POk((1, None), i + 1)
    else if i < |s| && s[i] == '{' then
      var (n, j) := Digits(s, i + 1, 0);
      if j == i + 1 then PErr("expected a number in a count")
      else if j < |s| && s[j] == '}' then POk((n, Some(n)), j + 1)
      else if j < |s| && s[j] == ',' then
        var (m, k) := Digits(s, j + 1, 0);
        if !(k < |s| && s[k] == '}') then PErr("expected } after a count")
        else if k == j + 1 then POk((n, None), k + 1)
        else if m < n then PErr("count with its maximum below its minimum")
        else POk((n, Some(m)), k + 1)
      else PErr("expected } after a count")
    else POk((1, Some(1)), i)
  }

  // The items of a class sequence, one after another, until the text ends. `acc` holds the items read so far.
  function ParseItems(s: string, i: nat, acc: seq<Item>): Result<seq<Item>>
    requires i <= |s|
    decreases |s| - i
  {
    if i == |s| then Ok(acc)
    else
      match ParseCharTest(s, i)
      case PErr(m) => Err(m)
      case POk(cls, j) =>
        match ParseCount(s, j)
        case PErr(m) => Err(m)
        case POk(count, k) => ParseItems(s, k, acc + [Item(cls, count.0, count.1)])
  }

  // A whole pattern. The two exact texts come first, because the rules of a class sequence reject them. The
  // error message names the pattern.
  function ParsePattern(text: string): Result<Pattern> {
    if text == TrimmedLineText then Ok(PTrimmedLine)
    else if text == FragmentText then Ok(PFragment)
    else
      match ParseItems(text, 0, [])
      case Err(m) => Err("in pattern " + text + ": " + m)
      case Ok(items) => Ok(PItems(items))
  }

  // Builds a Spec.MatchesEntry from the fields of one matches entry of the manifest: the id, the two lists of
  // query strings, and the pattern text. A query or a pattern outside the supported subset gives an error, and
  // the error names the query or the pattern.
  function BuildMatchesEntry(id: Option<string>, docContext: seq<string>, target: seq<string>,
                             pattern: string): Result<MatchesEntry>
  {
    match ParseAll(docContext)
    case Err(m) => Err(m)
    case Ok(dc) =>
      match ParseAll(target)
      case Err(m) => Err(m)
      case Ok(tg) =>
        match ParsePattern(pattern)
        case Err(m) => Err(m)
        case Ok(p) => Ok(MatchesEntry(id, dc, tg, p))
  }
}
