# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. The generated-models capability has `implemented-by` `binding`, and contract-store has
   `implemented-by` `contract-store` (`openspec/spec-ids.yaml`). A rule of `openspec/config.yaml`
   says that a spec of a binding capability cites no contract-store requirement and uses no term
   that only such a requirement defines. It states the rule, or it names the shipped file that holds
   the data.
2. `validateManifest` in `scripts/names-lib.ts` applies the rules of GEN-004, GEN-001 and GEN-003.
   It runs for each committed `names.json` (`committedProblems` in `scripts/names.ts`) and for the
   manifest of the previous release (STO-026). It first rejects a value that is not a JSON object
   with a `format` member. Then it rejects a format version other than 1. Then it checks the JSON
   Schema, the release, the schema hash, the uniqueness of names and the type references.
3. `scripts/names.ts` holds a self-test for 9 of the 11 scenarios of GEN-001 to GEN-004, and for
   GEN-005.04. `openspec/scenario-checks.yaml` gives a `by-design` reason to GEN-001.01,
   GEN-002.01, GEN-005.01, GEN-005.02 and GEN-005.03.
4. OpenSpec 2.4.1 rejects a MODIFIED block that omits a scenario of the main spec. A rule of
   `openspec/config.yaml` says that a scenario of a requirement is removed by hand in a step after
   the archive.
5. `scripts/check-spec-ids.ts` fails with `[replaced-by]` when a `replaced_by` target is not live.
   Six ledger entries point to GEN-001.01, GEN-001, GEN-002, GEN-003 or GEN-004.
6. Contract-store requirements cite GEN-004 (STO-022, STO-026), GEN-001 (STO-026), GEN-005
   (STO-015, STO-018) and GEN-006 (STO-017, STO-048).
