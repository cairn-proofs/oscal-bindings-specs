# Design

## Context

1. `formal/dafny/Spec.dfy` defines the failures of five kinds. Each kind has its own entry type and
   entry point. `Targets` gives the target nodes of one entry with each location once. [CNS-017]
   needs this property. `RunQuery` runs one query on a given list of input nodes.
2. The filter language has `||`, `&&`, `!`, member tests and `==`. `LogExpr` has five
   constructors. `Form` holds the member tests `Present`, `StartsWith` and `HasItem`. `EvalLog`
   evaluates a filter, and `MemberTest` evaluates a member test. `Parser.dfy` reads the supported
   query text.
3. `formal/dafny/Impl.dfy` holds the compiled equivalents of these definitions. `BuildQIndexI` and
   `ContextNodesI` find context nodes. `TargetsFromI` gives the target nodes of an entry with each
   location once. `RunQueryI` runs a query without a `QIndex`.
4. The manifest of release 1.2.3 has five `expect` entries. Four are reportable. Each reportable
   entry occurs in `expected-constraints` of a corpus `parse` case. The non-reportable entry is
   `oscal-profile-req-merge-combine`. The JSON Schema gives `combine` no `method` member, so its
   test holds for each schema-conforming document. No harness input has a `combine`
   node.
5. Four tests use the existing filter constructs. The test of
   `oscal-catalog-control-require-statement-when-appropriate` has this form:

   ```text
   $[?@['props'][?@['name'] == 'status' && @['value'] == 'withdrawn' ||
                  @['value'] == 'Withdrawn' || @['value'] == 'reserved' ||
                  @['value'] == 'superseded'] ||
      @['parts'][?@['name'] == 'statement']]
   ```

   The target query of `oscal-metadata-link-uri-reference-no-media-type` uses the existing
   `match(@['href'], '#(.|\\n|\\r)*')` form.
6. The controls of the large document already have a `statement` part. Their params have no
   `depends-on` member. Each back-matter resource has a `title`. Each reference link names a
   resource, and no link has a `media-type` member. Thus each of the four reportable `expect`
   entries gives no failure on the unplanted document.
7. See proposal.md for the motivation and the scope. This design adds no new rule to
   `constraint-validation`.

## Goals / Non-Goals

**Goals:**

1. A Dafny definition of the failures of an `expect` entry, and a checker that Dafny proves equal
   to it.
2. A general member-child filter form that covers the one test of release 1.2.3 that the parser
   cannot read.
3. The same corpus, directed-case, evaluator and large-document checks that the other five kinds
   have.
4. No change to the theorems or the call signatures of the other five kinds.

**Non-Goals:**

1. The `matches` kind and I-Regexp in general.
2. Element mode, remote documents and the operation of [CNS-028].
3. RFC 9535 functions, comparisons other than `==`, and other query forms that the parser rejects.
4. A proof of the parser. The parser remains in the trusted base.

## Decisions

### 1. An expect entry tests each target node independently

`Spec` gets this entry type:

```dafny
datatype ExpectEntry = ExpectEntry(id: Option<string>, docContext: seq<Query>,
                                    target: seq<Query>, test: Query)
```

`ExpectAsEntry` is a compiled function. It gives the `docContext` and `target` queries to the
existing query machinery, as `AsEntry` and `UniqAsEntry` do. The other fields of `Entry` take fixed
values.

The test of one target node runs on the array that holds only that node:

```dafny
ghost predicate TestPasses(test: Query, t: Node) {
  |RunQuery(test, [Node([], JArr([t.val]))])| > 0
}
```

A target gives one failure when `TestPasses` is false. `ExpectEntryFailures` tests
`Targets(ExpectAsEntry(e), doc)`, so each target location occurs once. This gives the rule of
[CNS-017] when two context nodes select one target. `ExpectFailures` joins the failures in entry
order, and then in target order.

Alternative: run the test through `TargetsOf` with the test query as a target query. `TargetsOf`
uses `Rebase`, which drops a result at the root of the input array. A test query that selects the
input array itself would then fail. Direct use of `RunQuery` gives the selection rule of [CNS-016]
without that restriction.

### 2. A member-child filter is a new value of Form

`Form` gets a fourth value:

```dafny
datatype Form = Present | StartsWith(lit: string) | HasItem | HasChild(f: LogExpr)
```

`MemberTest(v, HasChild(f))` holds when `v` holds a JSON value and at least one child of that value
satisfies `EvalLog(f)`. This is the result of the filter selector `[?f]` on the member value. The
path of the child has no effect on the filter. The definition uses the child value only.

