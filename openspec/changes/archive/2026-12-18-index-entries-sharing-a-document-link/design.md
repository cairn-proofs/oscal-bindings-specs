# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#217](https://github.com/cairn-proofs/oscal-bindings-specs/issues/217). The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/217#issuecomment-7854767407)
selects the reading "per entry" for a document link that two `index` entries with a `remote` member
select. This design records how the store states and checks that reading.

1. The change is a contract change. It changes the text of [CNS-028], adds one scenario, and adds
   self-tests to the store tooling: two for the decisions below and three for the failure paths of
   the scenario. It changes no manifest, corpus, evaluator, Dafny source or
   template. The stack is the existing TypeScript tooling on Node, run with `tsx`. The change adds
   no dependency.
2. The manifest evaluator, `evaluateRemote` in `scripts/constraints-manifest.ts`, collects the
   document links of each entry with a `remote` member. It resolves each link location one time,
   and runs the remote target queries of each entry on the resolved target. It adds the keys to the
   set `remote.keys` of the entry's `index-name`. A link that does not resolve adds the name to
   `remote.incomplete`.
3. The reference evaluator, `evaluateWithRemote` in `scripts/constraint-reference.ts`, runs the
   `doc()` part of each `index` constraint and adds the keys to `remoteKeys` of the constraint's
   `indexName`. Its `doc` hook resolves each link location one time.
4. So both evaluators already follow the decision. They differ from the decision in one point
   only: each resolves a link one time, and the contract does not fix that count. This is store
   tooling, and a binding does not read it.
5. `scripts/constraints.ts` holds the self-tests of [CNS-028] to [CNS-030]. The helper `operate`
   runs both evaluators on the shipped entries and on `selected`, and compares the failures and the
   resolver requests. The self-test "CNS-028: the manifest evaluator resolves a link that two
   remote entries select one time" adds a second remote entry, and checks the requests only.
6. The shipped manifest has one entry with a `remote` member (`oscal-ssp-by-component-uuid-index`,
   index name `by-component-uuid`). A corpus case runs the shipped manifest, so no corpus case can
   hold two such entries.
7. A self-test whose name starts with a scenario identifier and `:` is the check of that scenario
   in `openspec/coverage.json` (AGENTS.md, note 9).
8. [CNS-028] is on the `missing-source` list of `openspec/oscal-classification.yaml`, with the value
   `true`. The change does not add a `Source:` line, and the list does not change.

## Goals / Non-Goals

**Goals:**

1. [CNS-028] names the index that gets the remote keys without the reading "per link".
2. Scenario `CNS-028.04` has a self-test that runs both evaluators and fails under the reading
   "per link".
3. The case of two entries with the same `index-name`, which the decision comment states, has a
   self-test.

**Non-Goals:**

1. A rule for the number of resolver calls for one link. The decision comment keeps it out of the
   contract.
2. A change to the Dafny specification or the generated evaluator. The decision comment keeps them
   out of this change.

## Decisions

### 1. The spec change is one word group and one scenario

[CNS-028] replaces "to the index of the entry" with "to the index of its name". The words "For
each entry" stay. [CNS-014] already states that all entries with one name share one index, so the
new words need no other rule. Source: the decision comment, section "Change to the spec", item 1.

Scenario `CNS-028.04` uses two entries with different `index-name` values. Only that case gives a
different result under the two readings for each index, and the decision comment asks for "the
keys that each index holds". The scenario states the failures of the `index-has-key` entry of each
index, because a consumer observes failures and does not observe an index. The scenario does not
state the number of resolver calls. Source: the decision comment, section "Change to the spec",
item 2.

The alternative was one scenario for each `index-name` case. The decision comment asks for one
scenario, so the case of the same `index-name` gets a self-test without a scenario (decision 3).

### 2. The test entries come from the generator

The self-tests need a second `index` entry with a `remote` member, and an `index-has-key` entry of
its index. The test makes two Metaschema constraints with the existing helper `custom`. Then it
makes the manifest entries from those constraints with `gen.buildEntry`. The reference evaluator
reads the constraints, and the manifest evaluator reads the entries. So the two evaluators read the
same rule, as for the shipped manifest (STO-012, STO-013).

The alternative was an entry written by hand as a copy of `remoteEntry()`, as the existing
self-test of the request count does. That checks the manifest evaluator only, and the reference
evaluator could differ without a failure.

The constraints are:

1. `second-index`: a copy of `base("oscal-ssp-by-component-uuid-index")` with `id`
   `second-index`, `indexName` `second`, and the `target`
   `system-implementation/component|doc(system-implementation/leveraged-authorization/link[@rel='system-security-plan']/@href)/system-security-plan/system-implementation/component`.
   The link part is the same as in the shipped constraint. The target nodes are components, which
   the shipped entry does not select.
