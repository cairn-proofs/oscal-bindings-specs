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
 * Properties of the specification
 * ===========================================================================================================
 *
 * Spec.dfy DEFINES the failures. This file PROVES that the definition has the properties that the prose requires:
 *
 *     CNS-017: "An entry SHALL give at most one failure for one location."
 *     CNS-012, CNS-013 and CNS-026: the scenarios of keys, of is-unique failures and of the order of locations.
 *     CNS-010: a target node of a `matches` entry that holds no string gives one failure, and the definition of
 *     a class sequence has its plain meaning.
 *
 * It states the scenarios as lemmas because the corpus cannot test each of them: no is-unique entry of the manifest
 * has a prefix or a key field that selects several values.
 *
 * Nothing here runs, and the program in Impl.dfy does not use it. Its job is to catch a definition in
 * Spec.dfy that says something the prose does not. If someone changed Spec.dfy so that an entry could fail
 * twice at one place (for example, by removing a Dedup), this file would no longer verify.
 *
 * HOW TO READ A LEMMA
 *
 *   lemma Name(args)
 *     requires A        what we may assume
 *     ensures B         what the lemma proves, for every possible value of the arguments
 *   { ... }             the proof: hints that lead Dafny's solver from A to B
 *
 * You do not need to follow a proof body to trust the result. Dafny checks each step; if a step is wrong,
 * verification fails. Read the `ensures` lines: they are the claims.
 *
 * Other notation used here:
 *   forall a, b :: c ==> d       for all a and b, if c then d
 *   assert c                     a stepping stone: Dafny proves c, then may use it
 *   var n :| c                   pick some n for which c holds (Dafny proves one exists)
 *   forall x | c ensures d { }   prove d for every x with c
 */
include "Spec.dfy"

module SpecProps {
  import opened Spec

  // All nodes of a list have different locations.
  ghost predicate DistinctPaths(ns: seq<Node>) {
    forall a, b :: 0 <= a < b < |ns| ==> ns[a].path != ns[b].path
  }

