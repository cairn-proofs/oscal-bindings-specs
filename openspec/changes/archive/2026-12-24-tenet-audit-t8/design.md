# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. contract-store has `implemented-by` `contract-store` in `openspec/spec-ids.yaml`, and `next` of
   `STO` is 126. `openspec/requirements.json` holds no `STO` requirement.
2. `openspec/specs/contract-store/spec.md` holds 118 requirements and 384 scenarios. Today
   `npm run coverage:check` prints `960 scenarios: 865 checked, 95 by-design, 0 gap`, and
   `npm run requirements:check` prints `175 requirements`. `VERSION` is `0.14.0+oscal.1.2.3`, and
   the latest release tag is `v0.13.0+oscal.1.2.3`.
3. `openspec validate --strict` fails for a requirement text longer than 500 characters. Today
   STO-029 has 465 characters, STO-039 487, STO-041 445, STO-049 435 and STO-052 469.
4. A requirement cites only requirements above it in its spec file, and `npm run spec-ids` checks
   this on the main specs. Today the order is STO-021, STO-122, STO-123, STO-124, STO-022, STO-023.
   Later in the file, the order is STO-041, STO-043 to STO-052, STO-061.
5. `manifest/names.schema.json` holds these rules: the members `format` (the constant 1),
   `oscal-release`, `schema` with `file` and `sha256`, and `types`. Each entry has `name`, `kind`
   and `sites`, and one of the six kinds with the member that the kind adds. Each object has
   `additionalProperties: false`. Names, keys, pointers and the schema file name each have a
   pattern. Each JSON Schema in `manifest/` requires `format`.
6. `validateManifest` in `scripts/names-lib.ts` reads `format` first, then applies the JSON Schema,
   then checks the release, the schema hash, unique names, unique pointers, pointers that resolve,
   type references, and the distinguishing property and the body field as keys at each pointer.
7. Two pairs of scenarios state the same thing today: STO-016.03 and STO-123.03, and STO-020.01 and
   STO-122.05.
8. Each scenario that this change retires has a self-test, and no corpus case cites one. These
   files name a retired identifier:
   1. `scripts/names.ts`: the self-tests that start with `STO-016.03`, `STO-017.01` to
      `STO-017.04`, `STO-018.01`, `STO-018.02`, `STO-020.01`, `STO-022.01`, `STO-022.02` (two
      self-tests), `STO-036.01`, `STO-040.01`, `STO-050.01`, `STO-051.01` and `STO-052.01` to
      `STO-052.04` (two self-tests for `STO-052.03`), and the comment on line 802.
   2. `scripts/check-releases.ts`: the self-test that starts with `STO-030.01`.
   3. `scripts/names-lib.ts`: the comment on line 486.
   4. `openspec/coverage.json`.
   5. `openspec/spec-ids.yaml`: 17 retired entries have a `replaced_by` that this change retires.
9. In the main spec, STO-018 and STO-040 cite STO-017, STO-026 cites STO-022, and STO-052 cites
   STO-050. No other spec, no document in `docs/` and no corpus file cites a requirement that this
   change retires. `AGENTS.md` and `CONTRIBUTING.md` link the anchor of STO-029, whose title does
   not change.
10. The archive of OpenSpec skips a RENAMED entry when the main spec has the new title and not the
    old one, and skips a REMOVED entry when the main spec does not have the requirement.

## Goals / Non-Goals

**Goals:**

1. Each naming rule of contract-store has one statement, and no requirement restates
   `manifest/names.schema.json`.
2. No tracked file outside the ledger and `openspec/changes/` names a retired identifier.

**Non-Goals:**

1. No check changes what it checks, and the only added test is the self-test of STO-021.06. No manifest, JSON Schema, corpus file or generated naming file
   changes.
2. STO-023, STO-024, STO-026 and STO-028 keep their rules (D6).
3. The derivation rules STO-032 to STO-052 stay store requirements. Only their copies and context
   sentences leave (D4, D5).