2. `second-has-key`: a copy of `base("oscal-by-component-uuid-index")` with `id` `second-has-key`
   and `indexName` `second`.

`gen.buildEntry` gets `inputs` with `partial` set to `by-component-uuid` and `second`. Then the
entry of `second-has-key` has `partial` true, as the shipped `index-has-key` entry has.

For the case of decision 3, a third constraint, `same-name-index`, is a copy of `second-index`
with `id` `same-name-index` and `indexName` `by-component-uuid`.

### 3. The self-tests and their expected results

The helper `operate` gets two optional arguments: the entries for the manifest evaluator and the
constraints for the reference evaluator. They default to `entries` and `selected`. The other
self-tests do not change.

The leveraged SSP of the tests is a new item `l-component.json` of `files`: `leveraged([KEY_ONLY_REMOTE])`
with one more component. The component is a copy of the first component of the plan, with the
`uuid` `KEY_COMPONENT` (`00000000-0000-4000-8000-0000000000b1`). The plan is
`plan([LEVERAGED_URI], KEY_COMPONENT)`. No local component or `by-component` of the plan has that
`uuid`.

1. `CNS-028.04: a document link that two entries with different index names select gives a
   failure for the first index only`. It runs `operate` with the shipped entries and constraints
   plus `second-index` and `second-has-key`. The expected failures are
   `oscal-by-component-uuid-index` at `LINK_LOCATION`, and no failure of `second-has-key`. Under
   the reading "per link", `second-has-key` also gives a failure, so the test fails.
2. `CNS-028: a document link that two entries with the same index name select adds the keys of
   each entry`. It runs `operate` with the shipped entries and constraints plus `same-name-index`.
   The expected result is no failure. It also runs `operate` without `same-name-index` and expects
   the failure of `oscal-by-component-uuid-index` at `LINK_LOCATION`. The second run shows that the
   key comes from `same-name-index`.

Each test also requires that the two evaluators agree, as `expectOutcome` checks now. Neither test
checks the resolver requests, because the contract does not fix their count.

### 4. Errors in the self-tests

1. A test returns `true` when the result is the expected result. Otherwise it returns the string
   from `detail`, which holds the failures and requests of both evaluators. The harness reports the
   test name and that string, and `npm run constraints:self-test` exits 1.
2. `gen.buildEntry` throws `GenerationError` or `Unsupported` when it cannot translate a constraint.
   The test does not catch it. The harness reports the test as failed with the error text. This is
   an error in the test input, so the fix is in the test.

### 5. The version stays

`VERSION` stays `0.13.1+oscal.1.2.3`. Source: the decision comment states that reading 1 is the
intent of "for each entry", so the text gets clearer and no required behavior changes, which
[STO-001] (scenario STO-001.05) calls a fix. `0.13.1` is one fix step above the release
`v0.13.0+oscal.1.2.3`, so it meets STO-004.

### 6. The sync is by hand in the implementation

The new self-test names `CNS-028.04`, so `openspec/coverage.json` can list it only when the main
spec holds the scenario. The implementation syncs the delta into
`openspec/specs/constraint-validation/spec.md` by hand, as the change
`2026-12-15-correct-fragment-index-key-fields` did. The change adds no requirement, so `next` of
`CNS` in `openspec/spec-ids.yaml` stays 31.

## Testing

1. Unit: the two self-tests of decision 3 in `npm run constraints:self-test`, and three self-tests
   of the failure paths: a failure of the second index, a link that the resolver does not find, and
   an `index` entry whose remote target queries select no node.
2. Coverage: `npm run coverage:write` lists the self-test for `CNS-028.04`, and
   `npm run coverage:check` passes.
3. Spec: `npm run spec-ids`, `npm run requirements:check` and `npm run validate` pass after the
   sync.
4. Integration: no new corpus case (context item 6). The existing corpus cases of [CNS-028] to
   [CNS-030] do not change.

## Risks / Trade-offs

1. [A binding cannot check `CNS-028.04` with the shipped manifest] → The scenario is a rule for a
   later manifest. The store self-test checks it on both evaluators now. A binding that adds a
   test needs its own second entry.
2. [The reference evaluator gets a constraint that NIST does not declare] → The constraint exists
   only in the self-test. It does not enter `selected`, the manifest or the corpus.

[CNS-014]: ../../specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-028]: ../../specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document
[CNS-030]: ../../specs/constraint-validation/spec.md#requirement-cns-030-an-unresolved-document-link-gives-no-failure-or-an-error-in-strict-mode
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
