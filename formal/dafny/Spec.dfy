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
 * Formal specification of the `allowed-values`, `has-cardinality`, `is-unique`, `index`,
 * `index-has-key`, `expect` and `matches` constraint kinds of the OSCAL manifest
 * ===========================================================================================================
 *
 * WHAT THIS FILE IS
 *
 * This file states, in a precise language, which failures a document gives for the `allowed-values`,
 * `has-cardinality`, `is-unique`, `index`, `index-has-key`, `expect` and `matches` entries of
 * `manifest/<release>/constraints.json`. It is the same rule that
 * the prose of `openspec/specs/constraint-validation/spec.md` states (CNS-006, CNS-007, CNS-008, CNS-010,
 * CNS-011, CNS-012, CNS-013, CNS-014, CNS-015, CNS-016, CNS-017, CNS-024, CNS-025, CNS-026), with the query
 * language of RFC 9535 (JSONPath). For the `matches` kind, the file defines the patterns of section 13 only,
 * not each pattern of I-Regexp (RFC 9485).
 *
 * The file computes nothing at run time, except `AsEntry` (section 9), `UniqAsEntry` and `KeyFieldAsEntry`
 * (section 10), `IndexAsEntry` and `HasKeyAsEntry` (section 11), `ExpectAsEntry` (section 12), and
 * `MatchesAsEntry` and the constants of the two fixed patterns (section 13). It only
 * defines things, and states the
 * lemmas that `PathLess` is a strict total order (section 10) and the lemma `ItemsMatchSplit` (section 13).
 * `Impl.dfy` holds a program that computes the failures, and Dafny proves
 * that the program gives exactly the failures that this file defines (see `Api.Check`, `Api.CheckCardinality`,
 * `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` in `Api.dfy`).
 * `SpecProps.dfy` proves the
 * properties that the
 * prose requires of this definition.
 *
 * HOW TO READ DAFNY (the few constructs this file uses)
 *
 *   datatype T = A(x: int) | B         A type whose values are either `A` with a field `x`, or `B`.
 *                                      `v.A?` is true when `v` is an `A`. `v.x` reads the field.
 *   seq<T>                             A list. `[]` is empty, `[a, b]` has two items, `s + t` joins two
 *                                      lists, `|s|` is the length, `s[i]` is item i (from 0), `s[..k]` is
 *                                      the first k items, `s[1..]` is all items but the first.
 *   set<T>                             A set: no order, no repeats. `x in s` tests membership.
 *   Option<T>                          `Some(v)` holds a value; `None` holds nothing.
 *   ghost function F(x: T): U { e }    A definition: F(x) means the value of e. "ghost" means that the
 *                                      compiler never turns it into code. It exists only to be reasoned about.
 *   ghost predicate P(x: T) { e }      A ghost function whose value is true or false.
 *   requires c                         F is defined only when c holds (for example, an index in range).
 *   decreases e                        Tells Dafny why a recursive definition ends: e gets smaller on each
 *                                      call. It has no effect on the meaning.
 *   match v case A(x) => e1 case B => e2
 *                                      Picks e1 or e2 by the kind of v.
 *   set i | 0 <= i < n && c(i)         The set of each i from 0 to n-1 for which c(i) holds.
 *   exists j :: c(j)                   True when some j makes c(j) true.
 *
 * A PATTERN THAT REPEATS
 *
 * Many definitions below walk a list from its LAST item: the result for a list is the result for all items
 * but the last, followed by the result for the last item. For example:
 *
 *     F([a, b, c]) == F([a, b]) + G(c) == (F([a]) + G(b)) + G(c) == G(a) + G(b) + G(c)
 *
 * So the result is still in list order. This form only makes the proofs in `Impl.dfy` simpler. Read it as
 * "apply G to each item, in order, and join the results".
 *
 * READING ORDER
 *
 *   1. JSON values and nodes.               What a document and a location are.
 *   2. The query language.                  What a manifest query is, after parsing.
 *   3. Manifest entries and failures.       What the manifest gives us, and what we report.
 *   4. Walking a JSON value.                Children and descendants.
 *   5. Filters, selectors, segments.        How a query selects nodes (RFC 9535).
 *   6. Union of queries (CNS-006).          Several queries, each node once.
 *   7. Context and target nodes (CNS-007).  Which nodes an entry looks at.
 *   8. Failures (CNS-008, CNS-017).         When a node fails, and the final answer `Failures`.
 *   9. Cardinality (CNS-011, CNS-017).      When a context node fails a `has-cardinality` entry, and the
 *                                           final answer `CardFailures`.
 *  10. Keys and is-unique (CNS-012, CNS-013, CNS-017, CNS-026).
 *                                           The key of a target node, the order of locations, when a target
 *                                           node fails an `is-unique` entry, and the final answer
 *                                           `UniqFailures`.
 *  11. Index and index-has-key (CNS-014, CNS-015, CNS-017, CNS-024, CNS-026).
 *                                           The index of a name, when a member fails an `index` entry, when a
 *                                           target node fails an `index-has-key` entry, and the final answer
 *                                           `IndexFailures`.
 *  12. Expect (CNS-016, CNS-017).            When a target node fails an `expect` entry, and the final
 *                                           answer `ExpectFailures`.
 *  13. Matches (CNS-010, CNS-017).           The supported patterns, when a pattern matches a string, when a
 *                                           target node fails a `matches` entry, and the final answer
 *                                           `MatchesFailures`.
 *
 * WHAT IS LEFT OUT
 *
 * Only the part of RFC 9535 that the manifest's `allowed-values`, `has-cardinality`, `is-unique`, `index`,
 * `index-has-key`, `expect` and `matches` entries use is defined: one
 * selector per segment; selectors `['k']`, `[*]`, `[n]` and `[?filter]`; filters with `!`, `||`, `&&`, `@['k']`,
 * `==`, the existence test `@['k'][*]`, the member-child test `@['k'][?filter]`, and
 * `match(@['k'], 'lit(.|\n|\r)*')`, which means "the member `k` is a
 * string that starts with `lit`". There is no other form of `match()`, and there are no functions, no slices,
 * no negative indexes and no `<`. The pattern of a `matches` entry is a class sequence or one of two fixed
 * patterns (section 13). There are no groups and no alternation in a class sequence. REPORT.md
 * lists the rest of the limits.
 */
module Spec {

  // `Option<T>`: either `Some(v)`, which holds a value v, or `None`, which holds nothing.
  datatype Option<T> = None | Some(v: T)

  // =========================================================================================================
  // 1. JSON VALUES AND NODES
  // =========================================================================================================

  // A JSON value, as a parser gives it.
  //
  // - An object keeps its members in the order of the document, as a list of (key, value) pairs.
  //   Example: {"a": 1, "b": true} is JObj([Member("a", JNum("1")), Member("b", JBool(true))]).
  // - A number keeps its text ("lexeme"), for example "1.0". No query of the manifest compares numbers, so
  //   this file needs no arithmetic.
  datatype Json =
    | JNull
    | JBool(b: bool)
    | JNum(lexeme: string)
    | JStr(s: string)
    | JArr(items: seq<Json>)
    | JObj(members: seq<Member>)
  datatype Member = Member(key: string, value: Json)

  // A location in a document: the RFC 9535 Normalized Path, as a list of steps. Each step is a member name
  // (`SKey`) or an array index (`SIdx`). The empty list is the document itself (`$`).
  //
  // Example: the location `$['catalog']['controls'][0]` is [SKey("catalog"), SKey("controls"), SIdx(0)].
  datatype Seg = SKey(k: string) | SIdx(i: nat)
  type Path = seq<Seg>

  // A node: a value together with its location (RFC 9535, section 1.1). Two nodes are the same node when
  // they have the same location (CNS-024), even if a query reached them by different routes.
  datatype Node = Node(path: Path, val: Json)

  // =========================================================================================================
  // 2. THE QUERY LANGUAGE (after parsing)
  // =========================================================================================================
  //
  // The manifest stores each query as text. `Parser.dfy` turns the text into the values below. The parser is
  // NOT part of what is proved; this file starts from the parsed form.
  //
  // Example: the text  $..['parts'][?@['name'] == 'objective']  becomes
  //
  //     [ Desc(SelName("parts")),
  //       Child(SelFilter(LEq(ORel("name"), OLit("objective")))) ]

  // A value inside a filter: a string literal such as 'objective', or `@['name']`, which means "the member
  // `name` of the node that the filter is testing".
  datatype Operand = OLit(s: string) | ORel(name: string)

  // The test of a leaf `LExists(name, form)`:
  //   Present      @['name']                          true when the tested node has that member
  //   StartsWith   match(@['name'], 'lit(.|\n|\r)*')  true when the member is a string that starts with `lit`
  //   HasItem      @['name'][*]                       true when the member is an array with one item or more,
  //                                                   or an object with one member or more (RFC 9535: `[*]`
  //                                                   selects the items of an array and the member values of
  //                                                   an object)
  //   HasChild(f)  @['name'][?f]                      true when the member exists and at least one child of
  //                                                   that member satisfies the filter f
  //
  // The tests are values of `Form`, not constructors of `LogExpr`, so that `LogExpr` keeps its five constructors.
  // A sixth or seventh constructor made unrelated proofs in Impl.dfy time out (formal/REPORT.md, section 12).
  datatype Form = Present | StartsWith(lit: string) | HasItem | HasChild(f: LogExpr)

