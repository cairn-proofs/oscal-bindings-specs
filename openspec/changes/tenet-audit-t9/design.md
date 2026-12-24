# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. contract-store has `implemented-by` `contract-store` in `openspec/spec-ids.yaml`, and `next` of
   `STO` is 126. `openspec/requirements.json` holds no `STO` requirement. The ledger has 39
   `retired` entries whose identifier starts with `STO-`.
2. `openspec/specs/contract-store/spec.md` holds 107 requirements and 375 scenarios. Today
   `npm run coverage:check` prints `951 scenarios: 856 checked, 95 by-design, 0 gap`, and
   `npm run requirements:check` prints `175 requirements`. `VERSION` is `0.14.0+oscal.1.2.3`, and
   the latest release tag is `v0.13.0+oscal.1.2.3`.
3. `openspec validate --strict` fails for a requirement text longer than 500 characters. Today
   STO-060 has 478 characters and STO-068 has 275. The two texts together have more than 500.
4. OpenSpec 2.4.1 rejects a MODIFIED block that omits a scenario of the main spec. The spec rules
   of the preset that `openspec/config.yaml` names say that a scenario of a kept requirement
   cannot be removed in a delta, and that a manual step after the archive removes it. The archive
   replaces a MODIFIED block with the block of the delta, so it restores each scenario that the
   delta keeps.
5. STO-060 has five scenarios, STO-060.01 to STO-060.05. Each has a self-test, and no corpus case
   cites one. STO-068 has one scenario, STO-068.01.
6. STO-070.03 to STO-070.09 test item 3 of STO-070. Each has a self-test in
   `scripts/formal-check.ts`, and no corpus case cites one. STO-070.03 has two self-tests.
7. SRF-015 says that the traceability record SHALL conform to `openspec/traceability.schema.json`.
   The self-tests of STO-054.01 and STO-054.02 in `scripts/requirements.ts` apply that JSON
   Schema, and the self-test of STO-054.03 in `scripts/build-archive.ts` reads the archive.
8. STO-085 says that `--openspec` writes the scaffold `openspec/config.yaml`.
9. STO-059 says that each entry of the constraint manifest selects nodes with queries in the
   syntax of RFC 9535. STO-046 defines a single-or-many type.
10. The self-test `STO-002.04 build metadata does not change precedence` in
    `scripts/check-releases.ts` checks the precedence rule, and the self-test
    `STO-032.02 schema reorder does not change names` in `scripts/names.ts` checks the order rule.
11. These files name STO-060 or a scenario of it:
    1. `scripts/constraints.ts`: the self-tests that start with `STO-060.01`, `STO-060.02`,
       `STO-060.03`, `STO-060.04`, `STO-060.05` and `STO-060:` (six self-tests), and the comment
       on line 85.
    2. `scripts/constraint-reference.ts`: the self-test that starts with `STO-060.02`, and the
       comment on line 192.
    3. `scripts/constraints-translate.ts`: the comment on line 18.
    4. `scripts/metapath.ts`: the comment on line 233.
    5. `formal/REPORT.md`: line 264.
    6. `openspec/coverage.json`.
    7. `openspec/spec-ids.yaml`: the retired entry CNS-007.01 has `replaced_by` STO-060.02.
12. `formal/REPORT.md` names the self-tests of STO-070.04 to STO-070.09 on lines 645, 828, 1055,
    1225 and 1431, and defines the links `[STO-070.04]` and `[STO-070.05]` on lines 1479 and
    1488. These links name the anchor of the old title of STO-070.
13. `AGENTS.md` and `CONTRIBUTING.md` link the anchors of STO-001, STO-002, STO-054 and STO-055,
    whose titles do not change. No tracked file links the anchor of STO-068. No other spec, no
    document in `docs/`, no template and no corpus file names STO-060, STO-068 or STO-070.

## Goals / Non-Goals

**Goals:**

1. Each of the seven requirements of #256 states each rule once, and restates no standard and no
   other requirement.
2. No tracked file outside the ledger and `openspec/changes/` names STO-060 or a retired scenario
   of STO-070.

**Non-Goals:**

1. No check changes what it checks. No manifest, JSON Schema, corpus file, evaluator file or
   template changes.
