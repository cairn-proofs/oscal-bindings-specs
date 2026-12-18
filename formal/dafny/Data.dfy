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
 * Data structures with constant-time operations
 * ===========================================================================================================
 *
 * Dafny's `seq` and `map` are immutable values. Adding to one copies it in every target language, so a loop
 * that adds one item at a time takes time that grows as the square of the item count. The two classes below
 * give the checker mutable storage with constant-time operations, and Dafny proves that each class behaves
 * like the immutable value it stands for:
 *
 *   Buf<T>       a growable array. `Seq()` is the sequence of its items. `Push` adds one item at the end.
 *   HTable<K,V>  a hash table with a fixed number of buckets. `Map()` is the map that it stands for. The caller
 *                gives the hash value of each key, and the proof does not depend on the hash function: a bad
 *                hash function only makes a lookup slower. `hf` is the function that the hash values must equal.
 *
 * Nothing here knows about JSON or constraints. Impl.dfy uses these classes in place of `seq` and `map` where a
 * loop adds many items.
 */
module Data {

  // ---------------------------------------------------------------------------------------------------------
  // Buf: a growable array
  // ---------------------------------------------------------------------------------------------------------
  class Buf<T> {
    var a: array<T>
    var n: nat
    const dflt: T
    ghost var Repr: set<object>

    ghost function Seq(): seq<T> reads this, a requires n <= a.Length { a[..n] }

    ghost predicate Valid() reads this, Repr {
      this in Repr && a in Repr && n <= a.Length && 0 < a.Length
    }

    constructor (d: T)
      ensures Valid() && Seq() == [] && fresh(Repr)
    {
      dflt := d;
      a := new T[2](_ => d);
      n := 0;
      Repr := {this, a};
    }

    method Push(x: T)
      requires Valid()
      modifies Repr
      ensures Valid() && Seq() == old(Seq()) + [x] && fresh(Repr - old(Repr))
    {
      ghost var s0 := a[..n];
      ghost var r0 := Repr;
      if n == a.Length {
        var b := new T[2 * a.Length](_ => dflt);
        var i := 0;
        while i < n
          invariant 0 <= i <= n <= a.Length && b.Length == 2 * a.Length && b[..i] == a[..i]
          invariant a[..n] == s0 && Repr == r0
          modifies b
        { b[i] := a[i]; i := i + 1; }
        assert b[..n] == s0;
        a := b;
        Repr := Repr + {b};
      }
      assert a[..n] == s0;
      a[n] := x;
      n := n + 1;
      assert a[..n - 1] == s0;
    }

    // The items as a value. This copies the items once.
    method ToSeq() returns (s: seq<T>)
      requires Valid()
      ensures s == Seq()
    { s := a[..n]; }

    method AppendSeq(r: seq<T>)
      requires Valid()
      modifies Repr
      ensures Valid() && Seq() == old(Seq()) + r && fresh(Repr - old(Repr))
    {
      var i := 0;
      while i < |r|
        invariant 0 <= i <= |r| && Valid() && fresh(Repr - old(Repr)) && Seq() == old(Seq()) + r[..i]
        modifies Repr
      {
        Push(r[i]);
        assert r[..i + 1] == r[..i] + [r[i]];
        i := i + 1;
      }
      assert r[..i] == r;
    }
  }

  // ---------------------------------------------------------------------------------------------------------
  // HTable: a hash table with a fixed number of buckets
  // ---------------------------------------------------------------------------------------------------------

  // The value stored for k in a bucket, if any. The first pair with that key counts.
  ghost function Find<K, V>(b: seq<(K, V)>, k: K): Maybe<V> {
    if |b| == 0 then Nothing else if b[0].0 == k then Just(b[0].1) else Find(b[1..], k)
  }
  datatype Maybe<T> = Nothing | Just(v: T)

  class HTable<K(==, !new), V> {
    var buckets: array<seq<(K, V)>>
    ghost const hf: K -> nat
    ghost var m: map<K, V>
    ghost var Repr: set<object>

    ghost predicate Valid() reads this, Repr {
      this in Repr && buckets in Repr && 0 < buckets.Length &&
      // each pair is in the bucket of its hash value
      (forall i, j :: 0 <= i < buckets.Length && 0 <= j < |buckets[i]| ==> hf(buckets[i][j].0) % buckets.Length == i) &&
      // each key is once in its bucket, and the buckets hold the map
      (forall k :: Find(buckets[hf(k) % buckets.Length], k) == (if k in m then Just(m[k]) else Nothing)) &&
      (forall i, j, j2 :: 0 <= i < buckets.Length && 0 <= j < j2 < |buckets[i]| ==> buckets[i][j].0 != buckets[i][j2].0)
    }

    constructor (ghost f: K -> nat, d: seq<(K, V)>, cap: nat)
      requires 0 < cap && d == []
      ensures Valid() && m == map[] && hf == f && fresh(Repr)
    {
      hf := f;
      buckets := new seq<(K, V)>[cap](_ => d);
      m := map[];
      Repr := {this, buckets};
    }

    // The value of k. `h` is the hash value of k.
    method Get(k: K, h: nat) returns (r: Maybe<V>)
      requires Valid() && h == hf(k)
      ensures r == (if k in m then Just(m[k]) else Nothing)
    {
      var b := buckets[h % buckets.Length];
      var i := 0;
      while i < |b|
        invariant 0 <= i <= |b| && Find(b, k) == Find(b[i..], k)
      {
        if b[i].0 == k {
          assert b[i..][0].0 == k;
          return Just(b[i].1);
        }
        assert b[i..][1..] == b[i + 1..];
        i := i + 1;
      }
      assert b[i..] == [];
      return Nothing;
    }

    // Sets the value of k to v. `h` is the hash value of k.
    method Put(k: K, h: nat, v: V)
      requires Valid() && h == hf(k)
      modifies Repr
      ensures Valid() && m == old(m)[k := v] && Repr == old(Repr)
    {
      var idx := h % buckets.Length;
      var b := buckets[idx];
      var i := 0;
      while i < |b|
        invariant 0 <= i <= |b| && forall j :: 0 <= j < i ==> b[j].0 != k
      {
        if b[i].0 == k {
          var nb := b[i := (k, v)];
          buckets[idx] := nb;
          m := m[k := v];
          FindAfterPut(b, k, v, i);
          return;
        }
        i := i + 1;
      }
      var nb := b + [(k, v)];
      buckets[idx] := nb;
      m := m[k := v];
      FindAfterAppend(b, k, v);
    }
  }

  lemma FindAfterPut<K, V>(b: seq<(K, V)>, k: K, v: V, i: nat)
    requires i < |b| && b[i].0 == k && forall j :: 0 <= j < i ==> b[j].0 != k
    ensures Find(b[i := (k, v)], k) == Just(v)
    ensures forall k2 :: k2 != k ==> Find(b[i := (k, v)], k2) == Find(b, k2)
    decreases i
  {
    if i > 0 {
      FindAfterPut(b[1..], k, v, i - 1);
      assert b[i := (k, v)][1..] == b[1..][i - 1 := (k, v)];
    }
  }

  lemma FindAfterAppend<K, V>(b: seq<(K, V)>, k: K, v: V)
    requires forall j :: 0 <= j < |b| ==> b[j].0 != k
    ensures Find(b + [(k, v)], k) == Just(v)
    ensures forall k2 :: k2 != k ==> Find(b + [(k, v)], k2) == Find(b, k2)
    decreases |b|
  {
    if |b| > 0 {
      FindAfterAppend(b[1..], k, v);
      assert (b + [(k, v)])[1..] == b[1..] + [(k, v)];
    }
  }
}
