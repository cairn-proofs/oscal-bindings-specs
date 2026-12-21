# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. The change edits eight specs. It retires 12 requirements and adds none, so `next` of `ERR` (18)
   and of `PRS` (31) in `openspec/spec-ids.yaml` stay.
2. `openspec/spec-ids.yaml` already retires ERR-001.01 to ERR-001.07 with `replaced_by` ERR-004.01
   to ERR-008.01. `scripts/check-spec-ids.ts` fails with `[replaced-by]` when a `replaced_by`
   target is not live. This change retires ERR-004 to ERR-008, so these seven entries need new
   targets.
3. `scripts/check-corpus.ts` fails when a case cites an identifier that names no heading in the
   main specs. 25 cases of `corpus/1.2.3/cases.json` cite a scenario that this change retires or
   moves, and the `notes` of two cases name ERR-014 and ERR-015.
4. `scripts/coverage.ts` fails when an entry of `openspec/scenario-checks.yaml` names no scenario
   heading, and when a scenario has no corpus case, no self-test and no `by-design` reason.
5. OpenSpec 2.4.1 rejects a MODIFIED block that omits a scenario of the main spec
   (`openspec validate` reports "omits scenario(s) the current spec still has"). The rules of
   `openspec/config.yaml` say that a scenario of a requirement is removed by hand after the archive.
6. A MODIFIED description longer than 500 characters fails `openspec validate --strict` when it is
   longer than the current one. The description of [PRS-001] has 465 characters.
7. `corpus/1.2.3/cases.json` expects the departure D-014 at
   `$['catalog']['metadata']['oscal-version']` for `parse/oscal-version-major-2`. [PRS-030] gives
   that departure only to a structured entry of [PRS-022].

## Goals / Non-Goals

**Goals:**

1. Each rule of the two issues has one statement. The requirement that owns a rule names its
   category of [ERR-001].
2. No corpus result changes: no `expected-category`, location, departure or version property.
3. Each retired identifier has a ledger entry that a binding can follow to the new owner.

**Non-Goals:**