2. STO-080 and STO-083 do not change. #256 puts them in a separate issue, because they affect
   bindings.

## Decisions

### D1: STO-001 names the files of the release archive

Decision: STO-001 says "The artifact is the files of the release archive" in place of "the prose
contract, the naming manifest, and the conformance corpus together". The constraint manifest, the
evaluator, the templates and the schemas of the archive then are part of the public API of the
version. Source: the analysis on #256, which decides this wording and states this effect.

### D2: STO-002 loses the precedence sentences

Decision: STO-002 loses "Version precedence ignores build metadata" and the sentence that follows
from it. STO-002.04 stays. Source: the analysis on #256. Semantic Versioning 2.0.0 gives the
scenario, and the self-test of Context item 10 tests it.

### D3: STO-032 loses the ordinal sentence

Decision: STO-032 loses the sentence "An implementation MUST NOT key names on generator-assigned
ordinals such as `Model1`, `Type3`, or `Status1`". The title stays, because the kept sentence
says that a name does not derive from the order in which a generator walks the schema. Source: the
analysis on #256. STO-032.02 tests the order rule.

### D4: STO-054 loses the list and the conformance sentence

Decision: STO-054 keeps the sentence that publishes the JSON Schema and the sentence that the spec
artifact holds it. The list of three rules and "The record SHALL conform to it" leave. The three
scenarios stay. Source: the analysis on #256, which keeps the scenarios because they test the JSON
Schema, and SRF-015, which requires conformance (Context item 7). Nothing moves to
binding-surface.

### D5: STO-055 item 3 keeps only the install script

Decision: item 3 of STO-055 says "An install script." The sentence on `--openspec` leaves, because
STO-085 states it (Context item 8). Source: the analysis on #256.

### D6: STO-060 retires into STO-068

Decision: STO-060 retires with `replaced_by` STO-068. STO-068 gets the title of STO-060, "Each
entry of the constraint manifest holds three groups of queries", and this text of 495
characters:

> Each entry SHALL hold the [CNS-007] queries, with element context queries for each element type
> that can hold a context node. An `allowed-values` entry has them instead for a type when, and only
> when, its element holds the context node of each entry in the applicable set of [CNS-008] of each
> target node in it. A single-or-many type SHALL have those of its item type. A target query SHALL
> select only the context node or its descendants. An `is-unique` key field SHALL select at most one
> value.

STO-068.01 stays. STO-060.01 to STO-060.05 move to STO-068.02 to STO-068.06 with no other edit.
Source: #256, item 6, and the analysis on #256, which retires STO-060 with STO-068 as its
replacement.

1. The analysis on #256 says that STO-060 has two scenarios. It has five (Context item 5). All
   five move, because the analysis moves the scenarios of STO-060 and a scenario that does not
   move leaves its rule untested.
2. The merged text must have 500 characters or fewer (Context item 3). "In the syntax of
   [STO-059]" leaves, because STO-059 states the syntax of each query of an entry (Context item
   9). "Except as [STO-068] states" becomes the "instead ... when, and only when" sentence in the same text. "A
   type of kind `single-or-many`" becomes "A single-or-many type", the term of STO-046. "The
   context node or nodes in it" becomes "the context node or its descendants". "One value or
   none" becomes "at most one value". Each of these edits keeps the rule.
3. The old STO-068 says "when, and only when", and STO-060 says "except as [STO-068] states". The
   new text keeps both: the first sentence gives the rule for each entry, and the second makes the
   `allowed-values` case the exception, with "when, and only when". The `allowed-values` entry
   has the element context queries of a type only in that case, because an element type can hold
   a context node of the entry without its element holding the context node of each entry in the
   applicable set.
4. A new scenario takes the number after the highest live or retired scenario of its
   requirement, so STO-068.02 is the first free number. Source: the rules of
   `openspec/config.yaml` for specs.
5. STO-068 stays at its place in the spec, above the place of STO-060. It cites CNS-007 and
   CNS-008 of constraint-validation only, so the citation order rule holds.

### D7: STO-070 loses item 3, and its seven scenarios retire

