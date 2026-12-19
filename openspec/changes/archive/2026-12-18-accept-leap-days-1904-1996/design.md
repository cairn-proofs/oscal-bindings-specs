# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation (#243). These facts shape the approach:

1. The leap-year branch of the date patterns is `(19|2[0-9](0[48]|[2468][048]|[13579][26]))`. It
   occurs once in each of these patterns:
   1. `DateDatatype` and `DateTimeWithTimezoneDatatype` of
      `schemas/1.2.3/oscal_complete_schema.json`, and the same two definitions in each model schema
      of `schemas/1.2.3/`.
   2. `DateDatatype`, `DateWithTimezoneDatatype`, `DateTimeDatatype` and
      `DateTimeWithTimezoneDatatype` of `metaschema/1.2.3/metaschema-datatypes.xsd`.
   3. The constant `DATE_TIME_WITH_TIMEZONE` of `scripts/check-corpus.ts`, for the `timestamp` of
      [PRR-001].
2. The `matches` constraints `oscal-component-release-date-value-datatype` (datatype `date`, on two
   definitions), `oscal-component-prop-isa-date-value-datatype` (`date-time`) and
   `oscal-back-matter-resource-prop-published-datatype` (`date-time-with-timezone`) have no pattern
   of their own. `datatypePattern` of `scripts/metaschema.ts` reads the pattern of the datatype from
   the XSD. Two callers use it: `datatypeIRegexp` of `scripts/constraints-regex.ts`, which writes
   the pattern of the manifest entry, and `scripts/constraint-reference.ts`, the reference
   evaluator of [STO-012].
3. These four manifest entries are the only entries whose pattern holds the branch.
4. The verified evaluator does not check the four entries. They are on the list of
   `docs/evaluator.md` and in `UNSUPPORTED_MATCHES` of `scripts/formal-check.ts` ([STO-077]). A
   binding checks them with its own code, from the pattern of the manifest.
5. The store compiles the complete schema with ajv in four functions: `loadSchema` of
   `scripts/check-corpus.ts`, `schemaValidator` of `scripts/constraints-docs.ts`,
   `documentValidator` of `scripts/yaml-reader.ts`, and the validator of
   `scripts/profile-resolver.ts`. Each one calls `addDatatypeFormats` of
   `scripts/datatype-rules.ts` before `addSchema`. The other scripts get a validator from these
   functions.
6. The schema and metaschema files are byte-for-byte NIST copies, and `schemas:verify` and
   `metaschema:verify` check their digests.

The sources:

1. The pattern of `DateTimeWithTimezoneDatatype` in `metaschema-datatypes.xsd` (Tier A) has the
   branch of item 1. Its description is "A string representing a point in time with a required
   timezone."