## Decisions

### D1: STO-021 holds the checks that a JSON Schema cannot express

Decision: STO-016, STO-017, STO-018, STO-020 and STO-022 retire. STO-021 keeps its text and names
the schema hash of STO-123 as the first rule that a JSON Schema cannot express. Source: #255, item
1, and the analysis on #255, which keeps the hash check in STO-021.

1. STO-123 item 3 states the hash rule. STO-021 cites STO-123, so the rule has one statement and
   STO-021 still names it. Source: tenet 3 and the analysis on #255.
2. Each other rule of the five requirements is in `manifest/names.schema.json` (Context item 5),
   and STO-021 fails for a file that does not conform. STO-020 is the exception: STO-122 item 1 and
   STO-124 fail for a `names.json` that is not a JSON object or has no `format`. STO-021 now names
   `constraint-exclusions.json` as well, so a file of that name without `format` fails STO-021
   (STO-021.06). `scripts/check-constraint-exclusions.ts` already applies its JSON Schema, which
   requires `format`.
3. The sentence of STO-017 that a union branch is also an entry of kind `object` leaves without a
   replacement. STO-122 item 3 requires only that each branch type names an entry, and
   `validateManifest` does not check the kind of that entry. The generator emits `kind: "object"`
   for each branch, and the committed manifest has it. Source: #255, item 1, which consolidates
   STO-017 as a restatement of the schema, and tenet 3. The ledger entry of STO-017 gives this
   reason (D9).
4. The scenarios of STO-022 move to STO-021 as STO-021.04 and STO-021.05. STO-021.06 is new: it
   checks that `constraint-exclusions.json` conforms to its JSON Schema. Each other scenario has an
   equal scenario in a live requirement, and its ledger entry names that scenario (D9).

### D2: STO-021 moves below STO-124 in the sync

Decision: the sync puts the block of STO-021 at the place of STO-022, just above STO-023. Source:
the rule of `openspec/config.yaml` that a requirement cites only requirements above it, and Context
item 4.

1. STO-021 then cites STO-123, which is above it. STO-026 cites STO-021, which stays above it. No
   requirement between the old and the new place cites STO-021.

### D3: STO-036 and STO-051 retire

Decision: STO-036 retires with `replaced_by` STO-023, because STO-023 item 2 lists the canonical
names that replace a rule-derived name. STO-051 retires with `replaced_by` STO-049, because STO-049
states when two places merge and STO-038 keeps two definitions with one local name distinct.
Source: #255, item 2.

1. STO-036.01 has the rule of STO-023.03: an override edit gives the new name in `names.json`.
2. STO-051.01 has the two definitions of STO-038.01, whose text says that the derivation does not
   merge them.

### D4: STO-044 loses the copy and the citation

Decision: STO-044 keeps its first sentence and its two kinds of enum. Item 1 loses "as [PRS-009]
states". The last paragraph leaves. Source: #255, item 3, and the analysis on #255, which says that
PRS-009 tells how parsing keeps an open enum value, not how to find an open enum.

### D5: Only the context sentences leave

Decision: STO-037 loses its first two sentences. STO-038, STO-039 and STO-046 each lose their
first sentence. Each of these sentences has no SHALL or MUST. Each other sentence stays. Source:
#255, item 4, which names the opening sentences, and #244, which keeps the derivation rules.

1. The analysis on #255 says that these requirements "lose only the sentences without SHALL or
   MUST". This change reads that statement together with item 4 of #255. Sentences such as the
   module name of STO-038 and the precedence of an override name have no SHALL, but they are rules
   that #244 keeps.
2. A kept sentence that named the removed context gets an explicit subject. STO-037 names "each
   document wrapper" and cites PRS-013 for the body field. STO-038 names "definitions in different
   modules that share a local name". STO-039 names "each branch of a union". STO-046 puts the shape
   of the property into its SHALL sentence.