This design keeps the five constructors of `LogExpr`. Section 12 of `formal/REPORT.md` records
that another constructor of that type made unrelated proofs time out. `Form` and `LogExpr` become
mutually recursive. The recursive calls descend into the filter of `HasChild`, so Dafny accepts
their termination.

`MemberTest` stays opaque. `EvalLog` reveals it where a proof needs the meaning of a member test.
`MemberTestI` becomes a method, because the `HasChild` case calls `EvalLogI` for the children. The
method uses `ChildrenI` and stops at the first child that passes.

Alternative: add a constructor to `LogExpr`. The previous change found proof instability with this
shape. Alternative: give `Form` one value for each complete test of the manifest. That shape would
reject a later test without a clear query-level reason, and it would not describe the query syntax.

### 3. One entry point computes and proves the expect failures

`Impl` gets these compiled definitions:

1. `ExpectEntryFailuresI`, which calls `TargetsFromI` and then tests each target with `RunQueryI`.
2. `CheckExpectI`, which joins the failures of the entries.

`Api.CheckExpect(entries, doc)` returns `Spec.ExpectFailures(entries, doc)`, and its `ensures` line
states that equality. `Parser.BuildExpectEntry(id, docContext, target, test)` parses the two query
lists and the test query. It returns `Ok(entry)` or `Err(message)`. An error names the test query.

The other entry points do not change. `Data.dfy` does not change.

### 4. The parser accepts one new filter form and rejects every other new form

`ParseBasic` already reads a member name through `ParseRel`. After that name, it accepts one of
these forms:

1. The end of the member test, for `Present`.
2. `[*]`, for `HasItem`.
3. `==` and one operand, for `LEq`.
4. `match(...)`, for the existing `StartsWith` form.
5. `[?filter]`, for `HasChild(filter)`.

The new parser branch reads `?`, calls `ParseOr`, and then requires `]`. The recursive call uses
the same filter grammar. It does not add functions, comparisons, slices or nested queries outside a
member filter.

The builder parses the context and target queries with `ParseAll`, and the test query with
`ParseQuery`. A query outside the supported subset gives `Err`. The harnesses fail when an entry
does not parse.

The current manifest uses the new form only in the test of
`oscal-catalog-control-require-statement-when-appropriate`. The parser supports the form in any
filter, because all filters use the same grammar.

### 5. SpecProps proves the failure invariant and the two test outcomes

`SpecProps.dfy` gets these lemmas:

1. `ExpectNodeFailuresDistinct`: a list of target nodes with different locations gives failures
   with different locations.
2. `ExpectAtMostOneFailurePerLocation`: `Targets` removes repeated locations, so one `expect`
   entry gives at most one failure for one target location.
3. `ExpectTargetThatPasses` and `ExpectTargetThatFails`: a test that selects a node gives no
   failure, and a test that selects no node gives one failure at the target.

The first two lemmas mirror the proofs of the `has-cardinality` kind. The definition needs no new
prose choice. [CNS-016] defines the test result directly.

### 6. The harnesses check both meanings of the nested filter

`run.js` and `run.py` build all five `expect` entries. They call `CheckExpect` and compare the six
kinds with `expected-constraints`. They report `expectEntries`, `expectExercised`,
`expectReportable` and the failures of the parsed-filter checks.

`kindIds` includes the `expect` entries, so each corpus expectation of these entries now takes
part. The checks must exercise all four reportable entries. The non-reportable entry parses, and
no harness input gives it a failure.

The harness also checks the parsed form of the complex test:

1. It builds the complete expected `LogExpr` value and compares the parsed filter with it. The value
   holds the outer `||`, both `HasChild` filters, every comparison, and the `&&` and `||` grouping.
2. The child filter of `props` groups `(name == status && value == withdrawn)` before the other
   three comparisons. The child filter of `parts` compares `name` with `statement`.
3. The expected tree has no other member test.

This check needs a description of `HasChild` in the diagnostic helper. The current helper assumes
that each non-plain form is `StartsWith`.

`extra-cases.json` gets four documents:

1. `expect-withdrawn-status`: a control with a `props` item whose `name` is `status` and whose
   `value` is `withdrawn`. The first member-child filter selects that item. The entry gives no
   failure.
2. `expect-statement-part`: a control with a `parts` item whose `name` is `statement`. The second
   member-child filter selects that item. The entry gives no failure.
3. `expect-no-statement`: a control with no `props` and with a `parts` item whose `name` is
   `overview`. Neither member-child filter selects a node. The entry gives one failure at the
   control.
4. `expect-non-status-reserved`: a control with a `props` item whose `name` is `label` and whose
   `value` is `reserved`, and with no `parts`. The comparison with `reserved` selects the item.
   The entry gives no failure.

