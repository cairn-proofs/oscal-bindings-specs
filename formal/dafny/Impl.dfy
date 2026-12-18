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
    if !n.val.JArr? && !n.val.JObj? { return []; }
    var b := new D.Buf<Node>(dummy);
    if n.val.JArr? {
        var xs := n.val.items;
        var i := 0;
        while i < |xs|
          invariant 0 <= i <= |xs| && b.Valid() && fresh(b.Repr) && b.Seq() == ArrNodes(n.path, xs, i)
        { b.Push(Node(n.path + [SIdx(i)], xs[i])); i := i + 1; }
    } else if n.val.JObj? {
        var ms := n.val.members;
        var i := 0;
        while i < |ms|
          invariant 0 <= i <= |ms| && b.Valid() && fresh(b.Repr) && b.Seq() == ObjNodes(n.path, ms, i)
        { b.Push(Node(n.path + [SKey(ms[i].key)], ms[i].value)); i := i + 1; }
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
    if o.ORel? { r := LookupI(cur.val, o.name); } else { r := Some(JStr(o.s)); }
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

  // A member test. It is a method, and not a function, because the `HasChild` case calls `EvalLogI` for the
  // children of the member. It stops at the first child that passes.
  method {:isolate_assertions} MemberTestI(v: Option<Json>, form: Form) returns (r: bool)
    ensures r == MemberTest(v, form)
    decreases form
  {
    reveal MemberTest();
    if form.Present? {
      r := v.Some?;
    } else if form.StartsWith? {
      r := v.Some? && v.v.JStr? && form.lit <= v.v.s;
    } else if form.HasItem? {
      r := v.Some? && ((v.v.JArr? && |v.v.items| > 0) || (v.v.JObj? && |v.v.members| > 0));
    } else {
      r := false;
      if v.Some? {
        var cs := ChildrenI(Node([], v.v));
        var i := 0;
        while i < |cs| && !r
          invariant 0 <= i <= |cs|
          invariant r ==> exists n :: n in cs && EvalLog(form.f, n)
          invariant !r ==> forall j :: 0 <= j < i ==> !EvalLog(form.f, cs[j])
        {
          r := EvalLogI(form.f, cs[i]);
          if r { assert cs[i] in cs; }
          i := i + 1;
        }
      }
    }
  }

  method EvalLogI(e: LogExpr, cur: Node) returns (r: bool)
    ensures r == EvalLog(e, cur)
    decreases e
  {
    if e.LEq? {
      var va := OperandValueI(e.a, cur);
      var vb := OperandValueI(e.b, cur);
      r := CmpEqI(va, vb);
    } else if e.LExists? {
      var v := LookupI(cur.val, e.name);
      r := MemberTestI(v, e.form);
    } else if e.LAnd? {
      r := EvalLogI(e.l, cur);
      if r { r := EvalLogI(e.r, cur); }
    } else if e.LOr? {
      r := EvalLogI(e.l, cur);
      if !r { r := EvalLogI(e.r, cur); }
    } else {
      r := EvalLogI(e.e, cur);
      r := !r;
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
  // (The bodies of the hot methods use `if` and not `match`: the Python output of a `match` statement jumps with an
  // exception, which is slow.)
  method ApplySelI(s: Selector, n: Node) returns (out: seq<Node>)
    ensures out == ApplySel(s, n)
  {
    reveal ApplySel();
    if s.SelName? {
      var k := s.name;
      var v := LookupI(n.val, k);
      if v.Some? { out := [Node(n.path + [SKey(k)], v.v)]; } else { out := []; }
    } else if s.SelWild? {
      out := ChildrenI(n);
    } else if s.SelIndex? {
      var i := s.idx;
      if n.val.JArr? && i < |n.val.items| { out := [Node(n.path + [SIdx(i)], n.val.items[i])]; } else { out := []; }
    } else {
      var cs := ChildrenI(n);
      out := FilterNodesI(s.f, cs);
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

  // A selector picks nothing from a node that is neither an array nor an object, and such a node has no node
  // below it. A walk can skip these nodes: this is where it saves the most time, because most nodes of a document
  // are of this kind.
  lemma LeafVisitSel(s: Selector, p: Path, j: Json)
    requires !j.JArr? && !j.JObj?
    ensures ApplySelAll(s, VisitJ(p, j)) == []
  {
    reveal ApplySel();
    assert VisitJ(p, j) == [Node(p, j)];
    ApplySelAllOne(s, Node(p, j));
    assert ApplySel(s, Node(p, j)) == [];
  }
  // The nodes that a selector picks from one node, added to `out`. A name, the common case, is found without the
  // general selector.
  method {:isolate_assertions} ApplySelInto(s: Selector, p: Path, j: Json, out: D.Buf<Node>)
    requires out.Valid()
    modifies out.Repr
    ensures out.Valid() && fresh(out.Repr - old(out.Repr)) && out.Seq() == old(out.Seq()) + ApplySel(s, Node(p, j))
  {
    if s.SelName? {
      ApplySelIsPart(s.name, p, j);
      if j.JObj? {
        var v := FindKeyI(j.members, s.name);
        if v.Some? { out.Push(Node(p + [SKey(s.name)], v.v)); }
      }
    } else {
      var r := ApplySelI(s, Node(p, j));
      out.AppendSeq(r);
    }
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
    ApplySelInto(s, p, j, out);
    ApplySelAllOne(s, Node(p, j));
    if j.JArr? {
        var xs := j.items;
        var i := 0;
        while i < |xs|
          invariant 0 <= i <= |xs| && out.Valid() && fresh(out.Repr - r0)
          invariant out.Seq() == s0 + ApplySel(s, Node(p, j)) + ApplySelAll(s, VisitArr(p, xs, i))
        {
          if xs[i].JArr? || xs[i].JObj? {
            DescSelInto(s, p + [SIdx(i)], xs[i], out);
          } else {
            LeafVisitSel(s, p + [SIdx(i)], xs[i]);
          }
          ApplySelAllConcat(s, VisitArr(p, xs, i), VisitJ(p + [SIdx(i)], xs[i]));
          i := i + 1;
        }
        ApplySelAllConcat(s, [Node(p, j)], VisitArr(p, xs, |xs|));
    } else if j.JObj? {
        var ms := j.members;
        var i := 0;
        while i < |ms|
          invariant 0 <= i <= |ms| && out.Valid() && fresh(out.Repr - r0)
          invariant out.Seq() == s0 + ApplySel(s, Node(p, j)) + ApplySelAll(s, VisitObj(p, ms, i))
        {
          if ms[i].value.JArr? || ms[i].value.JObj? {
            DescSelInto(s, p + [SKey(ms[i].key)], ms[i].value, out);
          } else {
            LeafVisitSel(s, p + [SKey(ms[i].key)], ms[i].value);
          }
          ApplySelAllConcat(s, VisitObj(p, ms, i), VisitJ(p + [SKey(ms[i].key)], ms[i].value));
          i := i + 1;
        }
        ApplySelAllConcat(s, [Node(p, j)], VisitObj(p, ms, |ms|));
    }
  }

  // One segment applied to a node, added to `out`.
  method ApplySegInto(g: Segment, n: Node, out: D.Buf<Node>)
    requires out.Valid()
    modifies out.Repr
    ensures out.Valid() && fresh(out.Repr - old(out.Repr)) && out.Seq() == old(out.Seq()) + ApplySeg(g, n)
  {
    if g.Child? {
      var r := ApplySelI(g.sel, n);
      out.AppendSeq(r);
    } else {
      DescSelInto(g.sel, n.path, n.val, out);
      assert Visit(n) == VisitJ(n.path, n.val);
    }
  }
  method {:isolate_assertions} ApplySegAllI(g: Segment, ns: seq<Node>) returns (out: seq<Node>)
    ensures out == ApplySegAll(g, ns)
  {
    if |ns| == 0 { return []; }
    // One node and a child segment: no list is needed.
    if |ns| == 1 && g.Child? {
      ApplySegAllOne(g, ns[0]);
      out := ApplySelI(g.sel, ns[0]);
      return;
    }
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
  // A whole number that fits in 53 bits. The compilers turn it into a native number (a JavaScript `number`, a Go
  // `uint64`), so the hash arithmetic below does not use the slow arbitrary-size integers of the Dafny runtime.
  // The bound keeps the product of a hash value and 1_000_003 in range, and Dafny proves that.
  newtype Word = x: int | 0 <= x < 0x20_0000_0000_0000
  // (The loops below write 1_000_000_007 as a number and not as MOD or MODW: the Python output reads a constant
  // through a property, which costs a call each time.)
  const MODW: Word := 1_000_000_007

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

  method {:isolate_assertions} HashPathW(p: Path) returns (h: Word)
    ensures h as int == HashPath(p) && h < MODW
  {
    h := 0;
    var i := 0;
    while i < |p|
      invariant 0 <= i <= |p| && h < MODW && h as int == HashPath(p[..i])
    {
      assert p[..i + 1][..i] == p[..i];
      assert p[..i + 1][i] == p[i];
      var g := p[i];
      var sw: Word;
      if g.SIdx? {
        // A number below MOD is its own remainder; the test saves the call of the remainder.
        var m: nat := if g.i < 1_000_000_007 then g.i else g.i % 1_000_000_007;
        assert m == g.i % MOD;
        sw := 2 * (m as Word);
      } else if |g.k| == 0 {
        sw := 1;
      } else {
        var t: nat := |g.k| + 31 * (g.k[0] as int);
        var m: nat := if t < 1_000_000_007 then t else t % 1_000_000_007;
        assert m == t % MOD;
        sw := 2 * (m as Word) + 1;
      }
      assert sw as int == SegHash(g) && sw < 2 * MODW;
      var next: Word := (h * 1_000_003 + sw) % 1_000_000_007;
      assert next as int == (HashPath(p[..i]) * 1_000_003 + SegHash(p[i])) % MOD;
      h := next;
      i := i + 1;
    }
    assert p[..i] == p;
  }
  method HashPathI(p: Path) returns (h: nat)
    ensures h == HashPath(p)
  {
    var w := HashPathW(p);
    h := w as nat;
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
    // One query: no list is joined.
    if |qs| == 1 {
      assert qs[..0] == [];
      assert qs[..1] == qs;
      out := RunQueryI(qs[0], ns);
      return;
    }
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

  method HashStrW(s: string) returns (h: Word)
    ensures h as int == HashStr(s) && h < MODW
  {
    h := 0;
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s| && h < MODW && h as int == HashStr(s[..i])
    {
      assert s[..i + 1][..i] == s[..i];
      assert s[..i + 1][i] == s[i];
      var c: Word := s[i] as Word;
      assert (s[i] as int) % MOD == s[i] as int;
      h := (h * 1_000_003 + c) % 1_000_000_007;
      i := i + 1;
    }
    assert s[..i] == s;
  }
  method HashStrI(s: string) returns (h: nat)
    ensures h == HashStr(s)
  {
    var w := HashStrW(s);
    h := w as nat;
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
  { reveal ApplySel(); }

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

  // A node that is neither an array nor an object adds no node to the nodes of a name.
  lemma LeafDelta(k: string, p: Path, j: Json)
    requires !j.JArr? && !j.JObj?
    ensures Delta(k, VisitJ(p, j)) == []
  { reveal Delta(); LeafVisitSel(SelName(k), p, j); }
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

  // The walk of one child. A child that is neither an array nor an object holds no member and adds no node, so
  // the walk skips it.
  method {:isolate_assertions} WalkChildI(p: Path, j: Json, need: D.HTable<string, bool>, ix: D.HTable<string, Chain>)
    requires need.Valid() && need.hf == HashStr && ix.Valid() && ix.hf == HashStr && need.Repr !! ix.Repr
    modifies ix.Repr
    ensures ix.Valid() && ix.Repr == old(ix.Repr)
    ensures forall k :: k in need.m ==> Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitJ(p, j))
    decreases j, 2
  {
    if j.JArr? || j.JObj? {
      IndexWalk(p, j, need, ix);
    } else {
      forall k | k in need.m
        ensures Held(ix, k) == old(Held(ix, k)) + Delta(k, VisitJ(p, j))
      {
        LeafDelta(k, p, j);
      }
    }
  }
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
      WalkChildI(p + [SIdx(i)], xs[i], need, ix);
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
      WalkChildI(p + [SKey(ms[i].key)], ms[i].value, need, ix);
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
    // One node: no list is needed.
    if |ns| == 1 {
      assert ns[..0] == [];
      var n := ns[0];
      if |n.path| >= 1 && n.path[0] == SIdx(0) { return [Node(c.path + n.path[1..], n.val)]; } else { return []; }
    }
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
    reveal KeysOf();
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

  method HashKeyW(k: Key) returns (w: Word)
    ensures w as int == HashKey(k) && w < MODW
  {
    w := 0;
    var i := 0;
    while i < |k|
      invariant 0 <= i <= |k| && w < MODW && w as int == HashKey(k[..i])
    {
      assert k[..i + 1][..i] == k[..i];
      assert k[..i + 1][i] == k[i];
      var o: Word := 0;
      if k[i].Some? { var hs := HashStrW(k[i].v); o := (hs + 1) % 1_000_000_007; }
      assert o as int == HashOpt(k[i]);
      w := (w * 1_000_003 + o) % 1_000_000_007;
      i := i + 1;
    }
    assert k[..i] == k;
  }
  method HashKeyI(k: Key) returns (h: nat)
    ensures h == HashKey(k)
  {
    var w := HashKeyW(k);
    h := w as nat;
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

  // The first pass for one key of a node: the table gets the location of the node for the key, unless it holds a
  // location that is not after it. `ek` holds the keys of the node that the table already has. The step is a method
  // of its own, so that the loop of `AddNodeKeysI` does not reason about the table.
  method {:isolate_assertions} AddNodeKeyI(kfs: seq<KeyField>, ts: seq<Node>, i: nat, ghost ek: seq<Key>, key: Key,
                                           tbl: D.HTable<Key, Path>)
    requires i < |ts| && tbl.Valid() && tbl.hf == HashKey && LeastHeld(tbl.m, kfs, ts, i, ek, ts[i].path)
    modifies tbl.Repr
    ensures tbl.Valid() && tbl.hf == HashKey && tbl.Repr == old(tbl.Repr)
    ensures LeastHeld(tbl.m, kfs, ts, i, ek + [key], ts[i].path)
  {
    var h := HashKeyI(key);
    var g := tbl.Get(key, h);
    ghost var m0 := tbl.m;
    var ep := ts[i].path;
    if g.Nothing? || PathLessI(ep, g.v) {
      tbl.Put(key, h, ep);
      assert tbl.m == m0[key := ep];
    } else {
      assert tbl.m == m0;
    }
    assert g == (if key in m0 then D.Just(m0[key]) else D.Nothing);
    LeastHeldStep(m0, kfs, ts, i, ek, ep, key, g, tbl.m);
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
      AddNodeKeyI(kfs, ts, i, keys[..j], keys[j], tbl);
      assert keys[..j + 1] == keys[..j] + [keys[j]];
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

  // What a table lookup gives, as a value of the map that the table stands for.
  ghost function MapGet(m: map<Key, Path>, k: Key): D.Maybe<Path> { if k in m then D.Just(m[k]) else D.Nothing }

  // Whether, for one of the first j keys, the table holds a location other than `p`. Recursive from the last key,
  // so that a loop step needs no quantifier instantiation.
  ghost predicate AnyOtherLocation(keys: seq<Key>, m: map<Key, Path>, p: Path, j: nat) requires j <= |keys| decreases j {
    if j == 0 then false
    else AnyOtherLocation(keys, m, p, j - 1) || (MapGet(m, keys[j - 1]).Just? && MapGet(m, keys[j - 1]).v != p)
  }

  lemma AnyOtherLocationIff(keys: seq<Key>, m: map<Key, Path>, p: Path, j: nat)
    requires j <= |keys|
    ensures AnyOtherLocation(keys, m, p, j) <==> exists jj :: 0 <= jj < j && keys[jj] in m && m[keys[jj]] != p
    decreases j
  {
    if j > 0 { AnyOtherLocationIff(keys, m, p, j - 1); }
  }

  // The second pass for one node: it fails when, for one of its keys, the table holds another location.
  method {:isolate_assertions} AnyOtherLocationI(keys: seq<Key>, p: Path, tbl: D.HTable<Key, Path>) returns (fails: bool)
    requires tbl.Valid() && tbl.hf == HashKey
    ensures fails == AnyOtherLocation(keys, tbl.m, p, |keys|)
  {
    ghost var m0 := tbl.m;
    fails := false;
    var j := 0;
    while j < |keys|
      invariant 0 <= j <= |keys| && tbl.Valid() && tbl.hf == HashKey && tbl.m == m0
      invariant fails == AnyOtherLocation(keys, m0, p, j)
    {
      var h := HashKeyI(keys[j]);
      var g := tbl.Get(keys[j], h);
      assert g == MapGet(m0, keys[j]);
      if g.Just? && g.v != p { fails := true; }
      j := j + 1;
    }
  }

  method {:isolate_assertions} NodeFailsI(kfs: seq<KeyField>, ts: seq<Node>, i: nat, tbl: D.HTable<Key, Path>)
      returns (fails: bool)
    requires i < |ts| && tbl.Valid() && tbl.hf == HashKey && LeastHeld(tbl.m, kfs, ts, |ts|, [], [])
    ensures fails == UniqFails(kfs, ts, ts[i])
  {
    var keys := KeysI(kfs, ts[i]);
    fails := AnyOtherLocationI(keys, ts[i].path, tbl);
    AnyOtherLocationIff(keys, tbl.m, ts[i].path, |keys|);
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
  // BEGIN INDEX
  // What the table of the first pass holds after the keys of the first n target nodes, and the first keys `ek` of
  // the node n (`ep` is its location):
  //   A. each key of the table has a holder: a node before n, or `ek`, with that key and that location.
  //   B. each key of each node before n, and each key of `ek`, is in the table, and no holder of the key has a
  //      location before the location in the table.
  // So the location of a key in the table is the least location of its holders.
  ghost predicate {:opaque} LeastHeldM(m: map<Key, Path>, ms: seq<IndexMember>, n: nat, ek: seq<Key>, ep: Path)
    requires n <= |ms|
  {
    (forall k :: k in m ==>
       (exists j :: 0 <= j < n && k in ms[j].keys && ms[j].node.path == m[k]) || (k in ek && ep == m[k])) &&
    (forall j, k :: 0 <= j < n && k in ms[j].keys ==> k in m && !PathLess(ms[j].node.path, m[k])) &&
    (forall k :: k in ek ==> k in m && !PathLess(ep, m[k]))
  }

  lemma LeastHeldMEmpty(ms: seq<IndexMember>)
    ensures LeastHeldM(map[], ms, 0, [], [])
  { reveal LeastHeldM(); }

  // With no key of the node n yet, the location of the node n plays no part.
  lemma LeastHeldMNoKeys(m: map<Key, Path>, ms: seq<IndexMember>, n: nat, ep: Path, ep2: Path)
    requires n <= |ms| && LeastHeldM(m, ms, n, [], ep)
    ensures LeastHeldM(m, ms, n, [], ep2)
  { reveal LeastHeldM(); }

  // The two parts of `LeastHeldM` that the second pass reads.
  lemma LeastHeldMBefore(m: map<Key, Path>, ms: seq<IndexMember>, n: nat, ek: seq<Key>, ep: Path,
                        j: nat, k: Key)
    requires n <= |ms| && LeastHeldM(m, ms, n, ek, ep) && j < n && k in ms[j].keys
    ensures k in m && !PathLess(ms[j].node.path, m[k])
  { reveal LeastHeldM(); }

  lemma LeastHeldMHolder(m: map<Key, Path>, ms: seq<IndexMember>, n: nat, k: Key)
    requires n <= |ms| && LeastHeldM(m, ms, n, [], []) && k in m
    ensures exists j :: 0 <= j < n && k in ms[j].keys && ms[j].node.path == m[k]
  { reveal LeastHeldM(); }

  // The step of the first pass: the table gets the location `p` for the key `key` unless it holds a location that
  // is not after `p`. `LeastHeldM` holds again, with `key` added to the keys of the node.
  lemma {:isolate_assertions} LeastHeldMStep(m: map<Key, Path>, ms: seq<IndexMember>, n: nat,
                                            ek: seq<Key>, ep: Path, key: Key, g: D.Maybe<Path>, m2: map<Key, Path>)
    requires n <= |ms| && LeastHeldM(m, ms, n, ek, ep)
    requires g == (if key in m then D.Just(m[key]) else D.Nothing)
    requires if g.Nothing? || PathLess(ep, g.v) then m2 == m[key := ep] else m2 == m
    ensures LeastHeldM(m2, ms, n, ek + [key], ep)
  {
    reveal LeastHeldM();
    var ek2 := ek + [key];
    if g.Nothing? || PathLess(ep, g.v) {
      forall k | k in m2
        ensures (exists j :: 0 <= j < n && k in ms[j].keys && ms[j].node.path == m2[k]) || (k in ek2 && ep == m2[k])
      {
        if k == key { assert k in ek2 && ep == m2[k]; } else { assert k in m && m2[k] == m[k]; }
      }
      forall j, k | 0 <= j < n && k in ms[j].keys ensures k in m2 && !PathLess(ms[j].node.path, m2[k]) {
        assert k in m && !PathLess(ms[j].node.path, m[k]);
        if k == key {
          assert g.Just?;
          if PathLess(ms[j].node.path, ep) { PathLessTrans(ms[j].node.path, ep, g.v); }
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
  lemma {:isolate_assertions} LeastHeldMNext(m: map<Key, Path>, ms: seq<IndexMember>, n: nat, ek: seq<Key>)
    requires n < |ms| && ek == ms[n].keys && LeastHeldM(m, ms, n, ek, ms[n].node.path)
    ensures LeastHeldM(m, ms, n + 1, [], [])
  {
    reveal LeastHeldM();
    forall k | k in m ensures exists j :: 0 <= j < n + 1 && k in ms[j].keys && ms[j].node.path == m[k] {
      if !(exists j :: 0 <= j < n && k in ms[j].keys && ms[j].node.path == m[k]) {
        assert k in ek && ms[n].node.path == m[k];
        assert 0 <= n < n + 1 && k in ms[n].keys && ms[n].node.path == m[k];
      }
    }
  }


  // ---------------------------------------------------------------------------------------------------------
  // CNS-014: the failing members of an index (Spec section 11)
  //
  // The two passes of `is-unique` run here on the members of an index, in place of the target nodes of one
  // context node. The first pass keeps the least location of each key in a hash table. The second pass lets a
  // member fail when, for one of its keys, the table holds another location. A member holds its keys, so no
  // pass computes keys.
  // ---------------------------------------------------------------------------------------------------------

  // The first pass for one key of a member: the table gets the location of the member for the key, unless it
  // holds a location that is not after it. `ek` holds the keys of the member that the table already has.
  method {:isolate_assertions} AddKeyI(ms: seq<IndexMember>, i: nat, ghost ek: seq<Key>, key: Key, tbl: D.HTable<Key, Path>)
    requires i < |ms| && tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, i, ek, ms[i].node.path)
    modifies tbl.Repr
    ensures tbl.Valid() && tbl.hf == HashKey && tbl.Repr == old(tbl.Repr)
    ensures LeastHeldM(tbl.m, ms, i, ek + [key], ms[i].node.path)
  {
    var h := HashKeyI(key);
    var g := tbl.Get(key, h);
    ghost var m0 := tbl.m;
    var ep := ms[i].node.path;
    if g.Nothing? || PathLessI(ep, g.v) {
      tbl.Put(key, h, ep);
      assert tbl.m == m0[key := ep];
    } else {
      assert tbl.m == m0;
    }
    assert g == (if key in m0 then D.Just(m0[key]) else D.Nothing);
    LeastHeldMStep(m0, ms, i, ek, ep, key, g, tbl.m);
  }

  // The first pass for one member: the table gets the location of the member for each of its keys.
  method {:isolate_assertions} AddMemberKeysI(ms: seq<IndexMember>, i: nat, tbl: D.HTable<Key, Path>)
    requires i < |ms| && tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, i, [], [])
    modifies tbl.Repr
    ensures tbl.Valid() && tbl.hf == HashKey && tbl.Repr == old(tbl.Repr)
    ensures LeastHeldM(tbl.m, ms, i + 1, [], [])
  {
    var keys := ms[i].keys;
    var j := 0;
    LeastHeldMNoKeys(tbl.m, ms, i, [], ms[i].node.path);
    assert keys[..0] == [];
    while j < |keys|
      invariant 0 <= j <= |keys| && tbl.Valid() && tbl.hf == HashKey && tbl.Repr == old(tbl.Repr)
      invariant LeastHeldM(tbl.m, ms, i, keys[..j], ms[i].node.path)
    {
      AddKeyI(ms, i, keys[..j], keys[j], tbl);
      assert keys[..j + 1] == keys[..j] + [keys[j]];
      j := j + 1;
    }
    assert keys[..j] == keys;
    LeastHeldMNext(tbl.m, ms, i, keys);
  }

  // The first pass: the table holds the least location of each key of the members.
  method {:isolate_assertions} LeastLocationsMI(ms: seq<IndexMember>) returns (tbl: D.HTable<Key, Path>)
    ensures tbl.Valid() && fresh(tbl.Repr) && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
  {
    tbl := new D.HTable<Key, Path>(HashKey, [], 2 * |ms| + 1);
    LeastHeldMEmpty(ms);
    var i := 0;
    while i < |ms|
      invariant 0 <= i <= |ms| && tbl.Valid() && fresh(tbl.Repr) && tbl.hf == HashKey
      invariant LeastHeldM(tbl.m, ms, i, [], [])
    {
      AddMemberKeysI(ms, i, tbl);
      i := i + 1;
    }
  }

  // A member fails (Spec.IndexMemberFails) exactly when, for one of its keys, the table holds another location.
  lemma {:isolate_assertions} MemberFailsOnly(ms: seq<IndexMember>, m: map<Key, Path>, i: nat)
    requires i < |ms| && LeastHeldM(m, ms, |ms|, [], [])
    requires IndexMemberFails(ms, ms[i])
    ensures exists k :: k in ms[i].keys && k in m && m[k] != ms[i].node.path
  {
    var t := ms[i];
    var u :| u in ms && PathLess(u.node.path, t.node.path) && MemberSharesKey(u, t);
    var k :| k in u.keys && k in t.keys;
    var j :| 0 <= j < |ms| && ms[j] == u;
    LeastHeldMBefore(m, ms, |ms|, [], [], j, k);
    assert k in m && !PathLess(u.node.path, m[k]);
    assert m[k] != t.node.path;
  }

  lemma {:isolate_assertions} MemberFailsIf(ms: seq<IndexMember>, m: map<Key, Path>, i: nat, k: Key)
    requires i < |ms| && LeastHeldM(m, ms, |ms|, [], [])
    requires k in ms[i].keys && k in m && m[k] != ms[i].node.path
    ensures IndexMemberFails(ms, ms[i])
  {
    var t := ms[i];
    LeastHeldMBefore(m, ms, |ms|, [], [], i, k);
    PathLessTotal(t.node.path, m[k]);
    LeastHeldMHolder(m, ms, |ms|, k);
    var j :| 0 <= j < |ms| && k in ms[j].keys && ms[j].node.path == m[k];
    assert ms[j] in ms && MemberSharesKey(ms[j], t);
  }

  lemma MemberFailsIff(ms: seq<IndexMember>, m: map<Key, Path>, i: nat)
    requires i < |ms| && LeastHeldM(m, ms, |ms|, [], [])
    ensures IndexMemberFails(ms, ms[i]) <==>
            AnyOtherLocation(ms[i].keys, m, ms[i].node.path, |ms[i].keys|)
  {
    AnyOtherLocationIff(ms[i].keys, m, ms[i].node.path, |ms[i].keys|);
    if IndexMemberFails(ms, ms[i]) { MemberFailsOnly(ms, m, i); }
    if AnyOtherLocation(ms[i].keys, m, ms[i].node.path, |ms[i].keys|) {
      var jj :| 0 <= jj < |ms[i].keys| && ms[i].keys[jj] in m && m[ms[i].keys[jj]] != ms[i].node.path;
      MemberFailsIf(ms, m, i, ms[i].keys[jj]);
    }
  }

  // The second pass for one member.
  method {:isolate_assertions} MemberFailsI(ms: seq<IndexMember>, i: nat, tbl: D.HTable<Key, Path>)
      returns (fails: bool)
    requires i < |ms| && tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
    ensures fails == IndexMemberFails(ms, ms[i])
  {
    fails := AnyOtherLocationI(ms[i].keys, ms[i].node.path, tbl);
    MemberFailsIff(ms, tbl.m, i);
  }

  // The three steps of a loop over a list that the failures of one entry follow.
  lemma MembersOfEntrySnoc(ms: seq<IndexMember>, k: nat, i: nat)
    requires i < |ms|
    ensures MembersOfEntry(ms[..i + 1], k) == MembersOfEntry(ms[..i], k) + (if ms[i].entry == k then [ms[i]] else [])
  {
    assert ms[..i + 1][..i] == ms[..i];
    assert ms[..i + 1][i] == ms[i];
  }

  lemma FailingMembersSnoc(ms: seq<IndexMember>, a: seq<IndexMember>, x: IndexMember)
    ensures FailingMembers(ms, a + [x]) == FailingMembers(ms, a) + (if IndexMemberFails(ms, x) then [x] else [])
  {
    assert (a + [x])[..|a|] == a;
    assert (a + [x])[|a|] == x;
  }

  lemma MemberFailuresAtSnoc(id: Option<string>, a: seq<IndexMember>, x: IndexMember)
    ensures MemberFailuresAt(id, a + [x]) == MemberFailuresAt(id, a) + [Failure(id, x.node.path)]
  {
    assert (a + [x])[..|a|] == a;
    assert (a + [x])[|a|] == x;
  }

  // The failures of the `index` entry at the position k of its entries: the failing members that this entry
  // selected, in the order of the index.
  method {:isolate_assertions} EntryFailuresMI(id: Option<string>, ms: seq<IndexMember>, k: nat,
                                               tbl: D.HTable<Key, Path>) returns (out: seq<Failure>)
    requires tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
    ensures out == MemberFailuresAt(id, FailingMembers(ms, MembersOfEntry(ms, k)))
  {
    var b := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    assert ms[..0] == [];
    while i < |ms|
      invariant 0 <= i <= |ms| && b.Valid() && fresh(b.Repr)
      invariant tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
      invariant b.Seq() == MemberFailuresAt(id, FailingMembers(ms, MembersOfEntry(ms[..i], k)))
    {
      ghost var pre := MembersOfEntry(ms[..i], k);
      ghost var fpre := FailingMembers(ms, pre);
      MembersOfEntrySnoc(ms, k, i);
      if ms[i].entry == k {
        var f := MemberFailsI(ms, i, tbl);
        FailingMembersSnoc(ms, pre, ms[i]);
        assert MembersOfEntry(ms[..i + 1], k) == pre + [ms[i]];
        if f {
          MemberFailuresAtSnoc(id, fpre, ms[i]);
          b.Push(Failure(id, ms[i].node.path));
          assert FailingMembers(ms, MembersOfEntry(ms[..i + 1], k)) == fpre + [ms[i]];
        } else {
          assert FailingMembers(ms, MembersOfEntry(ms[..i + 1], k)) == fpre;
        }
      } else {
        assert MembersOfEntry(ms[..i + 1], k) == pre;
      }
      i := i + 1;
    }
    assert ms[..i] == ms;
    out := b.ToSeq();
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-014 and CNS-024: the members of the index of a name (Spec section 11)
  //
  // The spec adds the target nodes of each `index` entry of the name to a list of members, and a node whose
  // location is already a member keeps the first selection. The program keeps the locations of the members in a
  // hash table, as `DedupI` does, so the check takes constant time. A member of the program holds its keys, so
  // the keys of a node are computed once.
  // ---------------------------------------------------------------------------------------------------------
  const dummyMember: Spec.IndexMember := Spec.IndexMember(0, Node([], JNull), [])

  // The target nodes of one `index` entry: the target nodes of each of its context nodes, joined in order.
  method {:isolate_assertions} IndexEntryNodesI(e: IndexEntry, doc: Json, idx: QIndex) returns (out: seq<Node>)
    requires idx.Valid() && idx.doc == doc
    ensures out == IndexEntryNodes(e, doc)
  {
    var cs := ContextNodesI(IndexAsEntry(e), doc, idx);
    var b := new D.Buf<Node>(dummy);
    var i := 0;
    assert cs[..0] == [];
    while i < |cs|
      invariant 0 <= i <= |cs| && b.Valid() && fresh(b.Repr) && b.Seq() == TargetsOfAll(IndexAsEntry(e), cs[..i])
    {
      var t := TargetsOfI(IndexAsEntry(e), cs[i]);
      assert cs[..i + 1][..i] == cs[..i];
      assert cs[..i + 1][i] == cs[i];
      b.AppendSeq(t);
      i := i + 1;
    }
    assert cs[..i] == cs;
    out := b.ToSeq();
  }

  // Adding a member adds its location to the locations of the members.
  lemma MemberPathsSnoc(ms: seq<IndexMember>, x: IndexMember)
    ensures MemberPaths(ms + [x]) == MemberPaths(ms) + {x.node.path}
  {
    var lhs := MemberPaths(ms + [x]);
    var rhs := MemberPaths(ms) + {x.node.path};
    forall p ensures p in lhs <==> p in rhs {
      if p in lhs {
        var n :| n in ms + [x] && n.node.path == p;
        if n == x { } else { assert n in ms; }
      }
      if p in rhs {
        if p == x.node.path { assert x in ms + [x]; }
        else { var n :| n in ms && n.node.path == p; assert n in ms + [x]; }
      }
    }
  }

  // The members that the nodes `ns` of the entry at the position k add to the members in `b`. `seen` holds the
  // locations of the members. A node whose location is already a member adds nothing.
  method {:isolate_assertions} AddIndexNodesInto(k: nat, e: IndexEntry, ns: seq<Node>, b: D.Buf<IndexMember>,
                                                 seen: D.HTable<Path, bool>)
    requires b.Valid() && seen.Valid() && seen.hf == HashPath && b.Repr !! seen.Repr
    requires seen.m.Keys == MemberPaths(b.Seq())
    modifies b.Repr, seen.Repr
    ensures b.Valid() && seen.Valid() && seen.hf == HashPath && fresh(b.Repr - old(b.Repr)) && b.Repr !! seen.Repr
    ensures seen.Repr == old(seen.Repr)
    ensures b.Seq() == AddIndexNodes(k, e, ns, old(b.Seq()))
    ensures seen.m.Keys == MemberPaths(b.Seq())
  {
    ghost var s0 := b.Seq();
    ghost var r0 := b.Repr;
    var i := 0;
    assert ns[..0] == [];
    while i < |ns|
      invariant 0 <= i <= |ns| && b.Valid() && seen.Valid() && seen.hf == HashPath && b.Repr !! seen.Repr
      invariant fresh(b.Repr - r0) && seen.Repr == old(seen.Repr)
      invariant b.Seq() == AddIndexNodes(k, e, ns[..i], s0)
      invariant seen.m.Keys == MemberPaths(b.Seq())
    {
      assert ns[..i + 1][..i] == ns[..i];
      assert ns[..i + 1][i] == ns[i];
      ghost var d := AddIndexNodes(k, e, ns[..i], s0);
      var t := ns[i];
      var h := HashPathI(t.path);
      var g := seen.Get(t.path, h);
      assert (t.path in MemberPaths(d)) == (t.path in seen.m);
      if g.Nothing? {
        var keys := KeysI(e.keyFields, t);
        MemberPathsSnoc(b.Seq(), Spec.IndexMember(k, t, keys));
        b.Push(Spec.IndexMember(k, t, keys));
        seen.Put(t.path, h, true);
        assert b.Seq() == d + [Spec.IndexMember(k, t, KeysOf(e.keyFields, t))];
      } else {
        assert b.Seq() == d;
      }
      i := i + 1;
    }
    assert ns[..i] == ns;
  }

  // The members of the index of the name `n`, before the members without a key leave it.
  method {:isolate_assertions} IndexMembersI(ixs: seq<IndexEntry>, n: string, doc: Json, idx: QIndex)
      returns (out: seq<IndexMember>)
    requires idx.Valid() && idx.doc == doc
    ensures out == Spec.IndexMembers(ixs, n, doc)
  {
    // The target nodes of each entry with the name n, found once. The entries of other names give no node.
    var nodes: seq<seq<Node>> := [];
    var total: nat := 0;
    var q := 0;
    while q < |ixs|
      invariant 0 <= q <= |ixs| && |nodes| == q
      invariant forall r :: 0 <= r < q ==> nodes[r] == (if ixs[r].name == n then IndexEntryNodes(ixs[r], doc) else [])
    {
      if ixs[q].name == n {
        var ns := IndexEntryNodesI(ixs[q], doc, idx);
        nodes := nodes + [ns];
        total := total + |ns|;
      } else {
        nodes := nodes + [[]];
      }
      q := q + 1;
    }
    var b := new D.Buf<IndexMember>(dummyMember);
    var seen := new D.HTable<Path, bool>(HashPath, [], 2 * total + 1);
    var k := 0;
    assert IndexMembersUpTo(ixs, n, doc, 0) == [];
    while k < |ixs|
      invariant 0 <= k <= |ixs| && |nodes| == |ixs|
      invariant forall r :: 0 <= r < |ixs| ==> nodes[r] == (if ixs[r].name == n then IndexEntryNodes(ixs[r], doc) else [])
      invariant b.Valid() && fresh(b.Repr) && seen.Valid() && fresh(seen.Repr) && seen.hf == HashPath && b.Repr !! seen.Repr
      invariant b.Seq() == IndexMembersUpTo(ixs, n, doc, k)
      invariant seen.m.Keys == MemberPaths(b.Seq())
    {
      if ixs[k].name == n {
        AddIndexNodesInto(k, ixs[k], nodes[k], b, seen);
      }
      k := k + 1;
    }
    out := b.ToSeq();
  }

  // The members with at least one key, in order.
  method {:isolate_assertions} KeyedMembersI(ms: seq<IndexMember>) returns (out: seq<IndexMember>)
    ensures out == KeyedMembers(ms)
  {
    var b := new D.Buf<IndexMember>(dummyMember);
    var i := 0;
    assert ms[..0] == [];
    while i < |ms|
      invariant 0 <= i <= |ms| && b.Valid() && fresh(b.Repr) && b.Seq() == KeyedMembers(ms[..i])
    {
      assert ms[..i + 1][..i] == ms[..i];
      assert ms[..i + 1][i] == ms[i];
      if |ms[i].keys| != 0 { b.Push(ms[i]); }
      i := i + 1;
    }
    assert ms[..i] == ms;
    out := b.ToSeq();
  }

  // The index of the name `n` (CNS-014).
  method IndexOfNameI(ixs: seq<IndexEntry>, n: string, doc: Json, idx: QIndex) returns (out: seq<Spec.IndexMember>)
    requires idx.Valid() && idx.doc == doc
    ensures out == IndexOf(ixs, n, doc)
  {
    var all := IndexMembersI(ixs, n, doc, idx);
    out := KeyedMembersI(all);
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-015 and CNS-017: index-has-key entries (Spec section 11)
  //
  // The program collects the pairs of a target node and one of its keys, removes the repeated pairs, and keeps
  // the pairs whose key the index does not hold. The table of the first pass of the index holds each key of the
  // index, so one lookup answers "is this key in the index".
  // ---------------------------------------------------------------------------------------------------------

  // One pair for each key of a target node, in order.
  method {:isolate_assertions} KeyAtsOfI(t: Node, ks: seq<Key>) returns (out: seq<KeyAt>)
    ensures out == KeyAtsOf(t, ks)
  {
    var b := new D.Buf<KeyAt>(KeyAt(dummy, []));
    var i := 0;
    assert ks[..0] == [];
    while i < |ks|
      invariant 0 <= i <= |ks| && b.Valid() && fresh(b.Repr) && b.Seq() == KeyAtsOf(t, ks[..i])
    {
      assert ks[..i + 1][..i] == ks[..i];
      assert ks[..i + 1][i] == ks[i];
      b.Push(KeyAt(t, ks[i]));
      i := i + 1;
    }
    assert ks[..i] == ks;
    out := b.ToSeq();
  }

  // The pairs of each target node of a list, in order.
  method {:isolate_assertions} KeyAtsOfTargetsI(h: HasKeyEntry, ts: seq<Node>) returns (out: seq<KeyAt>)
    ensures out == KeyAtsOfTargets(h, ts)
  {
    var b := new D.Buf<KeyAt>(KeyAt(dummy, []));
    var i := 0;
    assert ts[..0] == [];
    while i < |ts|
      invariant 0 <= i <= |ts| && b.Valid() && fresh(b.Repr) && b.Seq() == KeyAtsOfTargets(h, ts[..i])
    {
      assert ts[..i + 1][..i] == ts[..i];
      assert ts[..i + 1][i] == ts[i];
      var ks := KeysI(h.keyFields, ts[i]);
      var ps := KeyAtsOfI(ts[i], ks);
      b.AppendSeq(ps);
      i := i + 1;
    }
    assert ts[..i] == ts;
    out := b.ToSeq();
  }

  // The pairs of an `index-has-key` entry: for each context node, each target node, each key.
  method {:isolate_assertions} HasKeyPairsI(h: HasKeyEntry, doc: Json, idx: QIndex) returns (out: seq<KeyAt>)
    requires idx.Valid() && idx.doc == doc
    ensures out == HasKeyPairs(h, doc)
  {
    var cs := ContextNodesI(HasKeyAsEntry(h), doc, idx);
    var b := new D.Buf<KeyAt>(KeyAt(dummy, []));
    var i := 0;
    assert cs[..0] == [];
    while i < |cs|
      invariant 0 <= i <= |cs| && b.Valid() && fresh(b.Repr) && b.Seq() == HasKeyPairsOfContexts(h, cs[..i])
    {
      assert cs[..i + 1][..i] == cs[..i];
      assert cs[..i + 1][i] == cs[i];
      var ts := TargetsOfI(HasKeyAsEntry(h), cs[i]);
      var ps := KeyAtsOfTargetsI(h, ts);
      b.AppendSeq(ps);
      i := i + 1;
    }
    assert cs[..i] == cs;
    out := b.ToSeq();
  }

  // A number for a pair of a location and a key.
  ghost function HashPK(pk: (Path, Key)): nat { (HashPath(pk.0) * 1_000_003 + HashKey(pk.1)) % MOD }
  method HashPKI(pk: (Path, Key)) returns (h: nat)
    ensures h == HashPK(pk)
  {
    var hp := HashPathW(pk.0);
    var hk := HashKeyW(pk.1);
    h := ((hp * 1_000_003 + hk) % 1_000_000_007) as nat;
  }

  // Adding a pair adds its location and key to the pairs of locations and keys.
  lemma KeyAtPairsSnoc(ps: seq<KeyAt>, x: KeyAt)
    ensures KeyAtPairs(ps + [x]) == KeyAtPairs(ps) + {(x.node.path, x.key)}
  {
    var lhs := KeyAtPairs(ps + [x]);
    var rhs := KeyAtPairs(ps) + {(x.node.path, x.key)};
    forall p ensures p in lhs <==> p in rhs {
      if p in lhs {
        var n :| n in ps + [x] && (n.node.path, n.key) == p;
        if n == x { } else { assert n in ps; }
      }
      if p in rhs {
        if p == (x.node.path, x.key) { assert x in ps + [x]; }
        else { var n :| n in ps && (n.node.path, n.key) == p; assert n in ps + [x]; }
      }
    }
  }

  // Removes the repeated pairs, keeping the first of each location and key.
  method {:isolate_assertions} DedupKeyAtsI(ps: seq<KeyAt>) returns (out: seq<KeyAt>)
    ensures out == DedupKeyAts(ps)
  {
    var tbl := new D.HTable<(Path, Key), bool>(HashPK, [], 2 * |ps| + 1);
    var b := new D.Buf<KeyAt>(KeyAt(dummy, []));
    var i := 0;
    assert ps[..0] == [];
    while i < |ps|
      invariant 0 <= i <= |ps|
      invariant tbl.Valid() && fresh(tbl.Repr) && tbl.hf == HashPK && b.Valid() && fresh(b.Repr) && tbl.Repr !! b.Repr
      invariant b.Seq() == DedupKeyAts(ps[..i])
      invariant tbl.m.Keys == KeyAtPairs(b.Seq())
    {
      assert ps[..i + 1][..i] == ps[..i];
      assert ps[..i + 1][i] == ps[i];
      ghost var d := DedupKeyAts(ps[..i]);
      var x := ps[i];
      var h := HashPKI((x.node.path, x.key));
      var g := tbl.Get((x.node.path, x.key), h);
      assert ((x.node.path, x.key) in KeyAtPairs(d)) == ((x.node.path, x.key) in tbl.m);
      if g.Nothing? {
        KeyAtPairsSnoc(b.Seq(), x);
        b.Push(x);
        tbl.Put((x.node.path, x.key), h, true);
        assert b.Seq() == d + [x];
      } else {
        assert b.Seq() == d;
      }
      i := i + 1;
    }
    assert ps[..i] == ps;
    out := b.ToSeq();
  }

  // The keys of a list of members are the keys that some member holds.
  lemma KeysOfMembersIn(ms: seq<IndexMember>, k: Key)
    ensures k in KeysOfMembers(ms) <==> exists j :: 0 <= j < |ms| && k in ms[j].keys
    decreases |ms|
  {
    if |ms| > 0 {
      KeysOfMembersIn(ms[..|ms| - 1], k);
      assert KeysOfMembers(ms) == KeysOfMembers(ms[..|ms| - 1]) + ms[|ms| - 1].keys;
      if k in ms[|ms| - 1].keys { assert 0 <= |ms| - 1 < |ms|; }
      if exists j :: 0 <= j < |ms| && k in ms[j].keys {
        var j :| 0 <= j < |ms| && k in ms[j].keys;
        if j < |ms| - 1 { assert ms[..|ms| - 1][j] == ms[j]; }
      }
    }
  }

  // The table of the first pass holds exactly the keys of the index.
  lemma TableHoldsIndexKeys(ms: seq<IndexMember>, m: map<Key, Path>, k: Key)
    requires LeastHeldM(m, ms, |ms|, [], [])
    ensures k in m <==> k in KeysOfMembers(ms)
  {
    KeysOfMembersIn(ms, k);
    if k in m { LeastHeldMHolder(m, ms, |ms|, k); }
    if exists j :: 0 <= j < |ms| && k in ms[j].keys {
      var j :| 0 <= j < |ms| && k in ms[j].keys;
      LeastHeldMBefore(m, ms, |ms|, [], [], j, k);
    }
  }

  // The pairs whose key the index does not hold.
  method {:isolate_assertions} MissingKeyAtsI(ms: seq<IndexMember>, tbl: D.HTable<Key, Path>, ps: seq<KeyAt>)
      returns (out: seq<KeyAt>)
    requires tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
    ensures out == MissingKeyAts(KeysOfMembers(ms), ps)
  {
    ghost var m0 := tbl.m;
    var b := new D.Buf<KeyAt>(KeyAt(dummy, []));
    var i := 0;
    assert ps[..0] == [];
    while i < |ps|
      invariant 0 <= i <= |ps| && b.Valid() && fresh(b.Repr)
      invariant tbl.Valid() && tbl.hf == HashKey && tbl.m == m0 && LeastHeldM(m0, ms, |ms|, [], [])
      invariant b.Seq() == MissingKeyAts(KeysOfMembers(ms), ps[..i])
    {
      assert ps[..i + 1][..i] == ps[..i];
      assert ps[..i + 1][i] == ps[i];
      var h := HashKeyI(ps[i].key);
      var g := tbl.Get(ps[i].key, h);
      TableHoldsIndexKeys(ms, m0, ps[i].key);
      if g.Nothing? { b.Push(ps[i]); }
      i := i + 1;
    }
    assert ps[..i] == ps;
    out := b.ToSeq();
  }

  // One failure of the entry `id` for each pair of a list, in order.
  method {:isolate_assertions} KeyAtFailuresI(id: Option<string>, ps: seq<KeyAt>) returns (out: seq<Failure>)
    ensures out == KeyAtFailures(id, ps)
  {
    var b := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    assert ps[..0] == [];
    while i < |ps|
      invariant 0 <= i <= |ps| && b.Valid() && fresh(b.Repr) && b.Seq() == KeyAtFailures(id, ps[..i])
    {
      assert ps[..i + 1][..i] == ps[..i];
      assert ps[..i + 1][i] == ps[i];
      b.Push(Failure(id, ps[i].node.path));
      i := i + 1;
    }
    assert ps[..i] == ps;
    out := b.ToSeq();
  }

  // Whether an `index` entry with the name `n` states that the index is partial.
  method {:isolate_assertions} IndexPartialI(ixs: seq<IndexEntry>, n: string) returns (r: bool)
    ensures r == IndexPartial(ixs, n)
  {
    r := false;
    var i := 0;
    while i < |ixs|
      invariant 0 <= i <= |ixs| && r == exists j :: 0 <= j < i && ixs[j].name == n && ixs[j].partial
    {
      if ixs[i].name == n && ixs[i].partial { r := true; }
      i := i + 1;
    }
    // The loop states the existence over the indexes. `IndexPartial` states it over the members, and the two
    // forms are the same. This is an assertion, so the compiler emits no search for a witness.
    assert (exists j :: 0 <= j < |ixs| && ixs[j].name == n && ixs[j].partial) ==
           (exists e :: e in ixs && e.name == n && e.partial);
  }

  // The failures of one `index-has-key` entry. `ms` is the index of the name of the entry, and `tbl` is its table.
  method {:isolate_assertions} HasKeyEntryFailuresI(ixs: seq<IndexEntry>, h: HasKeyEntry, doc: Json, idx: QIndex,
                                                    ms: seq<IndexMember>, tbl: D.HTable<Key, Path>)
      returns (out: seq<Failure>)
    requires idx.Valid() && idx.doc == doc
    requires tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
    requires ms == IndexOf(ixs, h.name, doc)
    ensures out == HasKeyEntryFailures(ixs, h, doc)
  {
    var partial := IndexPartialI(ixs, h.name);
    if partial { return []; }
    var ps := HasKeyPairsI(h, doc, idx);
    var d := DedupKeyAtsI(ps);
    var miss := MissingKeyAtsI(ms, tbl, d);
    out := KeyAtFailuresI(h.id, miss);
  }

  // ---------------------------------------------------------------------------------------------------------
  // The main method for `index` and `index-has-key` (Spec section 11: IndexFailures)
  //
  // The two kinds share the index of a name, so the program builds the index and its table once for each name,
  // and gives each entry with that name its failures. The failures of the entries are kept in two lists, by
  // position, and joined in the order of the spec at the end. The lists are values of Dafny's `seq`, not
  // objects: they have as many items as there are entries, so an update copies a few items.
  // ---------------------------------------------------------------------------------------------------------

  // Whether a name before the position k of a list of names is `n`. Opaque, so that the solver does not unfold the
  // quantifier in the proofs of the loops.
  ghost predicate {:opaque} Named(names: seq<string>, k: nat, n: string) requires k <= |names| {
    exists q :: 0 <= q < k && names[q] == n
  }

  // The facts about `Named` that the loops use: no name before the position 0, one more name, and a name that is
  // before the position k.
  lemma NamedZero(names: seq<string>, n: string)
    ensures !Named(names, 0, n)
  { reveal Named(); }
  lemma NamedStep(names: seq<string>, k: nat, n: string)
    requires k < |names|
    ensures Named(names, k + 1, n) <==> (Named(names, k, n) || names[k] == n)
  { reveal Named(); }
  lemma NamedMem(names: seq<string>, k: nat, q: nat)
    requires q < k <= |names|
    ensures Named(names, k, names[q])
  { reveal Named(); }

  method {:isolate_assertions} NamedI(names: seq<string>, k: nat, n: string) returns (r: bool)
    requires k <= |names|
    ensures r == Named(names, k, n)
  {
    r := false;
    var q := 0;
    NamedZero(names, n);
    while q < k
      invariant 0 <= q <= k && r == Named(names, q, n)
    {
      NamedStep(names, q, n);
      if names[q] == n { r := true; }
      q := q + 1;
    }
  }

  // The failures of every entry with the name `n`. `ires` and `hres` hold the failures of the entries by
  // position. The result changes the items of the entries with the name `n` only.
  method {:isolate_assertions} ProcessNameI(ixs: seq<IndexEntry>, hks: seq<HasKeyEntry>, n: string, doc: Json,
                                            idx: QIndex, ires: seq<seq<Failure>>, hres: seq<seq<Failure>>)
      returns (ires2: seq<seq<Failure>>, hres2: seq<seq<Failure>>)
    requires idx.Valid() && idx.doc == doc && |ires| == |ixs| && |hres| == |hks|
    ensures |ires2| == |ixs| && |hres2| == |hks|
    ensures forall q :: 0 <= q < |ixs| ==>
              ires2[q] == (if ixs[q].name == n then IndexEntryFailures(ixs, q, doc) else ires[q])
    ensures forall q :: 0 <= q < |hks| ==>
              hres2[q] == (if hks[q].name == n then HasKeyEntryFailures(ixs, hks[q], doc) else hres[q])
  {
    var ms := IndexOfNameI(ixs, n, doc, idx);
    var tbl := LeastLocationsMI(ms);
    ires2 := ires;
    var q := 0;
    while q < |ixs|
      invariant 0 <= q <= |ixs| && |ires2| == |ixs|
      invariant tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
      invariant forall r :: 0 <= r < |ixs| ==>
                  ires2[r] == (if ixs[r].name == n && r < q then IndexEntryFailures(ixs, r, doc) else ires[r])
    {
      if ixs[q].name == n {
        var f := EntryFailuresMI(ixs[q].id, ms, q, tbl);
        ires2 := ires2[q := f];
      }
      q := q + 1;
    }
    hres2 := hres;
    var j := 0;
    while j < |hks|
      invariant 0 <= j <= |hks| && |hres2| == |hks|
      invariant tbl.Valid() && tbl.hf == HashKey && LeastHeldM(tbl.m, ms, |ms|, [], [])
      invariant forall r :: 0 <= r < |hks| ==>
                  hres2[r] == (if hks[r].name == n && r < j then HasKeyEntryFailures(ixs, hks[r], doc) else hres[r])
    {
      if hks[j].name == n {
        var f := HasKeyEntryFailuresI(ixs, hks[j], doc, idx, ms, tbl);
        hres2 := hres2[j := f];
      }
      j := j + 1;
    }
  }

  // THE MAIN METHOD for `index` and `index-has-key`. Its promise is the theorem of these kinds: the result equals
  // the spec's IndexFailures. Api.CheckIndexes calls it.
  // The names of the entries: the names of the `index` entries, in order, and then the names of the `index-has-key`
  // entries. The name of the entry at the position q of `ixs` is at q, and the name of the entry at the position q of
  // `hks` is at |ixs| + q.
  function EntryNames(ixs: seq<IndexEntry>, hks: seq<HasKeyEntry>): seq<string> {
    seq(|ixs|, i requires 0 <= i < |ixs| => ixs[i].name) + seq(|hks|, j requires 0 <= j < |hks| => hks[j].name)
  }

  // The failures of every entry, by position. Each distinct name is processed once, at its first place in the list of
  // names.
  method {:isolate_assertions} ProcessAllNamesI(ixs: seq<IndexEntry>, hks: seq<HasKeyEntry>, doc: Json, idx: QIndex)
      returns (ires: seq<seq<Failure>>, hres: seq<seq<Failure>>)
    requires idx.Valid() && idx.doc == doc
    ensures |ires| == |ixs| && |hres| == |hks|
    ensures forall q :: 0 <= q < |ixs| ==> ires[q] == IndexEntryFailures(ixs, q, doc)
    ensures forall q :: 0 <= q < |hks| ==> hres[q] == HasKeyEntryFailures(ixs, hks[q], doc)
  {
    var names := EntryNames(ixs, hks);
    ires := seq(|ixs|, _ => []);
    hres := seq(|hks|, _ => []);
    var k := 0;
    forall q | 0 <= q < |ixs| ensures !Named(names, 0, ixs[q].name) { NamedZero(names, ixs[q].name); }
    forall q | 0 <= q < |hks| ensures !Named(names, 0, hks[q].name) { NamedZero(names, hks[q].name); }
    while k < |names|
      invariant 0 <= k <= |names| && |ires| == |ixs| && |hres| == |hks|
      invariant forall q :: 0 <= q < |ixs| && Named(names, k, ixs[q].name) ==> ires[q] == IndexEntryFailures(ixs, q, doc)
      invariant forall q :: 0 <= q < |hks| && Named(names, k, hks[q].name) ==> hres[q] == HasKeyEntryFailures(ixs, hks[q], doc)
    {
      var done := NamedI(names, k, names[k]);
      if !done {
        ires, hres := ProcessNameI(ixs, hks, names[k], doc, idx, ires, hres);
      }
      forall q | 0 <= q < |ixs| && Named(names, k + 1, ixs[q].name) ensures ires[q] == IndexEntryFailures(ixs, q, doc) {
        NamedStep(names, k, ixs[q].name);
        if ixs[q].name == names[k] {
          assert !done ==> ires[q] == IndexEntryFailures(ixs, q, doc);
          assert done ==> Named(names, k, ixs[q].name);
        } else {
          assert Named(names, k, ixs[q].name);
        }
      }
      forall q | 0 <= q < |hks| && Named(names, k + 1, hks[q].name) ensures hres[q] == HasKeyEntryFailures(ixs, hks[q], doc) {
        NamedStep(names, k, hks[q].name);
        if hks[q].name == names[k] {
          assert !done ==> hres[q] == HasKeyEntryFailures(ixs, hks[q], doc);
          assert done ==> Named(names, k, hks[q].name);
        } else {
          assert Named(names, k, hks[q].name);
        }
      }
      k := k + 1;
    }
    forall q | 0 <= q < |ixs| ensures Named(names, |names|, ixs[q].name) {
      assert names[q] == ixs[q].name;
      NamedMem(names, |names|, q);
    }
    forall q | 0 <= q < |hks| ensures Named(names, |names|, hks[q].name) {
      assert names[|ixs| + q] == hks[q].name;
      NamedMem(names, |names|, |ixs| + q);
    }
  }

  method {:isolate_assertions} CheckIndexes(ixs: seq<IndexEntry>, hks: seq<HasKeyEntry>, doc: Json)
      returns (out: seq<Failure>)
    ensures out == IndexFailures(ixs, hks, doc)
  {
    var mapped: seq<Entry> := seq(|ixs|, i requires 0 <= i < |ixs| => IndexAsEntry(ixs[i]))
                            + seq(|hks|, j requires 0 <= j < |hks| => HasKeyAsEntry(hks[j]));
    var idx := BuildQIndexI(mapped, doc);
    var ires, hres := ProcessAllNamesI(ixs, hks, doc, idx);
    // The failures in the order of the spec: the entries `ixs`, then the entries `hks`.
    var b := new D.Buf<Failure>(Failure(None, []));
    var a := 0;
    while a < |ixs|
      invariant 0 <= a <= |ixs| && b.Valid() && fresh(b.Repr) && b.Seq() == IndexFailuresUpTo(ixs, doc, a)
    {
      b.AppendSeq(ires[a]);
      a := a + 1;
    }
    var c := 0;
    while c < |hks|
      invariant 0 <= c <= |hks| && b.Valid() && fresh(b.Repr)
      invariant b.Seq() == IndexFailuresUpTo(ixs, doc, |ixs|) + HasKeyFailuresUpTo(ixs, hks, doc, c)
    {
      b.AppendSeq(hres[c]);
      c := c + 1;
    }
    out := b.ToSeq();
  }
  // END INDEX

  // ---------------------------------------------------------------------------------------------------------
  // CNS-016: expect entries (Spec section 12)
  //
  // The context nodes and the target nodes of an expect entry are those of `ExpectAsEntry(e)`, so this part
  // reuses ContextNodesI and TargetsFromI. For each target node, the program runs the test query on the array
  // that holds only that node (`RunQueryI`), and gives one failure when the result is empty.
  // ---------------------------------------------------------------------------------------------------------

  // The failures of one entry: the target nodes whose test selects no node, in the order of the target nodes.
  method {:isolate_assertions} ExpectEntryFailuresI(e: ExpectEntry, doc: Json, idx: QIndex) returns (out: seq<Failure>)
    requires idx.Valid() && idx.doc == doc
    ensures out == ExpectEntryFailures(e, doc)
  {
    var cs := ContextNodesI(ExpectAsEntry(e), doc, idx);
    var ts := TargetsFromI(ExpectAsEntry(e), doc, cs);
    var b := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |ts|
      invariant 0 <= i <= |ts| && b.Valid() && fresh(b.Repr) && b.Seq() == ExpectTargetFailures(e, ts[..i])
    {
      var r := RunQueryI(e.test, [Node([], JArr([ts[i].val]))]);
      assert ts[..i + 1][..i] == ts[..i];
      assert ts[..i + 1][i] == ts[i];
      if |r| == 0 { b.Push(Failure(e.id, ts[i].path)); }
      i := i + 1;
    }
    assert ts[..i] == ts;
    out := b.ToSeq();
  }

  // THE MAIN METHOD for expect. Its promise is the theorem of this kind: the result equals the spec's
  // ExpectFailures. Api.CheckExpect calls it.
  method {:isolate_assertions} CheckExpectI(es: seq<ExpectEntry>, doc: Json) returns (out: seq<Failure>)
    ensures out == ExpectFailures(es, doc)
  {
    var mapped := seq(|es|, i requires 0 <= i < |es| => ExpectAsEntry(es[i]));
    var idx := BuildQIndexI(mapped, doc);
    var ob := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es|
      invariant idx.Valid() && idx.doc == doc && ob.Valid() && fresh(ob.Repr) && idx.Repr !! ob.Repr
      invariant ob.Seq() == ExpectFailuresUpTo(es, doc, i)
    {
      var f := ExpectEntryFailuresI(es[i], doc, idx);
      ob.AppendSeq(f);
      i := i + 1;
    }
    out := ob.ToSeq();
  }

  // ---------------------------------------------------------------------------------------------------------
  // CNS-010: matches entries (Spec section 13)
  //
  // The context nodes and the target nodes of a matches entry are those of `MatchesAsEntry(e)`, so this part
  // reuses ContextNodesI and TargetsFromI. For each target node, the program tests the string of the node
  // against the pattern, and gives one failure when the node holds no string or the pattern does not match.
  //
  // The matcher reads the string by position. It makes no copy of a part of the string, and its recursion depth
  // is the number of items of the pattern, not the length of the string.
  // ---------------------------------------------------------------------------------------------------------

  // Whether a character is in a class: one pass over the ranges.
  method InClassI(cls: CharClass, c: char) returns (r: bool)
    ensures r == InClass(cls, c)
  {
    var rs := cls.ranges;
    var i := 0;
    while i < |rs|
      invariant 0 <= i <= |rs|
      invariant forall j :: 0 <= j < i ==> !(rs[j].lo <= c <= rs[j].hi)
    {
      if rs[i].lo <= c <= rs[i].hi {
        assert InRanges(rs, c);
        return !cls.negated;
      }
      i := i + 1;
    }
    assert !InRanges(rs, c);
    return cls.negated;
  }

  // Whether the string from the position `pos` matches the items from the item `ii`.
  //
  // The spec says "some division exists". The program finds `run`: the number of characters from `pos` that
  // are in the class of the item, up to the maximum count of the item. A part of the item cannot be longer.
  // Then the program tries each count from the minimum to `run`, in order, and it stops at the first count for
  // which the other items match the rest of the string.
  method {:isolate_assertions} ItemsMatchI(items: seq<Item>, ii: nat, s: string, pos: nat) returns (r: bool)
    requires ii <= |items| && pos <= |s|
    ensures r == ItemsMatch(items[ii..], s[pos..])
    decreases |items| - ii
  {
    ghost var rest := items[ii..];
    ghost var t := s[pos..];
    if ii == |items| {
      return pos == |s|;
    }
    var it := items[ii];
    assert rest[0] == it;
    assert rest[1..] == items[ii + 1..];
    ItemsMatchSplit(rest, t);
    // 1. The longest part that the item permits.
    var run := 0;
    ghost var stopped := false;
    while pos + run < |s| && (it.max.None? || run < it.max.v)
      invariant pos + run <= |s| && (it.max.None? || run <= it.max.v)
      invariant forall j :: pos <= j < pos + run ==> InClass(it.cls, s[j])
      invariant !stopped
      decreases |s| - pos - run
    {
      var c := InClassI(it.cls, s[pos + run]);
      if !c { stopped := true; break; }
      run := run + 1;
    }
    // No part is longer than `run`: the string ends, or the maximum count stops it, or the next character is
    // not in the class.
    assert forall k: nat :: SplitOk(rest, t, k) ==> k <= run by {
      forall k: nat | SplitOk(rest, t, k) ensures k <= run {
        if k > run {
          assert pos + run < |s| && stopped;
          assert t[..k][run] == s[pos + run];
          assert InClass(it.cls, t[..k][run]);
        }
      }
    }
    if run < it.min {
      return false;
    }
    // 2. Each count from the minimum to `run`.
    var k := it.min;
    while k <= run
      invariant it.min <= k <= run + 1
      invariant forall k': nat :: k' < k ==> !SplitOk(rest, t, k')
    {
      var sub := ItemsMatchI(items, ii + 1, s, pos + k);
      assert t[k..] == s[pos + k..];
      if sub {
        assert AllInClass(it.cls, t[..k]) by {
          forall j | 0 <= j < k ensures InClass(it.cls, t[..k][j]) { assert t[..k][j] == s[pos + j]; }
        }
        assert SplitOk(rest, t, k);
        return true;
      }
      k := k + 1;
    }
    return false;
  }

  // `%` is not a character of `FragmentChar`. Thus a string has at most one division into tokens, and FragmentI
  // can read it from the left with no second attempt.
  lemma PercentNotFragmentChar()
    ensures !InClass(FragmentChar, '%')
  {
    var rs := FragmentChar.ranges;
    assert |rs| == 22;
    forall i | 0 <= i < |rs| ensures !(rs[i].lo <= '%' <= rs[i].hi) {
    }
  }

  // Whether a string matches `PFragment`: one loop over the string, one token for each pass.
  method {:isolate_assertions} FragmentI(s: string) returns (r: bool)
    ensures r == FragmentMatch(s)
  {
    if |s| == 0 { return false; }
    // The two classes, read once. The translation of a constant builds its value at each use.
    var fragmentChar := FragmentChar;
    var upperHex := UpperHex;
    var i := 0;
    while i < |s|
      invariant 0 <= i <= |s|
      invariant FragmentTokens(s) == FragmentTokens(s[i..])
    {
      ghost var t := s[i..];
      assert t[0] == s[i];
      var a := InClassI(fragmentChar, s[i]);
      if a {
        PercentNotFragmentChar();
        assert t[1..] == s[i + 1..];
        i := i + 1;
      } else if i + 2 < |s| && s[i] == '%' {
        assert t[1] == s[i + 1] && t[2] == s[i + 2];
        var h1 := InClassI(upperHex, s[i + 1]);
        var h2 := InClassI(upperHex, s[i + 2]);
        if h1 && h2 {
          assert t[3..] == s[i + 3..];
          i := i + 3;
        } else {
          return false;
        }
      } else {
        return false;
      }
    }
    assert s[i..] == [];
    return true;
  }

  // Whether a target node passes: it holds a string that the pattern matches in full.
  method ValueMatchesI(p: Pattern, t: Node) returns (r: bool)
    ensures r == ValueMatches(p, t)
  {
    if !t.val.JStr? { return false; }
    var s := t.val.s;
    assert s[0..] == s;
    if p.PItems? {
      assert p.items[0..] == p.items;
      r := ItemsMatchI(p.items, 0, s, 0);
    } else if p.PTrimmedLine? {
      assert TrimmedShort[0..] == TrimmedShort && TrimmedLong[0..] == TrimmedLong;
      r := ItemsMatchI(TrimmedShort, 0, s, 0);
      if !r { r := ItemsMatchI(TrimmedLong, 0, s, 0); }
    } else {
      r := FragmentI(s);
    }
  }

  // The failures of one entry: the target nodes that do not pass, in the order of the target nodes.
  method {:isolate_assertions} MatchesEntryFailuresI(e: MatchesEntry, doc: Json, idx: QIndex) returns (out: seq<Failure>)
    requires idx.Valid() && idx.doc == doc
    ensures out == MatchesEntryFailures(e, doc)
  {
    var cs := ContextNodesI(MatchesAsEntry(e), doc, idx);
    var ts := TargetsFromI(MatchesAsEntry(e), doc, cs);
    var b := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |ts|
      invariant 0 <= i <= |ts| && b.Valid() && fresh(b.Repr) && b.Seq() == MatchesTargetFailures(e, ts[..i])
    {
      var ok := ValueMatchesI(e.pattern, ts[i]);
      assert ts[..i + 1][..i] == ts[..i];
      assert ts[..i + 1][i] == ts[i];
      if !ok { b.Push(Failure(e.id, ts[i].path)); }
      i := i + 1;
    }
    assert ts[..i] == ts;
    out := b.ToSeq();
  }

  // THE MAIN METHOD for matches. Its promise is the theorem of this kind: the result equals the spec's
  // MatchesFailures. Api.CheckMatches calls it.
  method {:isolate_assertions} CheckMatchesI(es: seq<MatchesEntry>, doc: Json) returns (out: seq<Failure>)
    ensures out == MatchesFailures(es, doc)
  {
    var mapped := seq(|es|, i requires 0 <= i < |es| => MatchesAsEntry(es[i]));
    var idx := BuildQIndexI(mapped, doc);
    var ob := new D.Buf<Failure>(Failure(None, []));
    var i := 0;
    while i < |es|
      invariant 0 <= i <= |es|
      invariant idx.Valid() && idx.doc == doc && ob.Valid() && fresh(ob.Repr) && idx.Repr !! ob.Repr
      invariant ob.Seq() == MatchesFailuresUpTo(es, doc, i)
    {
      var f := MatchesEntryFailuresI(es[i], doc, idx);
      ob.AppendSeq(f);
      i := i + 1;
    }
    out := ob.ToSeq();
  }
}