### D6: STO-023, STO-024, STO-026 and STO-028 stay

Decision: the four requirements of item 5 of #255 stay. STO-026 stops citing STO-022, because
STO-022 retires and STO-021 holds its checks. Source: Decision 1 on #255, which keeps all four,
because each rule states a check or an input that keeps the naming manifest reproducible.

### D7: STO-030, STO-040 and STO-050 fold into the lower identifier

Decision: STO-029 defines the latest release as the text of STO-030 does. STO-039 states that the
naming manifest records the distinguishing property of each branch, also when the branch defines
it as optional. STO-049 states that two places that merge are structurally identical. Each scenario
moves with a new identifier: STO-030.01 to STO-029.05, STO-040.01 to STO-039.04 and STO-050.01 to
STO-049.05. Source: #255, item 6.

1. STO-040 cites a `union` entry of STO-017 and its `property` member. STO-039 names "the naming
   manifest" in place of that citation, because STO-017 retires.
2. Each folded text has 500 characters or fewer (Context item 3). STO-029 drops "when one
   exists", because STO-031 states the case of no released manifest. STO-029 states the breaking
   increment as the version increment of the major or minor component, with the same rule. STO-039
   says "no other branch has". STO-049 says "Each element type that several document types use",
   with the same rule. Source: the 500-character rule.

### D8: STO-052 merges into STO-041, which gets a new title

Decision: STO-041 lists the six guards of STO-041 and STO-052 and says that the derivation aborts
and names each failure. Guards 3 to 6 report every failure at once. STO-052.01 to STO-052.04 move to
STO-041.04 to STO-041.07. The title becomes "Derivation guards abort and name each failure",
because the old title names only three guards. The sync puts STO-041 at the place of STO-052, just
above STO-061. Source: #255, item 6, the analysis on #255, which keeps STO-041, the 500-character
rule and the citation order rule.

1. The two texts together have more than 900 characters. The merged text has 492. Guard 1 cites
   STO-037 for the body field. "Abort" replaces "MUST NOT emit wrong or colliding types", because a
   derivation that aborts emits no types. The text says "name each failure" in place of the name of
   each place, and the scenarios show each place: the wrapper, the collisions, the list, the branch
   and both places.
2. STO-041 cites STO-033, STO-039 and STO-049. STO-049 is below the old place of STO-041, so the
   block moves. No requirement between the two places cites STO-041 after STO-051 retires.
3. A new scenario takes the number after the highest live or retired scenario of its requirement:
   STO-021.04, STO-029.05, STO-039.04, STO-041.04 and STO-049.05 are the first free numbers. STO-021.06 follows STO-021.05.

### D9: Ledger entries

The sync commit appends these `retired` entries to the end of `retired` in
`openspec/spec-ids.yaml`, in this order. `next` of `STO` stays 126.