  // A filter expression, the part inside `[? ... ]`.
  datatype LogExpr =
    | LOr(l: LogExpr, r: LogExpr)           // l || r
    | LAnd(l: LogExpr, r: LogExpr)          // l && r
    | LNot(e: LogExpr)                      // !e
    | LExists(name: string, form: Form)     // a test of the member `name` (see `Form`)
    | LEq(a: Operand, b: Operand)           // a == b

  // A selector picks nodes from one node (RFC 9535, section 2.3):
  //   SelName("k")  is ['k']   the member k
  //   SelWild       is [*]     every child
  //   SelIndex(n)   is [n]     the array element n
  //   SelFilter(f)  is [?f]    every child for which f is true
  datatype Selector = SelName(name: string) | SelWild | SelIndex(idx: nat) | SelFilter(f: LogExpr)

  // A segment applies a selector (RFC 9535, section 2.5):
  //   Child(s)  is  [s]     to the node itself
  //   Desc(s)   is  ..[s]   to the node and to every node below it
  datatype Segment = Child(sel: Selector) | Desc(sel: Selector)

  // A query is its list of segments, without the leading `$`.
  type Query = seq<Segment>

  // =========================================================================================================
  // 3. MANIFEST ENTRIES AND FAILURES
  // =========================================================================================================

  // One `allowed-values` entry of the manifest, with only the fields that decide failures:
  //   id          the `id` of the entry (some entries have none)
  //   docContext  the document context queries: they select the context nodes (CNS-007)
  //   target      the target queries: they select target nodes from each context node (CNS-007)
  //   values      the allowed values
  //   allowOther  true when other values are also allowed (an "open" entry)
  //
  // `reportable` (CNS-021) is left out on purpose: it changes which corpus cases must exist, not which
  // failures a document gives.
  datatype Entry = Entry(id: Option<string>, docContext: seq<Query>, target: seq<Query>,
                         values: seq<string>, allowOther: bool)

  // A failure names its entry and its location (CNS-017).
  datatype Failure = Failure(id: Option<string>, location: Path)

  // =========================================================================================================
  // 4. WALKING A JSON VALUE
  // =========================================================================================================

  // The value of the member `k` of a list of members. If two members have the same name (which I-JSON
  // forbids), the first one counts.
  ghost function FindKey(ms: seq<Member>, k: string): Option<Json> {
    if |ms| == 0 then None
    else if ms[0].key == k then Some(ms[0].value)
    else FindKey(ms[1..], k)
  }

  // The value of the member `k` of a value; None when the value is not an object or has no such member.
  ghost function Lookup(j: Json, k: string): Option<Json> {
    if j.JObj? then FindKey(j.members, k) else None
  }

  // The children of a node, in order (RFC 9535, section 1.1): the elements of an array, or the member values
  // of an object. Each child's location is the parent's location plus one step.
  //
  // Example: the children of Node([], JArr([x, y])) are Node([SIdx(0)], x) and Node([SIdx(1)], y).
  //
  // ArrNodes and ObjNodes build that list for the first k items; Children calls them with all items.
  ghost function ArrNodes(p: Path, xs: seq<Json>, k: nat): seq<Node> requires k <= |xs| {
    if k == 0 then [] else ArrNodes(p, xs, k - 1) + [Node(p + [SIdx(k - 1)], xs[k - 1])]
  }
  ghost function ObjNodes(p: Path, ms: seq<Member>, k: nat): seq<Node> requires k <= |ms| {
    if k == 0 then [] else ObjNodes(p, ms, k - 1) + [Node(p + [SKey(ms[k - 1].key)], ms[k - 1].value)]
  }
  ghost function Children(n: Node): seq<Node> {
    match n.val
    case JArr(xs) => ArrNodes(n.path, xs, |xs|)
    case JObj(ms) => ObjNodes(n.path, ms, |ms|)
    case _ => []                                     // a string, number, boolean or null has no children
  }

  // A node and all the nodes below it, each node before the nodes below it ("pre-order").
  //
  // Example: for {"a": [1]} at `$`, the order is: $, then $['a'], then $['a'][0].
  //
  // RFC 9535 (section 2.5.2.2) does not fix the order of the members of an object. This file uses the order of
  // the document. Any fixed order would do: the failures do not depend on it, because each location is
  // counted once (section 6).
  //
  // VisitJ, VisitArr and VisitObj call each other: VisitJ visits one value, VisitArr the first k elements
  // of an array, and VisitObj the first k members of an object.
  ghost function VisitJ(p: Path, j: Json): seq<Node> decreases j, 1 {
    [Node(p, j)] + match j
      case JArr(xs) => VisitArr(p, xs, |xs|)
      case JObj(ms) => VisitObj(p, ms, |ms|)
      case _ => []
  }
  ghost function VisitArr(p: Path, xs: seq<Json>, k: nat): seq<Node> requires k <= |xs| decreases xs, 0, k {
    if k == 0 then [] else VisitArr(p, xs, k - 1) + VisitJ(p + [SIdx(k - 1)], xs[k - 1])
  }
  ghost function VisitObj(p: Path, ms: seq<Member>, k: nat): seq<Node> requires k <= |ms| decreases ms, 0, k {
    if k == 0 then [] else VisitObj(p, ms, k - 1) + VisitJ(p + [SKey(ms[k - 1].key)], ms[k - 1].value)
  }
  ghost function Visit(n: Node): seq<Node> { VisitJ(n.path, n.val) }

  // =========================================================================================================
  // 5. FILTERS, SELECTORS, SEGMENTS AND QUERIES (RFC 9535, sections 2.3 to 2.5)
  // =========================================================================================================

  // The value of an operand, for the node that the filter tests (`cur`). `None` is what RFC 9535 calls
  // "Nothing": `@['name']` gives Nothing when the node has no member `name`.
  ghost function OperandValue(o: Operand, cur: Node): Option<Json> {
    match o
    case OLit(s) => Some(JStr(s))
    case ORel(k) => Lookup(cur.val, k)
  }

  // Equality of two values. Two strings are equal when they have the same characters in the same order,
  // with no change of case and no Unicode normalization (CNS-025).
  //
  // Arrays and objects are never equal here. RFC 9535 compares them member by member, but no query of the
  // manifest compares an array or an object, so this file does not define it.
  ghost predicate JEq(a: Json, b: Json) {
    match a
    case JNull => b.JNull?
    case JBool(x) => b.JBool? && x == b.b
    case JNum(x) => b.JNum? && x == b.lexeme
    case JStr(x) => b.JStr? && x == b.s
    case _ => false
  }

  // `==` of RFC 9535 (section 2.3.5.2.2): Nothing equals Nothing, and a value never equals Nothing.
  ghost predicate CmpEq(a: Option<Json>, b: Option<Json>) {
    match (a, b)
    case (None, None) => true
    case (Some(x), Some(y)) => JEq(x, y)
    case _ => false
  }

  // Whether the value of a member (None when the node has no such member) passes the test `form`. Opaque, so that
  // the solver does not unfold it in proofs about queries. `EvalLog` and `MemberTest` are structurally recursive:
  // a `HasChild` filter is smaller than the test that holds it.
  ghost predicate {:opaque} MemberTest(v: Option<Json>, form: Form)
    decreases form
  {
    match form
    case Present => v.Some?
    case StartsWith(lit) => v.Some? && v.v.JStr? && lit <= v.v.s
    case HasItem => v.Some? && ((v.v.JArr? && |v.v.items| > 0) || (v.v.JObj? && |v.v.members| > 0))
    case HasChild(f) =>
      v.Some? && exists n :: n in Children(Node([], v.v)) && EvalLog(f, n)
  }

  // Whether a filter expression is true for the node `cur`.
  //
  // Example: for `!@['ns'] || @['ns'] == 'http://csrc.nist.gov/ns/oscal'`, a node passes when it has no
  // member `ns`, or when its `ns` is that exact string.
  ghost predicate EvalLog(e: LogExpr, cur: Node) decreases e {
    match e
    case LOr(l, r) => EvalLog(l, cur) || EvalLog(r, cur)
    case LAnd(l, r) => EvalLog(l, cur) && EvalLog(r, cur)
    case LNot(x) => !EvalLog(x, cur)
    case LExists(k, f) => MemberTest(Lookup(cur.val, k), f)
    case LEq(a, b) => CmpEq(OperandValue(a, cur), OperandValue(b, cur))
  }

  // The nodes of a list for which a filter is true, in their order. (The "walk from the last item" pattern.)
  ghost function FilterNodes(f: LogExpr, ns: seq<Node>): seq<Node> decreases |ns| {
    if |ns| == 0 then []
    else FilterNodes(f, ns[..|ns| - 1]) + (if EvalLog(f, ns[|ns| - 1]) then [ns[|ns| - 1]] else [])
  }

