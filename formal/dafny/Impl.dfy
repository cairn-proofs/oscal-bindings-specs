/*
 * ===========================================================================================================
 * The program that computes the failures, and the proof that it is right
 * ===========================================================================================================
 *
 * Spec.dfy DEFINES the failures of a document. This file COMPUTES them. Read Spec.dfy first: this file
 * follows the same sections in the same order, and each method here has the name of a Spec definition with
 * an `I` (for implementation) at the end. For example, `DedupI` computes what `Dedup` defines.
 *
 * THE ONE IDEA TO HOLD ON TO
 *
 * Every method carries a line of the form
 *
 *     ensures out == SpecDefinition(...)
 *
 * Dafny proves that line for every possible input before it compiles anything. So whatever a method does
 * inside, its result equals the Spec definition. You do not need to trust the loops below: you need only
 * read the `ensures` lines.
 *
 * WHY THE CODE DIFFERS FROM THE SPEC
 *
 * Spec.dfy is written to be easy to read, not fast. The spec joins lists with `+`, searches a list again for
 * every node, and applies every query to every node of the document. A direct copy of it takes time that
 * grows as the square of the document size or worse. The program here has the same results and a time that
 * grows with the size of the document. Where the program works differently from the spec, Dafny needs help to
 * see that the results are equal; that help is the `invariant`, `assert` and `lemma` lines. Five places
 * differ in a real way, and they are where the proof carries information:
 *
 *   1. Growable arrays (`Buf` in Data.dfy) collect results one item at a time, where the spec joins lists.
 *   2. DescSelInto  walks the descendants and applies a selector as it goes, instead of building the list
 *                 of all descendants first (the spec's `Visit`).
 *   3. DedupI     remembers the locations it has seen in a hash table (`HTable` in Data.dfy) instead of
 *                 searching the list again.
 *   4. QIndex     walks the document once and keeps, for each member name that a context query starts with,
 *                 the nodes of that member. The spec applies each such query to every node of the document.
 *   5. CheckAllowedValues  builds a table from each location to the entries that select it, once, instead
 *                 of asking every entry again for every node (the spec's `Applicable`).
 *
 * Everywhere else the program mirrors the spec almost line by line, and the proof is short.
 *
 * HOW TO READ THE PROOF NOTATION
 *
 *   method M(x) returns (out)   A procedure with a result `out`. Unlike a ghost function, it is compiled.
 *   function F(x): T            A compiled function (no `ghost`): it is code that runs.
 *   ensures c                   What Dafny proves about the result, for every input.
 *   requires c                  What the caller must guarantee.
 *   while c invariant I { }     A loop. Dafny proves I holds before the loop and after each pass, so I holds
 *                               when the loop ends. Most invariants here say "what I have so far equals the
 *                               spec applied to the first i items".
 *   assert c                    A stepping stone. Dafny proves c and then uses it.
 *   lemma L ensures c { }       A proved fact, used by calling it like a method. It produces no code.
 *   {:opaque} / reveal          Hides a definition from the solver until a proof `reveal`s it. This keeps
 *                               the solver from getting lost in large formulas; it does not change meaning.
 *
 * RECURRING ASSERTS
 *
 * Many loops contain these two lines:
 *
 *     assert ns[..i + 1][..i] == ns[..i];
 *     assert ns[..i + 1][i] == ns[i];
 *
 * They say "the first i+1 items, minus the last, are the first i items" and "the last of the first i+1 items
 * is item i". That is obvious to a person, but Dafny needs it spelled out to connect the loop, which walks
 * forward, to the spec, which is written from the last item (see "A pattern that repeats" in Spec.dfy).
 */

include "Spec.dfy"
include "Data.dfy"

module Impl {
  import opened Spec
  import D = Data

  // A node to fill the unused cells of a growable array. It is never read.
  const dummy: Node := Node([], JNull)

  // ---------------------------------------------------------------------------------------------------------
  // Lookup of an object member (Spec section 4: FindKey, Lookup)
  // ---------------------------------------------------------------------------------------------------------

  // Walks the members from the front and returns the first one named k.
  // Invariant: the answer for all members equals the answer for the members not yet looked at.
  method FindKeyI(ms: seq<Member>, k: string) returns (r: Option<Json>)
    ensures r == FindKey(ms, k)
  {
    var i := 0;
    while i < |ms|
      invariant 0 <= i <= |ms|
      invariant FindKey(ms, k) == FindKey(ms[i..], k)
    {
      if ms[i].key == k {
        assert ms[i..][0].key == k;
        return Some(ms[i].value);
      }
      assert ms[i..][1..] == ms[i + 1..];
      i := i + 1;
    }
    assert ms[i..] == [];
    return None;
  }

  // The member k of a value, if the value is an object.
  method LookupI(j: Json, k: string) returns (r: Option<Json>)
    ensures r == Lookup(j, k)
  {
    if j.JObj? { r := FindKeyI(j.members, k); } else { r := None; }
  }

  // ---------------------------------------------------------------------------------------------------------
  // Children (Spec section 4: Children)
  // ---------------------------------------------------------------------------------------------------------

  // The children of a node, added to a growable array one at a time. Invariant: after i passes, the array
  // holds the first i children.
  method {:isolate_assertions} ChildrenI(n: Node) returns (out: seq<Node>)
    ensures out == Children(n)
  {
    var b := new D.Buf<Node>(dummy);
    match n.val {
      case JArr(xs) =>
        var i := 0;
        while i < |xs|
          invariant 0 <= i <= |xs| && b.Valid() && fresh(b.Repr) && b.Seq() == ArrNodes(n.path, xs, i)
        { b.Push(Node(n.path + [SIdx(i)], xs[i])); i := i + 1; }
      case JObj(ms) =>
        var i := 0;
        while i < |ms|
          invariant 0 <= i <= |ms| && b.Valid() && fresh(b.Repr) && b.Seq() == ObjNodes(n.path, ms, i)
        { b.Push(Node(n.path + [SKey(ms[i].key)], ms[i].value)); i := i + 1; }
      case _ =>
    }
    out := b.ToSeq();
  }

  // ---------------------------------------------------------------------------------------------------------
  // Filters (Spec section 5: OperandValue, JEq, CmpEq, EvalLog, FilterNodes)
  //
  // These mirror the spec one to one. The only difference is that `||` and `&&` stop early when the left side
  // already decides the answer, which gives the same result.
  // ---------------------------------------------------------------------------------------------------------
  method OperandValueI(o: Operand, cur: Node) returns (r: Option<Json>)
    ensures r == OperandValue(o, cur)
  {
    match o {
      case OLit(s) => r := Some(JStr(s));
      case ORel(k) => r := LookupI(cur.val, k);
    }
  }

  function JEqI(a: Json, b: Json): bool
    ensures JEqI(a, b) == JEq(a, b)
  {
    match a
    case JNull => b.JNull?
    case JBool(x) => b.JBool? && x == b.b
    case JNum(x) => b.JNum? && x == b.lexeme
    case JStr(x) => b.JStr? && x == b.s
    case _ => false
  }

  function CmpEqI(a: Option<Json>, b: Option<Json>): bool
    ensures CmpEqI(a, b) == CmpEq(a, b)
  {
    match (a, b)
    case (None, None) => true
    case (Some(x), Some(y)) => JEqI(x, y)
    case _ => false
  }

  method EvalLogI(e: LogExpr, cur: Node) returns (r: bool)
    ensures r == EvalLog(e, cur)
    decreases e
  {
    match e {
      case LOr(l, rr) =>
        r := EvalLogI(l, cur);
        if !r { r := EvalLogI(rr, cur); }
      case LAnd(l, rr) =>
        r := EvalLogI(l, cur);
        if r { r := EvalLogI(rr, cur); }
      case LNot(x) =>
        r := EvalLogI(x, cur);
        r := !r;
      case LExists(k) =>
        var v := LookupI(cur.val, k);
        r := v.Some?;
      case LEq(a, b) =>
        var va := OperandValueI(a, cur);
        var vb := OperandValueI(b, cur);
        r := CmpEqI(va, vb);
    }
  }