| Identifier | `replaced_by` | Reason |
|---|---|---|
| STO-016 | STO-021 | `manifest/names.schema.json` states the members of `names.json`, and STO-021 names the schema hash check of STO-123. |
| STO-016.03 | STO-123.03 | STO-123.03 states the same scenario. |
| STO-017 | STO-021 | `manifest/names.schema.json` states each kind of entry and the data that it adds. The sentence that a union branch is also an entry of kind `object` leaves without a replacement: the generator emits it and no check reads it. |
| STO-017.01 | STO-037.01 | STO-037.01 tests the same document wrapper. |
| STO-017.02 | STO-039.02 | STO-039.02 tests the branches of the same union. |
| STO-017.03 | STO-044.03 | STO-044.03 tests the same open enum. |
| STO-017.04 | STO-046.01 | STO-046.01 tests the same single-or-many type. |
| STO-018 | STO-021 | `manifest/names.schema.json` defines no such member, and STO-021 fails for a member that the JSON Schema does not define. |
| STO-018.01 | STO-021.05 | STO-021.05 fails for a member that the JSON Schema does not define. |
| STO-018.02 | STO-021.05 | STO-021.05 fails for a member that the JSON Schema does not define. |
| STO-020 | STO-122 | STO-122 and STO-124 fail for a `names.json` that is not a JSON object or has no `format` member, and STO-021.06 fails for a `constraint-exclusions.json` without `format`. |
| STO-020.01 | STO-122.05 | STO-122.05 states the same scenario. |
| STO-022 | STO-021 | `manifest/names.schema.json` holds the patterns, and STO-021 fails for a file that does not conform. |
| STO-022.01 | STO-021.04 | The scenario moved to STO-021. |
| STO-022.02 | STO-021.05 | The scenario moved to STO-021. |
| STO-030 | STO-029 | STO-029 defines the latest release. |
| STO-030.01 | STO-029.05 | The scenario moved to STO-029. |
| STO-036 | STO-023 | STO-023 lists the canonical names that replace a rule-derived name. |
| STO-036.01 | STO-023.03 | STO-023.03 tests that an override edit gives the new name. |
| STO-040 | STO-039 | STO-039 states which property the naming manifest records for each branch. |
| STO-040.01 | STO-039.04 | The scenario moved to STO-039. |
| STO-050 | STO-049 | STO-049 states that two places that merge are structurally identical. |
| STO-050.01 | STO-049.05 | The scenario moved to STO-049. |
| STO-051 | STO-049 | STO-049 states when two places merge, and STO-038 keeps two definitions with one local name distinct. |
| STO-051.01 | STO-038.01 | STO-038.01 tests the same two definitions. |
| STO-052 | STO-041 | STO-041 holds each derivation guard. |
| STO-052.01 | STO-041.04 | The scenario moved to STO-041. |
| STO-052.02 | STO-041.05 | The scenario moved to STO-041. |
| STO-052.03 | STO-041.06 | The scenario moved to STO-041. |
| STO-052.04 | STO-041.07 | The scenario moved to STO-041. |

The sync commit also changes the `replaced_by` of these existing entries, because
`npm run spec-ids` fails for a `replaced_by` that is not live. Their reasons do not change. Source:
the precedent of the archived change `2026-12-20-tenet-audit-error-model-and-document-parsing`,
D14.

| Identifier | Old `replaced_by` | New `replaced_by` |
|---|---|---|
| MDL-007.04 | STO-052.01 | STO-041.04 |
| MDL-007.05 | STO-052.02 | STO-041.05 |
| MDL-007.06 | STO-052.03 | STO-041.06 |
| NAM-002.01 | STO-017.01 | STO-037.01 |
| NAM-002.02 | STO-017.02 | STO-039.02 |
| NAM-004.02 | STO-022.01 | STO-021.04 |
| NAM-002 | STO-016 | STO-021 |
| NAM-010 | STO-017 | STO-021 |
| NAM-011 | STO-018 | STO-021 |
| NAM-021 | STO-020 | STO-122 |
| NAM-013 | STO-022 | STO-021 |
| NAM-018 | STO-030 | STO-029 |
| MDL-017 | STO-036 | STO-023 |
| NAM-020 | STO-040 | STO-039 |
| MDL-019 | STO-050 | STO-049 |
| MDL-020 | STO-051 | STO-049 |
| MDL-021 | STO-052 | STO-041 |

### D10: Self-test names and comments

Decision: each self-test name that starts with a retired scenario starts with its `replaced_by` of
D9. The text after the identifier does not change. The two self-tests of STO-018 take the prefix
`names.schema:` in place of an identifier, as the self-test `names.schema: a pointer with % fails`
does, because they test the members of a generated entry and STO-021.05 tests a failing check.
Source: Goal 2 and the coverage rule of `AGENTS.md`, note 9, that a self-test name with a scenario
identifier counts as that scenario's check.

