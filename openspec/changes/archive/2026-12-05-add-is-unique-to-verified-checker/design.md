# Design

## Context

1. `formal/dafny/Spec.dfy` defines the failures of two kinds. Each kind has its own entry type and
   its own entry point: `Entry` with `Api.Check`, and `CardEntry` with `Api.CheckCardinality`. The
   compiled function `AsEntry` gives a `CardEntry` the queries of an `Entry`, so the kind reuses
   `ContextNodes`, `TargetsOf` and their proved programs `ContextNodesI` and `TargetsOfI`.
2. `formal/dafny/Data.dfy` holds `Buf` (a growable array) and `HTable` (a hash table with a fixed
   number of buckets). Dafny proves that each behaves like the `seq` or `map` that it stands for.
   `formal/REPORT.md`, section 9, explains why the checker uses them in place of `seq` and `map`.
3. Dafny compiles with `--unicode-char=true`, so a `char` is a Unicode code point.
4. An `is-unique` entry of the manifest has `context` and `target` queries, and `key-fields`. A key
   field has `target` queries and an optional `prefix`. In release 1.2.3:
   1. Each target query of each `is-unique` entry has the form `$[0]['name'][*]` or `$[0]['name']`.
      The target nodes of one context node are therefore the items of one array, or one node. Their
      order of [CNS-026] is the order of the array.
   2. Each key field query has the form `$[0]['name']`, so it selects one value or none.
   3. No `is-unique` key field has a prefix. 4 entries have more than one key field.
5. The `index-has-key` entries use prefixes and key fields that select several values. #146 and
   #147 add those kinds, and they use the key that this change defines.
6. See proposal.md for the motivation and for the three choices that the prose does not make.

## Goals / Non-Goals

**Goals:**

1. A Dafny definition of the key of [CNS-012] that the three key kinds can use.
2. A Dafny definition of the failures of `is-unique` entries, and a checker that Dafny proves equal
   to it. The same checks against the corpus that the other two kinds have.
3. No change to the theorems, the proofs or the call signatures of the other two kinds.

**Non-Goals:**

1. The index of [CNS-014] and the failures of `index` and `index-has-key` entries.
2. A single entry point for all kinds. Decision 1 of the `has-cardinality` change explains why.
3. Element mode.

## Decisions

### 1. The kind has its own entry type and its own entry point

`Spec` gets `KeyField(target: seq<Query>, prefix: Option<string>)` and
`UniqEntry(id, docContext, target, keyFields: seq<KeyField>)`. `Spec.UniqFailures(entries, doc)`
defines the failures. `Api.CheckIsUnique` returns them, and its `ensures` line says that it equals
`Spec.UniqFailures`. `Parser.BuildKeyField` and `Parser.BuildUniqEntry` build the values from the
fields of a manifest entry. A compiled function `UniqAsEntry` gives a `UniqEntry` the queries of an
`Entry`, as `AsEntry` does for a `CardEntry`.

This follows decision 1 of the `has-cardinality` change. `KeyField` is a separate type because the
`index` and `index-has-key` entries hold the same key fields.

### 2. The key is a list of optional strings, and a node has a list of keys

For a target node `t` and a key field `kf`, the specification states:

1. The nodes of `kf` are the result of its target queries on an array that holds only `t`, with
   repeats removed by location ([CNS-024]). The function that runs a query on an array that holds
   only one node is the one that `TargetsOf` uses.
2. The value of one node is `None` when the node is not a string. Otherwise it is the string. When
   `kf` has a prefix, the value is the rest of the string after the prefix, or `None` when the
   string does not start with the prefix.
3. The values of `kf` are the values of its nodes in order, or `[None]` when it has no node.

The keys of `t` are each combination of one value of each key field, in the order of the key
fields. A key whose values are all `None` is not a key. Two keys are equal when they are equal as
Dafny values, which compares strings character for character ([CNS-012]).

The type of a key is `seq<Option<string>>`. A `None` value at one position of a key differs from
each string at that position. Thus two props with the same `name` and `value` and no `ns` have the
same key, and a prop with an `ns` has another key.

