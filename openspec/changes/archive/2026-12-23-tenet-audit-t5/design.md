# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. The serialization, document-facade and yaml-documents capabilities have `implemented-by`
   `binding` in `openspec/spec-ids.yaml`. `next` is 7 for `SER` and 8 for `FAC`.
2. The ledger retires FAC-001.02 already. No scenario of SER-001 is retired.
3. The OSCAL JSON Schema of release 1.2.3 holds no `"null"` type. It holds `additionalProperties`
   on 188 lines of `schemas/1.2.3/oscal_complete_schema.json`. So a null value or an internal field
   name in the output does not conform to the schema.
4. `docs/canonical-json.md` defines equivalence ("Two documents are equivalent when step 4 gives
   the same bytes for both"), says that its rules apply to comparison only, and lists the forms of
   a datetime that are equivalent. SER-004 and SER-005 repeat these statements.
5. FAC-003 says that construction "reuses the parsing capability and its error behavior". PRS-001
   is the parse operation for text and bytes. PRS-002 is the parse-from-file operation with the
   not-found error.
6. YML-008 says "[SER-001], [SER-002], and [SER-005] apply to the output, and [SER-003] does not
   apply."
7. Nine corpus cases in `corpus/1.2.3/cases.json` cite a scenario of SER-002 or FAC-002:
   `round-trip/minimal-catalog` cites SER-002.01, and the eight `facade/` cases with a document
   type cite FAC-002.01 and FAC-002.02. The case `round-trip/component-definition` cites
   SER-001.01, and five `facade/` cases cite FAC-001. These citations stay valid.
8. `openspec/scenario-checks.yaml` gives a `by-design` reason to SER-001.02, SER-002.02, SER-003.01
   and SER-003.02. `openspec/oscal-classification.yaml` gives SER-001, SER-002 and SER-005 the
   value `true` and lists them on `missing-source`. SER-003, FAC-001, FAC-002 and FAC-003 have the
   value `false`.
9. The rules of `openspec/config.yaml` for specs say that a scenario of a kept requirement cannot
   be renamed in place or removed, except in a step after the archive.
10. Today `npm run requirements:check` prints `188 requirements`, and `npm run coverage:check`
    prints `962 scenarios: 866 checked, 96 by-design, 0 gap`. `VERSION` is `0.14.0+oscal.1.2.3`,
    and the latest release tag is `v0.13.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Each rule of serialization and of the facade has one statement in the contract.
2. Each retired identifier has a ledger entry that a binding can follow.
3. No scenario of a kept requirement is renamed or removed, so the change needs no step after the
   archive.

**Non-Goals:**

1. No duty to validate or reject a document on serialization. That is a separate, breaking
   behavior change (#252).
2. FAC-006 is in #247.
3. No check changes what it checks. No expected output, schema, manifest, evaluator file or binding
   template changes.

## Decisions

### D1: The folded requirements keep the first identifier

Decision: SER-001 holds the folded serialization rule, and FAC-001 holds the folded facade rule.
SER-002 and FAC-002 retire with `replaced_by` SER-001 and FAC-001. Source: the decision on #252,
because it breaks fewer binding traces.

### D2: SER-001 states conformance to the schema on each path

Decision: SER-001 says that the output of each serialization path conforms to the OSCAL JSON
Schema in `schemas/<release>/` when the input document conforms to it. It also says that the rule
sets no duty to validate. The title becomes "Serialization output conforms to the schema". Source:
#252, item 1, which states the folded rule and excludes a duty to validate. The analysis on #252
keeps "each serialization path", because SER-001 and SER-002 both state it and a fold removes no
duty.

1. SER-001.01 and SER-001.02 stay without a change. Their keys are a result of conformance
   (Context item 3), and the rule of Context item 9 forbids a rename in place.
2. SER-002.01 moves to SER-001.03 and SER-002.02 moves to SER-001.04, each with its text. The
   numbers follow the rule of `openspec/config.yaml` for a new scenario (Context item 2). A fold
   removes no duty, so each result stays.
3. SER-001 keeps the value `true` and its place on `missing-source`. SER-002 leaves both. The list
   gets shorter, which `openspec/oscal-classification.yaml` allows.

Alternative: one scenario for conformance in place of the four. Rejected, because it renames or
removes scenarios of SER-001 (Context item 9) and breaks the citations of two corpus cases.

### D3: SER-003 retires without a replacement

Decision: SER-003 and its scenarios leave the contract, and the ledger entry has no `replaced_by`.
The `by-design` entries of SER-003.01 and SER-003.02 leave. Source: the decision on #252, because
whitespace does not change a conformance result.

### D4: SER-004 and SER-005 point to the canonical JSON document

Decision: the statements of Context item 4 stay only in `docs/canonical-json.md`. Source: the
analysis on #252, which names that document as the one statement. The document does not change.

1. SER-004 keeps its rule that a parsed and serialized document is equivalent to the input, and
   points to the document for the definition of equivalence. The sentences on the byte comparison,
   on "comparison only" and on the free key order, whitespace and number format leave.
2. SER-005 keeps its own requirement with its duty: it writes the value that PRS-008 keeps, does
   not change the offset and does not remove or round a significant fraction digit. The sentences
   on `Z`, `+00:00` and trailing zeros leave, and one sentence points to the datetime section of
   the document. Source: the decision on #252, because the issue asks only to remove the copy.
3. The scenarios of SER-004 and SER-005 stay without a change.

A binding spec can name a shipped file (`openspec/config.yaml`), and `docs` is in `CONTENTS` of
`scripts/build-archive.ts`.

### D5: FAC-001 holds the facade rule without the structure of the schema

Decision: FAC-001 states the wrapper, the accessors through one shape and the duty that the
accessors do not fail for a validly parsed document. The sentences "Every OSCAL top-level document
carries a metadata block, …" and "The path from the wrapper to the body differs by document type."
leave. FAC-002.01 moves to FAC-001.03 and FAC-002.02 moves to FAC-001.04, each with its text.
FAC-001 keeps its title. Source: #252, item 3, and the analysis on #252, which keeps the duty
that the accessors do not fail because it is behavior.

### D6: FAC-003 points to PRS-001 and PRS-002

Decision: FAC-003 says that construction from text or bytes behaves as the parse operation of
PRS-001. Construction from a file path behaves as the parse-from-file operation of PRS-002. Each
construction reports the errors of its parse operation. Its title and scenarios stay. Source:
#252, item 4, and the analysis on #252, which found that FAC-003 only composes the two (Context
item 5).

### D7: YML-008 cites the folded rule

Decision: YML-008 says "[SER-001] and [SER-005] apply to that JSON value." The sentence on SER-003
leaves, and the list of properties that the binding chooses already holds the indentation. "That
JSON value" replaces "the output", because SER-001 states conformance to a JSON Schema, and the
JSON value that YML-003 reads is the value that conforms. Source: the analysis on #252, which
names this rule and its new citation, and the decision on #252 for SER-003.

### D8: Ledger entries

The sync commit appends these `retired` entries to `openspec/spec-ids.yaml`. The `next` numbers
do not change. The scenarios of SER-003 need no entry, because `scripts/check-spec-ids.ts` treats
a scenario of a retired requirement as retired.

| Identifier | `replaced_by` | Reason |
|---|---|---|
| SER-002 | SER-001 | The OSCAL JSON Schema does not allow a null value, so SER-001 states the rule. |
| SER-002.01 | SER-001.03 | The scenario moved to SER-001. |
| SER-002.02 | SER-001.04 | The scenario moved to SER-001. |
| SER-003 | None | A difference in whitespace does not change a conformance result, so each binding chooses the whitespace of its output. |
| FAC-002 | FAC-001 | The requirement folded into FAC-001. |
| FAC-002.01 | FAC-001.03 | The scenario moved to FAC-001. |
| FAC-002.02 | FAC-001.04 | The scenario moved to FAC-001. |

### D9: Index, classification, scenario checks, corpus and coverage

1. `openspec/oscal-classification.yaml` loses SER-002, SER-003 and FAC-002, and `missing-source`
   loses SER-002. No other value changes, so the departure report does not change.
2. `npm run requirements:write` removes SER-002, SER-003 and FAC-002 and writes the new title of
   SER-001. `npm run requirements:check` then prints `185 requirements`.
3. In `openspec/scenario-checks.yaml`, the entries of SER-003.01 and SER-003.02 leave. The key
   SER-002.02 becomes SER-001.04, and its reason names SER-001.03 in place of SER-002.01.
4. In `corpus/1.2.3/cases.json`, SER-002.01 becomes SER-001.03 in `round-trip/minimal-catalog`.
   FAC-002.01 becomes FAC-001.03 and FAC-002.02 becomes FAC-001.04 in the eight `facade/` cases.
   `npm run corpus:write` regenerates `corpus/1.2.3/documents/valid/README.md`.
5. The change removes 6 scenarios and adds 4. SER-001.03, FAC-001.03 and FAC-001.04 keep the
   corpus checks of the scenarios that they replace. After the sync, `npm run coverage:check`
   prints `960 scenarios: 866 checked, 94 by-design, 0 gap`.
6. The self-test fixture of `recordSchemaSelfTest` in `scripts/requirements.ts` lists FAC-001 to
   FAC-004 for the operation `OscalDoc`. It drops FAC-002, so that no tracked file outside the
   ledger and `openspec/changes/` names a retired identifier of this change. The test checks only
   the shape of a record, so its result does not change.

### D10: The Purpose of serialization

Decision: the build replaces the Purpose of `openspec/specs/serialization/spec.md` with "Defines
how an implementation writes a typed OSCAL document back to OSCAL JSON. Covers conformance of the
output to the schema, the form of a datetime, and the round-trip equivalence contract that
conformance checks against." Source: the OpenSpec instructions, which say that a delta cannot
change a Purpose. The current Purpose names the no-null rule and the pretty and compact forms,
which leave as their own rules. The Purpose of document-facade stays, because it names no removed
rule.

### D11: The sync is by hand

Decision: the build copies each block of the delta specs into the main specs by hand. A dry run of
the archive in a scratch copy then reports that the specs are in sync. Source: the precedent of the
archived changes `2026-12-23-tenet-audit-t3` and `2026-12-23-tenet-audit-t4`. The ledger, index,
classification, scenario checks, corpus and coverage edits go in the same commit, because each
check fails on a state between them.

### D12: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2, and
#252, which puts the change in the same release as the other tenet audit changes. The latest
release is `v0.13.0+oscal.1.2.3`, so `VERSION` already holds the minor increment, a break under
major version zero.

## Risks / Trade-offs

1. [Risk] A binding traceability record cites SER-002, SER-003 or FAC-002. → The ledger gives a
   reason, and a `replaced_by` where a requirement holds the rule (D8). The pin-move issue of the
   next release lists them.
2. [Trade-off] SER-001 changes its meaning, and its old scenarios state only two results of
   conformance. → The new title and text state the full rule, and the scenarios stay valid.
3. [Trade-off] SER-001.02 and SER-001.04 both test each serialization path. → Each keeps one
   result of a former requirement, and both are `by-design`.

## Migration Plan

A binding needs no code change. A binding traceability record that cites SER-002 or FAC-002 cites
SER-001 or FAC-001. A record that cites SER-003 removes the citation. The pin-move issue of the
next release names the retired requirements, the moved scenarios, the new title of SER-001 and
the new text of SER-001, SER-004, SER-005, FAC-001, FAC-003 and YML-008.

## Error handling and testability

The change edits specs, the ledger, generated indexes, corpus citations and one test fixture. No
operation of a script gets a new failure condition. The checks that the tasks run are the existing
checks: `openspec validate`, `npm run validate`, `npm run spec-ids`, `npm run requirements:check`,
`npm run requirements:self-test`, `npm run departures:check`, `npm run corpus:check`,
`npm run coverage:check`, `npm run typecheck`, `npm run version:check` and
`npm run releases:check`.
