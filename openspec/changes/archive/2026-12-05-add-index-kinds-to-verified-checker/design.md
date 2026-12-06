# Design

## Context

1. `formal/dafny/Spec.dfy` defines the failures of three kinds. Each kind has its own entry type
   and its own entry point in `Api.dfy`. The `is-unique` kind defines the parts that the two new
   kinds use:
   1. `KeyField(target, prefix)` and `KeysOf(kfs, t)`, the keys of a target node ([CNS-012]).
   2. `PathLess`, the order of locations of [CNS-026], with proofs that it is a strict total order.
   3. `UniqFails(kfs, ts, t)`: a node fails when an earlier node of `ts` shares a key with it.
2. `formal/dafny/Impl.dfy` finds the failures of an `is-unique` entry in two passes over the target
   nodes of one context node. `LeastLocationsI` keeps the least location of each key in a
   `Data.HTable`. `NodeFailsI` then lets a node fail when the table holds another location for one
   of its keys. Both methods take one list of key fields for all nodes.
3. The filter language of `Spec.dfy` has `||`, `&&`, `!`, `@['name']` and `==`. `Impl.EvalLogI`
   evaluates it. `Parser.StrBody` already reads the escapes `\'` and `\\` of a string literal.
4. In the manifest of release 1.2.3:
   1. Each `index` and `index-has-key` entry has one key field. Each name has one `index` entry.
      Each name of an `index-has-key` entry is also the name of an `index` entry.
   2. Six `index` entries of the catalog have target queries with `..`, so their target nodes are
      in many arrays at many depths. The order of locations then differs from the order in which
      the queries select the nodes. Corpus cases for [CNS-014.03] and [CNS-014.04] show it.
   3. Some key fields of `index-has-key` entries select several values, for example
      `$[0]['party-uuids'][*]`. Five key fields have the prefix `#`.
   4. Four `index-has-key` target queries use `match(@['href'], '#(.|\\n|\\r)*')`. In I-Regexp, `.`
      matches each character except line feed and carriage return, so the pattern matches each
      string that starts with `#`. One entry has three target queries that use the test
      `@['party-uuids'][*]`.
   5. One `index` entry and one `index-has-key` entry, both with the name `by-component-uuid`, state
      that the index is partial. The `index-has-key` entry is not reportable.
   6. Each `id` of these entries occurs in the expected failures of a corpus `parse` case. Some
      entries share an `id`. For example, one `index` entry and two `index-has-key` entries have
      the `id` `oscal-index-metadata-location-uuid`.
5. See proposal.md for the motivation and for the two choices that the prose does not make. It
   also lists two rules of the prose that need attention.

## Goals / Non-Goals

**Goals:**

1. A Dafny definition of the index of a name, of the failures of `index` and `index-has-key`
   entries, and a checker that Dafny proves equal to it.
2. The same checks against the corpus, and the same checks of the shipped evaluator, that the other
   three kinds have.
3. No change to the theorems or the call signatures of the other three kinds.

**Non-Goals:**

1. I-Regexp in general, and the `matches` and `expect` kinds.
2. The remote keys of [CNS-027] and the operation of [CNS-028].
3. Element mode.

## Decisions

### 1. The two kinds share one entry point

`Spec` gets two entry types:

1. `IndexEntry(id, name, docContext, target, keyFields, partial)`.
2. `HasKeyEntry(id, name, docContext, target, keyFields)`. It has no partial flag. The flag of the
   index decides, as [CNS-014] and [CNS-015] state.

`Spec.IndexFailures(ixs, hks, doc)` defines the failures of both kinds: the failures of the `index`
entries `ixs`, then those of the `index-has-key` entries `hks`. `Api.CheckIndexes(ixs, hks, doc)`
returns them, and its `ensures` line says that it equals `Spec.IndexFailures`.
`Parser.BuildIndexEntry` and `Parser.BuildHasKeyEntry` build the values, and they use
`Parser.BuildKeyField`.

The other three kinds have one entry point each because they do not interact. These two kinds
interact: an `index-has-key` entry reads the index of the `index` entries. One entry point builds
the index once for both kinds.