  // The nodes that one selector picks from one node.
  ghost function {:opaque} ApplySel(s: Selector, n: Node): seq<Node> {
    match s
    case SelName(k) =>                               // ['k']: the member k, if there is one
      (match Lookup(n.val, k) case Some(v) => [Node(n.path + [SKey(k)], v)] case None => [])
    case SelWild => Children(n)                      // [*]: every child
    case SelIndex(i) =>                              // [i]: the array element i, if there is one
      if n.val.JArr? && i < |n.val.items| then [Node(n.path + [SIdx(i)], n.val.items[i])] else []
    case SelFilter(f) => FilterNodes(f, Children(n)) // [?f]: the children for which f is true
  }

  // One selector applied to each node of a list; the results joined in order.
  ghost function ApplySelAll(s: Selector, ns: seq<Node>): seq<Node> decreases |ns| {
    if |ns| == 0 then [] else ApplySelAll(s, ns[..|ns| - 1]) + ApplySel(s, ns[|ns| - 1])
  }

  // The nodes that one segment selects from one node. A child segment `[s]` applies s to the node. A
  // descendant segment `..[s]` applies s to the node and to each node below it, in the order of Visit.
  //
  // Example: `..['parts']` on a control finds the `parts` member of the control, and of every part below it.
  ghost function ApplySeg(g: Segment, n: Node): seq<Node> {
    match g
    case Child(s) => ApplySel(s, n)
    case Desc(s) => ApplySelAll(s, Visit(n))
  }

  // One segment applied to each node of a list; the results joined in order.
  ghost function ApplySegAll(g: Segment, ns: seq<Node>): seq<Node> decreases |ns| {
    if |ns| == 0 then [] else ApplySegAll(g, ns[..|ns| - 1]) + ApplySeg(g, ns[|ns| - 1])
  }

  // A whole query: start from a list of nodes, and apply each segment in turn to the result of the one
  // before it (RFC 9535, section 2.1.2).
  //
  // The result can hold the same node more than once. Section 6 removes repeats.
  ghost function RunQuery(q: Query, ns: seq<Node>): seq<Node> decreases |q| {
    if |q| == 0 then ns else RunQuery(q[1..], ApplySegAll(q[0], ns))
  }

  // =========================================================================================================
  // 6. UNION OF QUERIES, EACH NODE ONCE (CNS-006, CNS-024)
  // =========================================================================================================
  //
  // An entry can have several queries for one purpose (for example, several context queries). CNS-006 takes
  // the union of their nodes, each node once, and CNS-024 says two nodes are the same when they have the same
  // location. So we remove every node whose location is already in the list.

  // The set of locations of a list of nodes.
  ghost function PathsOf(ns: seq<Node>): set<Path> { set n | n in ns :: n.path }

  // A list of nodes with repeats removed: for each location, the first node is kept.
  //
  // Example: [n1 at $['a'], n2 at $['b'], n3 at $['a']] becomes [n1, n2].
  ghost function Dedup(ns: seq<Node>): seq<Node> decreases |ns| {
    if |ns| == 0 then []
    else
      var d := Dedup(ns[..|ns| - 1]);
      if ns[|ns| - 1].path in PathsOf(d) then d else d + [ns[|ns| - 1]]
  }

  // Several queries run on the same start nodes; all results joined in order (repeats still present).
  ghost function RunAll(qs: seq<Query>, ns: seq<Node>): seq<Node> decreases |qs| {
    if |qs| == 0 then [] else RunAll(qs[..|qs| - 1], ns) + RunQuery(qs[|qs| - 1], ns)
  }

  // =========================================================================================================
  // 7. CONTEXT NODES AND TARGET NODES (CNS-007, CNS-024)
  // =========================================================================================================
  //
  // Each entry first finds its CONTEXT nodes in the document, then finds TARGET nodes from each context node.
  // The value of each target node is what the entry checks.
  //
  // Example: the entry `oscal-control-part-name` has the context query `$..['controls'][*]` (every control,
  // at any depth) and a target query `$[0]['parts'][?...]['name']` (the name of each OSCAL part of that
  // control).

  // The context nodes of an entry: its document context queries, run on the whole document, repeats removed.
  ghost function ContextNodes(e: Entry, doc: Json): seq<Node> {
    Dedup(RunAll(e.docContext, [Node([], doc)]))
  }

  // Target queries do not run on the document. They run on an array that holds only the context node, so
  // that `$[0]` means "the context node" (CNS-007). The nodes they find therefore have locations inside that
  // small array. Rebase turns each such location into a location in the document (CNS-024): it replaces the
  // leading `[0]` with the location of the context node.
  //
  // Example: context node at $['catalog']['controls'][2]; target found at $[0]['parts'][1]['name'];
  // its location in the document is $['catalog']['controls'][2]['parts'][1]['name'].
  //
  // A location that does not start with `[0]` would be outside the context node; it is dropped. (No
  // manifest query can produce one.)
  ghost function Rebase(c: Node, ns: seq<Node>): seq<Node> decreases |ns| {
    if |ns| == 0 then []
    else Rebase(c, ns[..|ns| - 1]) +
         (var n := ns[|ns| - 1];
          if |n.path| >= 1 && n.path[0] == SIdx(0) then [Node(c.path + n.path[1..], n.val)] else [])
  }

  // The target nodes of one context node: the entry's target queries, run on the array that holds only that
  // context node, moved to document locations, repeats removed.
  ghost function TargetsOf(e: Entry, c: Node): seq<Node> {
    Dedup(Rebase(c, RunAll(e.target, [Node([], JArr([c.val]))])))
  }

  // The target nodes of each context node in a list; joined in order.
  ghost function TargetsOfAll(e: Entry, cs: seq<Node>): seq<Node> decreases |cs| {
    if |cs| == 0 then [] else TargetsOfAll(e, cs[..|cs| - 1]) + TargetsOf(e, cs[|cs| - 1])
  }

  // All target nodes of an entry in a document, each location once.
  //
  // The final Dedup matters: two context nodes can select the same target. For example, a control inside a
  // control: the descendant query `$[0]..['parts']` reaches the inner control's parts from BOTH controls.
  // That part is still one node and gives at most one failure (CNS-017.03, CNS-024.01).
  ghost function Targets(e: Entry, doc: Json): seq<Node> {
    Dedup(TargetsOfAll(e, ContextNodes(e, doc)))
  }

  // =========================================================================================================
  // 8. FAILURES (CNS-008, CNS-025, CNS-017)
  // =========================================================================================================
  //
  // The rule in one paragraph: look at every node that some allowed-values entry targets. Collect every entry
  // that targets that node: this is the node's APPLICABLE SET. If any entry in the set lists the node's value,
  // the node is fine. If none does, each CLOSED entry in the set (allowOther == false) gives one failure for
  // that node. OPEN entries never fail, but the values they list still count.
  //
  // Example (CNS-008.01): a closed entry lists only `assessment`, and an open entry for the same node lists
  // `objective`. A node with the value `objective` gives no failure, because the open entry lists it.

  // The value of a target node: its string. A node that holds a number, boolean, null, array or object has
  // no string value, so no entry lists it. (The schema only puts strings at these targets, so this case does
  // not occur in a document that conforms to the schema.)
  ghost function StrValue(n: Node): Option<string> { if n.val.JStr? then Some(n.val.s) else None }

  // Whether an entry lists a value. `in` compares strings character by character (CNS-025).
  ghost predicate Lists(e: Entry, v: Option<string>) { v.Some? && v.v in e.values }

  // The applicable set of a location: the positions (in the manifest) of every entry whose target nodes, in
  // this document, include that location.
  ghost function Applicable(es: seq<Entry>, doc: Json, p: Path): set<nat> {
    set i | 0 <= i < |es| && p in PathsOf(Targets(es[i], doc))
  }

  // Whether some entry of the node's applicable set lists the node's value.
  ghost predicate ValueListed(es: seq<Entry>, doc: Json, n: Node) {
    exists j :: j in Applicable(es, doc, n.path) && Lists(es[j], StrValue(n))
  }

  // The failure that entry number i gives for one node it targets: one failure when the entry is closed and
  // no entry of the applicable set lists the value; otherwise none.
  ghost function NodeFailure(es: seq<Entry>, doc: Json, i: nat, n: Node): seq<Failure> requires i < |es| {
    if !es[i].allowOther && !ValueListed(es, doc, n) then [Failure(es[i].id, n.path)] else []
  }

  // The failures that entry number i gives for each node of a list; joined in order.
  ghost function NodeFailures(es: seq<Entry>, doc: Json, i: nat, ns: seq<Node>): seq<Failure>
    requires i < |es| decreases |ns| {
    if |ns| == 0 then []
    else NodeFailures(es, doc, i, ns[..|ns| - 1]) + NodeFailure(es, doc, i, ns[|ns| - 1])
  }

  // All failures of entry number i: one check per target node.
  ghost function EntryFailures(es: seq<Entry>, doc: Json, i: nat): seq<Failure> requires i < |es| {
    NodeFailures(es, doc, i, Targets(es[i], doc))
  }

  // The failures of the first k entries: entry 0's failures, then entry 1's, and so on.
  ghost function FailuresUpTo(es: seq<Entry>, doc: Json, k: nat): seq<Failure> requires k <= |es| decreases k {
    if k == 0 then [] else FailuresUpTo(es, doc, k - 1) + EntryFailures(es, doc, k - 1)
  }