  // CLAIM: after Dedup, no location appears twice.
  //
  // Proof idea: by induction on the list. Dedup of all but the last node has distinct locations (the claim
  // for the shorter list). Dedup adds the last node only when its location is not there yet, so the result
  // still has distinct locations.
  lemma DedupDistinct(ns: seq<Node>)
    ensures DistinctPaths(Dedup(ns))
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      var last := ns[|ns| - 1];
      DedupDistinct(pre);
      var d := Dedup(pre);
      if last.path !in PathsOf(d) {
        forall a, b | 0 <= a < b < |d + [last]| ensures (d + [last])[a].path != (d + [last])[b].path {
          if b == |d| { assert d[a] in d; assert d[a].path in PathsOf(d); }
        }
      }
    }
  }

  // CLAIM, for one entry and a list of nodes with distinct locations:
  //   1. the failures have pairwise different locations, and
  //   2. every failure is at the location of one of the nodes.
  //
  // Proof idea: by induction on the list. A node gives at most one failure, at its own location. Claim 2 for
  // the shorter list says every earlier failure is at an earlier node's location, and those differ from the
  // last node's location.
  lemma NodeFailuresDistinct(es: seq<Entry>, doc: Json, i: nat, ns: seq<Node>)
    requires i < |es| && DistinctPaths(ns)
    ensures forall a, b :: 0 <= a < b < |NodeFailures(es, doc, i, ns)| ==>
              NodeFailures(es, doc, i, ns)[a].location != NodeFailures(es, doc, i, ns)[b].location
    ensures forall f :: f in NodeFailures(es, doc, i, ns) ==> exists n :: n in ns && n.path == f.location
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      var last := ns[|ns| - 1];
      assert DistinctPaths(pre);
      NodeFailuresDistinct(es, doc, i, pre);
      var fs := NodeFailures(es, doc, i, pre);
      var nf := NodeFailure(es, doc, i, last);
      assert NodeFailures(es, doc, i, ns) == fs + nf;
      if |nf| == 1 {
        forall a | 0 <= a < |fs| ensures fs[a].location != last.path {
          assert fs[a] in fs;
          var n :| n in pre && n.path == fs[a].location;
          var k :| 0 <= k < |pre| && pre[k] == n;
          assert pre[k] == ns[k];
        }
        forall f | f in fs + nf ensures exists n :: n in ns && n.path == f.location {
          if f in nf { assert last in ns; } else {
            var n :| n in pre && n.path == f.location; assert n in ns;
          }
        }
      } else {
        forall f | f in fs ensures exists n :: n in ns && n.path == f.location {
          var n :| n in pre && n.path == f.location; assert n in ns;
        }
      }
    }
  }

  // CLAIM (CNS-017): for any manifest, any document and any allowed-values entry, the failures of that entry
  // have pairwise different locations.
  //
  // Proof: the target nodes of an entry come out of Dedup, so they have distinct locations
  // (DedupDistinct); and failures over nodes with distinct locations have distinct locations
  // (NodeFailuresDistinct).
  //
  // Two DIFFERENT entries can still fail at the same location: CNS-008.02 requires a node to give one failure
  // for each closed entry of its applicable set.
  lemma AtMostOneFailurePerLocation(es: seq<Entry>, doc: Json, i: nat)
    requires i < |es|
    ensures forall a, b :: 0 <= a < b < |EntryFailures(es, doc, i)| ==>
              EntryFailures(es, doc, i)[a].location != EntryFailures(es, doc, i)[b].location
  {
    DedupDistinct(TargetsOfAll(es[i], ContextNodes(es[i], doc)));
    NodeFailuresDistinct(es, doc, i, Targets(es[i], doc));
  }

  // CLAIM, for one has-cardinality entry and a list of context nodes with distinct locations:
  //   1. the failures have pairwise different locations, and
  //   2. every failure is at the location of one of the nodes.
  //
  // Proof idea: the same induction as NodeFailuresDistinct. A context node gives at most one failure, at its
  // own location.
  lemma CardNodeFailuresDistinct(e: CardEntry, cs: seq<Node>)
    requires DistinctPaths(cs)
    ensures forall a, b :: 0 <= a < b < |CardNodeFailures(e, cs)| ==>
              CardNodeFailures(e, cs)[a].location != CardNodeFailures(e, cs)[b].location
    ensures forall f :: f in CardNodeFailures(e, cs) ==> exists n :: n in cs && n.path == f.location
    decreases |cs|
  {
    if |cs| > 0 {
      var pre := cs[..|cs| - 1];
      var last := cs[|cs| - 1];
      assert DistinctPaths(pre);
      CardNodeFailuresDistinct(e, pre);
      var fs := CardNodeFailures(e, pre);
      var nf := CardNodeFailure(e, last);
      assert CardNodeFailures(e, cs) == fs + nf;
      if |nf| == 1 {
        forall a | 0 <= a < |fs| ensures fs[a].location != last.path {
          assert fs[a] in fs;
          var n :| n in pre && n.path == fs[a].location;
          var k :| 0 <= k < |pre| && pre[k] == n;
          assert pre[k] == cs[k];
        }
        forall f | f in fs + nf ensures exists n :: n in cs && n.path == f.location {
          if f in nf { assert last in cs; } else {
            var n :| n in pre && n.path == f.location; assert n in cs;
          }
        }
      } else {
        forall f | f in fs ensures exists n :: n in cs && n.path == f.location {
          var n :| n in pre && n.path == f.location; assert n in cs;
        }
      }
    }
  }

  // CLAIM (CNS-017): for any manifest, any document and any has-cardinality entry, the failures of that entry
  // have pairwise different locations.
  //
  // Proof: the context nodes of an entry come out of Dedup, so they have distinct locations (DedupDistinct);
  // and failures over nodes with distinct locations have distinct locations (CardNodeFailuresDistinct).
  lemma CardAtMostOneFailurePerLocation(es: seq<CardEntry>, doc: Json, i: nat)
    requires i < |es|
    ensures forall a, b :: 0 <= a < b < |CardEntryFailures(es[i], doc)| ==>
              CardEntryFailures(es[i], doc)[a].location != CardEntryFailures(es[i], doc)[b].location
  {
    DedupDistinct(RunAll(AsEntry(es[i]).docContext, [Node([], doc)]));
    CardNodeFailuresDistinct(es[i], ContextNodes(AsEntry(es[i]), doc));
  }

  // =========================================================================================================
  // The order of locations (CNS-026). The lemmas that `PathLess` is a strict total order are in Spec.dfy, because
  // Impl.dfy uses them.
  // =========================================================================================================

  // CNS-026.01: the index segments 2 and 10 compare as numbers.
  lemma TwoIndexSegments()
    ensures PathLess([SIdx(2)], [SIdx(10)]) && !PathLess([SIdx(10)], [SIdx(2)])
  {
    assert [SIdx(2)][1..] == [] && [SIdx(10)][1..] == [];
  }

  // CNS-026.02: the name `B` (U+0042) comes before the name `a` (U+0061).
  lemma TwoNames()
    ensures PathLess([SKey("B")], [SKey("a")]) && !PathLess([SKey("a")], [SKey("B")])
  {
  }

  // CNS-026.03: the name U+FF5E comes before the name U+1F600. A `char` is a code point (`--unicode-char=true`), so
  // the order is that of the code points, not that of UTF-16 code units.
  lemma TwoNamesOutsideTheBasicMultilingualPlane()
    ensures PathLess([SKey("\U{FF5E}")], [SKey("\U{1F600}")]) && !PathLess([SKey("\U{1F600}")], [SKey("\U{FF5E}")])
  {
  }

  // CNS-026.04: the location `$['a']` is a prefix of the location `$['a']['b']`, and it comes first.
  lemma ALocationThatIsAPrefix()
    ensures PathLess([SKey("a")], [SKey("a"), SKey("b")]) && !PathLess([SKey("a"), SKey("b")], [SKey("a")])
  {
    assert [SKey("a")][1..] == [] && [SKey("a"), SKey("b")][1..] == [SKey("b")];
  }

  // =========================================================================================================
  // Keys (CNS-012) and is-unique failures (CNS-013, CNS-017)
  // =========================================================================================================

  // CNS-012.01: a key field that selects no node gives the one value `None`, and a target node whose one key field
  // selects nothing has no key.
  lemma KeyFieldThatSelectsNothing(kf: KeyField, t: Node)
    requires KeyFieldNodes(kf, t) == []
    ensures KeyFieldValues(kf, t) == [None]
    ensures KeysOf([kf], t) == []
  {
    reveal KeysOf();
    var vs: seq<Option<string>> := [None];
    var empty: Key := [];
    assert [kf][..0] == [];
    assert KeyCombos([], t, 0) == [empty];
    assert KeyCombos([kf], t, 1) == ExtendKeys([empty], vs);
    assert [empty][..0] == [];
    assert ExtendKeys([], vs) == [];
    assert vs[..0] == [];
    assert AppendEach(empty, []) == [];
    assert empty + [None] == [None];
    assert AppendEach(empty, vs) == [[None]];
    assert ExtendKeys([empty], vs) == [[None]];
    assert AllNull([None]);
    var ks: seq<Key> := [[None]];
    assert ks[..0] == [];
    assert RealKeys(ks) == [];
  }

  // CNS-012.02: a key field with the prefix `#` gives the value `a1b2` for the string `#a1b2`.
  lemma KeyFieldWithAPrefix(target: seq<Query>, p: Path)
    ensures KeyFieldValue(KeyField(target, Some("#")), Node(p, JStr("#a1b2"))) == Some("a1b2")
  {
    assert "#" <= "#a1b2";
    assert "#a1b2"[1..] == "a1b2";
  }

  // CLAIM, for a list of nodes: the nodes of `FailingNodes` are nodes of the list, and the result is not longer
  // than the list.
  lemma FailingNodesSubset(kfs: seq<KeyField>, ts: seq<Node>, ns: seq<Node>)
    ensures forall f :: f in FailingNodes(kfs, ts, ns) ==> f in ns
    ensures DistinctPaths(ns) ==> DistinctPaths(FailingNodes(kfs, ts, ns))
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      FailingNodesSubset(kfs, ts, pre);
      var last := ns[|ns| - 1];
      var fs := FailingNodes(kfs, ts, pre);
      assert FailingNodes(kfs, ts, ns) == fs + (if UniqFails(kfs, ts, last) then [last] else []);
      forall f | f in fs ensures f in ns { assert f in pre; }
      if DistinctPaths(ns) {
        assert DistinctPaths(pre);
        if UniqFails(kfs, ts, last) {
          forall a, b | 0 <= a < b < |fs + [last]| ensures (fs + [last])[a].path != (fs + [last])[b].path {
            if b == |fs| {
              var x := fs[a];
              assert x in fs;
              var k :| 0 <= k < |pre| && pre[k] == x;
              assert ns[k] == x;
            }
          }
        }
      }
    }
  }

  // The first of three nodes with the same key gives no failure.
  lemma FirstNodeDoesNotFail(kfs: seq<KeyField>, ts: seq<Node>, k: Key)
    requires |ts| == 3 && (forall i :: 0 <= i < 3 ==> k in KeysOf(kfs, ts[i]))
    requires PathLess(ts[0].path, ts[1].path) && PathLess(ts[1].path, ts[2].path)
    ensures !UniqFails(kfs, ts, ts[0])
  {
    PathLessTrans(ts[0].path, ts[1].path, ts[2].path);
    PathLessAsym(ts[0].path, ts[1].path);
    PathLessAsym(ts[0].path, ts[2].path);
    PathLessIrrefl(ts[0].path);
    if UniqFails(kfs, ts, ts[0]) {
      var u :| u in ts && PathLess(u.path, ts[0].path) && SharesKey(kfs, u, ts[0]);
      var i :| 0 <= i < 3 && ts[i] == u;
      assert i == 0 || i == 1 || i == 2;
      assert false;
    }
  }

  // A node after another node with the same key fails.
  lemma LaterNodeFails(kfs: seq<KeyField>, ts: seq<Node>, k: Key, i: nat, j: nat)
    requires i < j < |ts| && k in KeysOf(kfs, ts[i]) && k in KeysOf(kfs, ts[j])
    requires PathLess(ts[i].path, ts[j].path)
    ensures UniqFails(kfs, ts, ts[j])
  {
    assert ts[i] in ts;
    assert SharesKey(kfs, ts[i], ts[j]);
  }

  // CNS-013.01: three target nodes of one context node have the same one key, and they are in the order of their
  // locations. The first gives no failure, and each of the other two gives one.
  lemma ThreeNodesWithTheSameKey(e: UniqEntry, c: Node, ts: seq<Node>, k: Key)
    requires ts == TargetsOf(UniqAsEntry(e), c)
    requires |ts| == 3 && (forall i :: 0 <= i < 3 ==> KeysOf(e.keyFields, ts[i]) == [k])
    requires PathLess(ts[0].path, ts[1].path) && PathLess(ts[1].path, ts[2].path)
    ensures UniqContextFailing(e, c) == [ts[1], ts[2]]
  {
    var kfs := e.keyFields;
    assert forall i :: 0 <= i < 3 ==> k in KeysOf(kfs, ts[i]);
    PathLessTrans(ts[0].path, ts[1].path, ts[2].path);
    FirstNodeDoesNotFail(kfs, ts, k);
    LaterNodeFails(kfs, ts, k, 0, 1);
    LaterNodeFails(kfs, ts, k, 0, 2);
    assert ts[..3] == ts && ts[..2][..1] == ts[..1] && ts[..1][..0] == [] && ts[..3][..2] == ts[..2];
    assert FailingNodes(kfs, ts, ts[..0]) == [];
    assert FailingNodes(kfs, ts, ts[..1]) == [];
    assert FailingNodes(kfs, ts, ts[..2]) == [ts[1]];
    assert FailingNodes(kfs, ts, ts) == [ts[1], ts[2]];
  }

  // CLAIM (CNS-017): for any manifest, any document and any is-unique entry, the failures of that entry have
  // pairwise different locations.
  //
  // Proof: the failures are at the nodes of `Dedup`, which have distinct locations (DedupDistinct), and
  // `FailuresAt` gives one failure at the location of each node.
  lemma FailuresAtLocations(id: Option<string>, ns: seq<Node>)
    ensures |FailuresAt(id, ns)| == |ns|
    ensures forall a :: 0 <= a < |ns| ==> FailuresAt(id, ns)[a].location == ns[a].path
    decreases |ns|
  {
    if |ns| > 0 {
      FailuresAtLocations(id, ns[..|ns| - 1]);
    }
  }

  lemma UniqAtMostOneFailurePerLocation(es: seq<UniqEntry>, doc: Json, i: nat)
    requires i < |es|
    ensures forall a, b :: 0 <= a < b < |UniqEntryFailures(es[i], doc)| ==>
              UniqEntryFailures(es[i], doc)[a].location != UniqEntryFailures(es[i], doc)[b].location
  {
    var e := es[i];
    var all := UniqFailingAll(e, ContextNodes(UniqAsEntry(e), doc));
    DedupDistinct(all);
    FailuresAtLocations(e.id, UniqEntryNodes(e, doc));
  }

  // =========================================================================================================
  // Index members (CNS-014, CNS-017)
  // =========================================================================================================

  // All members of a list have different locations.
  ghost predicate DistinctMemberPaths(ms: seq<IndexMember>) {
    forall a, b :: 0 <= a < b < |ms| ==> ms[a].node.path != ms[b].node.path
  }

  // All pairs of a list differ in location or in key.
  ghost predicate DistinctKeyAtPairs(ps: seq<KeyAt>) {
    forall a, b :: 0 <= a < b < |ps| ==> (ps[a].node.path, ps[a].key) != (ps[b].node.path, ps[b].key)
  }

  // A member of `AddIndexNodes` that was not in the input is new: its location was not there, its entry is the
  // entry of the call, its node is one of the nodes of the call, and its keys are the keys of that node.
  lemma AddIndexNodesNewMember(k: nat, e: IndexEntry, ns: seq<Node>, ms: seq<IndexMember>)
    ensures forall m :: m in AddIndexNodes(k, e, ns, ms) && m !in ms ==>
              m.node.path !in MemberPaths(ms) && m.entry == k && m.node in ns &&
              m.keys == KeysOf(e.keyFields, m.node)
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      var last := ns[|ns| - 1];
      AddIndexNodesNewMember(k, e, pre, ms);
      var ms' := AddIndexNodes(k, e, pre, ms);
      if last.path !in MemberPaths(ms') {
        AddIndexNodesKeeps(k, e, pre, ms);
        if last.path in MemberPaths(ms) {
          var x :| x in ms && x.node.path == last.path;
          assert x in ms';
          assert x.node.path in MemberPaths(ms');
          assert false;
        }
        assert AddIndexNodes(k, e, ns, ms) == ms' + [IndexMember(k, last, KeysOf(e.keyFields, last))];
        forall m | m in AddIndexNodes(k, e, ns, ms) && m !in ms
          ensures m.node.path !in MemberPaths(ms) && m.entry == k && m.node in ns &&
                  m.keys == KeysOf(e.keyFields, m.node)
        {
          if m in ms' {
            assert m.node.path !in MemberPaths(ms) && m.entry == k && m.node in pre &&
                   m.keys == KeysOf(e.keyFields, m.node);
          } else {
            assert m == IndexMember(k, last, KeysOf(e.keyFields, last));
          }
        }
      }
    }
  }

  // `AddIndexNodes` keeps the members that it gets.
  lemma AddIndexNodesKeeps(k: nat, e: IndexEntry, ns: seq<Node>, ms: seq<IndexMember>)
    ensures forall m :: m in ms ==> m in AddIndexNodes(k, e, ns, ms)
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      var last := ns[|ns| - 1];
      AddIndexNodesKeeps(k, e, pre, ms);
      var ms' := AddIndexNodes(k, e, pre, ms);
      if last.path !in MemberPaths(ms') {
        assert AddIndexNodes(k, e, ns, ms) == ms' + [IndexMember(k, last, KeysOf(e.keyFields, last))];
      }
    }
  }

  // `AddIndexNodes` selects each location of the nodes that it gets.
  lemma AddIndexNodesCovers(k: nat, e: IndexEntry, ns: seq<Node>, ms: seq<IndexMember>)
    ensures forall t :: t in ns ==> t.path in MemberPaths(AddIndexNodes(k, e, ns, ms))
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      var last := ns[|ns| - 1];
      AddIndexNodesCovers(k, e, pre, ms);
      AddIndexNodesKeeps(k, e, pre, ms);
      var ms' := AddIndexNodes(k, e, pre, ms);
      if last.path in MemberPaths(ms') {
        assert AddIndexNodes(k, e, ns, ms) == ms';
        forall t | t in ns ensures t.path in MemberPaths(AddIndexNodes(k, e, ns, ms)) {
          if t in pre { assert t.path in MemberPaths(ms'); }
          else { assert t == last; }
        }
      } else {
        assert AddIndexNodes(k, e, ns, ms) == ms' + [IndexMember(k, last, KeysOf(e.keyFields, last))];
        forall t | t in ns ensures t.path in MemberPaths(AddIndexNodes(k, e, ns, ms)) {
          if t in pre {
            assert t.path in MemberPaths(ms');
            assert t.path in MemberPaths(ms' + [IndexMember(k, last, KeysOf(e.keyFields, last))]);
          } else {
            assert t == last;
            assert last.path in MemberPaths(ms' + [IndexMember(k, last, KeysOf(e.keyFields, last))]);
          }
        }
      }
    }
  }

  // The members of an index have different locations.
  lemma AddIndexNodesDistinct(k: nat, e: IndexEntry, ns: seq<Node>, ms: seq<IndexMember>)
    requires DistinctMemberPaths(ms)
    ensures DistinctMemberPaths(AddIndexNodes(k, e, ns, ms))
    decreases |ns|
  {
    if |ns| > 0 {
      var pre := ns[..|ns| - 1];
      var last := ns[|ns| - 1];
      AddIndexNodesDistinct(k, e, pre, ms);
      var ms' := AddIndexNodes(k, e, pre, ms);
      if last.path !in MemberPaths(ms') {
        var m := IndexMember(k, last, KeysOf(e.keyFields, last));
        assert AddIndexNodes(k, e, ns, ms) == ms' + [m];
        forall a, b | 0 <= a < b < |ms' + [m]| ensures (ms' + [m])[a].node.path != (ms' + [m])[b].node.path {
          if b == |ms'| {
            assert (ms' + [m])[a] in ms';
            assert (ms' + [m])[a].node.path in MemberPaths(ms');
          } else {
            assert (ms' + [m])[a] == ms'[a] && (ms' + [m])[b] == ms'[b];
          }
        }
      }
    }
  }

  lemma IndexMembersDistinct(ixs: seq<IndexEntry>, n: string, doc: Json, k: nat)
    requires k <= |ixs|
    ensures DistinctMemberPaths(IndexMembersUpTo(ixs, n, doc, k))
    decreases k
  {
    if k > 0 {
      IndexMembersDistinct(ixs, n, doc, k - 1);
      if ixs[k - 1].name == n {
        AddIndexNodesDistinct(k - 1, ixs[k - 1], IndexEntryNodes(ixs[k - 1], doc),
                              IndexMembersUpTo(ixs, n, doc, k - 1));
      }
    }
  }

  // Adding the last member of a list to members of its other part keeps the locations different.
  lemma DistinctMembersSnocOfPrefix(ms: seq<IndexMember>, pre: seq<IndexMember>)
    requires |ms| > 0 && DistinctMemberPaths(ms) && DistinctMemberPaths(pre)
    requires forall y :: y in pre ==> y in ms[..|ms| - 1]
    ensures DistinctMemberPaths(pre + [ms[|ms| - 1]])
  {
    var s := pre + [ms[|ms| - 1]];
    forall a, b | 0 <= a < b < |s| ensures s[a].node.path != s[b].node.path {
      if b == |pre| {
        var t := ms[..|ms| - 1];
        assert pre[a] in pre;
        assert s[a] == pre[a] && pre[a] in t;
        var k :| 0 <= k < |t| && t[k] == pre[a];
        assert ms[k] == t[k];
      } else {
        assert s[a] == pre[a] && s[b] == pre[b];
      }
    }
  }

  lemma DistinctKeyAtsSnocOfPrefix(ps: seq<KeyAt>, pre: seq<KeyAt>)
    requires |ps| > 0 && DistinctKeyAtPairs(ps) && DistinctKeyAtPairs(pre)
    requires forall y :: y in pre ==> y in ps[..|ps| - 1]
    ensures DistinctKeyAtPairs(pre + [ps[|ps| - 1]])
  {
    var s := pre + [ps[|ps| - 1]];
    forall a, b | 0 <= a < b < |s| ensures (s[a].node.path, s[a].key) != (s[b].node.path, s[b].key) {
      if b == |pre| {
        var t := ps[..|ps| - 1];
        assert pre[a] in pre;
        assert s[a] == pre[a] && pre[a] in t;
        var k :| 0 <= k < |t| && t[k] == pre[a];
        assert ps[k] == t[k];
      } else {
        assert s[a] == pre[a] && s[b] == pre[b];
      }
    }
  }

  // `KeyedMembers` keeps the members with a key, and only those.
  lemma KeyedMembersIn(ms: seq<IndexMember>)
    ensures forall m :: m in KeyedMembers(ms) ==> m in ms && |m.keys| > 0
    ensures forall m :: m in ms && |m.keys| > 0 ==> m in KeyedMembers(ms)
    ensures |KeyedMembers(ms)| <= |ms|
    decreases |ms|
  {
    if |ms| > 0 {
      KeyedMembersIn(ms[..|ms| - 1]);
      var pre := KeyedMembers(ms[..|ms| - 1]);
      if |ms[|ms| - 1].keys| == 0 {
        assert KeyedMembers(ms) == pre;
      } else {
        assert KeyedMembers(ms) == pre + [ms[|ms| - 1]];
      }
    }
  }

  lemma KeyedMembersDistinct(ms: seq<IndexMember>)
    requires DistinctMemberPaths(ms)
    ensures DistinctMemberPaths(KeyedMembers(ms))
    decreases |ms|
  {
    if |ms| > 0 {
      KeyedMembersDistinct(ms[..|ms| - 1]);
      var pre := KeyedMembers(ms[..|ms| - 1]);
      if |ms[|ms| - 1].keys| == 0 {
        assert KeyedMembers(ms) == pre;
      } else {
        assert KeyedMembers(ms) == pre + [ms[|ms| - 1]];
        KeyedMembersIn(ms[..|ms| - 1]);
        DistinctMembersSnocOfPrefix(ms, pre);
      }
    }
  }

  lemma IndexOfDistinct(ixs: seq<IndexEntry>, n: string, doc: Json)
    ensures DistinctMemberPaths(IndexOf(ixs, n, doc))
  {
    IndexMembersDistinct(ixs, n, doc, |ixs|);
    KeyedMembersDistinct(IndexMembers(ixs, n, doc));
  }

  // `MembersOfEntry` picks the members of one entry, in order, and keeps their locations distinct.
  lemma MembersOfEntryIn(ms: seq<IndexMember>, k: nat)
    ensures forall m :: m in MembersOfEntry(ms, k) ==> m in ms && m.entry == k
    ensures |MembersOfEntry(ms, k)| <= |ms|
    decreases |ms|
  {
    if |ms| > 0 {
      MembersOfEntryIn(ms[..|ms| - 1], k);
      if ms[|ms| - 1].entry == k {
        assert MembersOfEntry(ms, k) == MembersOfEntry(ms[..|ms| - 1], k) + [ms[|ms| - 1]];
      } else {
        assert MembersOfEntry(ms, k) == MembersOfEntry(ms[..|ms| - 1], k);
      }
    }
  }

  lemma MembersOfEntryDistinct(ms: seq<IndexMember>, k: nat)
    requires DistinctMemberPaths(ms)
    ensures DistinctMemberPaths(MembersOfEntry(ms, k))
    decreases |ms|
  {
    if |ms| > 0 {
      MembersOfEntryDistinct(ms[..|ms| - 1], k);
      var pre := MembersOfEntry(ms[..|ms| - 1], k);
      MembersOfEntryIn(ms[..|ms| - 1], k);
      if ms[|ms| - 1].entry == k {
        assert MembersOfEntry(ms, k) == pre + [ms[|ms| - 1]];
        DistinctMembersSnocOfPrefix(ms, pre);
      } else {
        assert MembersOfEntry(ms, k) == pre;
      }
    }
  }

  // `FailingMembers` picks the failing members of a list, in order.
  lemma FailingMembersIn(ms: seq<IndexMember>, ns: seq<IndexMember>)
    ensures forall m :: m in FailingMembers(ms, ns) ==> m in ns
    ensures |FailingMembers(ms, ns)| <= |ns|
    decreases |ns|
  {
    if |ns| > 0 {
      FailingMembersIn(ms, ns[..|ns| - 1]);
      if IndexMemberFails(ms, ns[|ns| - 1]) {
        assert FailingMembers(ms, ns) == FailingMembers(ms, ns[..|ns| - 1]) + [ns[|ns| - 1]];
      } else {
        assert FailingMembers(ms, ns) == FailingMembers(ms, ns[..|ns| - 1]);
      }
    }
  }

  lemma FailingMembersDistinct(ms: seq<IndexMember>, ns: seq<IndexMember>)
    requires DistinctMemberPaths(ns)
    ensures DistinctMemberPaths(FailingMembers(ms, ns))
    decreases |ns|
  {
    if |ns| > 0 {
      FailingMembersDistinct(ms, ns[..|ns| - 1]);
      var pre := FailingMembers(ms, ns[..|ns| - 1]);
      FailingMembersIn(ms, ns[..|ns| - 1]);
      if IndexMemberFails(ms, ns[|ns| - 1]) {
        assert FailingMembers(ms, ns) == pre + [ns[|ns| - 1]];
        DistinctMembersSnocOfPrefix(ns, pre);
      } else {
        assert FailingMembers(ms, ns) == pre;
      }
    }
  }

  // `MemberFailuresAt` gives one failure at the location of each member.
  lemma MemberFailuresAtLocations(id: Option<string>, ms: seq<IndexMember>)
    ensures |MemberFailuresAt(id, ms)| == |ms|
    ensures forall a :: 0 <= a < |ms| ==> MemberFailuresAt(id, ms)[a].location == ms[a].node.path
    decreases |ms|
  {
    if |ms| > 0 {
      MemberFailuresAtLocations(id, ms[..|ms| - 1]);
    }
  }

  // CLAIM (CNS-017): an `index` entry gives at most one failure for one location.
  lemma IndexAtMostOneFailurePerLocation(ixs: seq<IndexEntry>, k: nat, doc: Json)
    requires k < |ixs|
    ensures forall a, b :: 0 <= a < b < |IndexEntryFailures(ixs, k, doc)| ==>
              IndexEntryFailures(ixs, k, doc)[a].location != IndexEntryFailures(ixs, k, doc)[b].location
  {
    var e := ixs[k];
    var ms := IndexOf(ixs, e.name, doc);
    IndexOfDistinct(ixs, e.name, doc);
    MembersOfEntryDistinct(ms, k);
    FailingMembersDistinct(ms, MembersOfEntry(ms, k));
    MemberFailuresAtLocations(e.id, FailingMembers(ms, MembersOfEntry(ms, k)));
  }

  // `DedupKeyAts` removes repeated (location, key) pairs and keeps distinct pairs.
  lemma DedupKeyAtsDistinct(ps: seq<KeyAt>)
    ensures DistinctKeyAtPairs(DedupKeyAts(ps))
    decreases |ps|
  {
    if |ps| > 0 {
      DedupKeyAtsDistinct(ps[..|ps| - 1]);
      var d := DedupKeyAts(ps[..|ps| - 1]);
      var last := ps[|ps| - 1];
      if (last.node.path, last.key) in KeyAtPairs(d) {
        assert DedupKeyAts(ps) == d;
      } else {
        assert DedupKeyAts(ps) == d + [last];
        forall a, b | 0 <= a < b < |d + [last]|
          ensures ((d + [last])[a].node.path, (d + [last])[a].key) !=
                  ((d + [last])[b].node.path, (d + [last])[b].key)
        {
          if b == |d| {
            assert (d + [last])[a] in d;
            assert ((d + [last])[a].node.path, (d + [last])[a].key) in KeyAtPairs(d);
          } else {
            assert (d + [last])[a] == d[a] && (d + [last])[b] == d[b];
          }
        }
      }
    }
  }

  // `MissingKeyAts` keeps the pairs whose key is not in the list, and keeps distinct pairs distinct.
  lemma MissingKeyAtsIn(keys: seq<Key>, ps: seq<KeyAt>)
    ensures forall p :: p in MissingKeyAts(keys, ps) ==> p in ps && p.key !in keys
    ensures |MissingKeyAts(keys, ps)| <= |ps|
    decreases |ps|
  {
    if |ps| > 0 {
      MissingKeyAtsIn(keys, ps[..|ps| - 1]);
      if ps[|ps| - 1].key in keys {
        assert MissingKeyAts(keys, ps) == MissingKeyAts(keys, ps[..|ps| - 1]);
      } else {
        assert MissingKeyAts(keys, ps) == MissingKeyAts(keys, ps[..|ps| - 1]) + [ps[|ps| - 1]];
      }
    }
  }

  lemma MissingKeyAtsDistinct(keys: seq<Key>, ps: seq<KeyAt>)
    requires DistinctKeyAtPairs(ps)
    ensures DistinctKeyAtPairs(MissingKeyAts(keys, ps))
    decreases |ps|
  {
    if |ps| > 0 {
      MissingKeyAtsDistinct(keys, ps[..|ps| - 1]);
      var pre := MissingKeyAts(keys, ps[..|ps| - 1]);
      MissingKeyAtsIn(keys, ps[..|ps| - 1]);
      if ps[|ps| - 1].key in keys {
        assert MissingKeyAts(keys, ps) == pre;
      } else {
        assert MissingKeyAts(keys, ps) == pre + [ps[|ps| - 1]];
        DistinctKeyAtsSnocOfPrefix(ps, pre);
      }
    }
  }

  // `KeyAtFailures` gives one failure at the location of each pair, and keeps the order of the pairs.
  lemma KeyAtFailuresAt(id: Option<string>, ps: seq<KeyAt>)
    ensures |KeyAtFailures(id, ps)| == |ps|
    ensures forall a :: 0 <= a < |ps| ==> KeyAtFailures(id, ps)[a].location == ps[a].node.path
    decreases |ps|
  {
    if |ps| > 0 {
      KeyAtFailuresAt(id, ps[..|ps| - 1]);
    }
  }

  // CLAIM (CNS-017): an `index-has-key` entry gives at most one failure for one location and one key.
  lemma HasKeyAtMostOneFailurePerLocationAndKey(ixs: seq<IndexEntry>, h: HasKeyEntry, doc: Json)
    ensures !IndexPartial(ixs, h.name) ==>
              (var ps := MissingKeyAts(KeysOfIndex(ixs, h.name, doc), DedupKeyAts(HasKeyPairs(h, doc)));
               var fs := KeyAtFailures(h.id, ps);
               |fs| == |ps| &&
               (forall a :: 0 <= a < |ps| ==> fs[a].location == ps[a].node.path) &&
               (forall a, b :: 0 <= a < b < |fs| && fs[a].location == fs[b].location ==> ps[a].key != ps[b].key))
  {
    if !IndexPartial(ixs, h.name) {
      var ps := MissingKeyAts(KeysOfIndex(ixs, h.name, doc), DedupKeyAts(HasKeyPairs(h, doc)));
      DedupKeyAtsDistinct(HasKeyPairs(h, doc));
      MissingKeyAtsDistinct(KeysOfIndex(ixs, h.name, doc), DedupKeyAts(HasKeyPairs(h, doc)));
      KeyAtFailuresAt(h.id, ps);
      forall a, b | 0 <= a < b < |KeyAtFailures(h.id, ps)| &&
                    KeyAtFailures(h.id, ps)[a].location == KeyAtFailures(h.id, ps)[b].location
        ensures ps[a].key != ps[b].key
      {
        assert KeyAtFailures(h.id, ps)[a].location == ps[a].node.path;
        assert KeyAtFailures(h.id, ps)[b].location == ps[b].node.path;
      }
    }
  }

  // CLAIM (CNS-015): an `index-has-key` entry whose index is partial gives no failure.
  lemma PartialIndexNoFailure(ixs: seq<IndexEntry>, h: HasKeyEntry, doc: Json)
    requires IndexPartial(ixs, h.name)
    ensures HasKeyEntryFailures(ixs, h, doc) == []
  {
  }

  // =========================================================================================================
  // The scenarios that no manifest entry reaches
  // =========================================================================================================

  // CHOICE 1 of proposal.md: a target node of two `index` entries with the same name is in the index once,
  // with the keys and the entry of the first entry in the manifest.
  lemma FirstEntryWins(e1: IndexEntry, e2: IndexEntry, doc: Json, t: Node)
    requires e1.name == e2.name
    requires t in IndexEntryNodes(e1, doc)
    requires t in IndexEntryNodes(e2, doc)
    requires forall t' :: t' in IndexEntryNodes(e1, doc) && t'.path == t.path ==> t' == t
    requires KeysOf(e1.keyFields, t) != []
    ensures var ms := IndexOf([e1, e2], e1.name, doc);
            (exists m :: m in ms && m.node.path == t.path) &&
            (forall m :: m in ms && m.node.path == t.path ==>
               m.entry == 0 && m.keys == KeysOf(e1.keyFields, t))
  {
    var ns1 := IndexEntryNodes(e1, doc);
    var ns2 := IndexEntryNodes(e2, doc);
    var ms1 := AddIndexNodes(0, e1, ns1, []);
    var ms2 := AddIndexNodes(1, e2, ns2, ms1);
    assert IndexMembersUpTo([e1, e2], e1.name, doc, 0) == [];
    assert IndexMembersUpTo([e1, e2], e1.name, doc, 1) == ms1;
    assert IndexMembersUpTo([e1, e2], e1.name, doc, 2) == ms2;
    assert IndexOf([e1, e2], e1.name, doc) == KeyedMembers(ms2);
    AddIndexNodesCovers(0, e1, ns1, []);
    assert t.path in MemberPaths(ms1);
    AddIndexNodesKeeps(1, e2, ns2, ms1);
    AddIndexNodesNewMember(0, e1, ns1, []);
    AddIndexNodesNewMember(1, e2, ns2, ms1);
    KeyedMembersIn(ms2);
    var m0 :| m0 in ms1 && m0.node.path == t.path;
    assert m0.entry == 0 && m0.node in ns1 && m0.keys == KeysOf(e1.keyFields, m0.node);
    assert m0.node == t;
    assert m0 in ms2 && |m0.keys| > 0;
    assert m0 in KeyedMembers(ms2);
    forall m | m in KeyedMembers(ms2) && m.node.path == t.path
      ensures m.entry == 0 && m.keys == KeysOf(e1.keyFields, t)
    {
      assert m in ms2;
      if m !in ms1 {
        assert m.node.path !in MemberPaths(ms1);
        assert false;
      }
      assert m.entry == 0 && m.node in ns1 && m.keys == KeysOf(e1.keyFields, m.node);
      assert m.node == t;
    }
  }

  // CHOICE 2 of proposal.md: a member with several keys, of which several are keys of earlier members, gives
  // one failure. The TypeScript manifest evaluator gives one failure for each such key.
  lemma OneFailureForSeveralKeys(ms: seq<IndexMember>, m: IndexMember, u1: IndexMember, u2: IndexMember,
                                 k1: Key, k2: Key, id: Option<string>)
    requires m in ms && u1 in ms && u2 in ms
    requires PathLess(u1.node.path, m.node.path) && PathLess(u2.node.path, m.node.path)
    requires k1 in m.keys && k1 in u1.keys && k2 in m.keys && k2 in u2.keys
    requires k1 != k2
    ensures IndexMemberFails(ms, m)
    ensures FailingMembers(ms, [m]) == [m]
    ensures |MemberFailuresAt(id, [m])| == 1
  {
    assert MemberSharesKey(u1, m);
    assert FailingMembers(ms, [m]) == [m];
  }

  // CNS-014.01: two members with the same key give one failure, at the member with the greater location.
  lemma TwoMembersWithTheSameKey(ms: seq<IndexMember>, k: Key)
    requires |ms| == 2
    requires ms[0].keys == [k] && ms[1].keys == [k]
    requires ms[0].node.path != ms[1].node.path
    requires PathLess(ms[0].node.path, ms[1].node.path)
    ensures FailingMembers(ms, ms) == [ms[1]]
  {
    assert ms[..0] == [];
    assert ms[..1] == [ms[0]];
    assert ms[..2] == ms;
    PathLessAsym(ms[0].node.path, ms[1].node.path);
    PathLessIrrefl(ms[0].node.path);
    assert !IndexMemberFails(ms, ms[0]);
    assert k in ms[0].keys && k in ms[1].keys;
    assert MemberSharesKey(ms[0], ms[1]);
    assert IndexMemberFails(ms, ms[1]);
    assert FailingMembers(ms, ms[..0]) == [];
    assert FailingMembers(ms, ms[..1]) == [];
    assert FailingMembers(ms, ms) == [ms[1]];
  }

  lemma TwoMembersSameKeyFailure(ixs: seq<IndexEntry>, i: nat, doc: Json, ms: seq<IndexMember>, k: Key)
    requires i < |ixs|
    requires IndexOf(ixs, ixs[i].name, doc) == ms
    requires MembersOfEntry(ms, i) == ms
    requires |ms| == 2
    requires ms[0].keys == [k] && ms[1].keys == [k]
    requires ms[0].node.path != ms[1].node.path
    requires PathLess(ms[0].node.path, ms[1].node.path)
    ensures IndexEntryFailures(ixs, i, doc) == [Failure(ixs[i].id, ms[1].node.path)]
  {
    TwoMembersWithTheSameKey(ms, k);
    assert MemberFailuresAt(ixs[i].id, [ms[1]]) == [Failure(ixs[i].id, ms[1].node.path)];
  }

  // CNS-015 and CNS-017: a target node that gives one missing key twice gives one failure.
  lemma DuplicateKeyOneFailure(ixs: seq<IndexEntry>, h: HasKeyEntry, doc: Json, c: Node, t: Node, k: Key)
    requires ContextNodes(HasKeyAsEntry(h), doc) == [c]
    requires TargetsOf(HasKeyAsEntry(h), c) == [t]
    requires KeysOf(h.keyFields, t) == [k, k]
    requires !IndexPartial(ixs, h.name)
    requires k !in KeysOfIndex(ixs, h.name, doc)
    ensures HasKeyEntryFailures(ixs, h, doc) == [Failure(h.id, t.path)]
  {
    var p := KeyAt(t, k);
    assert HasKeyPairsOfContexts(h, []) == [];
    assert HasKeyPairsOfContexts(h, [c]) ==
           HasKeyPairsOfContexts(h, []) + KeyAtsOfTargets(h, TargetsOf(HasKeyAsEntry(h), c));
    assert KeyAtsOfTargets(h, []) == [];
    assert KeyAtsOfTargets(h, [t]) == KeyAtsOfTargets(h, []) + KeyAtsOf(t, KeysOf(h.keyFields, t));
    assert KeyAtsOf(t, []) == [];
    assert KeyAtsOf(t, [k]) == [p];
    assert KeyAtsOf(t, [k, k]) == [p, p];
    assert HasKeyPairs(h, doc) == [p, p];
    assert KeyAtPairs([p]) == {(p.node.path, p.key)};
    assert DedupKeyAts([p]) == [p];
    assert [p, p][..1] == [p];
    assert DedupKeyAts([p, p]) == [p];
    assert MissingKeyAts(KeysOfIndex(ixs, h.name, doc), []) == [];
    assert MissingKeyAts(KeysOfIndex(ixs, h.name, doc), [p]) == [p];
    assert KeyAtFailures(h.id, [p]) == [Failure(h.id, t.path)];
  }

  // CNS-015.01: a target node with two keys, of which the index holds one, gives one failure.
  lemma OneOfTwoKeysMissing(keys: seq<Key>, ps: seq<KeyAt>, t: Node, k1: Key, k2: Key, id: Option<string>)
    requires ps == [KeyAt(t, k1), KeyAt(t, k2)]
    requires k1 != k2
    requires k1 in keys
    requires k2 !in keys
    ensures KeyAtFailures(id, MissingKeyAts(keys, DedupKeyAts(ps))) == [Failure(id, t.path)]
  {
    var p1 := KeyAt(t, k1);
    var p2 := KeyAt(t, k2);
    assert KeyAtPairs([p1]) == {(p1.node.path, p1.key)};
    assert (p2.node.path, p2.key) !in KeyAtPairs([p1]);
    assert DedupKeyAts([p1]) == [p1];
    assert [p1, p2][..1] == [p1];
    assert DedupKeyAts([p1, p2]) == [p1, p2];
    assert MissingKeyAts(keys, []) == [];
    assert MissingKeyAts(keys, [p1]) == [];
    assert [p1, p2][..1] == [p1];
    assert MissingKeyAts(keys, [p1, p2]) == [p2];
    assert KeyAtFailures(id, [p2]) == [Failure(id, t.path)];
  }

  lemma OneOfTwoKeysMissingFailure(ixs: seq<IndexEntry>, h: HasKeyEntry, doc: Json, c: Node, t: Node,
                                   k1: Key, k2: Key)
    requires ContextNodes(HasKeyAsEntry(h), doc) == [c]
    requires TargetsOf(HasKeyAsEntry(h), c) == [t]
    requires KeysOf(h.keyFields, t) == [k1, k2]
    requires k1 != k2
    requires !IndexPartial(ixs, h.name)
    requires k1 in KeysOfIndex(ixs, h.name, doc)
    requires k2 !in KeysOfIndex(ixs, h.name, doc)
    ensures HasKeyEntryFailures(ixs, h, doc) == [Failure(h.id, t.path)]
  {
    assert HasKeyPairsOfContexts(h, []) == [];
    assert HasKeyPairsOfContexts(h, [c]) ==
           HasKeyPairsOfContexts(h, []) + KeyAtsOfTargets(h, TargetsOf(HasKeyAsEntry(h), c));
    assert KeyAtsOfTargets(h, []) == [];
    assert KeyAtsOfTargets(h, [t]) == KeyAtsOfTargets(h, []) + KeyAtsOf(t, KeysOf(h.keyFields, t));
    assert KeyAtsOf(t, []) == [];
    assert KeyAtsOf(t, [k1]) == [KeyAt(t, k1)];
    assert KeyAtsOf(t, [k1, k2]) == [KeyAt(t, k1), KeyAt(t, k2)];
    assert HasKeyPairs(h, doc) == [KeyAt(t, k1), KeyAt(t, k2)];
    OneOfTwoKeysMissing(KeysOfIndex(ixs, h.name, doc), HasKeyPairs(h, doc), t, k1, k2, h.id);
  }

  // ===========================================================================================================
  // expect (CNS-016, CNS-017)
  // ===========================================================================================================

  // CLAIM, for one expect entry and a list of target nodes with distinct locations:
  //   1. the failures have pairwise different locations, and
  //   2. every failure is at the location of one of the nodes.
  //
  // Proof idea: the same induction as NodeFailuresDistinct. A target node gives at most one failure, at its own
  // location.
  lemma ExpectNodeFailuresDistinct(e: ExpectEntry, ts: seq<Node>)
    requires DistinctPaths(ts)
    ensures forall a, b :: 0 <= a < b < |ExpectTargetFailures(e, ts)| ==>
              ExpectTargetFailures(e, ts)[a].location != ExpectTargetFailures(e, ts)[b].location
    ensures forall f :: f in ExpectTargetFailures(e, ts) ==> exists n :: n in ts && n.path == f.location
    decreases |ts|
  {
    if |ts| > 0 {
      var pre := ts[..|ts| - 1];
      var last := ts[|ts| - 1];
      assert DistinctPaths(pre);
      ExpectNodeFailuresDistinct(e, pre);
      var fs := ExpectTargetFailures(e, pre);
      var nf := ExpectTargetFailure(e, last);
      assert ExpectTargetFailures(e, ts) == fs + nf;
      if |nf| == 1 {
        forall a | 0 <= a < |fs| ensures fs[a].location != last.path {
          assert fs[a] in fs;
          var n :| n in pre && n.path == fs[a].location;
          var k :| 0 <= k < |pre| && pre[k] == n;
          assert pre[k] == ts[k];
        }
        forall f | f in fs + nf ensures exists n :: n in ts && n.path == f.location {
          if f in nf { assert last in ts; } else {
            var n :| n in pre && n.path == f.location; assert n in ts;
          }
        }
      } else {
        forall f | f in fs ensures exists n :: n in ts && n.path == f.location {
          var n :| n in pre && n.path == f.location; assert n in ts;
        }
      }
    }
  }

  // CLAIM (CNS-017): for any manifest, any document and any expect entry, the failures of that entry have
  // pairwise different locations. A target that two context nodes select gives at most one failure.
  //
  // Proof: the target nodes of an entry come out of Dedup, so they have distinct locations (DedupDistinct);
  // and failures over nodes with distinct locations have distinct locations (ExpectNodeFailuresDistinct).
  lemma ExpectAtMostOneFailurePerLocation(es: seq<ExpectEntry>, doc: Json, i: nat)
    requires i < |es|
    ensures forall a, b :: 0 <= a < b < |ExpectEntryFailures(es[i], doc)| ==>
              ExpectEntryFailures(es[i], doc)[a].location != ExpectEntryFailures(es[i], doc)[b].location
  {
    var e := ExpectAsEntry(es[i]);
    DedupDistinct(TargetsOfAll(e, ContextNodes(e, doc)));
    ExpectNodeFailuresDistinct(es[i], Targets(e, doc));
  }

  // CLAIM (CNS-016): a target node whose test selects a node gives no failure.
  lemma ExpectTargetThatPasses(e: ExpectEntry, t: Node)
    requires |RunQuery(e.test, [Node([], JArr([t.val]))])| > 0
    ensures ExpectTargetFailure(e, t) == []
  {
    assert TestPasses(e.test, t);
  }

  // CLAIM (CNS-016): a target node whose test selects no node gives one failure, at the target node.
  lemma ExpectTargetThatFails(e: ExpectEntry, t: Node)
    requires |RunQuery(e.test, [Node([], JArr([t.val]))])| == 0
    ensures ExpectTargetFailure(e, t) == [Failure(e.id, t.path)]
  {
    assert !TestPasses(e.test, t);
  }

  // ===========================================================================================================
  // matches (CNS-010, CNS-017)
  // ===========================================================================================================

  // CLAIM, for one matches entry and a list of target nodes with distinct locations:
  //   1. the failures have pairwise different locations, and
  //   2. every failure is at the location of one of the nodes.
  //
  // Proof idea: the same induction as ExpectNodeFailuresDistinct. A target node gives at most one failure, at its
  // own location.
  lemma MatchesNodeFailuresDistinct(e: MatchesEntry, ts: seq<Node>)
    requires DistinctPaths(ts)
    ensures forall a, b :: 0 <= a < b < |MatchesTargetFailures(e, ts)| ==>
              MatchesTargetFailures(e, ts)[a].location != MatchesTargetFailures(e, ts)[b].location
    ensures forall f :: f in MatchesTargetFailures(e, ts) ==> exists n :: n in ts && n.path == f.location
    decreases |ts|
  {
    if |ts| > 0 {
      var pre := ts[..|ts| - 1];
      var last := ts[|ts| - 1];
      assert DistinctPaths(pre);
      MatchesNodeFailuresDistinct(e, pre);
      var fs := MatchesTargetFailures(e, pre);
      var nf := MatchesTargetFailure(e, last);
      assert MatchesTargetFailures(e, ts) == fs + nf;
      if |nf| == 1 {
        forall a | 0 <= a < |fs| ensures fs[a].location != last.path {
          assert fs[a] in fs;
          var n :| n in pre && n.path == fs[a].location;
          var k :| 0 <= k < |pre| && pre[k] == n;
          assert pre[k] == ts[k];
        }
        forall f | f in fs + nf ensures exists n :: n in ts && n.path == f.location {
          if f in nf { assert last in ts; } else {
            var n :| n in pre && n.path == f.location; assert n in ts;
          }
        }
      } else {
        forall f | f in fs ensures exists n :: n in ts && n.path == f.location {
          var n :| n in pre && n.path == f.location; assert n in ts;
        }
      }
    }
  }

  // CLAIM (CNS-017): for any manifest, any document and any matches entry, the failures of that entry have
  // pairwise different locations. A target that two context nodes select gives at most one failure.
  //
  // Proof: the target nodes of an entry come out of Dedup, so they have distinct locations (DedupDistinct);
  // and failures over nodes with distinct locations have distinct locations (MatchesNodeFailuresDistinct).
  lemma MatchesAtMostOneFailurePerLocation(es: seq<MatchesEntry>, doc: Json, i: nat)
    requires i < |es|
    ensures forall a, b :: 0 <= a < b < |MatchesEntryFailures(es[i], doc)| ==>
              MatchesEntryFailures(es[i], doc)[a].location != MatchesEntryFailures(es[i], doc)[b].location
  {
    var e := MatchesAsEntry(es[i]);
    DedupDistinct(TargetsOfAll(e, ContextNodes(e, doc)));
    MatchesNodeFailuresDistinct(es[i], Targets(e, doc));
  }

  // CLAIM (CNS-010): a target node that holds no string gives one failure, at the target node. This is true for
  // each pattern.
  lemma MatchesNonString(e: MatchesEntry, t: Node)
    requires !t.val.JStr?
    ensures MatchesTargetFailure(e, t) == [Failure(e.id, t.path)]
  {
    assert !ValueMatches(e.pattern, t);
  }

  // CLAIM: a string matches one item with the minimum n and the maximum n exactly when it has n characters and
  // each character is in the class. This is the plain meaning of a pattern such as `[0-9a-fA-F]{64}` or
  // `[A-Z]{2}`. A string with one character more or one character less does not match (CNS-010.01).
  lemma SingleItemExact(cls: CharClass, n: nat, s: string)
    ensures ItemsMatch([Item(cls, n, Some(n))], s) <==> (|s| == n && AllInClass(cls, s))
  {
    var items := [Item(cls, n, Some(n))];
    assert items[1..] == [];
    ItemsMatchSplit(items, s);
    if ItemsMatch(items, s) {
      var k: nat :| SplitOk(items, s, k);
      assert k == n;
      assert ItemsMatch([], s[k..]);
      assert |s[k..]| == 0;
      assert s[..k] == s;
    }
    if |s| == n && AllInClass(cls, s) {
      assert s[..n] == s;
      assert s[n..] == [];
      assert ItemsMatch([], s[n..]);
      assert SplitOk(items, s, n);
    }
  }

  // Whether the first k characters of a string match the items `a`, and the rest of the string matches the
  // items `b`.
  ghost predicate SplitsInto(a: seq<Item>, b: seq<Item>, s: string, k: nat) {
    k <= |s| && ItemsMatch(a, s[..k]) && ItemsMatch(b, s[k..])
  }

  // CLAIM: a string matches the items `a + b` exactly when it divides into a part that matches `a` and a part
  // that matches `b`. Thus the definition does not depend on the grouping of the items.
  //
  // Proof: induction on the number of items of `a`. The part of the first item of `a` is the part of the first
  // item of `a + b`.
  lemma ItemsMatchAppend(a: seq<Item>, b: seq<Item>, s: string)
    ensures ItemsMatch(a + b, s) <==> exists k: nat :: SplitsInto(a, b, s, k)
    decreases |a|
  {
    if |a| == 0 {
      assert a + b == b;
      if ItemsMatch(b, s) {
        assert s[..0] == [];
        assert s[0..] == s;
        assert SplitsInto(a, b, s, 0);
      }
      if exists k: nat :: SplitsInto(a, b, s, k) {
        var k: nat :| SplitsInto(a, b, s, k);
        assert |s[..k]| == 0;
        assert s[k..] == s;
      }
    } else {
      var ab := a + b;
      assert ab[0] == a[0];
      assert ab[1..] == a[1..] + b;
      ItemsMatchSplit(ab, s);
      if ItemsMatch(ab, s) {
        var j: nat :| SplitOk(ab, s, j);
        ItemsMatchAppend(a[1..], b, s[j..]);
        var m: nat :| SplitsInto(a[1..], b, s[j..], m);
        assert s[..j + m][..j] == s[..j];
        assert s[..j + m][j..] == s[j..][..m];
        assert s[j..][m..] == s[j + m..];
        assert SplitOk(a, s[..j + m], j);
        assert SplitsInto(a, b, s, j + m);
      }
      if exists k: nat :: SplitsInto(a, b, s, k) {
        var k: nat :| SplitsInto(a, b, s, k);
        ItemsMatchSplit(a, s[..k]);
        var j: nat :| SplitOk(a, s[..k], j);
        ItemsMatchAppend(a[1..], b, s[j..]);
        assert s[j..][..k - j] == s[..k][j..];
        assert s[j..][k - j..] == s[k..];
        assert SplitsInto(a[1..], b, s[j..], k - j);
        assert s[..k][..j] == s[..j];
        assert SplitOk(ab, s, j);
      }
    }
  }

  // CLAIM: the empty string does not match `PFragment`. The pattern text ends with `+`, so it needs one token or
  // more.
  lemma FragmentNeverEmpty()
    ensures !PatternMatches(PFragment, "")
  {
  }

  // Two strings that divide into tokens give a string that divides into tokens.
  lemma FragmentTokensAppend(a: string, b: string)
    requires FragmentTokens(a) && FragmentTokens(b)
    ensures FragmentTokens(a + b)
    decreases |a|
  {
    var ab := a + b;
    if |a| == 0 {
      assert ab == b;
    } else if InClass(FragmentChar, a[0]) && FragmentTokens(a[1..]) {
      FragmentTokensAppend(a[1..], b);
      assert ab[1..] == a[1..] + b;
    } else {
      FragmentTokensAppend(a[3..], b);
      assert ab[3..] == a[3..] + b;
    }
  }

  // CLAIM: two strings that match `PFragment` give a string that matches it. This is the meaning of the `+` of
  // the pattern text: a sequence of tokens and a sequence of tokens are a sequence of tokens.
  lemma FragmentAppend(a: string, b: string)
    requires PatternMatches(PFragment, a) && PatternMatches(PFragment, b)
    ensures PatternMatches(PFragment, a + b)
  {
    FragmentTokensAppend(a, b);
  }
}
