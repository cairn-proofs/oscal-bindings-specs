/*
 * ===========================================================================================================
 * Properties of the specification
 * ===========================================================================================================
 *
 * Spec.dfy DEFINES the failures. This file PROVES that the definition has the properties that the prose requires:
 *
 *     CNS-017: "An entry SHALL give at most one failure for one location."
 *     CNS-012, CNS-013 and CNS-026: the scenarios of keys, of is-unique failures and of the order of locations.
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
}