  // ---------------------------------------------------------------------------------------------------------
  // THE ANSWER. All failures that the allowed-values entries `es` give for the document `doc`, in entry order
  // and then in target order. This is the value that `Api.Check` is proved to return.
  //
  // The order is only for reading. The corpus compares failures without order, and an entry can give at most
  // one failure for one location (proved in SpecProps.dfy).
  // ---------------------------------------------------------------------------------------------------------
  ghost function Failures(es: seq<Entry>, doc: Json): seq<Failure> { FailuresUpTo(es, doc, |es|) }

  // CNS-017, for allowed-values entries only: a document meets the manifest when no entry fails for it.
  ghost predicate Meets(es: seq<Entry>, doc: Json) { Failures(es, doc) == [] }

  // =========================================================================================================
  // 9. CARDINALITY (CNS-011, CNS-017)
  // =========================================================================================================
  //
  // A has-cardinality entry has the same context and target queries as an allowed-values entry. It counts the
  // target nodes of each context node, and the context node fails when the count is outside the bounds. The
  // failure is at the context node (CNS-017).
  //
  // Example: an entry with the minimum 1 and no maximum. A context node with no target node has the count 0,
  // so it gives one failure at its own location. A context node with 3 target nodes gives none.

  // One `has-cardinality` entry of the manifest, with only the fields that decide failures: `id`, `docContext`
  // and `target` are as in `Entry`. `min` and `max` are the bounds `min-occurs` and `max-occurs`. A bound that
  // is `None` does not apply: an entry can omit either bound (CNS-011).
  datatype CardEntry = CardEntry(id: Option<string>, docContext: seq<Query>, target: seq<Query>,
                                 min: Option<nat>, max: Option<nat>)

  // The `Entry` that has the queries of a `CardEntry`. The other fields of `Entry` have no effect on the
  // context nodes and the target nodes, so they take fixed values. This is the one definition in this file
  // that a program runs (`function`, not `ghost function`): the implementation passes its result to the
  // programs that compute the context nodes and the target nodes.
  function AsEntry(e: CardEntry): Entry {
    Entry(e.id, e.docContext, e.target, [], true)
  }

  // The count of a context node: the number of its target nodes. The list has each node once (CNS-006,
  // CNS-024). A context node with no target node has the count 0.
  ghost function Count(e: CardEntry, c: Node): nat { |TargetsOf(AsEntry(e), c)| }

  // Whether a count is outside the bounds of an entry.
  ghost predicate OutOfBounds(e: CardEntry, count: nat) {
    (e.min.Some? && count < e.min.v) || (e.max.Some? && count > e.max.v)
  }

  // The failure of one context node: one failure at the node when its count is outside the bounds;
  // otherwise none.
  ghost function CardNodeFailure(e: CardEntry, c: Node): seq<Failure> {
    if OutOfBounds(e, Count(e, c)) then [Failure(e.id, c.path)] else []
  }

  // The failures of an entry for each context node of a list; joined in order.
  ghost function CardNodeFailures(e: CardEntry, cs: seq<Node>): seq<Failure> decreases |cs| {
    if |cs| == 0 then []
    else CardNodeFailures(e, cs[..|cs| - 1]) + CardNodeFailure(e, cs[|cs| - 1])
  }

  // All failures of one entry: one check per context node. The context nodes come from Dedup, so their
  // locations differ.
  ghost function CardEntryFailures(e: CardEntry, doc: Json): seq<Failure> {
    CardNodeFailures(e, ContextNodes(AsEntry(e), doc))
  }

  // The failures of the first k entries: entry 0's failures, then entry 1's, and so on.
  ghost function CardFailuresUpTo(es: seq<CardEntry>, doc: Json, k: nat): seq<Failure>
    requires k <= |es| decreases k {
    if k == 0 then [] else CardFailuresUpTo(es, doc, k - 1) + CardEntryFailures(es[k - 1], doc)
  }

  // ---------------------------------------------------------------------------------------------------------
  // THE ANSWER. All failures that the has-cardinality entries `es` give for the document `doc`, in entry order
  // and then in the order of the context nodes. This is the value that `Api.CheckCardinality` is proved to
  // return. The two kinds do not interact (CNS-008 looks at allowed-values entries only), so the failures of
  // the two kinds are two separate lists.
  // ---------------------------------------------------------------------------------------------------------
  ghost function CardFailures(es: seq<CardEntry>, doc: Json): seq<Failure> { CardFailuresUpTo(es, doc, |es|) }

  // =========================================================================================================
  // 10. KEYS AND IS-UNIQUE (CNS-012, CNS-013, CNS-017, CNS-026)
  // =========================================================================================================
  //
  // An is-unique entry has the same context and target queries as an allowed-values entry, and it has key fields.
  // A target node has keys, built from its key fields (CNS-012). Of the target nodes of one context node that have
  // the same key, the first in the order of locations gives no failure, and each other gives one (CNS-013).
  //
  // Example: the entry `oscal-unique-metadata-property` has the context query `$..['metadata']` (each `metadata`),
  // the target query `$[0]['props'][*]`, and the key fields `@name`, `@ns`, `@class` and `@group`. Two props with
  // the same four values have the same key. The first prop gives no failure, and the second prop gives one.

  // A key field of an entry: the queries that select its values from a target node, and the optional prefix that
  // each value must have (CNS-012). The `index` and `index-has-key` kinds use the same type.
  datatype KeyField = KeyField(target: seq<Query>, prefix: Option<string>)

  // One `is-unique` entry of the manifest, with only the fields that decide failures: `id`, `docContext` and
  // `target` are as in `Entry`, and `keyFields` are its key fields.
  datatype UniqEntry = UniqEntry(id: Option<string>, docContext: seq<Query>, target: seq<Query>, keyFields: seq<KeyField>)

  // A key: one value for each key field, in the order of the key fields. A value is `None` ("null") when the key
  // field gives no value.
  type Key = seq<Option<string>>

  // The `Entry` that has the queries of a `UniqEntry`, as `AsEntry` does for a `CardEntry`. Like `AsEntry`, it is
  // a function that a program runs.
  function UniqAsEntry(e: UniqEntry): Entry {
    Entry(e.id, e.docContext, e.target, [], true)
  }

  // The `Entry` that has the queries of a key field as its target queries. A key field runs on an array that holds
  // only the target node, as the target queries of an entry run on one context node (CNS-012), so `TargetsOf` runs
  // it. This is the other function of this file that a program runs.
  function KeyFieldAsEntry(kf: KeyField): Entry {
    Entry(None, [], kf.target, [], true)
  }

  // The nodes that a key field selects from a target node. The list has each node once (CNS-024).
  ghost function KeyFieldNodes(kf: KeyField, t: Node): seq<Node> { TargetsOf(KeyFieldAsEntry(kf), t) }

  // The value of one node of a key field. A node that is not a string gives `None`. With a prefix, the value is
  // the rest of the string after the prefix, and `None` when the string does not start with it. `p <= s` means
  // "p is a prefix of s".
  ghost function KeyFieldValue(kf: KeyField, n: Node): Option<string> {
    if !n.val.JStr? then None
    else match kf.prefix
      case None => Some(n.val.s)
      case Some(p) => if p <= n.val.s then Some(n.val.s[|p|..]) else None
  }

  // The values of a list of nodes, in order.
  ghost function ValuesOfNodes(kf: KeyField, ns: seq<Node>): seq<Option<string>> decreases |ns| {
    if |ns| == 0 then []
    else ValuesOfNodes(kf, ns[..|ns| - 1]) + [KeyFieldValue(kf, ns[|ns| - 1])]
  }

  // The values of a key field for a target node: the values of its nodes in order, or the one value `None` when it
  // selects no node.
  ghost function KeyFieldValues(kf: KeyField, t: Node): seq<Option<string>> {
    var ns := KeyFieldNodes(kf, t);
    if |ns| == 0 then [None] else ValuesOfNodes(kf, ns)
  }

  // The keys that end with each value of `vs`: `c` followed by one value of `vs`, in the order of `vs`.
  ghost function AppendEach(c: Key, vs: seq<Option<string>>): seq<Key> decreases |vs| {
    if |vs| == 0 then [] else AppendEach(c, vs[..|vs| - 1]) + [c + [vs[|vs| - 1]]]
  }

  // Each key of `cs`, followed by each value of `vs`: the first key of `cs` with each value, then the next key.
  ghost function ExtendKeys(cs: seq<Key>, vs: seq<Option<string>>): seq<Key> decreases |cs| {
    if |cs| == 0 then [] else ExtendKeys(cs[..|cs| - 1], vs) + AppendEach(cs[|cs| - 1], vs)
  }

  // Each combination of one value of each of the first k key fields, in the order of the key fields. No key field
  // gives the one combination `[]`.
  ghost function KeyCombos(kfs: seq<KeyField>, t: Node, k: nat): seq<Key> requires k <= |kfs| decreases k {
    if k == 0 then [[]] else ExtendKeys(KeyCombos(kfs, t, k - 1), KeyFieldValues(kfs[k - 1], t))
  }

  // Whether each value of a key is null.
  ghost predicate AllNull(key: Key) { forall i :: 0 <= i < |key| ==> key[i].None? }