1. `scripts/names.ts`: `STO-016.03` becomes `STO-123.03`, `STO-017.01` becomes `STO-037.01`,
   `STO-017.02` becomes `STO-039.02`, `STO-017.03` becomes `STO-044.03`, `STO-017.04` becomes
   `STO-046.01`, `STO-018.01` and `STO-018.02` become `names.schema:`, `STO-020.01` becomes
   `STO-122.05`, `STO-022.01` becomes `STO-021.04`, `STO-022.02` becomes `STO-021.05`,
   `STO-036.01` becomes `STO-023.03`, `STO-040.01` becomes `STO-039.04`, `STO-050.01` becomes
   `STO-049.05`, `STO-051.01` becomes `STO-038.01`, and `STO-052.01` to `STO-052.04` become
   `STO-041.04` to `STO-041.07`.
2. `scripts/check-releases.ts`: `STO-030.01` becomes `STO-029.05`.
3. Comments: in `scripts/names.ts`, line 802, `(STO-016, STO-020)` becomes `(STO-122, STO-123)`. In
   `scripts/names-lib.ts`, line 486, `(STO-122, STO-123, STO-021, STO-022)` becomes
   `(STO-122, STO-123, STO-021)`. The comments that name guards 1, 2 and 3 of STO-041 stay correct,
   because the merged list keeps their numbers.

### D11: Coverage

The change removes 19 scenarios and adds 10. Each added scenario except STO-021.06 gets the
self-test of the scenario that it replaces (D10). STO-021.06 gets a new self-test in
`scripts/check-constraint-exclusions.ts`, named `STO-021.06: a constraint exclusions file without format fails the schema`,
that calls `checkSchema` with a file that has no `format`. Each other renamed self-test whose name starts with a scenario identifier
adds a check to a scenario that is already checked. `npm run coverage:check` then prints
`951 scenarios: 856 checked, 95 by-design, 0 gap`. `openspec/scenario-checks.yaml` does not change,
because it has no entry for a changed scenario. No other file holds a count that this change makes
wrong.

### D12: The sync is by hand, in one commit

Decision: the build copies each block of the delta spec into the main spec by hand. Each MODIFIED
block replaces the block with the same identifier, at the place that D2 and D8 state for STO-021
and STO-041, and in place for each other block. Each REMOVED block leaves with its scenarios. The
ledger, the scripts and the coverage go in the same commit, because each check fails on a state
between them. The archive step of the workflow then finds the specs in sync (Context item 10).
Source: the precedent of the archived change `2026-12-24-tenet-audit-t7`, D19.

### D13: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2, and the
latest release `v0.13.0+oscal.1.2.3`, which `VERSION` already exceeds by one minor increment. No
binding cites a contract-store identifier, so no binding needs a new release.

## Risks / Trade-offs

1. [Risk] A shorter text of STO-029, STO-039, STO-041 or STO-049 changes its rule. → D7 and D8
   name each edit, and the self-tests of these requirements run without a change of their checks.
2. [Trade-off] A reader of contract-store reads `manifest/names.schema.json` for the members of
   `names.json`. → STO-021 names the JSON Schema, and the release archive ships it.

## Migration Plan

No binding needs a change. The requirement index holds no contract-store requirement, so no
binding traceability record cites a retired identifier. A contributor finds the replacement of each
retired identifier in the ledger (D9).

## Error handling and testability

The change edits a spec, the identifier ledger, self-test names, comments and the generated
coverage. No operation of a script gets a new failure condition. The tasks run the existing checks:
`openspec validate`, `npm run validate`, `npm run spec-ids`, `npm run names:self-test`,
`npm run releases:self-test`, `npm run exclusions:self-test`, `npm run coverage:check`, `npm run requirements:check`,
`npm run shipped:check`, `npm run typecheck`, `npm run lint`, `npm run version:check` and
`npm run releases:check`.