  // Keeps the nodes for which the filter is true. Invariant: the array holds the spec's answer for the first
  // i nodes.
  method {:isolate_assertions} FilterNodesI(f: LogExpr, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == FilterNodes(f, ns)
  {
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && fresh(b.Repr) && b.Seq() == FilterNodes(f, ns[..i])
    {
      var t := EvalLogI(f, ns[i]);
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      if t { b.Push(ns[i]); }
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  // ---------------------------------------------------------------------------------------------------------
  // Selectors, segments and queries (Spec section 5: ApplySel, ApplySeg, RunQuery)
  //
  // Each `...Into` method adds its results to a growable array. The spec joins lists with `+`.
  // ---------------------------------------------------------------------------------------------------------
  method ApplySelI(s: Selector, n: Node) returns (out: seq<Node>)
    ensures out == ApplySel(s, n)
  {
    match s {
      case SelName(k) =>
        var v := LookupI(n.val, k);
        match v {
          case Some(x) => out := [Node(n.path + [SKey(k)], x)];
          case None => out := [];
        }
      case SelWild => out := ChildrenI(n);
      case SelIndex(i) =>
        if n.val.JArr? && i < |n.val.items| { out := [Node(n.path + [SIdx(i)], n.val.items[i])]; } else { out := []; }
      case SelFilter(f) =>
        var cs := ChildrenI(n);
        out := FilterNodesI(f, cs);
    }
  }

  // A selector applied to a list of nodes joins the results for each node. These two facts let a loop add the
  // results one node at a time.
  lemma ApplySelAllOne(s: Selector, x: Node)
    ensures ApplySelAll(s, [x]) == ApplySel(s, x)
  {
    assert [x][..0] == [];
    assert [x][..1 - 1] == [];
  }

  lemma ApplySelAllConcat(s: Selector, a: seq<Node>, b: seq<Node>)
    ensures ApplySelAll(s, a + b) == ApplySelAll(s, a) + ApplySelAll(s, b)
    decreases |b|
  {
    if |b| == 0 {
      assert a + b == a;
    } else {
      var b' := b[..|b| - 1];
      ApplySelAllConcat(s, a, b');
      assert (a + b)[..|a + b| - 1] == a + b';
      assert (a + b)[|a + b| - 1] == b[|b| - 1];
    }
  }

  method {:isolate_assertions} ApplySelAllI(s: Selector, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == ApplySelAll(s, ns)
  {
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && fresh(b.Repr) && b.Seq() == ApplySelAll(s, ns[..i])
    {
      var r := ApplySelI(s, ns[i]);
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      b.AppendSeq(r);
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  // The selector s applied to a node and to every node below it, added to `out`. The spec first builds the list
  // of all these nodes (Visit) and then applies s to each. This method applies s as it walks, and builds no list.
  // Dafny proves that the result is the same.
  method {:isolate_assertions} DescSelInto(s: Selector, p: Path, j: Json, out: D.Buf<Node>)
    requires out.Valid()
    modifies out.Repr
    ensures out.Valid() && fresh(out.Repr - old(out.Repr)) && out.Seq() == old(out.Seq()) + ApplySelAll(s, VisitJ(p, j))
    decreases j
  {
    ghost var s0 := out.Seq();
    ghost var r0 := out.Repr;
    var r := ApplySelI(s, Node(p, j));
    out.AppendSeq(r);
    ApplySelAllOne(s, Node(p, j));
    match j {
      case JArr(xs) =>
        var i := 0;
        while i < |xs|
          invariant 0 <= i <= |xs| && out.Valid() && fresh(out.Repr - r0)
          invariant out.Seq() == s0 + ApplySel(s, Node(p, j)) + ApplySelAll(s, VisitArr(p, xs, i))
        {
          DescSelInto(s, p + [SIdx(i)], xs[i], out);
          ApplySelAllConcat(s, VisitArr(p, xs, i), VisitJ(p + [SIdx(i)], xs[i]));
          i := i + 1;
        }
        ApplySelAllConcat(s, [Node(p, j)], VisitArr(p, xs, |xs|));
      case JObj(ms) =>
        var i := 0;
        while i < |ms|
          invariant 0 <= i <= |ms| && out.Valid() && fresh(out.Repr - r0)
          invariant out.Seq() == s0 + ApplySel(s, Node(p, j)) + ApplySelAll(s, VisitObj(p, ms, i))
        {
          DescSelInto(s, p + [SKey(ms[i].key)], ms[i].value, out);
          ApplySelAllConcat(s, VisitObj(p, ms, i), VisitJ(p + [SKey(ms[i].key)], ms[i].value));
          i := i + 1;
        }
        ApplySelAllConcat(s, [Node(p, j)], VisitObj(p, ms, |ms|));
      case _ =>
    }
  }

  // One segment applied to a node, added to `out`.
  method ApplySegInto(g: Segment, n: Node, out: D.Buf<Node>)
    requires out.Valid()
    modifies out.Repr
    ensures out.Valid() && fresh(out.Repr - old(out.Repr)) && out.Seq() == old(out.Seq()) + ApplySeg(g, n)
  {
    match g {
      case Child(s) =>
        var r := ApplySelI(s, n);
        out.AppendSeq(r);
      case Desc(s) =>
        DescSelInto(s, n.path, n.val, out);
        assert Visit(n) == VisitJ(n.path, n.val);
    }
  }

  method {:isolate_assertions} ApplySegAllI(g: Segment, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == ApplySegAll(g, ns)
  {
    if |ns| == 0 { return []; }
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && fresh(b.Repr) && b.Seq() == ApplySegAll(g, ns[..i])
    {
      ApplySegInto(g, ns[i], b);
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  // Applies the segments of a query one after another.
  // Invariant: running the remaining segments on `out` gives the same result as running the whole query on
  // the start nodes.
  method RunQueryI(q: Query, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == RunQuery(q, ns)
  {
    out := ns;
    var i := 0;
    while i < |q|
      invariant 0 <= i <= |q| && RunQuery(q, ns) == RunQuery(q[i..], out)
    {
      out := ApplySegAllI(q[i], out);
      assert q[i..][1..] == q[i + 1..];
      i := i + 1;
    }
    assert q[i..] == [];
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-006: union of nodes, each location once (Spec section 6: Dedup, RunAll)
  //
  // The spec checks each node against the locations of the list built so far. The program keeps a hash table
  // of the locations already kept, so the check takes constant time. The hash value of a location is a number
  // that depends on the location. Dafny proves the result for ANY hash function: a poor function only makes
  // the lookup slower.
  // ---------------------------------------------------------------------------------------------------------

  const MOD: nat := 1_000_000_007

  // A number for one step of a location. A name gives its length and its first character. An index gives itself.
  function SegHash(g: Seg): nat {
    match g
    case SIdx(i) => 2 * (i % MOD)
    case SKey(k) =>
      if |k| == 0 then 1
      else 2 * ((|k| + 31 * (k[0] as int)) % MOD) + 1
  }

  // A number for a location: the numbers of its steps, combined from the first step to the last.
  ghost function HashPath(p: Path): nat decreases |p| {
    if |p| == 0 then 0 else (HashPath(p[..|p| - 1]) * 1_000_003 + SegHash(p[|p| - 1])) % MOD
  }

  method HashPathI(p: Path) returns (h: nat)
    ensures h == HashPath(p)
  {
    h := 0;
    var i := 0;
    while i < |p|
      invariant 0 <= i <= |p| && h == HashPath(p[..i])
    {
      assert p[..i + 1][..i] == p[..i];
      assert p[..i + 1][i] == p[i];
      h := (h * 1_000_003 + SegHash(p[i])) % MOD;
      i := i + 1;
    }
    assert p[..i] == p;
  }

  // A fact about sets that the solver does not find by itself: adding a node to the end of a list adds
  // exactly its location to the set of locations.
  lemma PathsOfSnoc(ns: seq<Node>, x: Node)
    ensures PathsOf(ns + [x]) == PathsOf(ns) + {x.path}
  {
    var lhs := PathsOf(ns + [x]);
    var rhs := PathsOf(ns) + {x.path};
    forall p ensures p in lhs <==> p in rhs {
      if p in lhs {
        var n :| n in ns + [x] && n.path == p;
        if n == x { } else { assert n in ns; }
      }
      if p in rhs {
        if p == x.path { assert x in ns + [x]; }
        else { var n :| n in ns && n.path == p; assert n in ns + [x]; }
      }
    }
  }

  // A list of at most one node has no repeat.
  lemma DedupSmall(ns: seq<Node>)
    requires |ns| <= 1
    ensures Dedup(ns) == ns
  {
    if |ns| == 1 {
      assert ns[..0] == [];
      assert Dedup(ns[..0]) == [];
    }
  }

  // Removes repeated locations, keeping the first node of each.
  // Invariants: the array holds the spec's Dedup of the first i nodes, and the table holds exactly the
  // locations in the array. The second invariant is why one table lookup gives the same answer as the spec's
  // search.
  method DedupI(ns: seq<Node>) returns (out: seq<Node>)
    ensures out == Dedup(ns)
  {
    // A list of at most one node has no repeat. Most lists of the checker are of this kind.
    if |ns| <= 1 {
      DedupSmall(ns);
      return ns;
    }
    var tbl := new D.HTable<Path, bool>(HashPath, [], 2 * |ns| + 1);
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    assert ns[..0] == [];
    assert Dedup([]) == [];
    while i < |ns|
      invariant 0 <= i <= |ns|
      invariant tbl.Valid() && fresh(tbl.Repr) && b.Valid() && fresh(b.Repr) && tbl.Repr !! b.Repr
      invariant b.Seq() == Dedup(ns[..i])
      invariant tbl.m.Keys == PathsOf(b.Seq())
    {
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      ghost var d := Dedup(ns[..i]);
      assert Dedup(ns[..i + 1]) == (if ns[i].path in PathsOf(d) then d else d + [ns[i]]);
      var h := HashPathI(ns[i].path);
      var g := tbl.Get(ns[i].path, h);
      assert (ns[i].path in PathsOf(d)) == (ns[i].path in tbl.m);
      if g.Nothing? {
        PathsOfSnoc(b.Seq(), ns[i]);
        b.Push(ns[i]);
        tbl.Put(ns[i].path, h, true);
        assert b.Seq() == d + [ns[i]];
      } else {
        assert b.Seq() == d;
      }
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  method RunAllI(qs: seq<Query>, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == RunAll(qs, ns)
  {
    out := [];
    var i := 0;
    while i < |qs|
      invariant 0 <= i <= |qs| && out == RunAll(qs[..i], ns)
    {
      var r := RunQueryI(qs[i], ns);
      assert qs[..i + 1][..i] == qs[..i];
      assert qs[..i + 1][i] == qs[i];
      out := out + r;
      i := i + 1;
    }
    assert qs[..i] == qs;
  }

  lemma ApplySegAllOne(g: Segment, n: Node)
    ensures ApplySegAll(g, [n]) == ApplySeg(g, n)
  {
    assert [n][..0] == [];
  }

  // ---------------------------------------------------------------------------------------------------------
  // The index of member names
  //
  // A context query that starts with `..['k']` selects, in the order of Visit, the member k of every object of
  // the document. The spec gets it by applying `['k']` to every node of the document, once for each query.
  // The manifest has about 90 such queries, so that costs about 90 walks of the document. The program instead
  // walks the document ONCE, and collects the nodes of every member name that some query starts with. A query
  // then reads its nodes from the index.
  // ---------------------------------------------------------------------------------------------------------

  // A number for a string: its characters, combined from the first to the last.
  ghost function HashStr(s: string): nat decreases |s| {
    if |s| == 0 then 0 else (HashStr(s[..|s| - 1]) * 1_000_003 + ((s[|s| - 1] as int) % MOD)) % MOD
  }

  method HashStrI(s: string) returns (h: nat)
    ensures h == HashStr(s)
  {
    h := 0;
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s| && h == HashStr(s[..i])
    {
      assert s[..i + 1][..i] == s[..i];
      assert s[..i + 1][i] == s[i];
      h := (h * 1_000_003 + ((s[i] as int) % MOD)) % MOD;
      i := i + 1;
    }
    assert s[..i] == s;
  }

  // The nodes of one member name, as a linked list with the last node first. Adding a node takes constant time.
  // A `seq` would be copied on each addition (in JavaScript and Python), and one name can have very many nodes.
  datatype Chain = Empty | Link(last: Node, front: Chain)

  // The nodes of a chain, in the order in which they were added.
  ghost function ChainSeq(c: Chain): seq<Node> decreases c {
    match c
    case Empty => []
    case Link(n, f) => ChainSeq(f) + [n]
  }

  // The same, as code. The first loop counts the nodes. The second fills an array from its end.
  method {:isolate_assertions} ChainSeqI(c: Chain) returns (out: seq<Node>)
    ensures out == ChainSeq(c)
  {
    var count: nat := 0;
    var rest := c;
    while rest.Link?
      invariant |ChainSeq(c)| == count + |ChainSeq(rest)|
      decreases rest
    {
      count := count + 1;
      rest := rest.front;
    }
    if count == 0 { return []; }
    var a := new Node[count](_ => dummy);
    var i: nat := count;
    rest := c;
    while rest.Link?
      invariant i <= a.Length && |ChainSeq(rest)| == i
      invariant ChainSeq(c) == ChainSeq(rest) + a[i..]
      decreases rest
    {
      ghost var tail := a[i..];
      i := i - 1;
      a[i] := rest.last;
      assert a[i..] == [rest.last] + tail;
      AppendAssoc(ChainSeq(rest.front), [rest.last], tail);
      rest := rest.front;
    }
    assert a[0..] == a[..];
    out := a[..];
  }

  // The nodes that the index holds for the member name k. A name with no node has no entry in the table.
  ghost function Held(ix: D.HTable<string, Chain>, k: string): seq<Node> reads ix {
    if k in ix.m then ChainSeq(ix.m[k]) else []
  }

  // The node that `['k']` selects from an object with members ms at location p, if any.
  ghost function SelPart(k: string, ms: seq<Member>, p: Path): seq<Node> {
    match FindKey(ms, k)
    case Some(v) => [Node(p + [SKey(k)], v)]
    case None => []
  }

  // The member named k is found exactly when some member has that name.
  lemma FindKeySome(ms: seq<Member>, k: string)
    ensures FindKey(ms, k).Some? <==> exists j :: 0 <= j < |ms| && ms[j].key == k
    decreases |ms|
  {
    if |ms| > 0 {
      FindKeySome(ms[1..], k);
      if ms[0].key != k {
        if exists j :: 0 <= j < |ms| && ms[j].key == k {
          var j :| 0 <= j < |ms| && ms[j].key == k;
          assert j >= 1 && ms[1..][j - 1] == ms[j];
        }
      }
    }
  }

  // The first member named k of ms is the first member named k of the members before the last, or else the last.
  lemma FindKeySnoc(ms: seq<Member>, k: string)
    requires |ms| > 0
    ensures FindKey(ms, k) ==
      (match FindKey(ms[..|ms| - 1], k)
       case Some(v) => Some(v)
       case None => if ms[|ms| - 1].key == k then Some(ms[|ms| - 1].value) else None)
    decreases |ms|
  {
    var pre := ms[..|ms| - 1];
    if |ms| == 1 {
      assert pre == [];
    } else {
      FindKeySnoc(ms[1..], k);
      assert ms[1..][..|ms[1..]| - 1] == pre[1..];
      assert pre[0] == ms[0];
    }
  }

  // The node that the member i adds to the nodes of the name k: the node of its own name, when no earlier member
  // has that name.
  ghost function Piece(k: string, ms: seq<Member>, i: nat, p: Path): seq<Node> requires i < |ms| {
    if ms[i].key == k && (forall j :: 0 <= j < i ==> ms[j].key != k) then [Node(p + [SKey(k)], ms[i].value)] else []
  }

  // Adding the member i to the members before it adds that piece.
  lemma SelPartStep(k: string, ms: seq<Member>, i: nat, p: Path)
    requires i < |ms|
    ensures SelPart(k, ms[..i + 1], p) == SelPart(k, ms[..i], p) + Piece(k, ms, i, p)
  {
    FindKeySnoc(ms[..i + 1], k);
    FindKeySome(ms[..i], k);
    assert ms[..i + 1][..i] == ms[..i];
    assert ms[..i + 1][i] == ms[i];
    assert forall j :: 0 <= j < i ==> ms[..i][j] == ms[j];
  }

  // Whether no member before the member i has the name of the member i.
  method NoEarlierKeyI(ms: seq<Member>, i: nat) returns (b: bool)
    requires i < |ms|
    ensures b == (forall j :: 0 <= j < i ==> ms[j].key != ms[i].key)
  {
    var j := 0;
    while j < i
      invariant 0 <= j <= i && forall t :: 0 <= t < j ==> ms[t].key != ms[i].key
    {
      if ms[j].key == ms[i].key { return false; }
      j := j + 1;
    }
    return true;
  }

  // Adds the node of the member i of an object, when its name is one that `need` lists and no earlier member has
  // that name.
  method {:isolate_assertions} IndexMember(p: Path, ms: seq<Member>, i: nat, need: D.HTable<string, bool>, ix: D.HTable<string, Chain>)
    requires i < |ms|
    requires need.Valid() && need.hf == HashStr && ix.Valid() && ix.hf == HashStr && need.Repr !! ix.Repr
    modifies ix.Repr
    ensures ix.Valid() && ix.Repr == old(ix.Repr)
    ensures forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Piece(k, ms, i, p)
  {
    var key := ms[i].key;
    var h := HashStrI(key);
    var nd := need.Get(key, h);
    if nd.Just? {
      var first := NoEarlierKeyI(ms, i);
      if first {
        var g := ix.Get(key, h);
        var cur := if g.Just? then g.v else Empty;
        var added := Node(p + [SKey(key)], ms[i].value);
        assert ChainSeq(cur) == Held(ix, key);
        ghost var m0 := ix.m;
        ix.Put(key, h, Link(added, cur));
        assert ix.m == m0[key := Link(added, cur)];
        assert Piece(key, ms, i, p) == [added];
        assert Held(ix, key) == old(Held(ix, key)) + [added];
        forall k | k in need.m
          ensures Held(ix, k) == old(Held(ix, k)) + Piece(k, ms, i, p)
        {
          if k != key {
            assert Piece(k, ms, i, p) == [];
            assert Held(ix, k) == old(Held(ix, k));
          }
        }
      } else {
        forall k | k in need.m
          ensures Held(ix, k) == old(Held(ix, k)) + Piece(k, ms, i, p)
        {
          assert Piece(k, ms, i, p) == [];
        }
      }
    } else {
      forall k | k in need.m
        ensures Held(ix, k) == old(Held(ix, k)) + Piece(k, ms, i, p)
      {
        assert k != key;
        assert Piece(k, ms, i, p) == [];
      }
    }
  }

  // Adds, for each name that `need` lists, the node of the first member with that name of an object.
  method {:isolate_assertions} IndexMembers(p: Path, ms: seq<Member>, need: D.HTable<string, bool>, ix: D.HTable<string, Chain>)
    requires need.Valid() && need.hf == HashStr && ix.Valid() && ix.hf == HashStr && need.Repr !! ix.Repr
    modifies ix.Repr
    ensures ix.Valid() && ix.Repr == old(ix.Repr)
    ensures forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + SelPart(k, ms, p)
  {
    var i := 0;
    while i < |ms|
      invariant 0 <= i <= |ms| && ix.Valid() && ix.Repr == old(ix.Repr)
      invariant forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + SelPart(k, ms[..i], p)
    {
      IndexMember(p, ms, i, need, ix);
      forall k | k in need.m
        ensures Held(ix, k) == old(Held(ix, k)) + SelPart(k, ms[..i + 1], p)
      {
        SelPartStep(k, ms, i, p);
        AppendAssoc(old(Held(ix, k)), SelPart(k, ms[..i], p), Piece(k, ms, i, p));
      }
      i := i + 1;
    }
    assert ms[..i] == ms;
  }

  // What `['k']` selects from a node is the part of the members that SelPart gives, for an object.
  lemma ApplySelIsPart(k: string, p: Path, j: Json)
    ensures ApplySel(SelName(k), Node(p, j)) == (if j.JObj? then SelPart(k, j.members, p) else [])
  {}

  // The nodes that `['k']` selects from a list of nodes. This is `ApplySelAll` for a name, with a definition that the
  // solver does not unfold on its own. The lemmas below give the few facts that the proofs need.
  ghost function {:opaque} Delta(k: string, ns: seq<Node>): seq<Node> { ApplySelAll(SelName(k), ns) }

  lemma DeltaDef(k: string, ns: seq<Node>)
    ensures Delta(k, ns) == ApplySelAll(SelName(k), ns)
  { reveal Delta(); }

  lemma DeltaConcat(k: string, a: seq<Node>, b: seq<Node>)
    ensures Delta(k, a + b) == Delta(k, a) + Delta(k, b)
  { reveal Delta(); ApplySelAllConcat(SelName(k), a, b); }

  lemma DeltaNode(k: string, n: Node)
    ensures Delta(k, [n]) == ApplySel(SelName(k), n)
  { reveal Delta(); ApplySelAllOne(SelName(k), n); }

  lemma DeltaEmpty(k: string)
    ensures Delta(k, []) == []
  { reveal Delta(); }

  // The nodes of a node and of the nodes below it, split into the node and the nodes below its children.
  lemma VisitArrSnoc(p: Path, xs: seq<Json>, i: nat)
    requires i < |xs|
    ensures VisitArr(p, xs, i + 1) == VisitArr(p, xs, i) + VisitJ(p + [SIdx(i)], xs[i])
  {}

  lemma VisitObjSnoc(p: Path, ms: seq<Member>, i: nat)
    requires i < |ms|
    ensures VisitObj(p, ms, i + 1) == VisitObj(p, ms, i) + VisitJ(p + [SKey(ms[i].key)], ms[i].value)
  {}

  lemma AppendAssoc<T>(a: seq<T>, b: seq<T>, c: seq<T>)
    ensures (a + b) + c == a + (b + c)
  {}

  // The nodes of the members below the elements of an array, for each name that `need` lists.
  method {:isolate_assertions} IndexArrKids(p: Path, j: Json, need: D.HTable<string, bool>, ix: D.HTable<string, Chain>)
    requires j.JArr?
    requires need.Valid() && need.hf == HashStr && ix.Valid() && ix.hf == HashStr && need.Repr !! ix.Repr
    modifies ix.Repr
    ensures ix.Valid() && ix.Repr == old(ix.Repr)
    ensures forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitArr(p, j.items, |j.items|))
    decreases j, 0
  {
    var xs := j.items;
    var i := 0;
    forall k | k in need.m ensures Delta(k, VisitArr(p, xs, 0)) == [] { DeltaEmpty(k); }
    while i < |xs|
      invariant need.Valid() && need.hf == HashStr && ix.hf == HashStr && need.Repr !! ix.Repr
      invariant 0 <= i <= |xs| && ix.Valid() && ix.Repr == old(ix.Repr)
      invariant forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitArr(p, xs, i))
    {
      IndexWalk(p + [SIdx(i)], xs[i], need, ix);
      VisitArrSnoc(p, xs, i);
      forall k | k in need.m
        ensures Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitArr(p, xs, i + 1))
      {
        DeltaConcat(k, VisitArr(p, xs, i), VisitJ(p + [SIdx(i)], xs[i]));
        AppendAssoc(old(Held(ix, k)), Delta(k, VisitArr(p, xs, i)), Delta(k, VisitJ(p + [SIdx(i)], xs[i])));
      }
      i := i + 1;
    }
  }

  // The same for the members of an object.
  method {:isolate_assertions} IndexObjKids(p: Path, j: Json, need: D.HTable<string, bool>, ix: D.HTable<string, Chain>)
    requires j.JObj?
    requires need.Valid() && need.hf == HashStr && ix.Valid() && ix.hf == HashStr && need.Repr !! ix.Repr
    modifies ix.Repr
    ensures ix.Valid() && ix.Repr == old(ix.Repr)
    ensures forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitObj(p, j.members, |j.members|))
    decreases j, 0
  {
    var ms := j.members;
    var i := 0;
    forall k | k in need.m ensures Delta(k, VisitObj(p, ms, 0)) == [] { DeltaEmpty(k); }
    while i < |ms|
      invariant need.Valid() && need.hf == HashStr && ix.hf == HashStr && need.Repr !! ix.Repr
      invariant 0 <= i <= |ms| && ix.Valid() && ix.Repr == old(ix.Repr)
      invariant forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitObj(p, ms, i))
    {
      IndexWalk(p + [SKey(ms[i].key)], ms[i].value, need, ix);
      VisitObjSnoc(p, ms, i);
      forall k | k in need.m
        ensures Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitObj(p, ms, i + 1))
      {
        DeltaConcat(k, VisitObj(p, ms, i), VisitJ(p + [SKey(ms[i].key)], ms[i].value));
        AppendAssoc(old(Held(ix, k)), Delta(k, VisitObj(p, ms, i)), Delta(k, VisitJ(p + [SKey(ms[i].key)], ms[i].value)));
      }
      i := i + 1;
    }
  }

  // Adds to the index, for each name that `need` lists, the nodes of that member in the node and in every node
  // below it. Dafny proves that the added nodes are what the spec's `ApplySelAll(['k'], VisitJ(p, j))` gives.
  method {:isolate_assertions} IndexWalk(p: Path, j: Json, need: D.HTable<string, bool>, ix: D.HTable<string, Chain>)
    requires need.Valid() && need.hf == HashStr && ix.Valid() && ix.hf == HashStr && need.Repr !! ix.Repr
    modifies ix.Repr
    ensures ix.Valid() && ix.Repr == old(ix.Repr)
    ensures forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitJ(p, j))
    decreases j, 1
  {
    ghost var h0 := map k | k in need.m :: Held(ix, k);
    match j {
      case JObj(ms) =>
        IndexMembers(p, ms, need, ix);
        IndexObjKids(p, j, need, ix);
        forall k | k in need.m
          ensures Held(ix, k) == h0[k] + Delta(k, VisitJ(p, j))
        {
          ApplySelIsPart(k, p, j);
          DeltaNode(k, Node(p, j));
          DeltaConcat(k, [Node(p, j)], VisitObj(p, ms, |ms|));
          assert VisitJ(p, j) == [Node(p, j)] + VisitObj(p, ms, |ms|);
          AppendAssoc(h0[k], SelPart(k, ms, p), Delta(k, VisitObj(p, ms, |ms|)));
        }
      case JArr(xs) =>
        IndexArrKids(p, j, need, ix);
        forall k | k in need.m
          ensures Held(ix, k) == h0[k] + Delta(k, VisitJ(p, j))
        {
          ApplySelIsPart(k, p, j);
          DeltaNode(k, Node(p, j));
          DeltaConcat(k, [Node(p, j)], VisitArr(p, xs, |xs|));
          assert VisitJ(p, j) == [Node(p, j)] + VisitArr(p, xs, |xs|);
        }
      case _ =>
        forall k | k in need.m
          ensures Held(ix, k) == h0[k] + Delta(k, VisitJ(p, j))
        {
          ApplySelIsPart(k, p, j);
          DeltaNode(k, Node(p, j));
          assert VisitJ(p, j) == [Node(p, j)];
        }
    }
  }

  // The index of a document for the member names that `need` lists.
  class QIndex {
    var need: D.HTable<string, bool>
    var ix: D.HTable<string, Chain>
    ghost var doc: Json
    ghost var Repr: set<object>

    ghost predicate Valid() reads this, Repr {
      this in Repr && need in Repr && ix in Repr && need.Repr <= Repr && ix.Repr <= Repr && need.Repr !! ix.Repr &&
      need.buckets in Repr && ix.buckets in Repr &&
      this !in need.Repr && this !in ix.Repr &&
      need.Valid() && ix.Valid() && need.hf == HashStr && ix.hf == HashStr &&
      forall k :: k in need.m ==> Held(ix, k) == Delta(k, VisitJ([], doc))
    }

    constructor (need: D.HTable<string, bool>, ix: D.HTable<string, Chain>, ghost doc: Json)
      requires need.Valid() && ix.Valid() && need.hf == HashStr && ix.hf == HashStr && need.Repr !! ix.Repr
      requires forall k :: k in need.m ==> Held(ix, k) == Delta(k, VisitJ([], doc))
      ensures Valid() && this.doc == doc && Repr == {this} + need.Repr + ix.Repr
    {
      this.need := need;
      this.ix := ix;
      this.doc := doc;
      this.Repr := {this} + need.Repr + ix.Repr;
    }

    // The nodes of `['k']` over the whole document, if the index holds them.
    method Find(k: string) returns (found: bool, r: seq<Node>)
      requires Valid()
      ensures found ==> r == ApplySelAll(SelName(k), VisitJ([], doc))
    {
      DeltaDef(k, VisitJ([], doc));
      var h := HashStrI(k);
      var g := need.Get(k, h);
      if g.Just? {
        var v := ix.Get(k, h);
        found := true;
        if v.Just? { r := ChainSeqI(v.v); } else { r := []; }
      } else {
        found := false;
        r := [];
      }
    }
  }

  // The member names that the context queries of the entries start with, as `..['k']`.
  method {:isolate_assertions} BuildQIndexI(es: seq<Entry>, doc: Json) returns (idx: QIndex)
    ensures idx.Valid() && idx.doc == doc && fresh(idx.Repr)
  {
    var nq: nat := 0;
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es|
    {
      nq := nq + |es[i].docContext|;
      i := i + 1;
    }
    var need := new D.HTable<string, bool>(HashStr, [], 2 * nq + 1);
    var ix := new D.HTable<string, Chain>(HashStr, [], 2 * nq + 1);
    i := 0;
    while i < |es|
      invariant 0 <= i <= |es| && need.Valid() && fresh(need.Repr) && need.hf == HashStr
      invariant ix.Valid() && fresh(ix.Repr) && ix.hf == HashStr && ix.m == map[] && need.Repr !! ix.Repr
    {
      var qs: seq<Query> := es[i].docContext;
      var j := 0;
      while j < |qs|
        invariant 0 <= j <= |qs| && need.Valid() && fresh(need.Repr) && need.hf == HashStr && need.Repr !! ix.Repr
        invariant ix.Valid() && fresh(ix.Repr) && ix.hf == HashStr && ix.m == map[]
      {
        if |qs[j]| > 0 && qs[j][0].Desc? && qs[j][0].sel.SelName? {
          var k := qs[j][0].sel.name;
          var h := HashStrI(k);
          need.Put(k, h, true);
        }
        j := j + 1;
      }
      i := i + 1;
    }
    IndexWalk([], doc, need, ix);
    idx := new QIndex(need, ix, doc);
  }

  // A query on the document, with the index. When the query starts with `..['k']` and the index holds k, the
  // first segment is read from the index. Otherwise the query runs as in RunQueryI.
  method RunQueryIdxI(q: Query, doc: Json, idx: QIndex) returns (out: seq<Node>)
    requires idx.Valid() && idx.doc == doc
    ensures out == RunQuery(q, [Node([], doc)])
  {
    if |q| > 0 && q[0].Desc? && q[0].sel.SelName? {
      var found, r := idx.Find(q[0].sel.name);
      if found {
        ApplySegAllOne(q[0], Node([], doc));
        assert Visit(Node([], doc)) == VisitJ([], doc);
        out := RunQueryI(q[1..], r);
        return;
      }
    }
    out := RunQueryI(q, [Node([], doc)]);
  }

  method RunAllIdxI(qs: seq<Query>, doc: Json, idx: QIndex) returns (out: seq<Node>)
    requires idx.Valid() && idx.doc == doc
    ensures out == RunAll(qs, [Node([], doc)])
  {
    out := [];
    var i := 0;
    while i < |qs|
      invariant 0 <= i <= |qs| && out == RunAll(qs[..i], [Node([], doc)])
    {
      var r := RunQueryIdxI(qs[i], doc, idx);
      assert qs[..i + 1][..i] == qs[..i];
      assert qs[..i + 1][i] == qs[i];
      out := out + r;
      i := i + 1;
    }
    assert qs[..i] == qs;
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-007 and CNS-024: context nodes and target nodes (Spec section 7)
  //
  // These mirror the spec directly: run the queries, move locations into the document (Rebase), remove
  // repeats.
  // ---------------------------------------------------------------------------------------------------------
  method ContextNodesI(e: Entry, doc: Json, idx: QIndex) returns (out: seq<Node>)
    requires idx.Valid() && idx.doc == doc
    ensures out == ContextNodes(e, doc)
  {
    var all := RunAllIdxI(e.docContext, doc, idx);
    out := DedupI(all);
  }

  method {:isolate_assertions} RebaseI(c: Node, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == Rebase(c, ns)
  {
    if |ns| == 0 { return []; }
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && fresh(b.Repr) && b.Seq() == Rebase(c, ns[..i])
    {
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      var n := ns[i];
      if |n.path| >= 1 && n.path[0] == SIdx(0) { b.Push(Node(c.path + n.path[1..], n.val)); }
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  method TargetsOfI(e: Entry, c: Node) returns (out: seq<Node>)
    ensures out == TargetsOf(e, c)
  {
    var raw := RunAllI(e.target, [Node([], JArr([c.val]))]);
    var rb := RebaseI(c, raw);
    out := DedupI(rb);
  }

  // The target nodes of an entry, from its context nodes.
  method {:isolate_assertions} TargetsFromI(e: Entry, doc: Json, cs: seq<Node>) returns (out: seq<Node>)
    requires cs == ContextNodes(e, doc)
    ensures out == Targets(e, doc)
  {
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    while i < |cs|
      invariant 0 <= i <= |cs| && b.Valid() && fresh(b.Repr) && b.Seq() == TargetsOfAll(e, cs[..i])
    {
      var t := TargetsOfI(e, cs[i]);
      assert cs[..i + 1][..i] == cs[..i];
      assert cs[..i + 1][i] == cs[i];
      b.AppendSeq(t);
      i := i + 1;
    }
    assert cs[..i] == cs;
    var all := b.ToSeq();
    out := DedupI(all);
  }

  // The table holds, for each location, exactly the entries j < i whose target nodes include it.
  ghost predicate {:opaque} TableUpTo(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat)
    requires i <= |tg|
  {
    forall p, j: nat :: (p in app && j in app[p]) <==> (j < i && p in PathsOf(tg[j]))
  }

  // The same, while the entry i is being added: its first m target nodes are in the table.
  ghost predicate {:opaque} TableMid(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat, m: nat)
    requires i < |tg| && m <= |tg[i]|
  {
    forall p, j: nat :: (p in app && j in app[p]) <==>
      ((j < i && p in PathsOf(tg[j])) || (j == i && p in PathsOf(tg[i][..m])))
  }

  // Unpacks TableUpTo for one location p and one entry j. (The predicate is opaque; see the header.)
  lemma TableAt(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat, p: Path, j: nat)
    requires i <= |tg| && TableUpTo(app, tg, i)
    ensures (p in app && j in app[p]) <==> (j < i && p in PathsOf(tg[j]))
  { reveal TableUpTo(); }

  // The empty table is correct before any entry is added.
  lemma TableEmpty(tg: seq<seq<Node>>)
    ensures TableUpTo(map[], tg, 0)
  { reveal TableUpTo(); }

  // Unpacks TableMid for one location and one entry.
  lemma TableMidAt(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat, m: nat, p: Path, j: nat)
    requires i < |tg| && m <= |tg[i]| && TableMid(app, tg, i, m)
    ensures (p in app && j in app[p]) <==> ((j < i && p in PathsOf(tg[j])) || (j == i && p in PathsOf(tg[i][..m])))
  { reveal TableMid(); }

  // A table that is correct after i entries is also correct "entry i, with 0 of its nodes added".
  lemma TableMidStart(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat)
    requires i < |tg| && TableUpTo(app, tg, i)
    ensures TableMid(app, tg, i, 0)
  {
    reveal TableUpTo();
    reveal TableMid();
    assert tg[i][..0] == [];
    forall p, j: nat ensures (p in app && j in app[p]) <==> ((j < i && p in PathsOf(tg[j])) || (j == i && p in PathsOf(tg[i][..0]))) {
      TableAt(app, tg, i, p, j);
      assert PathsOf(tg[i][..0]) == {};
    }
  }

  // Adding the target node m of the entry i to the table.
  lemma TableMidStep(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat, m: nat, app2: map<Path, seq<nat>>)
    requires i < |tg| && m < |tg[i]| && TableMid(app, tg, i, m)
    requires app2 == app[tg[i][m].path := (if tg[i][m].path in app then app[tg[i][m].path] else []) + [i]]
    ensures TableMid(app2, tg, i, m + 1)
  {
    reveal TableMid();
    var n := tg[i][m];
    assert tg[i][..m + 1] == tg[i][..m] + [n];
    PathsOfSnoc(tg[i][..m], n);
    forall p, j: nat ensures (p in app2 && j in app2[p]) <==>
        ((j < i && p in PathsOf(tg[j])) || (j == i && p in PathsOf(tg[i][..m + 1]))) {
      TableMidAt(app, tg, i, m, p, j);
      if p == n.path {
        assert p in app2 && app2[p] == (if p in app then app[p] else []) + [i];
      } else {
        assert (p in app2) == (p in app) && (p in app ==> app2[p] == app[p]);
      }
    }
  }

  // When all nodes of entry i are added, the table is correct after i + 1 entries.
  lemma TableMidDone(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat)
    requires i < |tg| && TableMid(app, tg, i, |tg[i]|)
    ensures TableUpTo(app, tg, i + 1)
  {
    reveal TableMid();
    reveal TableUpTo();
    assert tg[i][..|tg[i]|] == tg[i];
    forall p, j: nat ensures (p in app && j in app[p]) <==> (j < i + 1 && p in PathsOf(tg[j])) {
      TableMidAt(app, tg, i, |tg[i]|, p, j);
    }
  }

  // Every entry number in the table is a real entry (less than i), so it is safe to look it up.
  lemma TableBound(app: map<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat, p: Path)
    requires i <= |tg| && TableUpTo(app, tg, i) && p in app
    ensures forall j :: j in app[p] ==> j < i
  {
    forall j | j in app[p] ensures j < i { TableAt(app, tg, i, p, j); }
  }

  // Whether some entry in the list S lists the value v. This is the spec's ValueListed, for a list of entry
  // numbers read from the table. The long `assert ... by { }` shows that adding one more entry to the part of
  // S already checked changes the answer exactly as `||` would.
  method ListedI(es: seq<Entry>, S: seq<nat>, v: Option<string>) returns (r: bool)
    requires forall j :: j in S ==> j < |es|
    ensures r == exists j: nat :: j in S && j < |es| && Lists(es[j], v)
  {
    r := false;
    var k := 0;
    while k < |S|
      invariant 0 <= k <= |S|
      invariant r == exists j: nat :: j in S[..k] && j < |es| && Lists(es[j], v)
    {
      assert S[..k + 1][..k] == S[..k];
      assert S[..k + 1][k] == S[k];
      assert S[k] in S;
      if v.Some? && v.v in es[S[k]].values { r := true; }
      assert (exists j: nat :: j in S[..k + 1] && j < |es| && Lists(es[j], v)) <==>
             ((exists j: nat :: j in S[..k] && j < |es| && Lists(es[j], v)) || Lists(es[S[k]], v)) by {
        if exists j: nat :: j in S[..k + 1] && j < |es| && Lists(es[j], v) {
          var j: nat :| j in S[..k + 1] && j < |es| && Lists(es[j], v);
          if j != S[k] { assert j in S[..k]; }
        }
        if Lists(es[S[k]], v) { assert S[k] in S[..k + 1]; }
        if exists j: nat :: j in S[..k] && j < |es| && Lists(es[j], v) {
          var j: nat :| j in S[..k] && j < |es| && Lists(es[j], v);
          assert j in S[..k + 1];
        }
      }
      k := k + 1;
    }
    assert S[..k] == S;
  }

  // The position of the first item of `xs` that equals `x`, or -1.
  method IndexOfI<T(==)>(xs: seq<T>, x: T) returns (j: int)
    ensures -1 <= j < |xs| && (j >= 0 ==> xs[j] == x)
  {
    j := 0;
    while j < |xs|
      invariant 0 <= j <= |xs|
    {
      if xs[j] == x { return j; }
      j := j + 1;
    }
    return -1;
  }

  // Step 1 of the main method: the target nodes of each entry, computed once. `total` is the number of target
  // nodes of all entries. It sizes the table of step 2. Entries often have the same context queries, so the
  // context nodes of each list of queries are computed once.
  method {:isolate_assertions} TargetsAllI(es: seq<Entry>, doc: Json, idx: QIndex) returns (tg: seq<seq<Node>>, total: nat)
    requires idx.Valid() && idx.doc == doc
    ensures |tg| == |es| && forall j :: 0 <= j < |es| ==> tg[j] == Targets(es[j], doc)
  {
    tg := [];
    total := 0;
    var keys: seq<seq<Query>> := [];
    var vals: seq<seq<Node>> := [];
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es| && |tg| == i
      invariant forall j :: 0 <= j < i ==> tg[j] == Targets(es[j], doc)
      invariant |keys| == |vals| && forall j :: 0 <= j < |keys| ==> vals[j] == Dedup(RunAll(keys[j], [Node([], doc)]))
    {
      var cs: seq<Node>;
      var found := IndexOfI(keys, es[i].docContext);
      if found >= 0 {
        cs := vals[found];
      } else {
        cs := ContextNodesI(es[i], doc, idx);
        keys := keys + [es[i].docContext];
        vals := vals + [cs];
      }
      var t := TargetsFromI(es[i], doc, cs);
      tg := tg + [t];
      total := total + |t|;
      i := i + 1;
    }
  }

  // Step 2: adds the target nodes of entry i to the table.
  method {:isolate_assertions} AddEntryI(app: D.HTable<Path, seq<nat>>, tg: seq<seq<Node>>, i: nat)
    requires i < |tg| && app.Valid() && app.hf == HashPath && TableUpTo(app.m, tg, i)
    modifies app.Repr
    ensures app.Valid() && fresh(app.Repr - old(app.Repr)) && TableUpTo(app.m, tg, i + 1)
  {
    ghost var r0 := app.Repr;
    TableMidStart(app.m, tg, i);
    var m := 0;
    while m < |tg[i]|
      invariant 0 <= m <= |tg[i]|
      invariant app.Valid() && app.hf == HashPath && fresh(app.Repr - r0)
      invariant TableMid(app.m, tg, i, m)
    {
      var n := tg[i][m];
      var h := HashPathI(n.path);
      var g := app.Get(n.path, h);
      var cur := if g.Just? then g.v else [];
      ghost var app2 := app.m[n.path := cur + [i]];
      TableMidStep(app.m, tg, i, m, app2);
      app.Put(n.path, h, cur + [i]);
      m := m + 1;
    }
    TableMidDone(app.m, tg, i);
  }

  // The table from locations to the entries that select them.
  method {:isolate_assertions} BuildTableI(tg: seq<seq<Node>>, total: nat) returns (app: D.HTable<Path, seq<nat>>)
    ensures app.Valid() && app.hf == HashPath && fresh(app.Repr) && TableUpTo(app.m, tg, |tg|)
  {
    app := new D.HTable<Path, seq<nat>>(HashPath, [], 2 * total + 1);
    TableEmpty(tg);
    var i := 0;
    while i < |tg|
      invariant 0 <= i <= |tg| && app.Valid() && app.hf == HashPath && fresh(app.Repr)
      invariant TableUpTo(app.m, tg, i)
    {
      AddEntryI(app, tg, i);
      i := i + 1;
    }
  }

  // The failure of entry i for one of its target nodes, as the program finds it. The table knows the applicable set
  // of the node: entry i is in it (TableAt), every number in it is a real entry (TableBound), and it is exactly
  // the spec's applicable set (AppIsApplicable). So "some entry of the table's list lists the value" is the
  // spec's ValueListed.
  lemma NodeFailureIs(es: seq<Entry>, doc: Json, tg: seq<seq<Node>>, app: map<Path, seq<nat>>, i: nat, n: Node, listed: bool)
    requires i < |es| && |tg| == |es| && forall j :: 0 <= j < |es| ==> tg[j] == Targets(es[j], doc)
    requires n in tg[i] && TableUpTo(app, tg, |es|)
    requires !es[i].allowOther ==> (n.path in app && listed == exists j: nat :: j in app[n.path] && j < |es| && Lists(es[j], StrValue(n)))
    ensures n.path in app && i in app[n.path]
    ensures NodeFailure(es, doc, i, n) == (if !es[i].allowOther && !listed then [Failure(es[i].id, n.path)] else [])
  {
    assert n.path in PathsOf(tg[i]) by { assert n in tg[i]; }
    TableAt(app, tg, |es|, n.path, i);
    if !es[i].allowOther {
      TableBound(app, tg, |es|, n.path);
      AppIsApplicable(es, doc, tg, app, n);
    }
  }

  lemma NodeFailuresSnoc(es: seq<Entry>, doc: Json, i: nat, ns: seq<Node>, x: Node)
    requires i < |es|
    ensures NodeFailures(es, doc, i, ns + [x]) == NodeFailures(es, doc, i, ns) + NodeFailure(es, doc, i, x)
  {
    assert (ns + [x])[..|ns + [x]| - 1] == ns;
    assert (ns + [x])[|ns + [x]| - 1] == x;
  }

  // Step 3: the failures of entry i, added to `ob`.
  method {:isolate_assertions} EntryFailuresI(es: seq<Entry>, doc: Json, tg: seq<seq<Node>>, app: D.HTable<Path, seq<nat>>, i: nat,
                        ob: D.Buf<Failure>)
    requires i < |es| && |tg| == |es| && forall j :: 0 <= j < |es| ==> tg[j] == Targets(es[j], doc)
    requires app.Valid() && app.hf == HashPath && TableUpTo(app.m, tg, |es|)
    requires ob.Valid() && app.Repr !! ob.Repr
    modifies ob.Repr
    ensures ob.Valid() && fresh(ob.Repr - old(ob.Repr))
    ensures ob.Seq() == old(ob.Seq()) + EntryFailures(es, doc, i)
  {
    ghost var s0 := ob.Seq();
    ghost var r0 := ob.Repr;
    var m := 0;
    while m < |tg[i]|
      invariant 0 <= m <= |tg[i]|
      invariant ob.Valid() && fresh(ob.Repr - r0)
      invariant app.Valid() && app.hf == HashPath && app.Repr !! ob.Repr
      invariant ob.Seq() == s0 + NodeFailures(es, doc, i, tg[i][..m])
    {
      var n := tg[i][m];
      assert tg[i][..m + 1][..m] == tg[i][..m];
      assert tg[i][..m + 1][m] == n;
      assert n in tg[i];
      var listed := false;
      if !es[i].allowOther {
        TableAt(app.m, tg, |es|, n.path, i);
        assert n.path in PathsOf(tg[i]) by { assert n in tg[i]; }
        assert n.path in app.m && i in app.m[n.path];
        var h := HashPathI(n.path);
        var g := app.Get(n.path, h);
        var S := g.v;
        TableBound(app.m, tg, |es|, n.path);
        listed := ListedI(es, S, StrValue'(n));
      }
      NodeFailureIs(es, doc, tg, app.m, i, n, listed);
      if !es[i].allowOther && !listed { ob.Push(Failure(es[i].id, n.path)); }
      assert tg[i][..m + 1] == tg[i][..m] + [n];
      NodeFailuresSnoc(es, doc, i, tg[i][..m], n);
      AppendAssoc(s0, NodeFailures(es, doc, i, tg[i][..m]), NodeFailure(es, doc, i, n));
      m := m + 1;
    }
    assert tg[i][..m] == tg[i];
    assert tg[i] == Targets(es[i], doc);
  }

  // THE MAIN METHOD. Its promise is the theorem of this directory: the result equals the spec's Failures.
  // Api.Check calls it.
  method {:isolate_assertions} CheckAllowedValues(es: seq<Entry>, doc: Json) returns (out: seq<Failure>)
    ensures out == Failures(es, doc)
  {
    var idx := BuildQIndexI(es, doc);
    var tg, total := TargetsAllI(es, doc, idx);
    var app := BuildTableI(tg, total);
    var ob := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es|
      invariant app.Valid() && app.hf == HashPath && fresh(app.Repr) && ob.Valid() && fresh(ob.Repr) && app.Repr !! ob.Repr
      invariant TableUpTo(app.m, tg, |es|)
      invariant ob.Seq() == FailuresUpTo(es, doc, i)
    {
      EntryFailuresI(es, doc, tg, app, i, ob);
      i := i + 1;
    }
    out := ob.ToSeq();
  }

  // The string value of a node, as code. The spec's StrValue is ghost, so the program needs its own copy;
  // the `ensures` line proves the two agree.
  function StrValue'(n: Node): Option<string>
    ensures StrValue'(n) == StrValue(n)
  { if n.val.JStr? then Some(n.val.s) else None }

  // The key fact for step 3: for a node of an entry, the table's list for its location contains exactly the
  // entries of the spec's applicable set. So "some entry in the table's list lists the value" is the same as
  // the spec's ValueListed.
  lemma AppIsApplicable(es: seq<Entry>, doc: Json, tg: seq<seq<Node>>, app: map<Path, seq<nat>>, n: Node)
    requires |tg| == |es|
    requires forall j :: 0 <= j < |es| ==> tg[j] == Targets(es[j], doc)
    requires TableUpTo(app, tg, |es|)
    requires n.path in app
    ensures forall j :: j in app[n.path] <==> j in Applicable(es, doc, n.path)
    ensures ValueListed(es, doc, n) <==> exists j: nat :: j in app[n.path] && j < |es| && Lists(es[j], StrValue(n))
  {
    forall j: nat ensures j in app[n.path] <==> j in Applicable(es, doc, n.path) {
      TableAt(app, tg, |es|, n.path, j);
      if j < |es| { assert tg[j] == Targets(es[j], doc); }
    }
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-011: has-cardinality entries (Spec section 9)
  //
  // The context nodes and the target nodes of a has-cardinality entry are those of `AsEntry(e)`, so this part
  // reuses ContextNodesI and TargetsOfI, and the proof needs no new fact about queries. The program counts the
  // target nodes of each context node, as the spec does.
  // ---------------------------------------------------------------------------------------------------------

  // Whether a count is outside the bounds of an entry, as code. The spec's OutOfBounds is ghost.
  predicate OutOfBoundsI(e: CardEntry, count: nat)
    ensures OutOfBoundsI(e, count) == OutOfBounds(e, count)
  { (e.min.Some? && count < e.min.v) || (e.max.Some? && count > e.max.v) }

  // The failures of one entry: the context nodes with a count outside the bounds, in the order of the context
  // nodes.
  method {:isolate_assertions} CardEntryFailuresI(e: CardEntry, doc: Json, idx: QIndex) returns (out: seq<Failure>)
    requires idx.Valid() && idx.doc == doc
    ensures out == CardEntryFailures(e, doc)
  {
    var cs := ContextNodesI(AsEntry(e), doc, idx);
    var b := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |cs|
      invariant 0 <= i <= |cs| && b.Valid() && fresh(b.Repr) && b.Seq() == CardNodeFailures(e, cs[..i])
    {
      var t := TargetsOfI(AsEntry(e), cs[i]);
      assert cs[..i + 1][..i] == cs[..i];
      assert cs[..i + 1][i] == cs[i];
      if OutOfBoundsI(e, |t|) { b.Push(Failure(e.id, cs[i].path)); }
      i := i + 1;
    }
    assert cs[..i] == cs;
    out := b.ToSeq();
  }

  // THE MAIN METHOD for has-cardinality. Its promise is the theorem of this kind: the result equals the spec's
  // CardFailures. Api.CheckCardinality calls it.
  method {:isolate_assertions} CheckHasCardinality(es: seq<CardEntry>, doc: Json) returns (out: seq<Failure>)
    ensures out == CardFailures(es, doc)
  {
    var mapped := seq(|es|, i requires 0 <= i < |es| => AsEntry(es[i]));
    var idx := BuildQIndexI(mapped, doc);
    var ob := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es|
      invariant idx.Valid() && idx.doc == doc && ob.Valid() && fresh(ob.Repr) && idx.Repr !! ob.Repr
      invariant ob.Seq() == CardFailuresUpTo(es, doc, i)
    {
      var f := CardEntryFailuresI(es[i], doc, idx);
      ob.AppendSeq(f);
      i := i + 1;
    }
    out := ob.ToSeq();
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-012, CNS-013 and CNS-026: is-unique entries (Spec section 10)
  //
  // The context nodes and the target nodes of an is-unique entry are those of `UniqAsEntry(e)`, and the nodes of
  // a key field are those of `KeyFieldAsEntry(kf)`, so this part reuses ContextNodesI and TargetsOfI.
  //
  // For each context node, the program makes two passes over its target nodes. The first pass keeps, in a hash
  // table, the least location of each key. The second pass lets a node fail when, for one of its keys, the table
  // holds a location other than its own. Dafny proves that this gives the nodes that the spec defines: a node has
  // an earlier node with the same key exactly when the least location of one of its keys is not its own.
  // ---------------------------------------------------------------------------------------------------------

  // The order of locations, as code. The spec's NameLess, SegLess and PathLess are ghost.
  function NameLessI(a: string, b: string): bool
    ensures NameLessI(a, b) == NameLess(a, b)
    decreases |a|
  {
    if |a| == 0 then |b| > 0
    else if |b| == 0 then false
    else if a[0] != b[0] then a[0] < b[0]
    else NameLessI(a[1..], b[1..])
  }

  function SegLessI(a: Seg, b: Seg): bool
    ensures SegLessI(a, b) == SegLess(a, b)
  {
    match (a, b)
    case (SIdx(i), SIdx(j)) => i < j
    case (SKey(k), SKey(l)) => NameLessI(k, l)
    case (SIdx(_), SKey(_)) => true
    case (SKey(_), SIdx(_)) => false
  }

  function PathLessI(p: Path, q: Path): bool
    ensures PathLessI(p, q) == PathLess(p, q)
    decreases |p|
  {
    if |p| == 0 then |q| > 0
    else if |q| == 0 then false
    else if p[0] != q[0] then SegLessI(p[0], q[0])
    else PathLessI(p[1..], q[1..])
  }

  // The value of one node of a key field, as code. The spec's KeyFieldValue is ghost.
  function KeyFieldValueI(kf: KeyField, n: Node): Option<string>
    ensures KeyFieldValueI(kf, n) == KeyFieldValue(kf, n)
  {
    if !n.val.JStr? then None
    else match kf.prefix
      case None => Some(n.val.s)
      case Some(p) => if p <= n.val.s then Some(n.val.s[|p|..]) else None
  }

  // The values of a key field for a target node.
  method {:isolate_assertions} KeyFieldValuesI(kf: KeyField, t: Node) returns (out: seq<Option<string>>)
    ensures out == KeyFieldValues(kf, t)
  {
    var ns := TargetsOfI(KeyFieldAsEntry(kf), t);
    assert ns == KeyFieldNodes(kf, t);
    if |ns| == 0 { return [None]; }
    var b := new D.Buf<Option<string>>(None);
    var i := 0;
    assert ns[..0] == [];
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && fresh(b.Repr) && b.Seq() == ValuesOfNodes(kf, ns[..i])
    {
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      b.Push(KeyFieldValueI(kf, ns[i]));
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  // Each key of `cs` followed by each value of `vs`.
  method {:isolate_assertions} ExtendKeysI(cs: seq<Key>, vs: seq<Option<string>>) returns (out: seq<Key>)
    ensures out == ExtendKeys(cs, vs)
  {
    var b := new D.Buf<Key>([]);
    var i := 0;
    assert cs[..0] == [];
    while i < |cs|
      invariant 0 <= i <= |cs| && b.Valid() && fresh(b.Repr) && b.Seq() == ExtendKeys(cs[..i], vs)
    {
      assert cs[..i + 1][..i] == cs[..i];
      assert cs[..i + 1][i] == cs[i];
      var j := 0;
      assert vs[..0] == [];
      while j < |vs|
        invariant 0 <= j <= |vs| && b.Valid() && fresh(b.Repr)
        invariant b.Seq() == ExtendKeys(cs[..i], vs) + AppendEach(cs[i], vs[..j])
      {
        assert vs[..j + 1][..j] == vs[..j];
        assert vs[..j + 1][j] == vs[j];
        b.Push(cs[i] + [vs[j]]);
        j := j + 1;
      }
      assert vs[..j] == vs;
      i := i + 1;
    }
    assert cs[..i] == cs;
    out := b.ToSeq();
  }

  // Whether each value of a key is null, as code.
  predicate AllNullI(key: Key)
    ensures AllNullI(key) == AllNull(key)
  { forall i :: 0 <= i < |key| ==> key[i].None? }

  // The keys of a list that are not all null.
  method {:isolate_assertions} RealKeysI(ks: seq<Key>) returns (out: seq<Key>)
    ensures out == RealKeys(ks)
  {
    var b := new D.Buf<Key>([]);
    var i := 0;
    assert ks[..0] == [];
    while i < |ks|
      invariant 0 <= i <= |ks| && b.Valid() && fresh(b.Repr) && b.Seq() == RealKeys(ks[..i])
    {
      assert ks[..i + 1][..i] == ks[..i];
      assert ks[..i + 1][i] == ks[i];
      if !AllNullI(ks[i]) { b.Push(ks[i]); }
      i := i + 1;
    }
    assert ks[..i] == ks;
    out := b.ToSeq();
  }

  // The keys of a target node (CNS-012).
  method {:isolate_assertions} KeysI(kfs: seq<KeyField>, t: Node) returns (out: seq<Key>)
    ensures out == KeysOf(kfs, t)
  {
    var ks: seq<Key> := [[]];
    var i := 0;
    while i < |kfs|
      invariant 0 <= i <= |kfs| && ks == KeyCombos(kfs, t, i)
    {
      var vs := KeyFieldValuesI(kfs[i], t);
      ks := ExtendKeysI(ks, vs);
      i := i + 1;
    }
    out := RealKeysI(ks);
  }

  // A number for a key: the numbers of its values, combined from the first value to the last. The value `None`
  // gives 0, and a string gives its number plus 1.
  ghost function HashOpt(o: Option<string>): nat {
    match o case None => 0 case Some(s) => (HashStr(s) + 1) % MOD
  }
  ghost function HashKey(k: Key): nat decreases |k| {
    if |k| == 0 then 0 else (HashKey(k[..|k| - 1]) * 1_000_003 + HashOpt(k[|k| - 1])) % MOD
  }

  method HashKeyI(k: Key) returns (h: nat)
    ensures h == HashKey(k)
  {
    h := 0;
    var i := 0;
    while i < |k|
      invariant 0 <= i <= |k| && h == HashKey(k[..i])
    {
      assert k[..i + 1][..i] == k[..i];
      assert k[..i + 1][i] == k[i];
      var o := 0;
      if k[i].Some? { var hs := HashStrI(k[i].v); o := (hs + 1) % MOD; }
      h := (h * 1_000_003 + o) % MOD;
      i := i + 1;
    }
    assert k[..i] == k;
  }

  // The keys of the target node j of a list. Opaque, so that the solver does not unfold the keys in the proofs
  // about the table. `KeysAtDef` says what it is.
  ghost function {:opaque} KeysAt(kfs: seq<KeyField>, ts: seq<Node>, j: nat): seq<Key> requires j < |ts| {
    KeysOf(kfs, ts[j])
  }
  lemma KeysAtDef(kfs: seq<KeyField>, ts: seq<Node>, j: nat)
    requires j < |ts|
    ensures KeysAt(kfs, ts, j) == KeysOf(kfs, ts[j])
  { reveal KeysAt(); }

  // What the table of the first pass holds after the keys of the first n target nodes, and the first keys `ek` of
  // the node n (`ep` is its location):
  //   A. each key of the table has a holder: a node before n, or `ek`, with that key and that location.
  //   B. each key of each node before n, and each key of `ek`, is in the table, and no holder of the key has a
  //      location before the location in the table.
  // So the location of a key in the table is the least location of its holders.
  ghost predicate {:opaque} LeastHeld(m: map<Key, Path>, kfs: seq<KeyField>, ts: seq<Node>, n: nat, ek: seq<Key>, ep: Path)
    requires n <= |ts|
  {
    (forall k :: k in m ==>
       (exists j :: 0 <= j < n && k in KeysAt(kfs, ts, j) && ts[j].path == m[k]) || (k in ek && ep == m[k])) &&
    (forall j, k :: 0 <= j < n && k in KeysAt(kfs, ts, j) ==> k in m && !PathLess(ts[j].path, m[k])) &&
    (forall k :: k in ek ==> k in m && !PathLess(ep, m[k]))
  }

  lemma LeastHeldEmpty(kfs: seq<KeyField>, ts: seq<Node>)
    ensures LeastHeld(map[], kfs, ts, 0, [], [])
  { reveal LeastHeld(); }

  // With no key of the node n yet, the location of the node n plays no part.
  lemma LeastHeldNoKeys(m: map<Key, Path>, kfs: seq<KeyField>, ts: seq<Node>, n: nat, ep: Path, ep2: Path)
    requires n <= |ts| && LeastHeld(m, kfs, ts, n, [], ep)
    ensures LeastHeld(m, kfs, ts, n, [], ep2)
  { reveal LeastHeld(); }

  // The two parts of `LeastHeld` that the second pass reads.
  lemma LeastHeldBefore(m: map<Key, Path>, kfs: seq<KeyField>, ts: seq<Node>, n: nat, ek: seq<Key>, ep: Path,
                        j: nat, k: Key)
    requires n <= |ts| && LeastHeld(m, kfs, ts, n, ek, ep) && j < n && k in KeysAt(kfs, ts, j)
    ensures k in m && !PathLess(ts[j].path, m[k])
  { reveal LeastHeld(); }

  lemma LeastHeldHolder(m: map<Key, Path>, kfs: seq<KeyField>, ts: seq<Node>, n: nat, k: Key)
    requires n <= |ts| && LeastHeld(m, kfs, ts, n, [], []) && k in m
    ensures exists j :: 0 <= j < n && k in KeysAt(kfs, ts, j) && ts[j].path == m[k]
  { reveal LeastHeld(); }

  // The step of the first pass: the table gets the location `p` for the key `key` unless it holds a location that
  // is not after `p`. `LeastHeld` holds again, with `key` added to the keys of the node.
  lemma {:isolate_assertions} LeastHeldStep(m: map<Key, Path>, kfs: seq<KeyField>, ts: seq<Node>, n: nat,
                                            ek: seq<Key>, ep: Path, key: Key, g: D.Maybe<Path>, m2: map<Key, Path>)
    requires n <= |ts| && LeastHeld(m, kfs, ts, n, ek, ep)
    requires g == (if key in m then D.Just(m[key]) else D.Nothing)
    requires if g.Nothing? || PathLess(ep, g.v) then m2 == m[key := ep] else m2 == m
    ensures LeastHeld(m2, kfs, ts, n, ek + [key], ep)
  {
    reveal LeastHeld();
    var ek2 := ek + [key];
    if g.Nothing? || PathLess(ep, g.v) {
      forall k | k in m2
        ensures (exists j :: 0 <= j < n && k in KeysAt(kfs, ts, j) && ts[j].path == m2[k]) || (k in ek2 && ep == m2[k])
      {
        if k == key { assert k in ek2 && ep == m2[k]; } else { assert k in m && m2[k] == m[k]; }
      }
      forall j, k | 0 <= j < n && k in KeysAt(kfs, ts, j) ensures k in m2 && !PathLess(ts[j].path, m2[k]) {
        assert k in m && !PathLess(ts[j].path, m[k]);
        if k == key {
          assert g.Just?;
          if PathLess(ts[j].path, ep) { PathLessTrans(ts[j].path, ep, g.v); }
        }
      }
      forall k | k in ek2 ensures k in m2 && !PathLess(ep, m2[k]) {
        if k == key { PathLessIrrefl(ep); } else { assert k in ek; }
      }
    } else {
      forall k | k in ek2 ensures k in m2 && !PathLess(ep, m2[k]) {
        if k == key { assert g.Just?; } else { assert k in ek; }
      }
    }
  }

  // When the first pass has handled all keys of the node n, the node n is one of the nodes before n + 1.
  lemma {:isolate_assertions} LeastHeldNext(m: map<Key, Path>, kfs: seq<KeyField>, ts: seq<Node>, n: nat, ek: seq<Key>)
    requires n < |ts| && ek == KeysAt(kfs, ts, n) && LeastHeld(m, kfs, ts, n, ek, ts[n].path)
    ensures LeastHeld(m, kfs, ts, n + 1, [], [])
  {
    reveal LeastHeld();
    forall k | k in m ensures exists j :: 0 <= j < n + 1 && k in KeysAt(kfs, ts, j) && ts[j].path == m[k] {
      if !(exists j :: 0 <= j < n && k in KeysAt(kfs, ts, j) && ts[j].path == m[k]) {
        assert k in ek && ts[n].path == m[k];
        assert 0 <= n < n + 1 && k in KeysAt(kfs, ts, n) && ts[n].path == m[k];
      }
    }
  }

  // The step of the second pass. When the table holds the least location of each key of a target node, the node
  // fails (Spec.UniqFails) exactly when, for one of its keys, the table holds another location.
  lemma {:isolate_assertions} UniqFailsIffOnly(kfs: seq<KeyField>, ts: seq<Node>, m: map<Key, Path>, i: nat)
    requires i < |ts| && LeastHeld(m, kfs, ts, |ts|, [], [])
    requires UniqFails(kfs, ts, ts[i])
    ensures exists k :: k in KeysOf(kfs, ts[i]) && k in m && m[k] != ts[i].path
  {
    var t := ts[i];
    var u :| u in ts && PathLess(u.path, t.path) && SharesKey(kfs, u, t);
    var k :| k in KeysOf(kfs, u) && k in KeysOf(kfs, t);
    var j :| 0 <= j < |ts| && ts[j] == u;
    KeysAtDef(kfs, ts, j);
    LeastHeldBefore(m, kfs, ts, |ts|, [], [], j, k);
    assert k in m && !PathLess(u.path, m[k]);
    assert m[k] != t.path;
  }

  lemma {:isolate_assertions} UniqFailsIffIf(kfs: seq<KeyField>, ts: seq<Node>, m: map<Key, Path>, i: nat, k: Key)
    requires i < |ts| && LeastHeld(m, kfs, ts, |ts|, [], [])
    requires k in KeysOf(kfs, ts[i]) && k in m && m[k] != ts[i].path
    ensures UniqFails(kfs, ts, ts[i])
  {
    var t := ts[i];
    KeysAtDef(kfs, ts, i);
    LeastHeldBefore(m, kfs, ts, |ts|, [], [], i, k);
    PathLessTotal(t.path, m[k]);
    LeastHeldHolder(m, kfs, ts, |ts|, k);
    var j :| 0 <= j < |ts| && k in KeysAt(kfs, ts, j) && ts[j].path == m[k];
    KeysAtDef(kfs, ts, j);
    assert ts[j] in ts && SharesKey(kfs, ts[j], t);
  }

  lemma UniqFailsIff(kfs: seq<KeyField>, ts: seq<Node>, m: map<Key, Path>, i: nat)
    requires i < |ts| && LeastHeld(m, kfs, ts, |ts|, [], [])
    ensures UniqFails(kfs, ts, ts[i]) <==> exists k :: k in KeysOf(kfs, ts[i]) && k in m && m[k] != ts[i].path
  {
    if UniqFails(kfs, ts, ts[i]) { UniqFailsIffOnly(kfs, ts, m, i); }
    if exists k :: k in KeysOf(kfs, ts[i]) && k in m && m[k] != ts[i].path {
      var k :| k in KeysOf(kfs, ts[i]) && k in m && m[k] != ts[i].path;
      UniqFailsIffIf(kfs, ts, m, i, k);
    }
  }

  // The first pass for one node: the table gets the location of the node i for each of its keys, unless it holds a
  // location that is not after it.
  method {:isolate_assertions} AddNodeKeysI(kfs: seq<KeyField>, ts: seq<Node>, i: nat, tbl: D.HTable<Key, Path>)
    requires i < |ts| && tbl.Valid() && tbl.hf == HashKey && LeastHeld(tbl.m, kfs, ts, i, [], [])
    modifies tbl.Repr
    ensures tbl.Valid() && tbl.hf == HashKey && tbl.Repr == old(tbl.Repr)
    ensures LeastHeld(tbl.m, kfs, ts, i + 1, [], [])
  {
    var keys := KeysI(kfs, ts[i]);
    var j := 0;
    LeastHeldNoKeys(tbl.m, kfs, ts, i, [], ts[i].path);
    assert keys[..0] == [];
    while j < |keys|
      invariant 0 <= j <= |keys| && tbl.Valid() && tbl.hf == HashKey && tbl.Repr == old(tbl.Repr)
      invariant LeastHeld(tbl.m, kfs, ts, i, keys[..j], ts[i].path)
    {
      var h := HashKeyI(keys[j]);
      var g := tbl.Get(keys[j], h);
      ghost var m0 := tbl.m;
      ghost var ek := keys[..j];
      var key := keys[j];
      var ep := ts[i].path;
      if g.Nothing? || PathLessI(ep, g.v) {
        tbl.Put(key, h, ep);
        assert tbl.m == m0[key := ep];
      } else {
        assert tbl.m == m0;
      }
      assert g == (if key in m0 then D.Just(m0[key]) else D.Nothing);
      LeastHeldStep(m0, kfs, ts, i, ek, ep, key, g, tbl.m);
      assert keys[..j + 1] == ek + [key];
      j := j + 1;
    }
    assert keys[..j] == keys;
    KeysAtDef(kfs, ts, i);
    LeastHeldNext(tbl.m, kfs, ts, i, keys);
  }

  // The first pass: the table holds the least location of each key of the target nodes.
  method {:isolate_assertions} LeastLocationsI(kfs: seq<KeyField>, ts: seq<Node>) returns (tbl: D.HTable<Key, Path>)
    ensures tbl.Valid() && fresh(tbl.Repr) && tbl.hf == HashKey && LeastHeld(tbl.m, kfs, ts, |ts|, [], [])
  {
    tbl := new D.HTable<Key, Path>(HashKey, [], 2 * |ts| + 1);
    LeastHeldEmpty(kfs, ts);
    var i := 0;
    while i < |ts|
      invariant 0 <= i <= |ts| && tbl.Valid() && fresh(tbl.Repr) && tbl.hf == HashKey
      invariant LeastHeld(tbl.m, kfs, ts, i, [], [])
    {
      AddNodeKeysI(kfs, ts, i, tbl);
      i := i + 1;
    }
  }

  // The second pass for one node: it fails when, for one of its keys, the table holds another location.
  method {:isolate_assertions} NodeFailsI(kfs: seq<KeyField>, ts: seq<Node>, i: nat, tbl: D.HTable<Key, Path>)
      returns (fails: bool)
    requires i < |ts| && tbl.Valid() && tbl.hf == HashKey && LeastHeld(tbl.m, kfs, ts, |ts|, [], [])
    ensures fails == UniqFails(kfs, ts, ts[i])
  {
    var keys := KeysI(kfs, ts[i]);
    fails := false;
    var j := 0;
    while j < |keys|
      invariant 0 <= j <= |keys|
      invariant fails == exists jj :: 0 <= jj < j && keys[jj] in tbl.m && tbl.m[keys[jj]] != ts[i].path
    {
      var h := HashKeyI(keys[j]);
      var g := tbl.Get(keys[j], h);
      if g.Just? && g.v != ts[i].path { fails := true; }
      j := j + 1;
    }
    UniqFailsIff(kfs, ts, tbl.m, i);
    assert forall k :: k in KeysOf(kfs, ts[i]) ==> exists jj :: 0 <= jj < |keys| && keys[jj] == k;
  }

  // The failing target nodes of one context node, in the order of the target nodes.
  method {:isolate_assertions} UniqContextFailingI(e: UniqEntry, c: Node) returns (out: seq<Node>)
    ensures out == UniqContextFailing(e, c)
  {
    var kfs := e.keyFields;
    var ts := TargetsOfI(UniqAsEntry(e), c);
    var tbl := LeastLocationsI(kfs, ts);
    var fb := new D.Buf<Node>(dummy);
    var i := 0;
    assert ts[..0] == [];
    while i < |ts|
      invariant 0 <= i <= |ts| && tbl.Valid() && tbl.hf == HashKey && fb.Valid() && fresh(fb.Repr) && tbl.Repr !! fb.Repr
      invariant LeastHeld(tbl.m, kfs, ts, |ts|, [], [])
      invariant fb.Seq() == FailingNodes(kfs, ts, ts[..i])
    {
      assert ts[..i + 1][..i] == ts[..i];
      assert ts[..i + 1][i] == ts[i];
      var fails := NodeFailsI(kfs, ts, i, tbl);
      if fails { fb.Push(ts[i]); }
      i := i + 1;
    }
    assert ts[..i] == ts;
    out := fb.ToSeq();
  }

  // One failure for each node of a list, in order.
  method {:isolate_assertions} FailuresAtI(id: Option<string>, ns: seq<Node>) returns (out: seq<Failure>)
    ensures out == FailuresAt(id, ns)
  {
    var b := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    assert ns[..0] == [];
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && fresh(b.Repr) && b.Seq() == FailuresAt(id, ns[..i])
    {
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      b.Push(Failure(id, ns[i].path));
      i := i + 1;
    }
    assert ns[..i] == ns;
    out := b.ToSeq();
  }

  // The failures of one entry: the failing nodes of its context nodes, each location once.
  method {:isolate_assertions} UniqEntryFailuresI(e: UniqEntry, doc: Json, idx: QIndex) returns (out: seq<Failure>)
    requires idx.Valid() && idx.doc == doc
    ensures out == UniqEntryFailures(e, doc)
  {
    var cs := ContextNodesI(UniqAsEntry(e), doc, idx);
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    assert cs[..0] == [];
    while i < |cs|
      invariant 0 <= i <= |cs| && b.Valid() && fresh(b.Repr) && b.Seq() == UniqFailingAll(e, cs[..i])
    {
      var f := UniqContextFailingI(e, cs[i]);
      assert cs[..i + 1][..i] == cs[..i];
      assert cs[..i + 1][i] == cs[i];
      b.AppendSeq(f);
      i := i + 1;
    }
    assert cs[..i] == cs;
    var all := b.ToSeq();
    var nodes := DedupI(all);
    out := FailuresAtI(e.id, nodes);
  }

  // THE MAIN METHOD for is-unique. Its promise is the theorem of this kind: the result equals the spec's
  // UniqFailures. Api.CheckIsUnique calls it.
  method {:isolate_assertions} CheckIsUnique(es: seq<UniqEntry>, doc: Json) returns (out: seq<Failure>)
    ensures out == UniqFailures(es, doc)
  {
    var mapped := seq(|es|, i requires 0 <= i < |es| => UniqAsEntry(es[i]));
    var idx := BuildQIndexI(mapped, doc);
    var ob := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es|
      invariant idx.Valid() && idx.doc == doc && ob.Valid() && fresh(ob.Repr) && idx.Repr !! ob.Repr
      invariant ob.Seq() == UniqFailuresUpTo(es, doc, i)
    {
      var f := UniqEntryFailuresI(es[i], doc, idx);
      ob.AppendSeq(f);
      i := i + 1;
    }
    out := ob.ToSeq();
  }
}