Alternative: a key as one string, as `scripts/constraints-manifest.ts` builds it with
`JSON.stringify`. That needs an encoding, and a proof that the encoding is one-to-one. A list of
values needs neither.

### 3. A node fails when one of its keys is a key of an earlier node

`Spec` gets `PathLess(p, q)`, the order of [CNS-026]. Two paths compare segment by segment from the
start. Two index segments compare as numbers. Two name segments compare character by character, and
a name that is a prefix of the other comes first. A path that is a prefix of the other comes first.
Dafny's `<` on `seq` means "proper prefix", so `PathLess` defines its own comparison of names. Two
paths of one document never differ first at an index segment and a name segment, because both
segments are steps from the same value. `PathLess` puts the index segment first in that case, and
no failure depends on it.

Take a context node `c` of an entry `e`, and a target node `t` of `c`. `t` fails when an earlier
target node of `c` in `PathLess` has a key that is also a key of `t`. A node without a key gives no
failure. The failures of `e` are at the locations of the target nodes that fail for one or more
context nodes. They are in the order of the context nodes, and then in the order of the target
nodes of each context node. A failure at a location of an earlier context node does not repeat.
Thus a target node of two context nodes gives at most one failure ([CNS-017]).

When each node has at most one key, this rule is [CNS-013]. Of the nodes with the same key, the
first in the order of locations gives no failure. Each other node gives one failure. A node with
several keys cannot occur for a manifest entry ([CNS-013]). The rule gives each such node at most
one failure.

Alternative: group the target nodes by key, sort each group, and give a failure for each node after
the first. It states [CNS-013] in its own words. It needs a sort in the specification. It also
needs a proof that the result does not depend on the sort. It does not say what a node with
several keys gives.

### 4. The checker keeps the least location of each key

`Impl.CheckIsUnique` calls `BuildQIndexI`, `ContextNodesI` and `TargetsOfI` on `UniqAsEntry` of
each entry. For each context node, it makes two passes over the target nodes:

1. It computes the keys of each node, and keeps in an `HTable` the least location of each key.
2. A node fails when the table holds, for one of its keys, a location other than its own.

A second `HTable` of locations removes the repeats across context nodes, and the failures are in
the order that decision 3 states. The time for one context
node grows with the number of its target nodes and keys, not with its square. The specification
does not use the table. The proof shows that the table holds the least location of each key, and
that the two passes give the nodes of decision 3.

Alternative: compare each pair of target nodes. It is the simplest proof. The time grows with the
square of the number of target nodes of one context node. The metadata of a large document can
hold many props.

### 5. SpecProps proves the scenarios that the corpus cannot test

The corpus cannot test some rules, because no `is-unique` entry of the manifest reaches them (see
Context, item 4). `SpecProps.dfy` gets lemmas for them:

1. An entry of `UniqFailures` gives at most one failure for one location ([CNS-017]).
2. [CNS-012.01]: a key field that selects nothing gives `None`, and a node whose one key field
   selects nothing has no key.
3. [CNS-012.02]: a key field with the prefix `#` and the value `#a1b2` gives the value `a1b2`.
4. [CNS-013.01]: take three target nodes of one context node, with different locations and the
   same one key. They give two failures, and the node with the least location gives none.
5. [CNS-026.01], [CNS-026.02], [CNS-026.03] and [CNS-026.04]: `PathLess` gives the order of each
   example. [CNS-026.03] holds because a `char` is a code point (Context, item 3). `PathLess` is
   irreflexive and transitive, and it orders each two different paths of one document.

### 6. The harnesses select entries by kind, and directed cases test the manifest entries

`run.js` and `run.py` build the lists of entries of the three kinds, call the three entry points,
and compare the failures of the three kinds with `expected-constraints`. The set of identifiers is
that of the entries of the three kinds. `formal/harness/extra-cases.json` gets directed documents
that use manifest entries:

1. Three responsible roles of one step with the same `role-id` give two failures, at the second and
   the third role.
2. Two steps that each hold one responsible role with the same `role-id` give no failure.
3. Two responsible roles whose `role-id` values differ only in case give no failure.
4. Two metadata props with the same `name` and `value` and no `ns`, `class` or `group` give one
   failure. Two props that differ only in `ns` give no failure.