Alternative: two entry points, where `CheckIndexHasKey` also takes the `index` entries. It builds
each index two times, and a binding must give the `index` entries to both calls.

### 2. The index of a name is a list of members

A member of the index of a name `n` is a target node and its keys. The specification builds the
members of `n` as follows:

1. Take each `index` entry with the name `n`, in manifest order. Take each context node of the
   entry, and each target node of that context node, in order.
2. Keep the first selection of each location ([CNS-024]). The keys of the member are `KeysOf` with
   the key fields of the entry of that first selection. The member also holds the position of that
   entry in `ixs`. A position is one number, and a member that holds the entry would make the choice
   of the members of one entry compare two entries for each member.
3. A member without a key is not in the index ([CNS-014]).

A member fails when a member before it in `PathLess` has one of its keys. Decision 3 of the
`is-unique` change states this rule for the target nodes of one context node. Here it applies to
the members of a name. Each failing member gives one failure, with the `id` of its entry. The
failures of `ixs` are in the order of the entries, and then in the order of the members of each
entry.

The keys of the index of `n` are the keys of its members. The index of `n` is partial when an
`index` entry with the name `n` has the partial flag. The partial flag does not change the failures
of an `index` entry ([CNS-014.02]).

Alternative: a list of target nodes with one list of key fields, as `UniqFails` takes. It gives the
failures of [CNS-014] only when the entries of a name have the same key fields, and [CNS-014]
does not require it.

### 3. An index-has-key target node fails once for each missing key

Take an `index-has-key` entry `h` with the name `n`. When the index of `n` is partial, `h` gives
no failure. Otherwise, take each context node of `h`, and each target node `t` of that context
node, in order. Each key of `KeysOf(h.keyFields, t)` that is not a key of the index of `n` gives
one failure at the location of `t`. A pair of a location and a key gives one failure, also when two
context nodes select `t`, or when `t` gives the key twice ([CNS-017]). The failures are in the order
of the context nodes, then of the target nodes, then of the keys.

A key field with a prefix and a key field that selects several values use `KeysOf` with no change.
A target node without a key gives no failure, because it has no key to look for.

### 4. Two filter tests, and the parser accepts only their forms

`Spec.dfy` gets a type `Form` with three values. The leaf `LExists(name, form)` of `Spec.LogExpr`
holds one. `LogExpr` keeps its five constructors, because a new constructor of that recursive type
made proofs of other kinds in `Impl.dfy` time out. The values of `Form` are:

1. `Present`: the member `name` of the tested node exists. It is the test of `@['name']`.
2. `StartsWith(lit)`: the member `name` of the tested node is a string, and `lit` is a prefix of
   it.
3. `HasItem`: the member `name` of the tested node is an array with one item or more, or an
   object with one member or more. RFC 9535 gives this result for the existence test
   `@['name'][*]`, because `[*]` selects the items of an array and the member values of an object.

`Spec.MemberTest` gives the meaning of a value of `Form`, and `Impl.EvalLogI` calls the compiled
`Impl.MemberTestI`. The parser maps the text to the tests:

1. `match(@['name'], '<pattern>')` becomes `LExists(name, StartsWith(lit))` only when the pattern has two
   parts after the escapes of the string literal: `lit`, and then `(.|\n|\r)*`. `lit` holds one
   character or more, and each character of it is a normal character of RFC 9485. Each other
   pattern is a parse error.
2. `@['name'][*]` as a test becomes `LExists(name, HasItem)`.

The parser is not proved (`formal/REPORT.md`, "Trusted base"). No failure of release 1.2.3 can
show a wrong meaning of the two tests. When the test `StartsWith("#")` is false, the key field with
the prefix `#` gives no key. When the test `HasItem` is false, the key field
`$[0]['party-uuids'][*]` gives no key. A target node without a key gives no failure ([CNS-015]).
The corpus therefore shows only a test that is too strict. The harnesses check the parsed form of
these target queries (decision 7). `formal/REPORT.md` states that the meaning of the two tests
rests on review of the parser and on that check. A parse error for another pattern makes the
harness fail, so a later manifest with another pattern cannot pass silently.