1. The sentences "It is not a parse error" of ERR-011, ERR-012 and ERR-013, and their scenarios
   ERR-011.02, ERR-012.03 and ERR-013.02, stay. They repeat a rule inside error-model, so they are
   outside theme T1 (decision on #248: "leave").
2. ERR-017 stays in error-model and cites [PRS-006] (decision on #248: "keep").
3. PRS-017, PRS-018 and PRS-019 are in #243, not in this change (#249).
4. The regex dialect of the patterns and the `Source:` line of [PRS-007] are in #290 (comment on
   #249). [PRS-007] stays on `missing-source`.
5. No script, schema, manifest, corpus input, expected output or evaluator file changes.

## Decisions

### D1: Each retired error-model rule goes to the requirement of its operation

| Retired | Owner | What the owner gets |
|---|---|---|
| ERR-003 | [PRS-006], [PRS-022] | Nothing. [ERR-017] cites [PRS-006] in place of ERR-003. |
| ERR-004 | Several, see [D2](#d2-err-004-is-retired-and-each-item-has-an-owner) | [PRS-001.04], and the general rule in [PRS-004] |
| ERR-005 | [PRS-003] | The document-type mismatch category of [ERR-001], also in [PRS-003.02] |
| ERR-006 | [PRS-002] | The not-found category of [ERR-001], and [PRS-002.03] from ERR-006.02 |
| ERR-007 | [FAC-004] | The access-error category "of [ERR-001]" |
| ERR-008 | [ELV-003] | Nothing. It already names the unknown-element-type category. |

[PRS-006] does not change, because ERR-003 maps no situation to a category: its text says "the
parse error", as [PRS-006] does. [ELV-003] does not change, because the findings on #248 state that
it lacks nothing. [FAC-004] is the only type-restricted accessor, so ERR-007 loses no rule (findings
on #248).

[CLI-003] and [ERR-012] cite ERR-006 today. They cite [PRS-002] after the change.

The archived change `2026-11-05-split-long-requirements`, design D5, gave each category its own
requirement in error-model. This change reverses that for the categories whose situation one
operation owns, as [proposal.md, Why](proposal.md#why) states.

Alternative: keep the error-model requirements and remove the text from the operation
requirements. Rejected, because a binding traces an operation to the requirement of the operation
([SRF-003]), and that requirement states the situation.

### D2: ERR-004 is retired, and each item has an owner

The decision on #248 is "retire". This table holds each item of ERR-004 and its owner after the
change:

| ERR-004 item | Owner |
|---|---|
| 1, not valid UTF-8 | [PRS-001.03] |
| 1, not valid JSON | [PRS-001.04], a new scenario |
| 1, not conformant to the schema | [PRS-004], which becomes the general rule |
| 1, not conformant to the manifest | [PRS-015] |
| 2, YAML input that a YML rule rejects | [YML-002], [YML-003], [YML-004], [YML-009] |
| 3, over a documented limit | [PRS-010] |
| 4, [PRS-020] or [PRS-023] | [PRS-020], [PRS-023] |

The owners of items 2, 3 and 4 already say "parse error", which is the parse-error category of
[ERR-001]. They do not change.

[PRS-001] gets the rule for input that is not valid JSON as the scenario [PRS-001.04], and its
description does not change. Reason: the description has 465 of 500 characters, and the OpenSpec
rules forbid a trim of existing text to fit the limit. [PRS-001.03] already states the UTF-8 rule
as a scenario in the same way.

Item 1 of #249 says that [PRS-004] points to ERR-004 item 1. That item does not apply, because
ERR-004 is retired. [PRS-004] becomes the general rule "input that does not conform to the schema
is a parse error", as the decision on #248 states for the retire option. Its `Source:` line names
`oscal_complete_schema.json`, because the rule now covers the whole schema and not only
`additionalProperties`. Its classification stays `true`.

### D3: ERR-009 states the tree, and ERR-014 to ERR-016 fold into it

[ERR-009] states: "The parent of the document-type mismatch category is the parse-error category.
No other category has a parent." This is the form that the decision on #248 for ERR-011 to ERR-013
assumes. ERR-014.01, ERR-015.01 and ERR-016.01 move without a change of text to [ERR-009.03],
[ERR-009.04] and [ERR-009.05].

ERR-015 holds the text "It applies to a `hash` of an `rlink` whose digest differs, or that the
binding cannot check." #287 added the second part. [REF-008] holds the same rule, so the fold
removes this text and loses no rule.

The profile-resolution spec cites ERR-016 five times, in [PRR-002], [PRR-004], [PRR-040],
[PRR-041] and [PRR-042], and has a link definition for it. Each citation becomes [ERR-001], in the
form "the resolution-error category of [ERR-001]" that [REF-008] uses for the integrity-error
category. The sync removes the link definition `[ERR-016]:` at the end of the spec, because a link
definition is not part of a requirement block.

### D4: ERR-001 maps a situation to the one most specific category

"Exactly one category" is false for a document-type mismatch, which [ERR-009] puts in two
categories. "The one most specific category" removes the contradiction. The corpus already gives
each case one `expected-category`, so no result changes.

### D5: PRS-005 is retired

A key that is not an OSCAL property key is a field that the schema does not define, so [PRS-004]
states the rule of PRS-005 (#249). The scenarios PRS-005.01 and PRS-005.02 are retired with it.
The `Source:` line of PRS-005 goes with it (comment on #249). The cases
`round-trip/component-definition` and `parse/name-keyed-field` keep their other citations.

### D6: PRS-007 keeps only the observable rule

[PRS-007] keeps the rule that a mapped pattern gives the same match result as the OSCAL pattern
for each string, with the correction of [PRS-028]. The rule is about the match result of the
mapping, not the acceptance of a value, because PRS-017, PRS-018 and PRS-019 reject some
values that the pattern accepts. The duty to define and document a mapping, and the
option to document a deviation, go. A consumer cannot observe either of them (tenets 1 and 2). The
title changes to "A pattern gives the same result in each regex engine".

The facts for the later `Source:` line of #290 are recorded here, as the comment on #249 states:

1. NIST names no regex dialect for the patterns (usnistgov/metaschema#325, as #249 cites it).
2. In ECMAScript, `\p{L}` needs the `u` flag.

### D7: PRS-008 keeps the retention rule, and SER-005 cites it

The reject sentence of [PRS-008] goes, because the pattern of `DateTimeWithTimezoneDatatype`
already rejects a datetime with no timezone. [PRS-008] keeps the rule that parsing keeps the
instant, the offset and each fraction digit. Reason: [FAC-007] returns a datetime value "as
[PRS-008] keeps it", so [PRS-008] must state what parsing keeps (#249). [SER-005] then states that
serialization writes the value that [PRS-008] keeps, and keeps its permission for `Z`, `+00:00` and
trailing zeros. The title of [PRS-008] changes to "Parsing keeps the instant, the offset and the
fraction digits of a datetime". The title of [SER-005] does not change.

[PRS-008] gets the scenario [PRS-008.02], because its only scenario PRS-008.01 leaves after the
archive ([D13](#d13-four-scenarios-leave-after-the-archive)), and each requirement needs a
scenario. The case `round-trip/seven-fraction-digits` cites [PRS-008.02] in place of `PRS-008`.

### D8: PRS-009 keeps only the retention of an open-enum value

[PRS-009] states that parsing keeps a value of an open enum that is not in the enum, unchanged for
serialization. The reject rule of a closed enum and the accept rule of an open enum go, because the
schema states both. "In element validation" goes, because element validation does not serialize.
The `Source:` line stays. The title changes to "Parsing keeps a value of an open enum that is not
in the enum".

[STO-044] item 2 says "closed, as [PRS-009] states". After the change, [PRS-009] states nothing
about a closed enum, so item 2 loses the citation. Item 1 keeps it, because [PRS-009] still states
a rule for an open enum.

### D9: PRS-011 folds into PRS-012

[PRS-012] stays, and PRS-011 is retired. Reason: [CLI-007] and the case `parse/many-failures` cite
[PRS-012], and only [ELV-004] cites PRS-011. All three scenarios of PRS-011 are `by-design`. This
is the smaller change (tenet 3).

[PRS-012] gets the sentence "Over a limit that counts the entries, a parse error SHALL carry as
many entries as the limit." The rule of PRS-011 that such a limit is 100 or more follows from item
1 of [PRS-012], so the text does not state it again. The folded description has 477 characters.
PRS-011.01 to PRS-011.03 move without a change of text to [PRS-012.04] to [PRS-012.06], and their
`by-design` reasons move with them. [ELV-004] cites only [PRS-012].

### D10: PRS-024 folds into PRS-014

[PRS-014] gets item 2: "An object with no distinguishing property selects no branch." This is the
rule of PRS-024 that the schema does not give. The sentence "Parsing SHALL accept such an object
when it meets the other rules of the schema" goes, because [PRS-004] makes the schema decide. The
`Source:` line of PRS-024 goes with it (comment on #249), and [PRS-014] stays `false`. PRS-024.01
moves without a change of text to [PRS-014.02].

Item 2 names only an object with no distinguishing property. An object with the properties of two
branches stays as the main spec has it today.

### D11: PRS-015 does not copy CNS-017

[PRS-015] said "Each of these entries SHALL also carry the `id` of its manifest entry and its
location as the Normalized Path of [CNS-024]". [CNS-017] states that each failure has the `id` of
its entry and its [CNS-024] location. [PRS-015] now says that the parse error carries one entry for
each failure of [CNS-017], with the `id` and the location of that failure. The clause "so several
entries can identify the same location" also goes, because it follows from [CNS-017]. The rule
that a document that fails the schema gives no constraint failure entry stays, because
[PRS-015.02] tests it as a parse rule.

### D12: PRS-026 keeps its structured entry and its departure

Item 9 of #249 removes the sentence "Such a document does not conform to the schema", because the
schema gives `oscal-version` the type `StringDatatype`. The same sentence also says that the
declared version "is a fault of [PRS-021] item 1". That clause gives [PRS-026.01] its one entry at
`$['catalog']['metadata']['oscal-version']`, and it makes the entry a [PRS-022] entry, so that
[PRS-030] gives it D-014. [PRS-026] now says: "The parse error SHALL carry a structured entry of
[PRS-022] for the declared version. Its location is the Normalized Path of [CNS-024] of the
declared version." This removes the false claim and keeps the result of
`parse/oscal-version-major-2`. Reason: the goal of item 9 is a true text, and Goal 2 keeps each
corpus result.

### D13: Four scenarios leave after the archive

A MODIFIED block cannot omit a scenario (Context item 5). These scenarios test a rule that this
change removes. They stay in the delta without a change, and they leave the main specs after the
archive, in the same pull request:

| Scenario | Removed rule | Corpus or check |
|---|---|---|
| PRS-007.02 | Document the deviation | `by-design` entry |
| PRS-008.01 | Reject a datetime with no timezone | `parse/datetime-without-timezone` |
| PRS-009.01 | Reject a value that is not in a closed enum | `parse/closed-enum-out-of-set` |
| PRS-009.03 | The same rule in element validation | `element/parameter-selection-out-of-set` |

Each of the three cases keeps at least one other citation: `PRS-013` and [PRS-021.04],
[PRS-014.01], and [ELV-001.02] and [ELV-006.01].

### D14: Ledger entries

The sync commit adds these `retired` entries to `openspec/spec-ids.yaml`. Each `reason` names the
requirement that holds the rule.

| Identifier | `replaced_by` |
|---|---|
| ERR-003 | PRS-006 |
| ERR-004 | None. Several requirements own its items (D2). |
| ERR-005 | PRS-003 |
| ERR-006 | PRS-002 |
| ERR-007 | FAC-004 |
| ERR-008 | ELV-003 |
| ERR-014 | ERR-009 |
| ERR-015 | ERR-009 |
| ERR-016 | ERR-009 |
| PRS-005 | PRS-004 |
| PRS-011 | PRS-012 |
| PRS-024 | PRS-014 |
| ERR-006.02 | PRS-002.03 |
| ERR-014.01 | ERR-009.03 |
| ERR-015.01 | ERR-009.04 |
| ERR-016.01 | ERR-009.05 |
| PRS-011.01 | PRS-012.04 |
| PRS-011.02 | PRS-012.05 |
| PRS-011.03 | PRS-012.06 |
| PRS-024.01 | PRS-014.02 |

The other scenarios of a retired requirement need no entry, because `scripts/check-spec-ids.ts`
treats a scenario of a retired requirement as retired. This follows the entry of YML-011. A scenario
that moves without a change of text gets an entry with `replaced_by`, as the entries FAC-004.01 to
FAC-004.03 do.

The sync commit also changes the seven existing entries:

| Identifier | Old `replaced_by` | New `replaced_by` |
|---|---|---|
| ERR-001.01 | ERR-004.01 | PRS-001.04 |
| ERR-001.02 | ERR-005.01 | PRS-003.02 |
| ERR-001.03 | ERR-006.01 | PRS-002.02 |
| ERR-001.04 | ERR-007.01 | FAC-004.04 |
| ERR-001.05 | ERR-008.01 | ELV-003.01 |
| ERR-001.06 | ERR-004.02 | YML-002.02 |
| ERR-001.07 | ERR-004.03 | PRS-010.01 |

The step after the archive adds entries for PRS-007.02, PRS-008.01, PRS-009.01 and PRS-009.03,
without `replaced_by`. Their rules leave the contract, so no requirement holds them.

### D15: Corpus citations

The sync commit changes the `requirements` field of these cases. It also changes the citation
`ERR-014` to `ERR-009` in the `notes` of `resolve-import/relative-href-no-base-uri`, and
`ERR-015` to `ERR-009` in the `notes` of `resolve-import/hash-algorithm-unsupported`. No other
field changes.

| Case | Remove | Add |
|---|---|---|
| `parse/not-json` | ERR-004.01 | PRS-001.04 |
| `parse/unknown-root` | ERR-004.01 | |
| `parse/invalid-utf8` | ERR-004.04 | |
| `parse/duplicate-key`, `parse/duplicate-key-escaped` | ERR-004.06 | |
| `parse/lone-high-surrogate`, `parse/lone-low-surrogate` | ERR-004.07 | |
| `parse/allowed-value-case` | ERR-004.05 | |
| `yaml-parse/syntax-error`, `yaml-parse/two-documents`, `yaml-parse/number-form` | ERR-004.02 | |
| `parse/missing-required-field`, `parse/two-failures` | ERR-003.01 | |
| `parse-typed/wrong-document-type`, `yaml-parse-typed/wrong-document-type` | ERR-005.01 | |
| `parse-file/missing-file` | ERR-006.01, ERR-006.02 | PRS-002.03 |
| `yaml-parse-file/missing-file` | ERR-006.01 | |
| `assessment-period/catalog` | ERR-007.01 | |
| `element/unknown-element-type` | ERR-008.01 | |
| `resolve-import/relative-href-no-base-uri` | ERR-014.01 | ERR-009.03 |
| `resolve-import/hash-algorithm-unsupported` | ERR-015.01 | ERR-009.04 |
| `resolve-profile/self-cycle` | ERR-016.01 | ERR-009.05 |
| `round-trip/component-definition` | PRS-005.01 | |
| `parse/name-keyed-field` | PRS-005.02 | |
| `round-trip/group-without-distinguishing-property` | PRS-024.01 | PRS-014.02 |
| `round-trip/seven-fraction-digits` | PRS-008 | PRS-008.02 |

Each case keeps at least one citation. The step after the archive removes PRS-008.01, PRS-009.01
and PRS-009.03 from the three cases of [D13](#d13-four-scenarios-leave-after-the-archive).

### D16: Classification and scenario checks

1. `openspec/oscal-classification.yaml` loses the 12 retired identifiers. No other value changes,
   and `missing-source` does not change. PRS-005 and PRS-024 are `true` and have a `Source:` line,
   so neither is on `missing-source`.
2. `openspec/scenario-checks.yaml` loses the `by-design` entries of ERR-004.03 and PRS-011.01 to
   PRS-011.03, and gets the same three reasons for PRS-012.04 to PRS-012.06. The step after the
   archive removes the entry of PRS-007.02.
3. The new scenarios [PRS-001.04], [PRS-002.03], [PRS-008.02], [ERR-009.03] to [ERR-009.05] and
   [PRS-014.02] each get a corpus case through [D15](#d15-corpus-citations).

### D17: VERSION stays

`VERSION` stays `0.14.0+oscal.1.2.3`. Reason: the latest release is `v0.13.0+oscal.1.2.3`, and
`scripts/check-releases.ts` treats a minor increment under major version zero as a breaking
increment. Changes between two releases share one increment (CONTRIBUTING.md, Version, item 2).

## Risks / Trade-offs

1. [Risk] A binding test or record names a retired identifier. → The ledger gives each one a
   `reason`, and a `replaced_by` where one requirement holds the rule (D14). The release notes
   list them.
2. [Trade-off] Four scenarios stay in the main specs between the archive and the step after it. →
   Both steps are in one pull request, so no release holds them.
3. [Trade-off] [PRS-012] does not state "100 or more" for a limit that counts entries. → Item 1 of
   [PRS-012] gives the same result, and the description stays at 477 characters.
4. [Trade-off] [PRS-001] states the JSON rule only in a scenario. → [PRS-001.03] states the UTF-8
   rule in the same way, and [PRS-001.04] has a corpus case.

## Migration Plan

1. One pull request carries the change from proposal to archive, and the step after the archive.
2. After the release, each binding gets a pin-move issue. The issue lists the retired identifiers
   and their owners from D14, so that the binding remaps its traceability record one time.
3. Rollback: revert the pull request. No generated file outside the repository changes.

[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[ERR-009]: ../../specs/error-model/spec.md#requirement-err-009-error-categories-form-a-tree
[ERR-009.03]: ../../specs/error-model/spec.md#scenario-err-00903-a-reference-error-is-not-a-parse-error
[ERR-009.04]: ../../specs/error-model/spec.md#scenario-err-00904-an-integrity-error-is-not-a-parse-error
[ERR-009.05]: ../../specs/error-model/spec.md#scenario-err-00905-a-resolution-error-is-not-a-parse-error-or-a-reference-error
[ERR-012]: ../../specs/error-model/spec.md#requirement-err-012-a-path-that-cannot-be-read-is-a-read-error
[ERR-017]: ../../specs/error-model/spec.md#requirement-err-017-a-structured-entry-of-a-parse-error-can-carry-a-departure
[PRS-001]: ../../specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes
[PRS-001.03]: ../../specs/document-parsing/spec.md#scenario-prs-00103-invalid-encoding-is-a-parse-error
[PRS-001.04]: ../../specs/document-parsing/spec.md#scenario-prs-00104-input-that-is-not-valid-json-is-a-parse-error
[PRS-002]: ../../specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path
[PRS-002.03]: ../../specs/document-parsing/spec.md#scenario-prs-00203-not-found-is-not-a-parse-error
[PRS-003]: ../../specs/document-parsing/spec.md#requirement-prs-003-typed-parsers-return-the-matching-document-type-or-report-a-type-mismatch
[PRS-003.02]: ../../specs/document-parsing/spec.md#scenario-prs-00302-typed-parser-rejects-the-wrong-type
[PRS-004]: ../../specs/document-parsing/spec.md#requirement-prs-004-input-that-does-not-conform-to-the-schema-is-a-parse-error
[PRS-006]: ../../specs/document-parsing/spec.md#requirement-prs-006-schema-validation-failures-carry-structured-error-detail
[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-a-pattern-gives-the-same-result-in-each-regex-engine
[PRS-008]: ../../specs/document-parsing/spec.md#requirement-prs-008-parsing-keeps-the-instant-the-offset-and-the-fraction-digits-of-a-datetime
[PRS-008.02]: ../../specs/document-parsing/spec.md#scenario-prs-00802-a-datetime-keeps-seven-fraction-digits
[PRS-009]: ../../specs/document-parsing/spec.md#requirement-prs-009-parsing-keeps-a-value-of-an-open-enum-that-is-not-in-the-enum
[PRS-010]: ../../specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses
[PRS-012]: ../../specs/document-parsing/spec.md#requirement-prs-012-a-parse-error-carries-each-entry-or-100-entries-or-more
[PRS-012.04]: ../../specs/document-parsing/spec.md#scenario-prs-01204-failures-over-a-documented-entry-limit
[PRS-012.06]: ../../specs/document-parsing/spec.md#scenario-prs-01206-failures-at-the-entry-limit
[PRS-014]: ../../specs/document-parsing/spec.md#requirement-prs-014-a-distinguishing-property-selects-the-nested-union-branch-of-parse-failures
[PRS-014.01]: ../../specs/document-parsing/spec.md#scenario-prs-01401-invalid-closed-enum-in-a-selected-parameter-branch
[PRS-014.02]: ../../specs/document-parsing/spec.md#scenario-prs-01402-group-without-a-distinguishing-property
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-015.02]: ../../specs/document-parsing/spec.md#scenario-prs-01502-a-document-that-fails-the-schema
[PRS-020]: ../../specs/document-parsing/spec.md#requirement-prs-020-a-json-object-has-no-two-members-with-the-same-key
[PRS-021]: ../../specs/document-parsing/spec.md#requirement-prs-021-a-fault-of-the-schema-has-the-location-of-its-failing-node
[PRS-021.04]: ../../specs/document-parsing/spec.md#scenario-prs-02104-a-value-that-fails-two-keywords
[PRS-022]: ../../specs/document-parsing/spec.md#requirement-prs-022-each-fault-of-the-selected-failures-gives-one-structured-entry
[PRS-023]: ../../specs/document-parsing/spec.md#requirement-prs-023-a-json-string-has-no-lone-surrogate-escape
[PRS-026]: ../../specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-026.01]: ../../specs/document-parsing/spec.md#scenario-prs-02601-another-major-version
[PRS-028]: ../../specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
[PRS-030]: ../../specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure
[FAC-004]: ../../specs/document-facade/spec.md#requirement-fac-004-the-assessment-period-accessor-is-restricted-to-assessment-plan-and-assessment-results
[FAC-007]: ../../specs/document-facade/spec.md#requirement-fac-007-the-bounds-of-the-assessment-period-are-datetime-values-ordered-by-instant
[ELV-001.02]: ../../specs/element-validation/spec.md#scenario-elv-00102-invalid-element-returns-failures
[ELV-003]: ../../specs/element-validation/spec.md#requirement-elv-003-an-unknown-element-type-is-reported-not-silently-accepted
[ELV-004]: ../../specs/element-validation/spec.md#requirement-elv-004-a-binding-can-limit-the-resources-that-element-validation-uses
[ELV-006.01]: ../../specs/element-validation/spec.md#scenario-elv-00601-a-value-that-the-schema-rejects
[SER-005]: ../../specs/serialization/spec.md#requirement-ser-005-a-datetime-keeps-its-instant-and-offset
[CLI-003]: ../../specs/command-line-validator/spec.md#requirement-cli-003-the-exit-status-of-the-command-line-validator
[CLI-007]: ../../specs/command-line-validator/spec.md#requirement-cli-007-each-file-object-of-the-report-states-a-limit-and-an-incomplete-list
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-024]: ../../specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node
[REF-008]: ../../specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink
[PRR-002]: ../../specs/profile-resolution/spec.md#requirement-prr-002-the-resolved-catalog-is-schema-valid
[PRR-004]: ../../specs/profile-resolution/spec.md#requirement-prr-004-a-circular-import-is-a-resolution-error
[PRR-040]: ../../specs/profile-resolution/spec.md#requirement-prr-040-a-profile-that-the-chain-already-holds
[PRR-041]: ../../specs/profile-resolution/spec.md#requirement-prr-041-a-major-version-that-differs
[PRR-042]: ../../specs/profile-resolution/spec.md#requirement-prr-042-a-tracked-uri-of-the-chain
[SRF-003]: ../../specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[STO-044]: ../../specs/contract-store/spec.md#requirement-sto-044-each-enum-site-is-a-named-type-marked-open-or-closed
[YML-002]: ../../specs/yaml-documents/spec.md#requirement-yml-002-a-yaml-input-is-one-yaml-12-document-in-utf-8
[YML-003]: ../../specs/yaml-documents/spec.md#requirement-yml-003-a-yaml-document-reads-as-a-json-value
[YML-004]: ../../specs/yaml-documents/spec.md#requirement-yml-004-the-schema-decides-the-type-of-each-scalar
[YML-009]: ../../specs/yaml-documents/spec.md#requirement-yml-009-aliases-tags-and-merge-keys-add-no-meaning