5. Two document identifiers with the same `identifier`, one with a `scheme` and one without, give
   no failure.

### 7. The shipped evaluator covers the new kind in the three languages

1. `npm run evaluator:write` generates the new entry point with no change to
   `scripts/evaluator.ts`.
2. The three test programs in `scripts/evaluator-corpus/` build the `is-unique` entries from the
   manifest and call `CheckIsUnique`. They print the failures of the three kinds in one list.
   `scripts/check-evaluator-corpus.ts` selects the expected failures of the three kinds.
3. `docs/evaluator.md` lists the kinds that the evaluator checks. It documents `CheckIsUnique`,
   `BuildUniqEntry` and `BuildKeyField`, and its three examples run the three kinds. A prefix is
   `Option<string>`, and a prefix that the manifest omits is `Option.None`.
4. The test programs time the three calls together, so that the limit of [STO-075] covers the three
   entry points.

### 8. The large-document check plants is-unique failures

`scripts/evaluator-large-document.ts` adds props to the metadata of the catalog, in proportion to
the size. Each prop has a name that `oscal-metadata-prop-name-values` lists, so it gives no
`allowed-values` failure. Each planted prop repeats the `name` and `value` of an earlier prop of the
metadata, so it fails `oscal-unique-metadata-property`. The metadata is one context node, and its
number of target nodes grows with the size. The time limit then covers decision 4 on a large group.
If the measured time does not meet the limit, report it and do not raise the limit.

## Risks / Trade-offs

1. [The proof of `CheckIsUnique` does not close, or the proofs of the other kinds become unstable]
   → The new methods are separate. `Data.dfy` and the existing proofs do not change. Run
   `formal/build.sh` with the pinned Z3, and check the times of the existing methods. Use
   `{:opaque}` and `{:isolate_assertions}` as `formal/REPORT.md`, section 9.4, describes. Do not
   weaken the theorem.
2. [A mistake in the prefix rule, the rule for several values or the order of names] → No corpus
   case shows it. The lemmas of decision 5 prove the scenarios of the prose. Review of `Spec.dfy`
   covers the rest. #147 adds corpus cases that use prefixes and several values.
3. [Writing the specification shows that [CNS-012] or [CNS-013] reads two ways, other than the
   three choices of proposal.md] → Stop and report. The prose is a change to
   `constraint-validation`, and the user decides.
4. [The hash of a key is slow, or many keys share a bucket] → The proof does not depend on the
   hash function (`Data.dfy`). The large-document check of decision 8 measures the time.
5. [The planted props change the existing checks of the large document] → The self-test of
   `scripts/evaluator-large-document.ts` compares the planted failures with the TypeScript
   manifest evaluator. A mistake in the planted list fails there.

[CNS-012]: ../../specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-012.01]: ../../specs/constraint-validation/spec.md#scenario-cns-01201-a-key-field-that-selects-nothing
[CNS-012.02]: ../../specs/constraint-validation/spec.md#scenario-cns-01202-a-key-field-with-a-prefix
[CNS-013]: ../../specs/constraint-validation/spec.md#requirement-cns-013-an-is-unique-entry-fails-for-target-nodes-with-the-same-key
[CNS-013.01]: ../../specs/constraint-validation/spec.md#scenario-cns-01301-three-nodes-with-the-same-key

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-024]: ../../specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node
[CNS-026]: ../../specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
[CNS-026.01]: ../../specs/constraint-validation/spec.md#scenario-cns-02601-two-index-segments
[CNS-026.02]: ../../specs/constraint-validation/spec.md#scenario-cns-02602-two-names
[CNS-026.03]: ../../specs/constraint-validation/spec.md#scenario-cns-02603-two-names-outside-the-basic-multilingual-plane
[CNS-026.04]: ../../specs/constraint-validation/spec.md#scenario-cns-02604-a-location-that-is-a-prefix
[STO-075]: ../../specs/contract-store/spec.md#requirement-sto-075-each-shipped-evaluator-checks-a-large-document-within-a-time-limit