Alternative: an I-Regexp matcher in Dafny. It is a project of its own, and the `matches` kind needs
the decision first.

### 5. The checker keeps one table for each name

`Impl.CheckIndexes` calls `BuildQIndexI`, `ContextNodesI` and `TargetsOfI`, as the other kinds do.
For each name of an `index` entry, in order of the first entry with that name:

1. It builds the members of the name. An `HTable` of locations removes the repeats.
2. It keeps, in an `HTable`, the least location of each key of the members, as `LeastLocationsI`
   does. The methods take a list of members with their keys, in place of one list of key fields
   for all nodes. They reuse the lemmas of `PathLess`.
3. It lets a member fail when the table holds another location for one of its keys.
4. It checks each `index-has-key` entry with that name against the same table. A key is in the
   index when the table holds it.

The checker keeps one list of failures for each entry. The result joins the lists in the order
that decisions 2 and 3 state. The time grows with the number of target nodes and keys, not with
its square. Do not change `Data.dfy`. Do not change the methods of the `is-unique` kind when a new
method can hold the change.

### 6. SpecProps proves the rules that the corpus cannot test

`SpecProps.dfy` gets lemmas for the rules that no manifest entry reaches, and for [CNS-017]:

1. An `index` entry gives at most one failure for one location.
2. A target node of two `index` entries with the same name is one member, with the keys and the
   entry of the first (proposal.md, choice 1). A member with several keys that earlier members
   hold gives one failure (proposal.md, choice 2).
3. An `index-has-key` entry gives at most one failure for one location and one key. A target node
   that gives one missing key twice gives one failure ([CNS-015], [CNS-017]).
4. An `index-has-key` entry whose index is partial gives no failure.
5. [CNS-014.01]: two members with the same key give one failure, at the member with the greater
   location.
6. [CNS-015.01]: a target node with two keys, of which the index holds one, gives one failure.

### 7. The harnesses run the two kinds and check the parsed filter tests

`run.js` and `run.py` build the `index` and `index-has-key` entries, with `name` from `index-name`
and `partial` from the `index` entries. They call `CheckIndexes` after the other three calls and
compare the failures of the five kinds with `expected-constraints`. The `remote` member of an entry
does not go to the checker.

The harnesses also check the parsed target queries of the entries that use the new tests. Each
target query of the four `match()` entries holds `LExists("href", StartsWith("#"))`. Each of the
three target queries of `oscal-implemented-requirement-index-metadata-party-uuid` holds
`LExists("party-uuids", HasItem)`. A harness that finds another value exits with 1 and names the entry.

`formal/harness/extra-cases.json` gets directed documents:

1. A metadata action whose responsible party has `party-uuids` that give one `uuid` twice, and no
   party has that `uuid`. The entry `oscal-metadata-action-name-index-metadata-party-uuid` gives
   one failure, at the responsible party. The entry `oscal-index-metadata-party-uuid` gives one
   failure at each of the two items. The case lists each expected failure.
2. Three metadata links with the `rel` `reference`. The first has the `href` `#` and the `uuid` of
   a back-matter resource. The second has `#` and another `uuid`. The `href` of the third does not
   start with `#`. Only the second link gives a failure.
3. Two responsible roles of an implemented requirement, one with `party-uuids` that name no party,
   and one with `party-uuids` that name a party. Only the first role gives a failure.
4. A system security plan with a `provided-by` link whose `href` is `#` and a `uuid` that no
   `by-component` of the plan holds. The index `by-component-uuid` is partial, so the entry
   `oscal-by-component-uuid-index` gives no failure ([CNS-015.02]). A harness that passes the
   partial flag wrongly gives a failure here.

### 8. The shipped evaluator and the large document cover the two kinds

1. `npm run evaluator:write` generates the new entry point.
2. The three test programs in `scripts/evaluator-corpus/` build the entries of the two kinds and
   call `CheckIndexes`. `scripts/check-evaluator-corpus.ts` selects the expected failures of the
   five kinds.