2. [usnistgov/metaschema#849] (Tier F), a comment of NIST of 2026-11-18: "We are actively working
   on fixing several other identified bugs and will address this one as well."
   [usnistgov/metaschema-xslt#125] reports the same defect. Both are open.

## Goals / Non-Goals

**Goals:**

1. Each binding gives the same result for 29 February of 1904 to 1996, in parsing, element
   validation, the builders and the three `matches` constraints.
2. `19-02-29` is invalid for the date patterns, as the intent of the pattern states. Each other value keeps
   the result that it has today.

**Non-Goals:**

1. A change to a file of `schemas/` or `metaschema/`.
2. A change to the URI rules of [PRS-017] or to the email rule of [PRS-018].
3. A rule for `DateWithTimezoneDatatype` and `DateTimeDatatype` as schema datatypes. The JSON
   Schema has no such definition. `DateTimeDatatype` gets the correction only as the datatype
   `date-time` of a `matches` constraint ([STO-107]).

## Decisions

### D1. The corrected branch drops the bare `19`

The corrected branch is `((19|2[0-9])(0[48]|[2468][048]|[13579][26]))`. A check of each date
from `0000-01-01` to `9999-12-31` with `DateDatatype` found that the correction changes the result
of exactly 25 dates. The 24 dates `1904-02-29` to `1996-02-29` change from invalid to valid. The
date `19-02-29` changes from valid to invalid. The years 1900 and 2100 stay invalid.

The bare alternative `19` of the vendored branch is a part of the same grouping defect: `19|2[0-9](...)`
reads as `19` or `2[0-9](...)`, and the bare `19` is the reason that `19-02-29` matches. The pattern
writes every other year with four digits, and NIST confirmed the defect on metaschema#849, so the
intent of the pattern is `(19|2[0-9])` before the two-digit suffix. The correction therefore fixes
the grouping, and `19-02-29` is invalid for `DateDatatype` and for the three `matches` constraints.
[PRS-019] already rejects it for `DateTimeWithTimezoneDatatype` through the grammar of RFC 3339.
The decision of #243 states "Every other value keeps its result". Tenet 4 (close the gap by the
intent of the standard) takes precedence over that sentence for this one value, because a branch
that keeps the bare `19` keeps a part of the defect. Tenet 3 does not favor the alternative: the
stricter branch is the same size of change. A NIST fix is most likely the same branch, and the
store then vendors the new pattern with the same result.

[PRS-028] states the rule by its result, not by the text of the pattern. A value is valid when its
date is 29 February of a year from 1904 to 1996 that 4 divides. The pattern must also accept the
value with the day 28. A binding can apply the rule in its own way (tenet 2). The corpus cases of
[D5](#d5-corpus-cases) check the result.

### D2. How a binding applies the correction

The vendored schema stays byte-for-byte, so a binding cannot get the correction from the schema
file. [PRS-016] and [PRS-019] therefore cite [PRS-028] where they say that the pattern applies. A
binding that compiles the vendored JSON Schema replaces the branch in its loaded copy of
`DateDatatype` and `DateTimeWithTimezoneDatatype` before it compiles the schema. A binding that
generates code from the schema applies the same replacement in its generator. A binding that reads
the constraint manifest gets the corrected pattern of the three `matches` constraints from the
manifest ([STO-107]), with no code of its own.

### D3. One correction function in the store

`scripts/datatype-rules.ts` gets three exports:

1. `LEAP_YEAR_BRANCH`: the defective branch of [Context](#context) item 1, and its corrected text
   of [D1](#d1-the-corrected-branch-drops-the-bare-19).
2. `correctLeapYears(pattern: string): string`: returns the pattern with the corrected branch in
   place of the defective branch. It throws an `Error` when the pattern holds the defective branch
   zero times or more than once. The message names the count and the first 60 characters of the
   pattern.
3. `correctDatePatterns(schema)`: replaces the `pattern` of `definitions.DateDatatype` and
   `definitions.DateTimeWithTimezoneDatatype` of a parsed schema with the result of
   `correctLeapYears`. It throws an `Error` that names the definition when the definition or its
   `pattern` string is absent. It changes the parsed object, not the file.

The four functions of [Context](#context) item 5 call `correctDatePatterns` on the parsed schema
before `addSchema`. `DATE_TIME_WITH_TIMEZONE` of `scripts/check-corpus.ts` becomes
`new RegExp(correctLeapYears(<the current source>))`. `datatypePattern` of `scripts/metaschema.ts`
returns `correctLeapYears(pattern)` for the datatypes `date`, `date-time` and
`date-time-with-timezone`, and the pattern as written for each other datatype. `metaschema.ts` then
imports `correctLeapYears` from `datatype-rules.ts`, which imports no store module, so the import
adds no cycle.

The manifest and the reference evaluator both read the pattern through `datatypePattern`, so they
agree, as [STO-107] requires. The manifest entries change only in their `pattern`.

A throw is fatal. Each script that loads the schema or generates the manifest stops and reports the
message on stderr, with exit code 1. This happens when a new OSCAL release fixes the pattern. The
person who vendors that release then removes the correction and gives the ledger entry of
[D4](#d4-the-ledger-entry) the status `resolved-upstream` ([STO-096]). A silent no-op would keep a
correction that no longer applies, so the function does not skip a pattern without the branch.

The corrected branch still has `(` and `|`, so the verified evaluator still rejects the four
entries. `docs/evaluator.md` and `UNSUPPORTED_MATCHES` do not change, and `formal/` does not
change.

### D4. The ledger entry

`openspec/oscal-departures.yaml` gets the entry `D-012`:

1. `requirements: [PRS-028]`. [STO-103] allows only requirements of the index with the value
   `true`, so the entry does not name [STO-107]. `openspec/oscal-classification.yaml` gives
   `PRS-028` the value `true`. PRS-028 has a `Source:` line, so it does not go on the list
   `missing-source` ([STO-102]).
2. `kind: corrects-defect`.
3. `nist-source`: the `schema` pointers `#/definitions/DateDatatype` and
   `#/definitions/DateTimeWithTimezoneDatatype`, and the `url`
   `https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd`. The
   entry cannot name `oscal-component-release-date-value-datatype` as a `constraint` source,
   because that `id` identifies two constraints, and [STO-099] requires one. The XSD is the source
   of the pattern of the three `matches` constraints, and `difference` names them.
4. `follows: []`.
5. `difference`: the leap-year branch of the two definitions and of the date datatypes of the XSD
   rejects 29 February of 1904 to 1996. The contract accepts those dates, for the two datatypes and
   for the three `matches` constraints, and rejects `19-02-29`.
6. `reason`: NIST confirmed the defect on metaschema#849, and metaschema-xslt#125 reports it too.
   The correction changes no other value than the 24 leap days and `19-02-29`.
7. `upstream: https://github.com/usnistgov/metaschema/issues/849`. The schema of the ledger allows
   one URL of `usnistgov/OSCAL` or `usnistgov/metaschema`, so `reason` names
   metaschema-xslt#125.
8. `status: open`, and no `constraints` block. The effect `corrected` is only for `index-has-key`
   constraints ([STO-090]), and the three constraints still fail for other values, so `cannot-fail`
   does not apply.

Then `npm run departures:write` regenerates `docs/oscal-departures.json` and
`docs/oscal-departures.md`.

### D5. Corpus cases

| Case | Operation | Input | Scenario |
|---|---|---|---|
| `round-trip/leap-day-date-time` | round-trip | `documents/valid/leap-day-date-time.json`: a catalog whose `last-modified` is `1996-02-29T00:00:00Z`, with a back-matter resource that has the property `published` with the value `1996-02-29T00:00:00Z` | PRS-028.01 |
| `round-trip/leap-day-date` | round-trip | `documents/valid/leap-day-date.json`: a system security plan whose `date-authorized` is `1996-02-29` | PRS-028.02 |
| `parse/datetime-leap-day-1997` | parse | `documents/invalid/datetime-leap-day-1997.json`: a minimal catalog whose `last-modified` is `1997-02-29T00:00:00Z` | PRS-028.03 |
| `parse/date-two-digit-year` | parse | `documents/invalid/date-two-digit-year.json`: a system security plan whose `date-authorized` is `19-02-29` | PRS-028.04 |
| `round-trip/leap-day-date-1904` | round-trip | `documents/valid/leap-day-date-1904.json`: a system security plan whose `date-authorized` is `1904-02-29` | PRS-028.05 |
| `parse/date-leap-day-1997` | parse | `documents/invalid/date-leap-day-1997.json`: a system security plan whose `date-authorized` is `1997-02-29` | PRS-028.06 |
| `parse/date-leap-day-1900` | parse | `documents/invalid/date-leap-day-1900.json`: a system security plan whose `date-authorized` is `1900-02-29` | PRS-028.07 |
| `parse/datetime-leap-day-2100` | parse | `documents/invalid/datetime-leap-day-2100.json`: a catalog whose `last-modified` is `2100-02-29T00:00:00Z` | PRS-028.08 |

Each parse case expects a parse error with one structured entry at the location of the value
(`$['catalog']['metadata']['last-modified']`, and `$['system-security-plan']['system-characteristics']['date-authorized']`
for the second), so it sets `expected-min-failures` and
`expected-max-failures` to 1, as the cases of the archived change
`2026-11-18-define-datatype-format-rules` do. A round-trip parses the document with the constraint
manifest ([PRS-015]), so the first case also shows that the entry
`oscal-back-matter-resource-prop-published-datatype` accepts a 1996 leap day. The decision of #243
asks for one such constraint case. The two valid documents also feed the checks of [STO-012] and
[STO-013], so the reference evaluator and the manifest must agree on them.

`npm run corpus:write` writes the expected outputs. The generated constraint cases do not change,
because their failing values are not leap days.

### D6. The tests of the store

1. Unit, in the self-test of `scripts/datatype-rules.ts`:
   1. `correctLeapYears` gives a pattern that accepts `1904-02-29` and `1996-02-29`, and rejects
      `1900-02-29`, `1997-02-29` and `2100-02-29`.
   2. For each date from `1900-01-01` to `2999-12-31`, the corrected `DateDatatype` pattern gives
      the result of the vendored pattern, except for the 24 dates of
      [D1](#d1-the-corrected-branch-drops-the-bare-19).
   3. `19-02-29` is valid for the vendored pattern and invalid for the corrected pattern.
   4. A pattern without the branch, and a pattern with the branch twice, throw.
   5. `correctDatePatterns` throws for a schema without `DateDatatype`.
2. Unit, in the self-test of `scripts/constraints.ts`, with names that start with the scenario
   identifier, so that they count for coverage:
   1. `STO-107.01`: the manifest entry `oscal-back-matter-resource-prop-published-datatype` gives no
      failure for `1996-02-29T00:00:00Z`.
   2. `STO-107.02`: the manifest entry `oscal-component-release-date-value-datatype` gives one
      failure for `1997-02-29`.
   3. `PRS-028`: the three date entries give one failure each for `19-02-29`.
3. Integration: `corpus:check` runs the cases of [D5](#d5-corpus-cases), and `constraints:check`
   compares the manifest with the reference evaluator ([STO-013]).

### D7. The conflict of the email sources

The requirements of document-parsing have no `Source:` line for [PRS-018], so this design records
the conflict of the NIST sources for `EmailAddressDatatype`. [PRS-018] does not change.

1. `metaschema-datatypes.xsd`, `EmailAddressDatatype`: "An email address string formatted according
   to RFC 6531."
2. `oscal_metadata_metaschema_RESOLVED.xml`, the field `email-address`: "An email address as
   defined by RFC 5322 Section 3.4.1."
3. The JSON Schema gives `EmailAddressDatatype` the keyword `format: email`, which JSON Schema
   draft-07 defines by RFC 5322.

[PRS-018] applies neither RFC, and scenario PRS-018.02 accepts an RFC 6531 address. The
`## Workflow follow-up` of `tasks.md` reports the conflict upstream, as #243 states.

## Risks / Trade-offs

1. [Risk] A binding compiles the vendored schema and does not apply the correction. → The cases
   `round-trip/leap-day-date-time` and `round-trip/leap-day-date` fail for that binding.
2. [Risk] A binding keeps the bare `19` of the vendored branch, and accepts `19-02-29` for
   `DateDatatype`. → The case `parse/date-two-digit-year` fails for that binding.
3. [Trade-off] The store corrects a copy of the schema in memory, so the schema file and the
   validator of the store differ. → `correctDatePatterns` is the one place that does it, and the
   ledger entry `D-012` records it.
4. [Risk] A new OSCAL release changes the pattern. → `correctLeapYears` throws, as
   [D3](#d3-one-correction-function-in-the-store) states.

[PRR-001]: ../../specs/profile-resolution/spec.md#requirement-prr-001-resolve-a-profile-to-a-catalog
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-017]: ../../specs/document-parsing/spec.md#requirement-prs-017-a-uri-value-matches-the-grammar-of-rfc-3986
[PRS-018]: ../../specs/document-parsing/spec.md#requirement-prs-018-an-email-address-holds-no-control-character
[PRS-019]: ../../specs/document-parsing/spec.md#requirement-prs-019-a-date-time-value-matches-the-grammar-of-rfc-3339
[PRS-028]: specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
[STO-012]: ../../specs/contract-store/spec.md#requirement-sto-012-the-contract-store-checks-the-queries-against-a-reference-evaluator
[STO-013]: ../../specs/contract-store/spec.md#requirement-sto-013-the-contract-store-checks-the-failures-of-the-manifest-against-the-reference-evaluator
[STO-077]: ../../specs/contract-store/spec.md#requirement-sto-077-the-contract-store-checks-the-matches-entries-that-the-evaluator-rejects
[STO-090]: ../../specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-096]: ../../specs/contract-store/spec.md#requirement-sto-096-the-identifier-of-a-ledger-entry-is-permanent
[STO-099]: ../../specs/contract-store/spec.md#requirement-sto-099-each-source-of-a-ledger-entry-that-the-store-holds-resolves
[STO-102]: ../../specs/contract-store/spec.md#requirement-sto-102-the-list-of-requirements-without-a-source-line-does-not-get-longer
[STO-103]: ../../specs/contract-store/spec.md#requirement-sto-103-an-open-ledger-entry-names-only-requirements-that-oscal-defines
[STO-107]: specs/contract-store/spec.md#requirement-sto-107-the-manifest-entry-of-a-date-constraint-accepts-a-leap-day-from-1904-to-1996
[usnistgov/metaschema#849]: https://github.com/usnistgov/metaschema/issues/849
[usnistgov/metaschema-xslt#125]: https://github.com/usnistgov/metaschema-xslt/issues/125