Decision: STO-070 loses item 3 and the sentence "They SHALL run the compiled checker on each
corpus `parse` case that lists constraint failures, and on each JSON `round-trip` case". The title
becomes "The contract store checks the Dafny files". STO-070.03 to STO-070.09 retire without
`replaced_by`. The self-tests of `scripts/formal-check.ts` keep their checks and lose the prefix
`STO-070.0N: `. `npm run formal:check` still runs `formal/harness/run.js` and still compares the
failures of the Dafny translation with the corpus. Source: the answer on #256 that deletes item 3
and keeps the comparison, because STO-074 already finds each wrong failure.

1. That answer says that no requirement states the comparison. The sentence that runs the
   checker on the corpus has no meaning without item 3, so it leaves with item 3, and the old
   title no longer describes the text.
2. The renamed self-tests have no identifier, as the self-test `a harness that reports no
   rejected entries fails the check` of the same file. Each new name is unique in the file.

### D8: Ledger entries

The sync commit appends these `retired` entries to the end of `retired` in
`openspec/spec-ids.yaml`, in this order. `next` of `STO` stays 126.

| Identifier | `replaced_by` | Reason |
|---|---|---|
| STO-060 | STO-068 | STO-068 holds the rules of the queries of each entry of the constraint manifest. |
| STO-060.01 | STO-068.02 | The scenario moved to STO-068. |
| STO-060.02 | STO-068.03 | The scenario moved to STO-068. |
| STO-060.03 | STO-068.04 | The scenario moved to STO-068. |
| STO-060.04 | STO-068.05 | The scenario moved to STO-068. |
| STO-060.05 | STO-068.06 | The scenario moved to STO-068. |
| STO-070.03 | none | The scenario tests the failures of the Dafny translation before the edits of the generation, and no requirement states that check. STO-074 checks the failures of each shipped evaluator. |
| STO-070.04 | none | The same reason as STO-070.03. |
| STO-070.05 | none | The same reason as STO-070.03. |
| STO-070.06 | none | The same reason as STO-070.03. |
| STO-070.07 | none | The same reason as STO-070.03. |
| STO-070.08 | none | The same reason as STO-070.03. |
| STO-070.09 | none | The same reason as STO-070.03. |

An entry with `replaced_by` none has no `replaced_by` member. Each entry writes its reason in
full, because a reader of the ledger reads one entry at a time.

The sync commit also changes the `replaced_by` of the retired entry CNS-007.01 from STO-060.02 to
STO-068.03, because `npm run spec-ids` fails for a `replaced_by` that is not live. Its reason does
not change. Source: the precedent of the archived change `2026-12-24-tenet-audit-t8`, D9.

### D9: Self-test names, comments and the formal report

Decision: each self-test name and comment that names STO-060 names STO-068, and each scenario
identifier of STO-060 becomes its `replaced_by` of D8. The text after the identifier does not
change. Source: Goal 2 and the coverage rule of `AGENTS.md`, note 9.

1. `scripts/constraints.ts`: `STO-060.01` becomes `STO-068.02`, `STO-060.02` becomes
   `STO-068.03`, `STO-060.03` becomes `STO-068.04`, `STO-060.04` becomes `STO-068.05`,
   `STO-060.05` becomes `STO-068.06`, and each self-test that starts with `STO-060:` starts with
   `STO-068:`. The comment on line 85 starts with `STO-068:`.
2. `scripts/constraint-reference.ts`: the self-test and the comment on line 192 name
   `STO-068.03`.
3. `scripts/constraints-translate.ts`, line 18: `STO-059, STO-060, design D1` becomes
   `STO-059, STO-068, design D1`.
4. `scripts/metapath.ts`, line 233: `(STO-060.02)` becomes `(STO-068.03)`.
5. `scripts/formal-check.ts`: the eight self-tests that start with `STO-070.03: ` to
   `STO-070.09: ` lose that prefix. For example,
   `STO-070.03: a failing harness fails the check` becomes `a failing harness fails the check`.