  // The keys of a list that are not all null, in order.
  ghost function RealKeys(ks: seq<Key>): seq<Key> decreases |ks| {
    if |ks| == 0 then []
    else RealKeys(ks[..|ks| - 1]) + (if AllNull(ks[|ks| - 1]) then [] else [ks[|ks| - 1]])
  }

  // The keys of a target node (CNS-012): the combinations of the values of its key fields, and a key whose values
  // are all null is no key. Two keys are equal when they are equal as lists of values, so strings compare
  // character for character.
  ghost function {:opaque} KeysOf(kfs: seq<KeyField>, t: Node): seq<Key> { RealKeys(KeyCombos(kfs, t, |kfs|)) }

  // The order of locations (CNS-026). Two names compare by code point, and a name that is a prefix of another
  // name comes first. (A `char` is a Unicode code point, so `<` on two characters compares code points.)
  ghost predicate NameLess(a: string, b: string) decreases |a| {
    if |a| == 0 then |b| > 0
    else if |b| == 0 then false
    else if a[0] != b[0] then a[0] < b[0]
    else NameLess(a[1..], b[1..])
  }

  // Two steps. Two index steps compare as numbers, and two name steps compare as names. The steps of two
  // locations of one document never differ in kind, because both are steps from the same value, so the order of
  // an index step and a name step decides no failure. It is fixed here so that the order is total.
  ghost predicate SegLess(a: Seg, b: Seg) {
    match (a, b)
    case (SIdx(i), SIdx(j)) => i < j
    case (SKey(k), SKey(l)) => NameLess(k, l)
    case (SIdx(_), SKey(_)) => true
    case (SKey(_), SIdx(_)) => false
  }

  // Whether the location p comes before the location q (CNS-026): the first pair of steps that differ decides, and
  // a location that is a prefix of the other comes first.
  ghost predicate PathLess(p: Path, q: Path) decreases |p| {
    if |p| == 0 then |q| > 0
    else if |q| == 0 then false
    else if p[0] != q[0] then SegLess(p[0], q[0])
    else PathLess(p[1..], q[1..])
  }

  // PathLess is a strict total order (lemmas, not compiled). Impl.dfy uses these facts to find the first node of
  // each key, and SpecProps.dfy states the scenarios of CNS-026 with them.

  // CLAIM: `NameLess` is a strict total order. No name comes before itself, the order is transitive, and it orders
  // each two different names. Proof: induction on the length of the first name.
  lemma NameLessIrrefl(a: string)
    ensures !NameLess(a, a)
    decreases |a|
  {
    if |a| > 0 { NameLessIrrefl(a[1..]); }
  }

  lemma NameLessTrans(a: string, b: string, c: string)
    requires NameLess(a, b) && NameLess(b, c)
    ensures NameLess(a, c)
    decreases |a|
  {
    if |a| > 0 && |b| > 0 && |c| > 0 {
      if a[0] == b[0] && b[0] == c[0] { NameLessTrans(a[1..], b[1..], c[1..]); }
    }
  }

  lemma NameLessTotal(a: string, b: string)
    requires a != b
    ensures NameLess(a, b) || NameLess(b, a)
    decreases |a|
  {
    if |a| > 0 && |b| > 0 && a[0] == b[0] {
      assert a[1..] != b[1..];
      NameLessTotal(a[1..], b[1..]);
    }
  }

  // The same three claims for one step.
  lemma SegLessIrrefl(a: Seg)
    ensures !SegLess(a, a)
  {
    if a.SKey? { NameLessIrrefl(a.k); }
  }

  lemma SegLessTrans(a: Seg, b: Seg, c: Seg)
    requires SegLess(a, b) && SegLess(b, c)
    ensures SegLess(a, c)
  {
    if a.SKey? && b.SKey? && c.SKey? { NameLessTrans(a.k, b.k, c.k); }
  }

  lemma SegLessTotal(a: Seg, b: Seg)
    requires a != b
    ensures SegLess(a, b) || SegLess(b, a)
  {
    if a.SKey? && b.SKey? { NameLessTotal(a.k, b.k); }
  }

  // CLAIM: `PathLess` is a strict total order on locations: irreflexive, transitive, and it orders each two
  // different locations. The checker needs the last two claims to find the first node of each key.
  lemma PathLessIrrefl(p: Path)
    ensures !PathLess(p, p)
    decreases |p|
  {
    if |p| > 0 { PathLessIrrefl(p[1..]); }
  }

  lemma PathLessTrans(p: Path, q: Path, r: Path)
    requires PathLess(p, q) && PathLess(q, r)
    ensures PathLess(p, r)
    decreases |p|
  {
    if |p| > 0 {
      assert |q| > 0 && |r| > 0;
      if p[0] == q[0] && q[0] == r[0] {
        PathLessTrans(p[1..], q[1..], r[1..]);
      } else if p[0] == q[0] {
        assert SegLess(q[0], r[0]);
      } else if q[0] == r[0] {
        assert SegLess(p[0], q[0]);
      } else {
        SegLessTrans(p[0], q[0], r[0]);
        SegLessIrrefl(p[0]);
      }
    }
  }

  lemma PathLessTotal(p: Path, q: Path)
    requires p != q
    ensures PathLess(p, q) || PathLess(q, p)
    decreases |p|
  {
    if |p| > 0 && |q| > 0 {
      if p[0] == q[0] {
        assert p[1..] != q[1..];
        PathLessTotal(p[1..], q[1..]);
      } else {
        SegLessTotal(p[0], q[0]);
      }
    }
  }

  // Two locations are not in the order of each other.
  lemma PathLessAsym(p: Path, q: Path)
    requires PathLess(p, q)
    ensures !PathLess(q, p)
  {
    if PathLess(q, p) { PathLessTrans(p, q, p); PathLessIrrefl(p); }
  }

  // Whether two target nodes have a key in common.
  ghost predicate SharesKey(kfs: seq<KeyField>, u: Node, t: Node) {
    exists k :: k in KeysOf(kfs, u) && k in KeysOf(kfs, t)
  }

  // Whether a target node fails: a node of the same context node, before it in the order of locations, has one of
  // its keys (CNS-013). `ts` holds the target nodes of the context node. A node without a key shares no key, so it
  // gives no failure.
  ghost predicate UniqFails(kfs: seq<KeyField>, ts: seq<Node>, t: Node) {
    exists u :: u in ts && PathLess(u.path, t.path) && SharesKey(kfs, u, t)
  }

  // The nodes of a list that fail, in order.
  ghost function FailingNodes(kfs: seq<KeyField>, ts: seq<Node>, ns: seq<Node>): seq<Node> decreases |ns| {
    if |ns| == 0 then []
    else FailingNodes(kfs, ts, ns[..|ns| - 1]) + (if UniqFails(kfs, ts, ns[|ns| - 1]) then [ns[|ns| - 1]] else [])
  }

  // The target nodes of one context node that fail, in the order of the target nodes.
  ghost function UniqContextFailing(e: UniqEntry, c: Node): seq<Node> {
    var ts := TargetsOf(UniqAsEntry(e), c);
    FailingNodes(e.keyFields, ts, ts)
  }

  // The failing nodes of each context node in a list; joined in order.
  ghost function UniqFailingAll(e: UniqEntry, cs: seq<Node>): seq<Node> decreases |cs| {
    if |cs| == 0 then []
    else UniqFailingAll(e, cs[..|cs| - 1]) + UniqContextFailing(e, cs[|cs| - 1])
  }

  // The nodes at which an entry fails: the failing nodes of its context nodes, each location once. A target node
  // of two context nodes gives at most one failure (CNS-017).
  ghost function UniqEntryNodes(e: UniqEntry, doc: Json): seq<Node> {
    Dedup(UniqFailingAll(e, ContextNodes(UniqAsEntry(e), doc)))
  }

  // One failure of the entry `id` for each node of a list; in order.
  ghost function FailuresAt(id: Option<string>, ns: seq<Node>): seq<Failure> decreases |ns| {
    if |ns| == 0 then []
    else FailuresAt(id, ns[..|ns| - 1]) + [Failure(id, ns[|ns| - 1].path)]
  }

  // All failures of one entry.
  ghost function UniqEntryFailures(e: UniqEntry, doc: Json): seq<Failure> {
    FailuresAt(e.id, UniqEntryNodes(e, doc))
  }

  // The failures of the first k entries: entry 0's failures, then entry 1's, and so on.
  ghost function UniqFailuresUpTo(es: seq<UniqEntry>, doc: Json, k: nat): seq<Failure>
    requires k <= |es| decreases k {
    if k == 0 then [] else UniqFailuresUpTo(es, doc, k - 1) + UniqEntryFailures(es[k - 1], doc)
  }

  // ---------------------------------------------------------------------------------------------------------
  // THE ANSWER. All failures that the is-unique entries `es` give for the document `doc`, in entry order, then in
  // the order of the context nodes, then in the order of the target nodes. This is the value that
  // `Api.CheckIsUnique` is proved to return. The three kinds do not interact, so the failures of the three kinds
  // are three separate lists.
  // ---------------------------------------------------------------------------------------------------------
  ghost function UniqFailures(es: seq<UniqEntry>, doc: Json): seq<Failure> { UniqFailuresUpTo(es, doc, |es|) }