The second document catches a parser that makes each child filter false. The third catches a
parser that maps `@['parts'][?filter]` to the less strict `HasItem` form. The fourth catches a
wrong grouping of `&&` and `||`. The expected failures of all four documents come from [CNS-016]
and a cross-check with the TypeScript manifest evaluator. The complete expected list includes any
failure of another kind.

Ten existing directed cases also gain `expect` failures when `CheckExpect` joins `checkAll`. Keep
their documents, and add the failures that the TypeScript manifest evaluator gives:

1. `nested-controls-union`: 2 failures.
2. `triple-nested-controls-union`: 3 failures.
3. `flat-bad-part`, `foreign-namespace`, `oscal-namespace`, `ns-null`, `ns-empty-string`,
   `parts-as-object`, `non-string-name` and `unicode-name`: 1 failure each.

The locations are those of the TypeScript manifest evaluator. The case `parts-as-object` also
exercises `HasChild` on an object value.

The parsed-filter check includes the target query of
`oscal-metadata-link-uri-reference-no-media-type`. The `startsWith` count becomes five: four
`index-has-key` queries and this `expect` target.

### 7. The shipped evaluator and the large document cover expect

`npm run evaluator:write` generates `CheckExpect` and `BuildExpectEntry` in JavaScript, Python and
Go. The test programs in `scripts/evaluator-corpus/` build the `expect` entries and call the fifth
entry point. `scripts/check-evaluator-corpus.ts` selects the expected failures of the six kinds.
`docs/evaluator.md` lists the new API and includes it in each example.

The large document gets an `EXPECT_ENTRY` constant for
`oscal-metadata-link-uri-reference-no-media-type`. The first reference link of each group gets
`media-type` set to `application/json`. The target query selects that link, because its `href`
starts with `#`. The test fails, because the link has `media-type`. The document records one
`EXPECT_ENTRY` failure for each such link.

The self-test compares all planted failures with the TypeScript manifest evaluator. The existing
controls, params, resources and other links keep their current shapes, so they give no additional
`expect` failure. The check measures the time of all five entry points together.

### 8. The checks and documents follow the six-kind pattern

The spec delta adds scenario `STO-070.08` and scenario `STO-074.08`. Each scenario drops an
`expect` failure and requires the check to fail.

`scripts/formal-check.ts` gets the new stub functions, the expected `HasChild` tree for the complex
test, `STUB_EXPECT_DROP` and `STUB_HASCHILD_FLAT`. The stub call counter moves to `CheckExpect`,
because the harness calls it last. One self-test drops an `expect` failure and checks the case name.
Another gives the complex test a wrong tree and checks the entry name.
`scripts/check-evaluator-corpus.ts` gets the matching evaluator self-test.

`README.md`, `AGENTS.md`, `scripts/templates.ts` and `docs/evaluator.md` name the six kinds.
`npm run templates:write` regenerates the binding README. `formal/REPORT.md` gets a section for the
`expect` kind. The report records:

1. The entry point, the failures, the proof size and the verification time.
2. The corpus runs, the exercised entries and the directed cases.
3. The large-document times of the five calls.
4. The member-child filter in the trusted base of the parser.
5. The non-reportable `expect` entry, and why no schema-conforming harness input can fail it.

## Risks / Trade-offs

1. [The recursive `Form` makes existing proofs slow or unstable] → Keep the five constructors of
   `LogExpr`. Put the new work in separate methods. Use `{:opaque}` and `{:isolate_assertions}` as
   the previous changes did. Measure the existing methods with the pinned Z3. Do not weaken a
   theorem. If the proofs still fail, stop and report. The fallback is a separate non-recursive
   child-filter type.
2. [The parser gives the member-child filter a wrong meaning] → Check the parsed form of the
   complex test. Run directed cases in both directions. State the form in `formal/REPORT.md` and in
   the comments of `Api.dfy`. Reject each unsupported form.
3. [The third directed case gets an extra failure of another kind] → Derive its full expected list
   from the TypeScript manifest evaluator. Keep the document shape simple. Do not edit an expected
   corpus result by hand.
4. [The large document exceeds 60 seconds in one language] → Measure all three languages with all
   five calls. Report the time and stop if a language exceeds the limit. Do not raise the limit.
5. [The corpus exposes a difference between the Dafny definition and the TypeScript evaluator] →
   Stop and identify the query and the entry. A difference needs a contract decision before the
   implementation continues.

[CNS-016]: ../../specs/constraint-validation/spec.md#requirement-cns-016-an-expect-entry-fails-for-a-target-node-that-its-test-does-not-select
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