3. `docs/evaluator.md` lists the five kinds. It documents `CheckIndexes`, `BuildIndexEntry` and
   `BuildHasKeyEntry`, and states that a binding calls `CheckIndexes` for a document only
   ([CNS-018]). Its three examples run the five kinds. They also run on the document of directed
   case 4 of decision 7, so that a wrong partial flag in an example gives a failure.
4. `scripts/evaluator-large-document.ts` plants failures of the two kinds in proportion to the
   size:
   1. A control in some groups repeats the `id` of a control of an earlier group. It fails
      `oscal-catalog-controls` and `oscal-catalog-groups-controls-parts`.
   2. The back matter gets resources. Some controls get a link with the `rel` `reference` and the
      `href` `#` and a `uuid`. Most links name a resource, and the planted links name none. Each
      planted link fails `oscal-metadata-link-reference-index-back-matter-resource`.
5. The test programs time the four calls together, so that the limit of [STO-075] covers the new
   entry point. If the measured time does not meet the limit, report it and do not raise the limit.

## Risks / Trade-offs

1. [The proof of `CheckIndexes` does not close, or the proofs of the other kinds become unstable]
   → The new methods are separate. Run `formal/build.sh` with the pinned Z3, and check the times of
   the existing methods. Use `{:opaque}` and `{:isolate_assertions}` as `formal/REPORT.md`, sections
   9.4 and 11.4, describe. Do not weaken the theorem. This risk happened: a new constructor of
   `LogExpr` made proofs of other kinds time out, so the two tests are values of `Form` (decision 4).
   A loop invariant that read a hash table in two existing methods, and two definitions that the
   solver unfolded, also needed a change that keeps their contracts (`formal/REPORT.md`, section
   12.5).
2. [The parser gives a new filter test a wrong meaning] → Decision 4 limits the accepted forms.
   The check of decision 7 compares the parsed target queries with the expected tests. No corpus
   case can show a test that is too loose (decision 4), and `formal/REPORT.md` states it.
3. [The index of a large catalog is slow] → The index of `oscal-catalog-groups-controls-parts`
   holds each control, group and part of the catalog. The large-document check of decision 8
   measures it.
4. [Writing the specification shows that [CNS-014] or [CNS-015] reads two ways, other than the
   two choices of proposal.md] → Stop and report. The prose is a change to
   `constraint-validation`, and the user decides.
5. [The planted failures change the existing checks of the large document] → The self-test of
   `scripts/evaluator-large-document.ts` compares the planted failures with the TypeScript manifest
   evaluator.

[CNS-012]: ../../specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-014.01]: ../../specs/constraint-validation/spec.md#scenario-cns-01401-two-parties-with-the-same-identifier
[CNS-014.02]: ../../specs/constraint-validation/spec.md#scenario-cns-01402-an-index-with-a-part-in-another-document
[CNS-014.03]: ../../specs/constraint-validation/spec.md#scenario-cns-01403-two-nodes-in-different-members-of-an-object
[CNS-014.04]: ../../specs/constraint-validation/spec.md#scenario-cns-01404-a-node-inside-an-earlier-node

[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[CNS-015.02]: ../../specs/constraint-validation/spec.md#scenario-cns-01502-a-reference-into-a-leveraged-system
[CNS-015.01]: ../../specs/constraint-validation/spec.md#scenario-cns-01501-a-reference-to-a-party-that-does-not-exist
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-018]: ../../specs/constraint-validation/spec.md#requirement-cns-018-an-element-meets-the-manifest-when-no-entry-that-it-can-decide-fails
[CNS-024]: ../../specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node

[CNS-026]: ../../specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
[CNS-027]: ../../specs/constraint-validation/spec.md#requirement-cns-027-an-index-entry-that-reads-another-document-holds-the-queries-of-that-part
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[STO-075]: ../../specs/contract-store/spec.md#requirement-sto-075-each-shipped-evaluator-checks-a-large-document-within-a-time-limit