  // =========================================================================================================
  // 11. INDEX AND INDEX-HAS-KEY (CNS-014, CNS-015, CNS-017, CNS-024, CNS-026)
  // =========================================================================================================
  //
  // An `index` entry adds keys to an index with a name. The index of a name holds one member for each target
  // node of the `index` entries with that name, over the whole document, and the member holds the keys of the
  // node (CNS-014). An `index-has-key` entry reads the index of its name: each key of its target nodes that the
  // index does not hold gives one failure (CNS-015). The two kinds therefore share one answer,
  // `IndexFailures`.
  //
  // Example: the entry `oscal-index-metadata-party-uuid` has the name `metadata-party-uuid`, the context query
  // `$..['metadata']`, the target query `$[0]['party-uuids'][*]` and the key field `$[0]['uuid']`. Each
  // responsible party adds the `uuid` of its party to the index. An `index-has-key` entry with that name fails
  // for each `party-uuids` value that names no party.

  // One `index` entry of the manifest, with only the fields that decide failures: `id`, `docContext` and
  // `target` are as in `Entry`, `name` is its index name, `keyFields` are its key fields, and `partial` says
  // whether the index has parts in another document (CNS-014). The `partial` flag does not change the failures
  // of the entry itself.
  datatype IndexEntry = IndexEntry(id: Option<string>, name: string, docContext: seq<Query>,
                                   target: seq<Query>, keyFields: seq<KeyField>, partial: bool)

  // One `index-has-key` entry. It has no `partial` flag: the flag of the index decides (CNS-014, CNS-015).
  datatype HasKeyEntry = HasKeyEntry(id: Option<string>, name: string, docContext: seq<Query>,
                                     target: seq<Query>, keyFields: seq<KeyField>)

  // The `Entry` values that give the queries of the two entry types to `ContextNodes` and `TargetsOf`, as
  // `UniqAsEntry` does. They are functions that a program runs.
  function IndexAsEntry(e: IndexEntry): Entry {
    Entry(e.id, e.docContext, e.target, [], true)
  }
  function HasKeyAsEntry(e: HasKeyEntry): Entry {
    Entry(e.id, e.docContext, e.target, [], true)
  }

  // One member of the index of a name: the position in `ixs` of the entry that selected the target node, the
  // node, and the keys that the key fields of that entry give for it. A member without a key is not in the index.
  datatype IndexMember = IndexMember(entry: nat, node: Node, keys: seq<Key>)

  // One target node of an `index-has-key` entry, and one key of it.
  datatype KeyAt = KeyAt(node: Node, key: Key)

  // The locations of a list of members.
  ghost function MemberPaths(ms: seq<IndexMember>): set<Path> { set m | m in ms :: m.node.path }

  // The target nodes of one `index` entry: the target nodes of each context node, in order. Two context nodes
  // can select one target node, so a location can occur more than once (CNS-024 removes the repeats below).
  ghost function IndexEntryNodes(e: IndexEntry, doc: Json): seq<Node> {
    TargetsOfAll(IndexAsEntry(e), ContextNodes(IndexAsEntry(e), doc))
  }