7. Today `npm run requirements:check` prints `192 requirements`, and `npm run coverage:check`
   prints `965 scenarios: 865 checked, 100 by-design, 0 gap`. `VERSION` is `0.14.0+oscal.1.2.3`, and
   the latest release tag is `v0.13.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Generated-models states only results that a consumer of a binding can observe: the name of a
   type and the form of a scalar type.
2. Each check that the contract store applies to a naming manifest today keeps a requirement, a
   scenario and a self-test.
3. Each retired identifier has a ledger entry that a binding can follow.

**Non-Goals:**

1. The consolidation of the naming requirements of contract-store is in #255. This change edits
   only the citations and the site format that #251 needs.
2. No check changes what it checks. No manifest, schema, corpus file, evaluator file or binding
   template changes.

## Decisions

### D1: STO-122 holds the three validity rules of GEN-004

Decision: the new requirement STO-122 states the three rules of GEN-004 as contract store checks,
with the five scenarios STO-122.01 to STO-122.05 and their self-tests. The rule that a consumer
rejects an invalid manifest and generates no code from it leaves the contract. Source: the decision
on #251, which also says that a JSON Schema cannot state the rule that each type reference names an
entry.

Alternative: add the rules to STO-021, which #255 consolidates. Rejected, because a requirement of
its own gives GEN-004 one `replaced_by` target and keeps its five scenarios together. #255 can fold
STO-122 into STO-021.

### D2: STO-123 and STO-124 hold GEN-001 and GEN-003

Decision: GEN-001 becomes STO-123 and GEN-003 becomes STO-124. Each scenario keeps its trigger and
result, with the contract store checks in place of "a consumer". Source: the decision on #251,
which says that the contract store checks apply both rules today (Context item 2).

Alternative: one requirement for both. Rejected, because two requirements keep one `replaced_by`
target for each retired requirement and need no new text.

### D3: The moved scenarios keep their overlap with other STO scenarios

STO-122.05 states the result of STO-020.01, STO-123.03 the result of STO-016.03, and STO-123.01 the
result of STO-124.01. Decision: the change keeps each of them. Source: the decision on #251 moves
the scenarios with their self-tests. #255 consolidates STO-016, STO-020, STO-021 and STO-022.

### D4: GEN-002 is retired without a replacement

Decision: GEN-002 and GEN-002.01 leave the contract, and the ledger entry has no `replaced_by`.
Source: #251, item 1. No contract store check applies the rule, so no requirement holds it.

### D5: GEN-005 keeps its identifier and states only the type name

Decision: GEN-005 keeps its identifier. Its new title and text state that a binding gives each type
the canonical name that `names.json` in `manifest/<release>/` records. Source: #251, item 3, which
keeps GEN-005 with only the observable result.

1. The text names the shipped file and does not use the term "site", which only STO-015 defines
   (Context item 1).
2. The site format moves to STO-015 with the scenario STO-015.02, because STO-015 defines a site
   and cited GEN-005 for its form (#251).
3. The rule on field names, enum values and enum member names leaves GEN-005, because #251 keeps
   only the type name.
4. GEN-005.01 stays without a change. It states the names that two bindings give two types.
5. GEN-005.02 tests the internal rule "does not apply the naming rules itself". GEN-005.03 tests
   the rule of item 3, and GEN-005.04 tests the rule of item 2. The delta keeps the three without a
   change, and they leave the main spec after the archive, in the same pull request (Context
   item 4). Source: the rule of `openspec/config.yaml` on the removal of scenarios.

Alternative: retire GEN-005 and add a new requirement with only GEN-005.01. Rejected, because #251
keeps GEN-005, and a new identifier makes each binding remap one more citation.

### D6: GEN-006 states the idiom of the language

Decision: GEN-006 keeps its rule, its title and its two scenarios. Its text says that a binding
exposes the scalar value in the idiom of its language. "A type with the name that `names.json`
records" replaces "root-model wrapper" in the text and in GEN-006.02, and `names.json` replaces
"the naming manifest". Source: #251, item 4, and tenet 2.

### D7: The contract-store citations and the position of the new requirements

1. STO-015 states the site format and gets STO-015.02 (D5).
2. STO-018 loses the sentence "[GEN-005] states that a binding takes them from the schema.",
   because GEN-005 no longer states it. The rule of STO-018 stays.
3. Item 1 of STO-022 cites [STO-122] in place of [GEN-004].
4. STO-026 cites [STO-122] and [STO-123] in place of [GEN-004] and [GEN-001].
5. The citations of [GEN-006] stay, because GEN-006 keeps its rule.

A requirement cites only requirements above it in its spec file (`openspec/config.yaml`). So the
sync puts STO-122, STO-123 and STO-124, in this order, between STO-021 and STO-022 in
`openspec/specs/contract-store/spec.md`. STO-022 cites STO-122, STO-124 cites STO-122 and STO-123,
and STO-026 cites both.

### D8: The self-tests

The build changes only the identifier at the start of each name in `scripts/names.ts`:

| Old name starts with | New name starts with |
|---|---|
| `GEN-004.01` (three tests) | `STO-122.01` |
| `GEN-004.02` | `STO-122.02` |
| `GEN-004.03` | `STO-122.03` |
| `GEN-004.04` | `STO-122.04` |
| `GEN-004.05` | `STO-122.05` |
| `GEN-001.02` | `STO-123.02` |
| `GEN-001.03` | `STO-123.03` |
| `GEN-003.01` | `STO-124.01` |
| `GEN-003.02` | `STO-124.02` |

The build adds two self-tests:

1. `STO-123.01 a manifest with format 2 is rejected`. It uses the helper `cross` with the generated
   manifest, sets `format` to 2, and expects a failure that holds `is not supported`. GEN-001.01 had
   a `by-design` reason because it named a consumer. The contract store checks apply the rule, so
   a self-test checks it.
2. `STO-015.02 a site with the escape ~1 resolves to the key with /, and ~0 to the key with ~`,
   with the body of the GEN-005.04 test. The GEN-005.04 test stays until GEN-005.04 leaves after
   the archive, so each scenario has a check in each state.

The comments of `scripts/names-lib.ts` that name GEN-004, GEN-001 and GEN-003 name STO-122,
STO-123 and STO-124. The comment of `validateManifest` says "the complete schema of the release"
in place of "the complete schema that the consumer uses".

### D9: Ledger entries

The sync commit adds these `retired` entries to `openspec/spec-ids.yaml` and sets `next` of `STO`
to 125. The other scenarios of a retired requirement need no entry, because
`scripts/check-spec-ids.ts` treats a scenario of a retired requirement as retired.

| Identifier | `replaced_by` | Reason |
|---|---|---|
| GEN-001 | STO-123 | The contract store checks apply the rule to each naming manifest. |
| GEN-002 | None | No consumer of a binding can observe how a code generator writes a manifest string. |
| GEN-003 | STO-124 | The contract store checks apply the rule to each naming manifest. |
| GEN-004 | STO-122 | The contract store checks apply the rules to each naming manifest. |

The sync commit also changes these existing entries:

| Identifier | Old `replaced_by` | New `replaced_by` | New reason |
|---|---|---|---|
| NAM-003.05 | GEN-001.01 | STO-123.01 | Stays |
| NAM-003 | GEN-004 | STO-122 | The requirement moved to the contract-store capability. |
| NAM-012 | GEN-001 | STO-123 | The requirement moved to the contract-store capability. |
| NAM-014 | GEN-002 | None | The requirement moved to the generated-models capability as GEN-002, and GEN-002 is retired. |
| NAM-022 | GEN-003 | STO-124 | The requirement moved to the contract-store capability. |
| STO-019 | GEN-004 | STO-122 | STO-122 holds these rules as contract store checks. |

The step after the archive adds GEN-005.02 and GEN-005.03 without `replaced_by`, and GEN-005.04
with `replaced_by` STO-015.02.

### D10: Index, classification, scenario checks and coverage

1. `openspec/oscal-classification.yaml` loses GEN-001 to GEN-004. Each has the value `false`, so
   `missing-source` and the departure report do not change.
2. `npm run requirements:write` removes GEN-001 to GEN-004 and writes the new title of GEN-005.
   `npm run requirements:check` then prints `188 requirements`.
3. `openspec/scenario-checks.yaml` loses the `by-design` entries of GEN-001.01 and GEN-002.01.
4. The change removes 11 scenarios and adds 11. After the sync,
   `npm run coverage:check` prints `965 scenarios: 867 checked, 98 by-design, 0 gap`. After the
   step after the archive it prints `962 scenarios: 866 checked, 96 by-design, 0 gap`.

### D11: The Purpose of generated-models

Decision: the build replaces the Purpose of `openspec/specs/generated-models/spec.md` with "Defines
the name and the form of each type that a binding generates from the naming manifest,
`names.json`." Source: the OpenSpec instructions, which say that a delta cannot change a Purpose.
After the change, no requirement of the capability names a consumer of the manifest, so the
definition of a consumer leaves. GEN-005.04 uses the word until it leaves in the same pull request.

### D12: The sync is by hand

Decision: the build copies each block of the delta specs into the main specs by hand. A dry run of
the archive in a scratch copy then reports that the specs are in sync. Source: the precedent of
the archived changes `2026-12-20-tenet-audit-error-model-and-document-parsing` and
`2026-12-23-tenet-audit-t3`. The ledger edits of D9 go in the same commit, because the sync removes
GEN-001 to GEN-004 from the main specs.

### D13: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2. The
latest release is `v0.13.0+oscal.1.2.3`, so `VERSION` already holds the minor increment, a break
under major version zero, that the changes since that release share.

## Risks / Trade-offs

1. [Risk] A binding traceability record cites GEN-001 to GEN-004. → The ledger gives each a
   reason, and a `replaced_by` where a requirement holds the rule (D9). The pin-move issue of the
   next release lists them.
2. [Trade-off] GEN-005.02 to GEN-005.04 stay in the main spec between the archive and the step after
   it. → The step is in the same pull request, so no release holds them.
3. [Trade-off] STO-122.05, STO-123.01 and STO-123.03 repeat the results of other STO scenarios
   (D3). → #255 consolidates these requirements.
4. [Risk] #255 edits STO-022 and STO-026. → This change edits only one citation in each, so the
   two changes conflict at most in those lines.

## Migration Plan

A binding needs no code change. A binding traceability record that cites GEN-001 to GEN-004
removes the citation, because a binding record cannot cite a contract-store requirement. The
pin-move issue of the next release names the retired requirements and their owners. It also names
the new title and text of GEN-005, the new text of GEN-006 and the retired scenarios GEN-005.02 to
GEN-005.04.

## Error handling and testability

The change edits specs, test names, comments and the ledger, and adds two self-tests. No operation
of a script gets a new failure condition. The two new self-tests are unit tests of
`validateManifest` and `resolvePointer`. The checks that the tasks run are the existing checks:
`npm run validate`, `npm run spec-ids`, `npm run requirements:check`, `npm run coverage:check`,
`npm run departures:check`, `npm run names:self-test`, `npm run names:check` and
`npm run typecheck`.
