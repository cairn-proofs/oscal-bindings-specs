# Design

## Context

See [proposal.md, Why](proposal.md#why). These facts shape the approach:

1. The sources are those of `CONTRIBUTING.md`, "Find OSCAL facts", for OSCAL 1.2.3:
   `schemas/1.2.3/oscal_complete_schema.json` (JSON Schema draft-07), the metaschema files of
   `metaschema/1.2.3/`, and `metaschema/1.2.3/metaschema-datatypes.xsd`.
2. Draft-07 makes an assertion of `format` optional for a validator. Four datatypes have a
   `format`: `DateTimeWithTimezoneDatatype` (`date-time`), `URIDatatype` (`uri`),
   `URIReferenceDatatype` (`uri-reference`) and `EmailAddressDatatype` (`email`). Draft-07 defines
   `email` by RFC 5322, section 3.4.1.
3. A `Source:` line is one line that points to NIST, and it does not state a departure
   (`CONTRIBUTING.md`, step 5, item 1). A requirement that fills a NIST silence has the line
   `Source: NIST sets no rule.` and a ledger entry of the kind `fills-silence` (step 4, item 2).
   When the sources disagree, the ledger entry names the source that the contract follows and the
   source that it departs from (step 4, item 3).
4. `npm run validate` runs `openspec validate --all --strict`. Strict validation fails for a
   requirement description of more than 500 characters, and a `Source:` line is part of the
   description.

## Goals / Non-Goals

**Goals:**

1. One recorded result for each of the 14 requirements, with the evidence.
2. A ledger entry for each departure that the audit finds, or an issue for an open decision.

**Non-Goals:**

1. A change to a rule or a scenario.
2. A check that keeps the ledger complete. #284 holds it.

## Decisions

### D1. The result of each requirement

| Requirement | Result | Evidence |
|---|---|---|
| PRS-004, PRS-005 | Follows | Each object definition of the schema has `"additionalProperties": false`. |
| PRS-007 | Sources disagree, open | See [D5](#d5-the-regex-dialect-goes-to-290). |
| PRS-008 | Follows | The pattern of `DateTimeWithTimezoneDatatype` requires an offset. |
| PRS-009 | Follows | A closed enum is `allOf` with an `enum`, for example `how-many`. An open enum is `anyOf` of `StringDatatype` and an `enum`, for example `algorithm` of `hash`. The metaschema gives the second form `allow-other="yes"`. |
| PRS-016 | Departs | The contract does not assert `format`. See [D6](#d6-the-datatype-rules-against-the-nist-sources). |
| PRS-017 | Departs | D-008. |
| PRS-018 | Departs | D-013 and the new email entry. See [D3](#d3-three-ledger-entries). |
| PRS-019 | Departs | D-012. |
| PRS-020 | Silence | RFC 8259, section 4, says that names SHOULD be unique. NIST states no result. |
| PRS-023 | Silence | RFC 8259, section 8.2, says that the behavior for a lone surrogate is unpredictable. NIST states no result. |
| PRS-024 | Follows | Each nested union of the schema is `anyOf`, not `oneOf`, so an object can conform to two branches. |
| PRS-025 | Follows | The field `oscal-version` of `metadata` in `oscal-metadata`. The major number is a definition that [PRS-026] uses, and it gives no result alone. |
| PRS-026 | Silence | D-014. The remarks of `oscal-version` call the value a "hint" for a tool. |

The audit found three departures that the ledger did not record: the email format, and the two
silences of RFC 8259. It found one open decision: the regex dialect of [PRS-007].

### D2. The `Source:` lines

Each line names the NIST definition that the requirement applies, or states the silence. The
three silences with a ledger entry ([PRS-020], [PRS-023] and [PRS-026]) have the line
`Source: NIST sets no rule.`, as step 4, item 2 requires.

[PRS-026] held the sentence "NIST sets no parse rule for `oscal-version`. The contract sets this
rule." The `Source:` line replaces it. The sentence stated the departure in the requirement, which
step 5, item 1 does not allow.

[PRS-007] gets no line. See [D5](#d5-the-regex-dialect-goes-to-290).

### D3. Three ledger entries

1. `chooses-between-sources`, for [PRS-016] and [PRS-018]. The NIST sources disagree on the format
   of an email address:
   1. The pattern of `EmailAddressDatatype` in the schema, `^.+@.+$`. The pattern of the XSD is the
      same.
   2. The datatype `email-address` in `metaschema-datatypes.xsd`: "formatted according to RFC
      6531".
   3. The field `email-address` in `oscal-metadata`: "as defined by RFC 5322 Section 3.4.1".
   4. The `format` `email` of `EmailAddressDatatype`, which draft-07 defines by RFC 5322.

   RFC 6531 accepts `用户@例子.广告`, and RFC 5322 rejects it. The contract follows the pattern
   (`follows`), with the restriction of D-013. The other three sources are the `nist-source`. The
   contract accepts `a b@c`, which each of the three rejects, and `用户@例子.广告`
   ([PRS-018.02]). #243 decided to keep this rule, because the sources disagree.
2. `fills-silence`, for [PRS-020]: the contract rejects a duplicate key.
3. `fills-silence`, for [PRS-023]: the contract rejects a lone surrogate escape.

The two `fills-silence` entries have `follows: []`, as D-014, D-015 and D-016 have. RFC 8259 leaves
both points open, so the contract follows no rule of it. The `difference` names the section of
RFC 8259. The `nist-source` is the schema root `#`, because no definition of the schema states
the silence.

A search of the issues of `usnistgov/OSCAL` and `usnistgov/metaschema` found no report of the email
conflict, a duplicate key or a lone surrogate. Each entry has `upstream: none` and the reason. The
upstream reports are in `## Workflow follow-up` of [tasks.md](tasks.md).

### D4. Shorter text in three requirements

The `Source:` line takes [PRS-009], [PRS-016] and [PRS-023] over 500 characters. The design of
`2026-12-14-align-oscal-version-rules-to-nist`, item 8 of its risks, states the rule: the
implementer shortens the text and keeps its intent. The changes:

1. [PRS-009]: two sentences with the same rules and fewer words.
2. [PRS-016]: "the four datatypes with a `format`" in place of the four names. Item 2 of
   [Context](#context) names them, and [PRS-017], [PRS-018] and [PRS-019] name them too.
3. [PRS-023]: "a JSON string holds a lone surrogate escape", and shorter list items.

No rule changes, so no scenario changes.

### D5. The regex dialect goes to #290

NIST names no regex dialect for a pattern ([usnistgov/metaschema#325]). The two NIST sources give
different readings. The schema is draft-07, which says that a pattern SHOULD be valid ECMA-262. The
documentation of `StringDatatype` in the XSD names U+0009, U+000A and U+0020 as white space.
[PRS-007] requires each binding to keep "the set of accepted and rejected values" of a pattern,
and that set depends on the dialect.

A probe of the pattern of `StringDatatype`, `^\S(.*\S)?$`, gave different results in JavaScript
(with the `u` flag), Python `re` and Go `regexp`. For example, a value that starts with U+00A0 is
rejected by JavaScript and Python and accepted by Go.

A fix needs a choice of dialect and corpus cases, which is a rule change. #290 holds the decision.
[PRS-007] stays on `missing-source` until #290 records its result. #284 allows an open issue in
place of a result, and STO-102 does not let an identifier return to the list after it leaves.

### D6. The datatype rules against the NIST sources

#284 asks for a probe of each datatype with a `pattern` or a `format`. The contract applies the
pattern of the schema to each datatype, with these additions:

1. `DateTimeWithTimezoneDatatype`: the grammar of RFC 3339 ([PRS-019]) and the leap-day
   correction ([PRS-028]). `DateDatatype`: the leap-day correction. #66 compared the pattern and the format for 7,231,374 values. D-012
   records each difference.
2. `URIDatatype` and `URIReferenceDatatype`: the grammar of RFC 3986 ([PRS-017]). The contract
   accepts a value only when the pattern and the grammar accept it. D-008 records the difference:
   each value that the pattern accepts and the grammar rejects.
3. `EmailAddressDatatype`: no control character ([PRS-018]). D-013 and the entry of
   [D3](#d3-three-ledger-entries) record the differences.

For each other datatype, the contract applies the schema alone, so the contract and a draft-07
validator give the same set, in a given regex dialect. `DecimalDatatype` has the type `number`,
and draft-07 applies a `pattern` only to a string, so its pattern decides no value. The only difference between bindings is the dialect
of [D5](#d5-the-regex-dialect-goes-to-290). A value probe of the contract against the pattern
therefore finds no departure that the ledger or #290 does not hold. The design does not repeat
the probe of #66.

For `date-time`, `uri` and `uri-reference`, the `format` names the RFC that the contract applies,
so a validator that asserts the format and the contract give the same result. For `email`, they
give different results ([D3](#d3-three-ledger-entries)).

## Risks / Trade-offs

1. [Risk] An audit by one reader misses a departure. → The `missing-source` list records only that
   a review happened. #284 keeps the spot-check of requirements that have a `Source:` line.
2. [Risk] #249 edits six of the same requirements, and the two changes conflict as text. → #249
   rebases onto this change. The conflicts are in wording only.
3. [Risk] D-013 leaves the status `open`, and a parse error for a control character in an email
   address then carries the email entry of [D3](#d3-three-ledger-entries), which is about other
   values. → The corpus case `parse/email-control-character` expects D-013, so
   `npm run corpus:check` fails at that status change and names the case.

[usnistgov/metaschema#325]: https://github.com/usnistgov/metaschema/issues/325
[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-regex-patterns-follow-a-defined-portability-rule
[PRS-009]: ../../specs/document-parsing/spec.md#requirement-prs-009-enum-values-are-checked-by-the-kind-of-the-enum
[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-017]: ../../specs/document-parsing/spec.md#requirement-prs-017-a-uri-value-matches-the-grammar-of-rfc-3986
[PRS-018]: ../../specs/document-parsing/spec.md#requirement-prs-018-an-email-address-holds-no-control-character
[PRS-018.02]: ../../specs/document-parsing/spec.md#scenario-prs-01802-an-address-with-international-characters
[PRS-019]: ../../specs/document-parsing/spec.md#requirement-prs-019-a-date-time-value-matches-the-grammar-of-rfc-3339
[PRS-020]: ../../specs/document-parsing/spec.md#requirement-prs-020-a-json-object-has-no-two-members-with-the-same-key
[PRS-023]: ../../specs/document-parsing/spec.md#requirement-prs-023-a-json-string-has-no-lone-surrogate-escape
[PRS-026]: ../../specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-028]: ../../specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