  // Add the nodes of one entry to the members of an index. A node whose location is already a member keeps
  // the first selection: its keys and its entry. (CNS-024). A node without a key stays as a member here, so
  // that a later entry cannot select its location again, but `IndexOf` leaves it out of the index.
  ghost function AddIndexNodes(k: nat, e: IndexEntry, ns: seq<Node>, ms: seq<IndexMember>): seq<IndexMember>
    decreases |ns|
  {
    if |ns| == 0 then ms
    else
      var ms' := AddIndexNodes(k, e, ns[..|ns| - 1], ms);
      var t := ns[|ns| - 1];
      if t.path in MemberPaths(ms') then ms' else ms' + [IndexMember(k, t, KeysOf(e.keyFields, t))]
  }

  // The members that the first k entries of `ixs` give to the index of the name `n`, in manifest order.
  ghost function IndexMembersUpTo(ixs: seq<IndexEntry>, n: string, doc: Json, k: nat): seq<IndexMember>
    requires k <= |ixs| decreases k
  {
    if k == 0 then []
    else
      var ms := IndexMembersUpTo(ixs, n, doc, k - 1);
      if ixs[k - 1].name == n then AddIndexNodes(k - 1, ixs[k - 1], IndexEntryNodes(ixs[k - 1], doc), ms) else ms
  }

  // The members of the index of the name `n`, before the members without a key leave it.
  ghost function IndexMembers(ixs: seq<IndexEntry>, n: string, doc: Json): seq<IndexMember> {
    IndexMembersUpTo(ixs, n, doc, |ixs|)
  }

  // The members with at least one key, in order. A member without a key is not in the index (CNS-014).
  ghost function KeyedMembers(ms: seq<IndexMember>): seq<IndexMember> decreases |ms| {
    if |ms| == 0 then []
    else KeyedMembers(ms[..|ms| - 1]) + (if |ms[|ms| - 1].keys| == 0 then [] else [ms[|ms| - 1]])
  }

  // The index of the name `n` (CNS-014): the members with keys, in the order of the entries, then of the
  // context nodes, then of the target nodes.
  ghost function IndexOf(ixs: seq<IndexEntry>, n: string, doc: Json): seq<IndexMember> {
    KeyedMembers(IndexMembers(ixs, n, doc))
  }

  // Whether two members have a key in common.
  ghost predicate MemberSharesKey(u: IndexMember, m: IndexMember) {
    exists k :: k in u.keys && k in m.keys
  }

  // Whether a member fails: a member before it in the order of locations (CNS-026) has one of its keys
  // (CNS-014). The members of an index take the place of the target nodes of one context node in CNS-013.
  ghost predicate IndexMemberFails(ms: seq<IndexMember>, m: IndexMember) {
    exists u :: u in ms && PathLess(u.node.path, m.node.path) && MemberSharesKey(u, m)
  }

  // The members of a list that fail, in order.
  ghost function FailingMembers(ms: seq<IndexMember>, ns: seq<IndexMember>): seq<IndexMember> decreases |ns| {
    if |ns| == 0 then []
    else FailingMembers(ms, ns[..|ns| - 1]) +
         (if IndexMemberFails(ms, ns[|ns| - 1]) then [ns[|ns| - 1]] else [])
  }

  // The members of an entry, in the order of the index. The failures of `ixs` go by entry, so this picks the
  // members of one entry out of the index of its name.
  ghost function MembersOfEntry(ms: seq<IndexMember>, k: nat): seq<IndexMember> decreases |ms| {
    if |ms| == 0 then []
    else MembersOfEntry(ms[..|ms| - 1], k) + (if ms[|ms| - 1].entry == k then [ms[|ms| - 1]] else [])
  }

  // All failures of one `index` entry: one failure for each of its members that fails, with the `id` of the
  // entry. The order is the order of the members of the entry.
  ghost function IndexEntryFailures(ixs: seq<IndexEntry>, k: nat, doc: Json): seq<Failure> requires k < |ixs| {
    var e := ixs[k];
    var ms := IndexOf(ixs, e.name, doc);
    MemberFailuresAt(e.id, FailingMembers(ms, MembersOfEntry(ms, k)))
  }

  // One failure of the entry `id` for each member of a list; in order.
  ghost function MemberFailuresAt(id: Option<string>, ms: seq<IndexMember>): seq<Failure> decreases |ms| {
    if |ms| == 0 then []
    else MemberFailuresAt(id, ms[..|ms| - 1]) + [Failure(id, ms[|ms| - 1].node.path)]
  }

  // The failures of the first k `index` entries: entry 0's failures, then entry 1's, and so on.
  ghost function IndexFailuresUpTo(ixs: seq<IndexEntry>, doc: Json, k: nat): seq<Failure>
    requires k <= |ixs| decreases k
  {
    if k == 0 then [] else IndexFailuresUpTo(ixs, doc, k - 1) + IndexEntryFailures(ixs, k - 1, doc)
  }

  // The keys of a list of members, in order.
  ghost function KeysOfMembers(ms: seq<IndexMember>): seq<Key> decreases |ms| {
    if |ms| == 0 then [] else KeysOfMembers(ms[..|ms| - 1]) + ms[|ms| - 1].keys
  }

  // The keys of the index of a name: the keys of its members (CNS-014).
  ghost function KeysOfIndex(ixs: seq<IndexEntry>, n: string, doc: Json): seq<Key> {
    KeysOfMembers(IndexOf(ixs, n, doc))
  }

  // Whether the index of a name is partial: an `index` entry with that name states it (CNS-014). The flag of
  // an `index-has-key` entry does not decide this.
  ghost predicate IndexPartial(ixs: seq<IndexEntry>, n: string) {
    exists e :: e in ixs && e.name == n && e.partial
  }

  // One pair for each key of a target node, in the order of the keys.
  ghost function KeyAtsOf(t: Node, ks: seq<Key>): seq<KeyAt> decreases |ks| {
    if |ks| == 0 then [] else KeyAtsOf(t, ks[..|ks| - 1]) + [KeyAt(t, ks[|ks| - 1])]
  }

  // The pairs of each target node of a list, in order.
  ghost function KeyAtsOfTargets(h: HasKeyEntry, ts: seq<Node>): seq<KeyAt> decreases |ts| {
    if |ts| == 0 then []
    else KeyAtsOfTargets(h, ts[..|ts| - 1]) + KeyAtsOf(ts[|ts| - 1], KeysOf(h.keyFields, ts[|ts| - 1]))
  }

  // The pairs of each context node, in order.
  ghost function HasKeyPairsOfContexts(h: HasKeyEntry, cs: seq<Node>): seq<KeyAt> decreases |cs| {
    if |cs| == 0 then []
    else HasKeyPairsOfContexts(h, cs[..|cs| - 1]) +
         KeyAtsOfTargets(h, TargetsOf(HasKeyAsEntry(h), cs[|cs| - 1]))
  }

  // The pairs of an `index-has-key` entry, in the order of the context nodes, then the target nodes, then the
  // keys.
  ghost function HasKeyPairs(h: HasKeyEntry, doc: Json): seq<KeyAt> {
    HasKeyPairsOfContexts(h, ContextNodes(HasKeyAsEntry(h), doc))
  }

  // The pairs (location, key) of a list of pairs.
  ghost function KeyAtPairs(ps: seq<KeyAt>): set<(Path, Key)> { set p | p in ps :: (p.node.path, p.key) }

  // The pairs with repeats removed: for each location and key, the first pair is kept (CNS-017). A target node
  // of two context nodes, or a key that the node gives twice, gives one failure.
  ghost function DedupKeyAts(ps: seq<KeyAt>): seq<KeyAt> decreases |ps| {
    if |ps| == 0 then []
    else
      var d := DedupKeyAts(ps[..|ps| - 1]);
      if (ps[|ps| - 1].node.path, ps[|ps| - 1].key) in KeyAtPairs(d) then d else d + [ps[|ps| - 1]]
  }

  // The pairs whose key is not in a list of keys, in order.
  ghost function MissingKeyAts(keys: seq<Key>, ps: seq<KeyAt>): seq<KeyAt> decreases |ps| {
    if |ps| == 0 then []
    else MissingKeyAts(keys, ps[..|ps| - 1]) + (if ps[|ps| - 1].key in keys then [] else [ps[|ps| - 1]])
  }

  // One failure of the entry `id` for each pair of a list; in order.
  ghost function KeyAtFailures(id: Option<string>, ps: seq<KeyAt>): seq<Failure> decreases |ps| {
    if |ps| == 0 then []
    else KeyAtFailures(id, ps[..|ps| - 1]) + [Failure(id, ps[|ps| - 1].node.path)]
  }

  // All failures of one `index-has-key` entry. An entry whose index is partial gives no failure (CNS-015).
  // Otherwise each key of a target node that the index does not hold gives one failure at the target node.
  ghost function HasKeyEntryFailures(ixs: seq<IndexEntry>, h: HasKeyEntry, doc: Json): seq<Failure> {
    if IndexPartial(ixs, h.name) then []
    else
      var ps := DedupKeyAts(HasKeyPairs(h, doc));
      KeyAtFailures(h.id, MissingKeyAts(KeysOfIndex(ixs, h.name, doc), ps))
  }

  // The failures of the first k `index-has-key` entries: entry 0's failures, then entry 1's, and so on.
  ghost function HasKeyFailuresUpTo(ixs: seq<IndexEntry>, hks: seq<HasKeyEntry>, doc: Json, k: nat)
    : seq<Failure> requires k <= |hks| decreases k
  {
    if k == 0 then []
    else HasKeyFailuresUpTo(ixs, hks, doc, k - 1) + HasKeyEntryFailures(ixs, hks[k - 1], doc)
  }

  // ---------------------------------------------------------------------------------------------------------
  // THE ANSWER. All failures of the `index` entries `ixs`, then all failures of the `index-has-key` entries
  // `hks`. The failures of `ixs` are in the order of the entries, then of the members of each entry. The
  // failures of `hks` are in the order of the entries, then of the context nodes, the target nodes and the
  // keys. This is the value that `Api.CheckIndexes` is proved to return. The three other kinds do not
  // interact with these two, so their failures are separate lists.
  // ---------------------------------------------------------------------------------------------------------
  ghost function IndexFailures(ixs: seq<IndexEntry>, hks: seq<HasKeyEntry>, doc: Json): seq<Failure> {
    IndexFailuresUpTo(ixs, doc, |ixs|) + HasKeyFailuresUpTo(ixs, hks, doc, |hks|)
  }

  // =========================================================================================================
  // 12. EXPECT (CNS-016, CNS-017)
  // =========================================================================================================
  //
  // An `expect` entry has the same context and target queries as an allowed-values entry, and it has a test
  // query. The test runs on an array that holds only one target node (CNS-016). The target passes when the
  // test selects at least one node of that array. It fails otherwise. Each target location occurs once in
  // `Targets`, so a target that two context nodes select gives at most one failure (CNS-017).

  // One `expect` entry of the manifest, with only the fields that decide failures: `id`, `docContext` and
  // `target` are as in `Entry`, and `test` is the test query.
  datatype ExpectEntry = ExpectEntry(id: Option<string>, docContext: seq<Query>, target: seq<Query>,
                                     test: Query)

  // The `Entry` that has the queries of an `ExpectEntry`, as `AsEntry` does for a `CardEntry`. Like `AsEntry`,
  // it is a function that a program runs.
  function ExpectAsEntry(e: ExpectEntry): Entry {
    Entry(e.id, e.docContext, e.target, [], true)
  }

  // Whether the test of an `expect` entry selects at least one node of the array that holds only the target
  // node `t` (CNS-016). `RunQuery` keeps the selected nodes, and the path of the target node does not affect
  // the result.
  ghost predicate TestPasses(test: Query, t: Node) {
    |RunQuery(test, [Node([], JArr([t.val]))])| > 0
  }

  // One failure for the target node when its test selects no node; otherwise none (CNS-016).
  ghost function ExpectTargetFailure(e: ExpectEntry, t: Node): seq<Failure> {
    if TestPasses(e.test, t) then [] else [Failure(e.id, t.path)]
  }

  // The failures of the target nodes of a list, in order.
  ghost function ExpectTargetFailures(e: ExpectEntry, ts: seq<Node>): seq<Failure> decreases |ts| {
    if |ts| == 0 then []
    else ExpectTargetFailures(e, ts[..|ts| - 1]) + ExpectTargetFailure(e, ts[|ts| - 1])
  }

  // All failures of one entry. `Targets` gives each target location once, so a target that two context nodes
  // select gives at most one failure (CNS-017).
  ghost function ExpectEntryFailures(e: ExpectEntry, doc: Json): seq<Failure> {
    ExpectTargetFailures(e, Targets(ExpectAsEntry(e), doc))
  }

  // The failures of the first k entries: entry 0's failures, then entry 1's, and so on.
  ghost function ExpectFailuresUpTo(es: seq<ExpectEntry>, doc: Json, k: nat): seq<Failure>
    requires k <= |es| decreases k
  {
    if k == 0 then [] else ExpectFailuresUpTo(es, doc, k - 1) + ExpectEntryFailures(es[k - 1], doc)
  }

  // ---------------------------------------------------------------------------------------------------------
  // THE ANSWER. All failures that the `expect` entries `es` give for the document `doc`, in entry order and
  // then in target order. This is the value that `Api.CheckExpect` is proved to return. The other kinds do
  // not interact with `expect`, so their failures are separate lists.
  // ---------------------------------------------------------------------------------------------------------
  ghost function ExpectFailures(es: seq<ExpectEntry>, doc: Json): seq<Failure> {
    ExpectFailuresUpTo(es, doc, |es|)
  }

  // =========================================================================================================
  // 13. MATCHES (CNS-010, CNS-017)
  // =========================================================================================================
  //
  // A `matches` entry has the same context and target queries as an allowed-values entry, and it has a pattern.
  // A target node passes when it holds a string that the pattern matches in full (CNS-010). Each other target
  // node gives one failure at its location. Each target location occurs once in `Targets`, so a target that two
  // context nodes select gives at most one failure (CNS-017).
  //
  // This file defines three forms of pattern, and no other form. `Parser.ParsePattern` gives each pattern text
  // one of these forms, or an error. The parser is not part of what is proved.
  //
  // Example: the pattern text `[0-9a-fA-F]{64}` becomes
  //
  //     PItems([ Item(CharClass(false, [Range('0', '9'), Range('a', 'f'), Range('A', 'F')]), 64, Some(64)) ])
  //
  // A string matches it when it has 64 characters and each character is a hexadecimal digit.

  // A range of characters, from `lo` to `hi`. The two ends are in the range. A `char` is a Unicode code point,
  // so `<=` on two characters compares code points. One character `c` is the range from `c` to `c`.
  datatype Range = Range(lo: char, hi: char)

  // A character test. A character is in a class with `negated` false when one range holds it. A character is in
  // a class with `negated` true when no range holds it.
  datatype CharClass = CharClass(negated: bool, ranges: seq<Range>)

  // One item of a class sequence: a character test with a minimum count and an optional maximum count. An absent
  // maximum gives no upper limit.
  datatype Item = Item(cls: CharClass, min: nat, max: Option<nat>)

  // A pattern:
  //   PItems(items)   a class sequence: a string that divides into one part for each item, in order
  //   PTrimmedLine    the pattern text `[^ \t\n\r](.*[^ \t\n\r])?`
  //   PFragment       the pattern text `(([0-9a-zA-Z._~/?!$&'()*+;=:@-]|,)|%[0-9A-F][0-9A-F])+`
  datatype Pattern = PItems(items: seq<Item>) | PTrimmedLine | PFragment

  // Whether one range of a list holds the character.
  ghost predicate InRanges(rs: seq<Range>, c: char) {
    exists i :: 0 <= i < |rs| && rs[i].lo <= c <= rs[i].hi
  }

  // Whether a character is in a class.
  ghost predicate InClass(cls: CharClass, c: char) {
    InRanges(cls.ranges, c) != cls.negated
  }

  // Whether each character of a string is in a class.
  ghost predicate AllInClass(cls: CharClass, s: string) {
    forall i :: 0 <= i < |s| ==> InClass(cls, s[i])
  }

  // Whether an item permits a part of k characters.
  ghost predicate CountOk(it: Item, k: nat) {
    it.min <= k && (it.max.None? || k <= it.max.v)
  }

  // Whether a string matches a class sequence in full (CNS-010): the string divides into one part for each item,
  // in order. The part of an item holds only characters of its class, and the item permits its length. No item
  // and the empty string match.
  //
  // The definition permits each division (`exists k`). Thus it does not depend on a greedy or a lazy reading of
  // a count.
  //
  // Example: for the two items `[+-]?` and `[0-9]+`, the string "-12" divides into "-" and "12", so it matches.
  // The string "-" has the divisions "-", "" and "", "-". The second item does not permit the empty part, and
  // "-" is not a digit. No division passes, so "-" does not match.
  ghost predicate ItemsMatch(items: seq<Item>, s: string) decreases |items| {
    if |items| == 0 then |s| == 0
    else exists k: nat :: k <= |s| && CountOk(items[0], k) && AllInClass(items[0].cls, s[..k])
                          && ItemsMatch(items[1..], s[k..])
  }

  // Whether the first k characters of a string are a part that the first item permits, and the rest of the
  // string matches the other items. This is the condition of `ItemsMatch` for one division, with a name.
  ghost predicate SplitOk(items: seq<Item>, s: string, k: nat) requires |items| > 0 {
    k <= |s| && CountOk(items[0], k) && AllInClass(items[0].cls, s[..k]) && ItemsMatch(items[1..], s[k..])
  }

  // `ItemsMatch` for one item or more, stated with `SplitOk`, as a lemma (not compiled). Impl.dfy and
  // SpecProps.dfy use this form.
  lemma ItemsMatchSplit(items: seq<Item>, s: string)
    requires |items| > 0
    ensures ItemsMatch(items, s) <==> exists k: nat :: SplitOk(items, s, k)
  {
    if ItemsMatch(items, s) {
      var k: nat :| k <= |s| && CountOk(items[0], k) && AllInClass(items[0].cls, s[..k])
                    && ItemsMatch(items[1..], s[k..]);
      assert SplitOk(items, s, k);
    }
    if exists k: nat :: SplitOk(items, s, k) {
      var k: nat :| SplitOk(items, s, k);
      assert k <= |s| && CountOk(items[0], k) && AllInClass(items[0].cls, s[..k])
             && ItemsMatch(items[1..], s[k..]);
    }
  }

  // The classes and the item sequences of `PTrimmedLine`. `NotSpace` is the class `[^ \t\n\r]`. `Dot` is the
  // class of `.` in I-Regexp (RFC 9485): each character except line feed and carriage return. The pattern text
  // has an optional group, so it has two alternatives: `[^ \t\n\r]` alone, and `[^ \t\n\r].*[^ \t\n\r]`. The
  // constants below are values that a program reads: the checker gives the two item sequences to its matcher.
  const NotSpace: CharClass := CharClass(true, [Range(' ', ' '), Range('\t', '\t'), Range('\n', '\n'), Range('\r', '\r')])
  const Dot: CharClass := CharClass(true, [Range('\n', '\n'), Range('\r', '\r')])
  const TrimmedShort: seq<Item> := [Item(NotSpace, 1, Some(1))]
  const TrimmedLong: seq<Item> := [Item(NotSpace, 1, Some(1)), Item(Dot, 0, None), Item(NotSpace, 1, Some(1))]

  // Whether a string matches `PTrimmedLine`: it matches one of the two alternatives.
  ghost predicate TrimmedLineMatch(s: string) {
    ItemsMatch(TrimmedShort, s) || ItemsMatch(TrimmedLong, s)
  }

  // The classes of `PFragment`. `FragmentChar` is the class `[0-9a-zA-Z._~/?!$&'()*+;=:@,-]`: the class of the
  // pattern text, and the comma of its second alternative. `UpperHex` is the class `[0-9A-F]`.
  const FragmentChar: CharClass := CharClass(false, [
    Range('0', '9'), Range('a', 'z'), Range('A', 'Z'), Range('.', '.'), Range('_', '_'), Range('~', '~'),
    Range('/', '/'), Range('?', '?'), Range('!', '!'), Range('$', '$'), Range('&', '&'), Range('\'', '\''),
    Range('(', '('), Range(')', ')'), Range('*', '*'), Range('+', '+'), Range(';', ';'), Range('=', '='),
    Range(':', ':'), Range('@', '@'), Range(',', ','), Range('-', '-')])
  const UpperHex: CharClass := CharClass(false, [Range('0', '9'), Range('A', 'F')])

  // Whether a string divides into tokens, with no character left. A token is one character of `FragmentChar`,
  // or `%` and two characters of `UpperHex`. The empty string divides into no token.
  ghost predicate FragmentTokens(s: string) decreases |s| {
    |s| == 0
    || (InClass(FragmentChar, s[0]) && FragmentTokens(s[1..]))
    || (|s| >= 3 && s[0] == '%' && InClass(UpperHex, s[1]) && InClass(UpperHex, s[2]) && FragmentTokens(s[3..]))
  }

  // Whether a string matches `PFragment`: it divides into one token or more.
  ghost predicate FragmentMatch(s: string) {
    |s| > 0 && FragmentTokens(s)
  }

  // Whether a pattern matches a string in full (CNS-010).
  ghost predicate PatternMatches(p: Pattern, s: string) {
    match p
    case PItems(items) => ItemsMatch(items, s)
    case PTrimmedLine => TrimmedLineMatch(s)
    case PFragment => FragmentMatch(s)
  }

  // One `matches` entry of the manifest, with only the fields that decide failures: `id`, `docContext` and
  // `target` are as in `Entry`, and `pattern` is the parsed pattern.
  datatype MatchesEntry = MatchesEntry(id: Option<string>, docContext: seq<Query>, target: seq<Query>,
                                       pattern: Pattern)

  // The `Entry` that has the queries of a `MatchesEntry`, as `AsEntry` does for a `CardEntry`. Like `AsEntry`,
  // it is a function that a program runs.
  function MatchesAsEntry(e: MatchesEntry): Entry {
    Entry(e.id, e.docContext, e.target, [], true)
  }

  // Whether a target node passes: it holds a string, and the pattern matches that string in full (CNS-010). A
  // node that holds a number, a boolean, null, an array or an object does not pass.
  ghost predicate ValueMatches(p: Pattern, t: Node) {
    t.val.JStr? && PatternMatches(p, t.val.s)
  }

  // One failure for the target node when it does not pass; otherwise none (CNS-010).
  ghost function MatchesTargetFailure(e: MatchesEntry, t: Node): seq<Failure> {
    if ValueMatches(e.pattern, t) then [] else [Failure(e.id, t.path)]
  }

  // The failures of the target nodes of a list, in order.
  ghost function MatchesTargetFailures(e: MatchesEntry, ts: seq<Node>): seq<Failure> decreases |ts| {
    if |ts| == 0 then []
    else MatchesTargetFailures(e, ts[..|ts| - 1]) + MatchesTargetFailure(e, ts[|ts| - 1])
  }

  // All failures of one entry. `Targets` gives each target location once, so a target that two context nodes
  // select gives at most one failure (CNS-017).
  ghost function MatchesEntryFailures(e: MatchesEntry, doc: Json): seq<Failure> {
    MatchesTargetFailures(e, Targets(MatchesAsEntry(e), doc))
  }

  // The failures of the first k entries: entry 0's failures, then entry 1's, and so on.
  ghost function MatchesFailuresUpTo(es: seq<MatchesEntry>, doc: Json, k: nat): seq<Failure>
    requires k <= |es| decreases k
  {
    if k == 0 then [] else MatchesFailuresUpTo(es, doc, k - 1) + MatchesEntryFailures(es[k - 1], doc)
  }

  // ---------------------------------------------------------------------------------------------------------
  // THE ANSWER. All failures that the `matches` entries `es` give for the document `doc`, in entry order and
  // then in target order. This is the value that `Api.CheckMatches` is proved to return. The other kinds do
  // not interact with `matches`, so their failures are separate lists.
  // ---------------------------------------------------------------------------------------------------------
  ghost function MatchesFailures(es: seq<MatchesEntry>, doc: Json): seq<Failure> {
    MatchesFailuresUpTo(es, doc, |es|)
  }
}