6. `formal/REPORT.md`:
   1. Line 264: `(STO-060)` becomes `(STO-068)`.
   2. Line 645: "has a check of [STO-070.04]" becomes "has the self-test `a has-cardinality
      failure at a target node fails the harness and names the case`".
   3. Line 828: "has a check of [STO-070.05]" becomes "has the self-test `an is-unique failure
      at the first node with a key fails the harness and names the case`".
   4. Line 1055: the self-tests `STO-070.06` and `STO-070.07` become `an index failure at the
      first node with a key fails the harness and names the case` and `an index-has-key failure
      that the checker does not give fails the harness and names the case`.
   5. Line 1225: the self-test `STO-070.08` becomes `an expect failure that the checker does not
      give fails the harness and names the case`.
   6. Line 1431: `STO-070.09` becomes `a matches failure that the checker does not give fails the
      harness and names the case`.
   7. The link definitions `[STO-070.04]` and `[STO-070.05]` leave, because no text uses them.

The comments of `scripts/formal-check.ts` that name STO-070 stay correct, because its steps and
the scenarios STO-070.01 and STO-070.02 stay.

### D10: Coverage

The change removes 12 scenarios and adds 5. Each added scenario gets the self-tests of the
scenario that it replaces (D9). The seven retired scenarios of STO-070 lose their check with them.
`npm run coverage:check` then prints `944 scenarios: 849 checked, 95 by-design, 0 gap`.
`openspec/scenario-checks.yaml` does not change, because it has no entry for a changed scenario.
No other file holds a count that this change makes wrong.

### D11: The sync is by hand, in one commit, and the delta then drops seven scenarios

Decision: the build copies each block of the delta spec into the main spec by hand. Each MODIFIED
block replaces the block with the same identifier in place. The build removes the block of
STO-060 and its scenarios from the main spec. The main spec block of STO-070 gets no STO-070.03 to STO-070.09. After the
sync, the build removes these seven scenarios from the STO-070 block of the delta, so the delta and
the main spec are equal and the archive restores no scenario. The ledger, the scripts, the report
and the coverage go in the same commit, because each check fails on a state between them. Source:
Context item 4, the spec rule that removes a scenario of a kept requirement by hand, and the
precedent of the archived change `2026-12-24-tenet-audit-t8`, D12.

1. Until the sync, the delta keeps STO-070.03 to STO-070.09, so `openspec validate --strict`
   passes on the planning artifacts. After the sync, the main spec has no such scenario, so the
   delta block without them also passes. A trial of this sync in a scratch copy of `openspec/`
   gave 106 requirements and 368 scenarios in the main spec, and
   `openspec validate tenet-audit-t9 --strict` passed with the delta without the seven scenarios.
2. The removal happens before the archive and not after it, because the workflow archives the
   change right after the build, and the build must finish each task. The end state of the main
   spec is the same.

### D12: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2, and the
latest release `v0.13.0+oscal.1.2.3`, which `VERSION` already exceeds by one minor increment. No
binding cites a contract-store identifier, so no binding needs a new release.

## Risks / Trade-offs

1. [Risk] The shorter text of STO-068 changes a rule of STO-060 or the old STO-068. → D6 names
   each edit, and the six scenarios of STO-068 keep their self-tests without a change of their
   checks.
2. [Trade-off] No requirement states that the Dafny translation agrees with the corpus before the
   edits. A wrong failure then fails STO-074, which names the case and the language but not the
   place of the fault. → `npm run formal:check` still runs the comparison, so a contributor still
   sees whether a fault is in the proof or in the edits.
3. [Trade-off] STO-001 makes each file of the release archive part of the public API, so a change
   to the evaluator or the templates is a break, an addition or a fix. → The analysis on #256
   states this effect, and D1 records it.

## Migration Plan

No binding needs a change. The requirement index holds no contract-store requirement, so no
binding traceability record cites a retired identifier. A contributor finds the replacement of
each retired identifier in the ledger (D8).

## Error handling and testability

The change edits a spec, the identifier ledger, self-test names, comments, the formal report and
the generated coverage. No operation of a script gets a new failure condition. The tasks run the
existing checks: `openspec validate`, `npm run validate`, `npm run spec-ids`,
`npm run constraints:self-test`, `npm run reference:self-test`, `npm run formal:self-test`,
`npm run coverage:check`, `npm run requirements:check`, `npm run shipped:check`,
`npm run typecheck`, `npm run lint`, `npm run version:check` and `npm run releases:check`.
