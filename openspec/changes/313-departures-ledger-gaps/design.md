# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. These facts shape the approach. Each
was checked against the repository.

1. The store corrects the vendored schema in memory and never edits `schemas/` or `metaschema/`.
   `scripts/datatype-rules.ts` holds the one correction today: `LEAP_YEAR_BRANCH`,
   `correctLeapYears(pattern)` and `correctDatePatterns(schema)` ([PRS-028]).
2. Six sites read the complete schema for validation or for generated documents:
   1. `loadSchema` of `scripts/check-corpus.ts` (calls `correctDatePatterns`). Its `asWritten`
      validator keeps the schema as NIST writes it, for [PRS-030].
   2. `schemaValidator` of `scripts/constraints-docs.ts` (calls `correctDatePatterns`).
   3. `documentValidator` of `scripts/yaml-reader.ts` (calls `correctDatePatterns`).
   4. The validator of `scripts/profile-resolver.ts` (calls `correctDatePatterns`).
   5. `generatedDocuments` of `scripts/constraints-docs.ts` (line 231, no correction). It builds the
      documents of [STO-012].
   6. The module constant `schema` of `scripts/corpus-constraint-cases.ts` (line 65, no
      correction). `sample()` builds each generated constraint input from the `required` members
      of this schema.
3. `CORRECTED_DATE_PATTERNS` and `DATE_TIME_WITH_TIMEZONE` of `scripts/check-corpus.ts` call
   `correctDatePatterns`. `datatypePattern` of `scripts/metaschema.ts` calls `correctLeapYears` for
   the datatypes `date`, `date-time` and `date-time-with-timezone`.
4. The timezone branch
   `(Z|(-((0[0-9]|1[0-2]):00|0[39]:30)|\+((0[0-9]|1[0-4]):00|(0[34569]|10):30|(0[58]|12):45)))`
   occurs once in `DateDatatype` and once in `DateTimeWithTimezoneDatatype` of
   `oscal_complete_schema.json`, and once in each of the four date datatypes of
   `metaschema-datatypes.xsd`. The manifest holds it in the four `matches` entries of the three date
   constraints.
5. The six flags of [#313] item 4: each is `required="yes"` in the vendored metaschema, and each
   object variant (`anyOf` branch) of the JSON Schema lacks it. The branches of `assessment-subject`
   and `import` have a `required` list without the flag. The branches of `parameter`, `party` and
   `set-parameter` have no `required` list:
   `#/definitions/oscal-complete-oscal-assessment-common:assessment-subject` (`type`),
   `#/definitions/oscal-complete-oscal-control-common:parameter` (`id`),
   `#/definitions/oscal-complete-oscal-metadata:metadata/properties/parties/items` (`uuid`,
   `type`), `#/definitions/oscal-complete-oscal-profile:import` (`href`) and
   `#/definitions/oscal-complete-oscal-profile:modify/properties/set-parameters/items`
   (`param-id`). Each has two branches. `set-parameter` of `oscal-implementation-common` already
   requires `param-id` and is not affected.
6. A test of Ajv 8 with the corrected schema and `verbose: true` gives, for the party
   `{"type": "person"}`, two `required` errors and one `anyOf` error at the party, and `faultsOf`
   gives one fault, at `$['catalog']['metadata']['parties'][0]`. The `parentSchema` of each
   `required` error is the branch object that the correction changed.
7. `Base64Datatype` has the pattern `^[0-9A-Za-z+/]+={0,2}$` and no `format`.
   `decodeBase64` of `scripts/reference-resolver.ts` applies RFC 4648, Section 4, with padding and
   pad bits of zero ([REF-007]).
8. Of the six `base64` values of the corpus, two are not valid: `QQ` and `QR==` in the resources 7
   and 8 of `corpus/1.2.3/documents/resolution/profile-fragments.json`. Only its imports 10 and 11
   name them, for the cases `resolve-import/base64-without-padding` (REF-007.03) and
   `resolve-import/base64-pad-bits` (REF-007.04). The cases of this file name the imports 1 to 18.
9. In the corpus, only the 21 generated inputs of `documents/invalid/constraints/` hold an object
   without one of the six flags. Each hand-written document holds them.
10. The manifest entry `oscal-component-prop-name` (`defined-component`) lists 25 values, and
    `oscal-component-prop-name-values` (`system-component`) lists 28. Each `id` identifies one
    constraint. `Generator.select()` of `scripts/constraints-lib.ts` gives the reference evaluator
    and the manifest one corrected copy of each `index-has-key` constraint of [STO-091]. `rows()`
    of `scripts/check-constraint-exclusions.ts` marks a constraint `corrected` only for the two
    rules of `docs/constraint-manifest.md`, "Corrected constraints".
11. `D-012` names the three date constraints with the effect `corrected`. [STO-098] allows no
    second item for a constraint.
12. `CNS-010` and `CNS-015` are on `missing-source` of `openspec/oscal-classification.yaml`. The
    description of CNS-015 has 493 characters.

The sources, by the order of `CONTRIBUTING.md`, "Find OSCAL facts":

1. Tier A, metaschema at v1.2.3: `oscal_component_metaschema.xml` lines 155, 207, 213, 217 and 228,
   and `oscal_implementation-common_metaschema.xml` lines 91, 93, 95, 148 and 557, as the upstream
   report [usnistgov/OSCAL#2328] quotes them. The vendored `_RESOLVED.xml` files hold
   `<define-flag name="uuid" as-type="uuid" required="yes">` of `party`,
   `<define-flag name="href" as-type="uri-reference" required="yes">` of `import`, and the same
   `required="yes"` for the other four flags.
2. Tier A, JSON Schema: `Base64Datatype` "Binary data encoded using the Base 64 encoding algorithm
   as defined by RFC4648." `DateTimeWithTimezoneDatatype` has `"format": "date-time"`.
3. Tier A, `metaschema-datatypes.xsd` v0.9.1: `Base64Datatype` restricts `xs:base64Binary`, and
   the date datatypes restrict `xs:date` and `xs:dateTime`. `URIReferenceDatatype` has the pattern
   `\S(.*\S)?`, which rejects the empty string.
4. Tier B: RFC 3339, section 5.6 (`time-numoffset`), and RFC 4648, Section 4.
5. Tier E: `usnistgov/oscal-content` at `78650f02ad9321bb7b817846f8fbd4f2bcd620de`, the examples
   that the reproducers of [usnistgov/OSCAL#2328] edit.
6. Tier F: [usnistgov/OSCAL#2312] reports the lost `required` flags. A search of
   `usnistgov/OSCAL` for `implementation-point`, `physical-location` and `inherited-uuid` found no
   report of the prop-name lists before #2328.

## Goals / Non-Goals

**Goals:**

1. Each binding gives one result for each of the gaps that the [decision comment] and the
   [analysis comment] of #313 close, and the ledger records each departure.
2. The store checks prove each new rule on the corpus and in the self-tests.

**Non-Goals:**

1. A change to a file of `schemas/` or `metaschema/`, or to `formal/` and `evaluator/`. The
   corrected date patterns still hold `(` and `|`, so the verified evaluator still rejects the four
   date entries ([STO-077]), and `UNSUPPORTED_MATCHES` and `docs/evaluator.md` do not change.
2. A rule for the peer uniqueness of `responsible-role` and `responsible-party`, or for
   `match-with-child-controls`. The analysis comment decides that these get no rule and no entry.
3. A `Source:` line for CNS-015 (decision [D9]).

## Decisions

### D1. One function corrects the schema at each site

`scripts/datatype-rules.ts` exports `correctSchema(schema)`. It applies, in this order,
`correctDatePatterns` ([D2]), `correctRequiredFlags` ([D3]) and `correctBase64` ([D4]) to the
parsed object, and changes no file. The six sites of [Context](#context) item 2 call
`correctSchema` in place of `correctDatePatterns`, or, at sites 5 and 6, before they first read the
schema. `CORRECTED_DATE_PATTERNS` keeps `correctDatePatterns`, because it reads only the two
patterns. The `asWritten` validator of `loadSchema` gets no correction, so [PRS-030] still compares
with the schema as NIST writes it.

Reason: one entry point keeps the six sites in step. Sites 5 and 6 need the correction, because
[Context](#context) item 9 shows that the generated inputs lack the flags, and their validators are
already corrected. The alternative, a corrected copy of the schema file in the repository, breaks
the byte-for-byte rule of `schemas/`.

The header comment of `datatype-rules.ts` names PRS-028, PRS-032 and PRS-033 as its corrections.

### D2. The date patterns get a second branch correction

`datatype-rules.ts` gets `OFFSET_BRANCH` with `defective` (the text of [Context](#context) item 4)
and `corrected` `(Z|[+-]((0[0-9]|1[0-3]):[0-5][0-9]|14:00))`. `correctLeapYears` becomes
`correctDatePattern(pattern)`, which replaces `LEAP_YEAR_BRANCH` and then `OFFSET_BRANCH`. It throws
an `Error` when either defective branch occurs zero times or more than once, with the name of the
branch, the count and the first 60 characters of the pattern. `correctDatePatterns` and
`datatypePattern` of `scripts/metaschema.ts` call `correctDatePattern`.

The corrected branch accepts each value that the defective branch accepts, so no value changes from
valid to invalid. A test of the corrected `DateTimeWithTimezoneDatatype` pattern accepts `-02:30`,
`-14:00`, `+05:45` and `-00:00`, and rejects `+14:30` and `+15:00`. [PRS-019] already allows each
offset to `23:59`, so the offset rule of [PRS-028] decides. The corrected branch avoids `\+`, so it
reads the same in ECMA-262 and in the XSD reading of [PRS-007]. Source: decision 2 of #313 chooses
the range `-14:00` to `+14:00`.

### D3. The required flags

`datatype-rules.ts` gets `REQUIRED_FLAGS`, the five JSON pointers and members of
[Context](#context) item 5, and `correctRequiredFlags(schema)`. For each `anyOf` branch at each
pointer, the function sets `required` to `[...(branch.required ?? []), member]` for each member, so it creates
the list when the branch has none, and sets `$comment` to `PRS-032`. It throws
an `Error` that names the pointer and the member when the pointer does not resolve, the node has no
`anyOf`, a branch has no property with the member name, a branch already requires the member or a
branch already has `$comment`. A branch that already requires the member means that a new release
fixed the schema, so the correction must go ([STO-096] status `resolved-upstream`).

`CONTRACT_RULES` of `scripts/check-corpus.ts` gets the row
`{ requirement: "PRS-032", applies: (e) => e.keyword === "required" && e.parentSchema?.$comment === "PRS-032" }`.
`$comment` is a draft-07 keyword with no effect on validation, so it marks the branch for the row
without a second schema parse. [Context](#context) item 6 shows that `parentSchema` keeps the
marker.

Reason for the `anyOf` branches: the parse failures of [PRS-013] and [PRS-014] read the branches,
and a `required` list at the union level would give a fault that no branch explains.

### D4. The base64 rule

`decodeBase64`, `BASE64` and `ALPHABET` move from `scripts/reference-resolver.ts` to
`datatype-rules.ts`, which exports `decodeBase64`. `datatypeRules` gets the rule
`base64: (value) => decodeBase64(value) !== undefined`, so `addDatatypeFormats` registers it.
`correctBase64(schema)` sets `format: "base64"` on `definitions.Base64Datatype`. It throws an `Error`
when the definition is absent or already has a `format`. `reference-resolver.ts` imports
`decodeBase64`, and keeps its decode step and its reference error for a value that does not decode.
A parsed document cannot hold such a value, so the step gives that error only for an in-memory
input of its self-test. That self-test names PRS-033 in place of REF-007.

`CONTRACT_RULES` gets the row `{ requirement: "PRS-033", applies: (e) => formatOf(e) === "base64" }`.
The `asWritten` validator has `validateFormats: false`, and the written schema has no such `format`,
so a fault of the rule has no NIST fault and gets the departure of PRS-033.

Alternative: a custom Ajv keyword. A `format` reuses `addDatatypeFormats`, `formatOf` and the
location of a value fault ([PRS-021] item 1), so it adds less code. A binding does not see the
store `format`. [PRS-033] states the rule by its result.

### D5. The closed prop-name lists

`scripts/metaschema.ts` exports `ALLOWED_VALUE_ADDITIONS`:

| `id` | `definition` | Added values, in this order |
|---|---|---|
| `oscal-component-prop-name` | `assembly:defined-component` | `implementation-point`, `inherited-uuid`, `physical-location` |
| `oscal-component-prop-name-values` | `assembly:system-component` | `physical-location` |

and `allowedValuesAdditions(c: Constraint): string[] | undefined`, which returns the values for an
`allowed-values` constraint with that `id` and declaring definition.

1. `rows()` sets `corrected` for an `allowed-values` constraint of level ERROR or CRITICAL with
   additions. The check of `checkAll` in `check-constraint-exclusions.ts` that fails a corrected
   `matches` constraint without an item (line 199) also fails a corrected `allowed-values`
   constraint without an item.
2. `Generator.select()` gives such a constraint, when an item with the effect `corrected` names it,
   a copy with `enums` set to the NIST values and then the additions. The manifest entry and the
   reference evaluator both read the copy, as for [STO-091]. `select()` throws a `GenerationError`
   that names the constraint and the value when an addition is already in `enums`.
3. `docs/constraint-manifest.md`, "Corrected constraints", names three rules: it adds the lists of
   this table, and item 2 names the corrected offsets.

Reason: the decision comment adds the names to the lists. A table in the generator follows the
precedent of `LEAP_YEAR_BRANCH`. The ledger item names the constraint and the issue, and the
schema of the ledger has no member for values, so the values cannot live in the ledger without a
change of its schema. A closed list passes when any entry of the applicable set lists the value
([CNS-008]), so the other closed lists of each node need no addition.

### D6. The ledger entries

Add these entries after `D-027` in `openspec/oscal-departures.yaml`, with this text. Each passes the
ledger schema, and each text has at most 500 characters. Each `schema` pointer resolves in the
vendored complete schema. Each `metaschema` definition is not inline. `party` and the
`set-parameter` of `modify` are inline, so D-030 names `assembly:metadata` and `assembly:modify`.

```yaml
  - id: D-028
    requirements: [CNS-017, CNS-018]
    kind: corrects-defect
    oscal-release: 1.2.3
    nist-source:
      - constraint: oscal-component-prop-name
      - constraint: oscal-component-prop-name-values
    follows: []
    difference: >-
      The closed list `oscal-component-prop-name` of `defined-component` does not list `implementation-point`,
      `inherited-uuid` and `physical-location`, and `oscal-component-prop-name-values` of `system-component` does not
      list `physical-location`. Other constraints of the same components test props with these names. The manifest
      entries of the two lists also list these names.
    reason: >-
      A closed list that rejects a name keeps each constraint on a prop with that name from deciding validity. The
      list of `system-component` already allows `implementation-point` and `inherited-uuid`, which shows the intent.
    upstream: https://github.com/usnistgov/OSCAL/issues/2328
    status: open
    constraints:
      - effect: corrected
        id: oscal-component-prop-name
      - effect: corrected
        id: oscal-component-prop-name-values

  - id: D-029
    requirements: [PRS-028]
    kind: corrects-defect
    oscal-release: 1.2.3
    nist-source:
      - schema: "#/definitions/DateDatatype"
      - schema: "#/definitions/DateTimeWithTimezoneDatatype"
      - url: https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd
    follows: []
    difference: >-
      The timezone branch of the two definitions and of the date datatypes of `metaschema-datatypes.xsd` accepts `Z`,
      the whole hours from `-12:00` to `+14:00` and eleven other offsets. It rejects offsets in use, such as `-02:30`
      and `+13:45`. The contract accepts each offset from `-14:00` to `+14:00`, for the two datatypes and for the
      three `matches` constraints that use the XSD patterns. D-012 names those constraints.
    reason: >-
      The `format` `date-time` of RFC 3339 and the XSD base types `xs:date` and `xs:dateTime` accept each offset in
      that range. The branch lists half-hour and 45-minute offsets one by one, so its intent is each real offset.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that the timezone branch of the date
      patterns rejects offsets in use.
    status: open

  - id: D-030
    requirements: [PRS-032]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - schema: "#/definitions/oscal-complete-oscal-assessment-common:assessment-subject"
      - schema: "#/definitions/oscal-complete-oscal-control-common:parameter"
      - schema: "#/definitions/oscal-complete-oscal-metadata:metadata/properties/parties/items"
      - schema: "#/definitions/oscal-complete-oscal-profile:import"
      - schema: "#/definitions/oscal-complete-oscal-profile:modify/properties/set-parameters/items"
    follows:
      - metaschema:
          module: oscal-assessment-common
          definition: assembly:assessment-subject
      - metaschema:
          module: oscal-control-common
          definition: assembly:parameter
      - metaschema:
          module: oscal-metadata
          definition: assembly:metadata
      - metaschema:
          module: oscal-profile
          definition: assembly:import
      - metaschema:
          module: oscal-profile
          definition: assembly:modify
      - url: https://github.com/usnistgov/OSCAL/releases/download/v1.2.3/oscal_complete_schema.xsd
    difference: >-
      The metaschema and the XSD require the flags `type` of an assessment subject, `id` of a parameter, `uuid` and
      `type` of a party, `href` of an import and `param-id` of a set-parameter of `modify`. No object variant of the
      JSON Schema lists them in `required`. The contract follows the metaschema: an object without one of them does
      not conform to the schema.
    reason: >-
      NIST generates the JSON Schema from the metaschema, so the metaschema states the intent. A binding that applies
      only the JSON Schema accepts a party without a `uuid`, which no index of parties can hold.
    upstream: https://github.com/usnistgov/OSCAL/issues/2312
    status: open

  - id: D-031
    requirements: [PRS-033]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - schema: "#/definitions/Base64Datatype/pattern"
    follows:
      - url: https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd
      - url: https://www.rfc-editor.org/rfc/rfc4648#section-4
    difference: >-
      The JSON Schema pattern of `Base64Datatype` accepts a value that is not a valid encoding, such as `QQ` and
      `abc`. The XSD datatype restricts `xs:base64Binary`, and both descriptions name RFC 4648. The contract follows
      the XSD and RFC 4648: a value is a valid encoding of RFC 4648, Section 4, with its padding and with pad bits of
      zero.
    reason: >-
      Bindings that apply only the pattern accept a value that bindings that apply RFC 4648 reject. The XSD reading
      is also the reading of D-020 for `StringDatatype`.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that the JSON Schema pattern of
      `Base64Datatype` accepts a value that is not valid by RFC 4648.
    status: open

  - id: D-032
    requirements: [CNS-010]
    kind: fills-silence
    oscal-release: 1.2.3
    nist-source:
      - constraint: oscal-metadata-location-address-country-regex
      - constraint: oscal-metadata-link-resource-fragment-datatype
    follows: []
    difference: >-
      The regex of these two `matches` constraints has no `^` and no `$`, and NIST does not say whether a value must
      match the regex in full or only in part. CNS-010 requires a match of the full value, so `USA` fails the country
      constraint.
    reason: >-
      A binding that searches for the regex in the value accepts `USA`, and a binding that matches the full value
      rejects it. The country field holds an ISO 3166-1 alpha-2 code, which has two letters.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that NIST does not state whether a
      `matches` regex applies to the full value.
    status: open

  - id: D-033
    requirements: [CNS-015]
    kind: fills-silence
    oscal-release: 1.2.3
    nist-source:
      - constraint: oscal-index-inventory-item-responsible-party-party-uuid
      - constraint: oscal-metadata-action-name-index-metadata-party-uuid
      - constraint: oscal-implemented-requirement-index-metadata-party-uuid
    follows: []
    difference: >-
      The key field `party-uuid` of these three `index-has-key` constraints can select more than one child, and NIST
      does not say which value is the key. CNS-015 gives each value one key, and one failure for each key that is
      not in the index.
    reason: >-
      A binding that checks only the first value and a binding that checks each value give different results for a
      responsible party with an unknown second party.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that NIST does not state the key of a
      key field that selects several values.
    status: open
```

D-029 has no `constraints` block. Reason: [STO-098] allows one item for each constraint, and D-012
already names the three date constraints. The manifest entries keep the `departure` `D-012`, and
the `difference` of D-029 names them. Because D-029 has no `corrected` item, [STO-090] does not
require an issue URL, so `upstream: none` is valid.

Edit two entries, and change no other member:

1. `D-008`: append the `url`
   `https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd` to
   `nist-source`. Set `difference` to: "The pattern of `uri-reference` in
   `metaschema-datatypes.xsd` rejects only the empty string, a value with white space at an end and
   a line break. The pattern of `uri` accepts `http://a b`. PRS-017 requires the productions
   `URI-reference` and `URI` of RFC 3986, which allow no white space and allow an empty
   `URI-reference`. The contract accepts the empty string. The four constraints on `uri-reference`
   select no empty value, so they cannot fail." (445 characters). Source: the analysis comment of
   #313, item 5.
2. `D-012`: set `difference` to: "The leap-year branch of the two definitions and of the date
   datatypes of `metaschema-datatypes.xsd` groups `19|2[0-9](...)` as `19` or `2[0-9](...)`, so the
   patterns reject 29 February of 1904 to 1996. The contract accepts those dates, for the two
   datatypes and for the three `matches` constraints that use the XSD patterns. The same grouping
   makes the bare `19` a valid year, so the patterns accept `19-02-29` and `19-02-29T00:00:00Z`.
   The contract rejects both." (463 characters). Set `reason` to: "NIST confirmed the defect on
   metaschema#849, and metaschema-xslt#125 reports it too. The correction changes no other value
   than the 24 leap days and the two values with the year `19`." Source: the analysis comment of
   #313, item 3.

In `openspec/oscal-classification.yaml`, `PRS-032` and `PRS-033` get `true`, and `CNS-010` leaves
`missing-source`, because it gets a `Source:` line. PRS-028 then has the `departures`
`["D-012", "D-029"]`, so [PRS-030] still gives `D-012` for `19-02-29T00:00:00Z`.

### D7. The corpus

1. `npm run corpus:cases` regenerates the constraint inputs from the corrected schema ([D1]). The
   cases `parse/constraint/oscal-component-implementation-point-value`,
   `parse/constraint/oscal-index-metadata-location-uuid-defined-component` and
   `parse/constraint/oscal-component-inherited-uuid-value-datatype-defined-component` then list no
   failure of `oscal-component-prop-name` and `oscal-metadata-prop-name-values`. The case
   `parse/constraint/oscal-component-prop-physical-location` lists no failure of a prop-name list.
2. In `documents/resolution/profile-fragments.json`, remove the resources 7 and 8 and the imports
   10 and 11. Remove the cases `resolve-import/base64-without-padding` and
   `resolve-import/base64-pad-bits`. In each case that names an import from 12 to 18 of the file,
   subtract 2 from the index. The two values move to the parse cases of item 5.
3. Offsets ([PRS-028]). Each input is a copy of the named base file with one edit:

   | Case | Input | Base and edit | Requirements |
   |---|---|---|---|
   | `round-trip/offset-minus-0230` | `documents/valid/offset-minus-0230.json` | `documents/valid/minimal-catalog.json`, `last-modified` `2026-07-01T12:00:00-02:30` | `PRS-028.09` |
   | `round-trip/offset-plus-1345-date` | `documents/valid/offset-plus-1345-date.json` | `documents/valid/leap-day-date.json`, `date-authorized` `2026-07-01+13:45` | `PRS-028.10` |
   | `round-trip/offset-minus-1400` | `documents/valid/offset-minus-1400.json` | `minimal-catalog.json`, `last-modified` `2026-07-01T12:00:00-14:00` | `PRS-028.11` |
   | `parse/offset-plus-1430` | `documents/invalid/offset-plus-1430.json` | `minimal-catalog.json`, `last-modified` `2026-07-01T12:00:00+14:30` | `PRS-028.12` |
   | `round-trip/leap-day-offset` | `documents/valid/leap-day-offset.json` | `minimal-catalog.json`, `last-modified` `1996-02-29T00:00:00-02:30` | `PRS-028.13` |

   The parse case has one failure at `$['catalog']['metadata']['last-modified']` and no
   `expected-departures`, because the schema as NIST writes it also rejects the value.
4. Required flags ([PRS-032]). Each parse case has one failure at the object and the
   `expected-departures` `D-030` at that location:

   | Case | Input | Base and edit | Location |
   |---|---|---|---|
   | `parse/party-without-uuid` | `documents/invalid/party-without-uuid.json` | `minimal-catalog.json`, `metadata.parties` `[{"type": "person"}]` | `$['catalog']['metadata']['parties'][0]` |
   | `parse/party-without-type` | `documents/invalid/party-without-type.json` | `minimal-catalog.json`, `metadata.parties` `[{"uuid": "00000000-0000-4000-8000-000000000101"}]` | `$['catalog']['metadata']['parties'][0]` |
   | `parse/parameter-without-id` | `documents/invalid/parameter-without-id.json` | `documents/valid/catalog.json`, the control `$['catalog']['groups'][0]['groups'][0]['controls'][0]` gets the parameter `{"label": "x"}` before its two parameters | `$['catalog']['groups'][0]['groups'][0]['controls'][0]['params'][0]` |
   | `parse/import-without-href` | `documents/invalid/import-without-href.json` | `documents/valid/profile.json`, `imports` `[{"include-all": {}}]` | `$['profile']['imports'][0]` |
   | `parse/set-parameter-without-param-id` | `documents/invalid/set-parameter-without-param-id.json` | `profile.json`, `modify.set-parameters` `[{"values": ["x"]}]`, and `modify.alters` unchanged | `$['profile']['modify']['set-parameters'][0]` |
   | `parse/assessment-subject-without-type` | `documents/invalid/assessment-subject-without-type.json` | `documents/valid/assessment-plan.json`, `assessment-subjects` `[{"include-all": {}}]` | `$['assessment-plan']['assessment-subjects'][0]` |

   The requirements of the cases are `PRS-032.01` to `PRS-032.06`, in this order. The element case `element/parameter-without-id` validates
   `elements/parameter-without-id.json`, `{"label": "x"}`, against the element type `parameter`,
   with `expected-valid` false and the location `$[0]` (`PRS-032.07`). When a base file has no
   member that the edit names, the edit adds it.
5. Base64 ([PRS-033]): `documents/invalid/base64-without-padding.json` and
   `documents/invalid/base64-pad-bits.json` are copies of `minimal-catalog.json` with
   `back-matter.resources` `[{"uuid": "00000000-0000-4000-8000-000000000102", "base64": {"value": "QQ"}}]`
   and the value `QR==`. Their parse cases have one failure at
   `$['catalog']['back-matter']['resources'][0]['base64']['value']` with the `expected-departures`
   `D-031`. `documents/valid/base64-padded.json` holds the value `QQ==`, and its round-trip case is
   `round-trip/base64-padded`.
6. Each new document gets an entry in `corpus/1.2.3/document-register.yaml` with `origin: written`,
   a `use` and, for an invalid document, a `fault` that names the edit.

### D8. The self-tests

1. `datatype-rules.ts`: `correctDatePattern` on each of the two JSON patterns and the four XSD
   patterns; the accepted and rejected values of [D2]; a throw for a pattern without the offset
   branch; `correctRequiredFlags` adds each member to both branches, creates the `required` list for a
   branch that has none, appends to an existing list, and throws for a branch that already requires
   the member; `decodeBase64` with the five values of the current REF-007 self-tests,
   named `PRS-033: ...`; `correctBase64` throws for a definition with a `format`.
2. `check-constraint-exclusions.ts`: a corrected item for `oscal-component-prop-name` passes, and a
   corrected `allowed-values` constraint without an item fails.
3. `constraints.ts`: `STO-107.03: ...` and `STO-107.04: ...`, and `STO-126.01: ...` to
   `STO-126.05: ...`, each on the generated entries and on `selected` of the reference evaluator,
   as the STO-091 tests do; and the two manifest entries hold the values of [D5] after the NIST
   values.

### D9. CNS-015 keeps no Source line

A `Source:` line would make the description of CNS-015 longer than 500 characters ([Context](#context)
item 12), and the specs rule forbids trimming an existing requirement for length. CNS-015 stays on
`missing-source`, which [STO-102] allows. D-033 records the silence, and [STO-103] needs only the
value `true`. CNS-010 gets the line `Source: NIST metaschema, `matches` constraints. NIST sets no
rule for a pattern that matches a part of the value.`, the form of [REF-008].

### D10. REF-007 loses two scenarios

A parsed document holds only valid base64 values ([PRS-033]), so REF-007.03 and REF-007.04 cannot
occur. The sync leaves them out of the main spec, and `openspec/spec-ids.yaml` retires them with
`replaced_by` `PRS-033.01` and `PRS-033.02`. The delta then drops them, as the tenet-audit-t9
change did for STO-070. The renamed titles of PRS-028 and STO-107 change their anchors, so the link
definition of PRS-028 in `openspec/specs/profile-resolution/spec.md` changes with the sync.
`docs/oscal-departures.md` and `corpus/1.2.3/README.md` are generated.

### D11. Upstream reports

D-028 cites [usnistgov/OSCAL#2328], which the maintainer opened from
`upstream-issue-prop-names.md`. The bot account first posted the same text as
usnistgov/OSCAL#2327, and the maintainer closes #2327 as a duplicate of #2328. D-030 cites
[usnistgov/OSCAL#2312]. For D-029, D-031, D-032 and D-033, a task writes
`upstream-reports.md` in the change directory with one draft report for each. No task posts them,
because the maintainer posts upstream reports under the maintainer's own account. After a report
exists, a later change sets the `upstream` of its entry.

### D12. VERSION stays `0.14.0+oscal.1.2.3`

The latest release is `v0.13.0+oscal.1.2.3`, and `VERSION` is one minor step above it. [PRS-032]
and [PRS-033] reject input that a binding accepts today. Before 1.0, a minor increment allows a
break ([STO-001]), and changes between two releases share one increment.

## Error handling

| Operation | Failure | Kind | Result |
|---|---|---|---|
| `correctDatePattern` | a branch occurs 0 or 2+ times | fatal | `Error` with the branch name, the count and 60 characters of the pattern; the script exits 1 |
| `correctRequiredFlags` | pointer, `anyOf`, property absent; member already required; `$comment` present | fatal | `Error` with the pointer and the member |
| `correctBase64` | definition absent, or it has a `format` | fatal | `Error` with the definition name |
| `Generator.select()` | an addition of [D5] already in the NIST values, or no constraint with the `id` and definition | fatal | `GenerationError` with the constraint and the value |
| `exclusions:check` | a corrected `allowed-values` constraint without an item | check failure | a `[corrected]` message that names the constraint |

A silent no-op would keep a correction after NIST fixes the source, so each correction throws.

## Risks / Trade-offs

1. [The regenerated constraint inputs change other expected failures] → `npm run corpus:cases`
   writes the expected failures from the reference evaluator, and `corpus:check` and
   `constraints:check` compare both evaluators.
2. [A binding that compiles the JSON Schema must add the six flags, the base64 rule and the offset
   branch itself] → the ledger entries and the corpus cases state each rule. The manifest carries
   the list and pattern corrections.
3. [Ajv keeps `parentSchema` by reference, and a new Ajv version could copy it] → the corpus cases
   of [D7] item 4 check the departure, so a broken row fails `corpus:check`.

## Migration Plan

After the release, each binding gets a pin-move issue that names D-028 to D-033 and the new
corpus cases.

[#313]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/313
[analysis comment]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/313#issuecomment-8043123332
[decision comment]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/313#issuecomment-8045308610
[usnistgov/OSCAL#2312]: https://github.com/usnistgov/OSCAL/issues/2312
[usnistgov/OSCAL#2328]: https://github.com/usnistgov/OSCAL/issues/2328
[D1]: #d1-one-function-corrects-the-schema-at-each-site
[D2]: #d2-the-date-patterns-get-a-second-branch-correction
[D3]: #d3-the-required-flags
[D4]: #d4-the-base64-rule
[D5]: #d5-the-closed-prop-name-lists
[D9]: #d9-cns-015-keeps-no-source-line
[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-a-pattern-gives-the-same-result-in-each-regex-engine
[PRS-013]: ../../specs/document-parsing/spec.md#requirement-prs-013-the-root-key-selects-the-document-type-of-the-parse-failures
[PRS-014]: ../../specs/document-parsing/spec.md#requirement-prs-014-a-distinguishing-property-selects-the-nested-union-branch-of-parse-failures
[PRS-019]: ../../specs/document-parsing/spec.md#requirement-prs-019-a-date-time-value-matches-the-grammar-of-rfc-3339
[PRS-021]: ../../specs/document-parsing/spec.md#requirement-prs-021-a-fault-of-the-schema-has-the-location-of-its-failing-node
[PRS-028]: specs/document-parsing/spec.md#requirement-prs-028-a-date-pattern-accepts-a-leap-day-from-1904-to-1996-and-each-offset-up-to-14-hours
[PRS-030]: ../../specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure
[PRS-032]: specs/document-parsing/spec.md#requirement-prs-032-an-object-holds-each-flag-that-the-metaschema-requires
[PRS-033]: specs/document-parsing/spec.md#requirement-prs-033-a-base64-value-is-a-valid-encoding-of-rfc-4648
[REF-007]: ../../specs/reference-resolution/spec.md#requirement-ref-007-the-bytes-of-a-candidate-are-its-content
[REF-008]: ../../specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink
[CNS-008]: ../../specs/constraint-validation/spec.md#requirement-cns-008-an-allowed-values-entry-checks-the-value-against-its-applicable-set
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-012]: ../../specs/contract-store/spec.md#requirement-sto-012-the-contract-store-checks-the-queries-against-a-reference-evaluator
[STO-077]: ../../specs/contract-store/spec.md#requirement-sto-077-the-contract-store-checks-the-matches-entries-that-the-evaluator-rejects
[STO-090]: ../../specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-091]: ../../specs/contract-store/spec.md#requirement-sto-091-the-manifest-entry-of-a-corrected-constraint-removes-the-fragment-prefix
[STO-096]: ../../specs/contract-store/spec.md#requirement-sto-096-the-identifier-of-a-ledger-entry-is-permanent
[STO-098]: ../../specs/contract-store/spec.md#requirement-sto-098-no-two-constraint-items-name-the-same-constraint
[STO-102]: ../../specs/contract-store/spec.md#requirement-sto-102-the-list-of-requirements-without-a-source-line-does-not-get-longer
[STO-103]: ../../specs/contract-store/spec.md#requirement-sto-103-an-open-ledger-entry-names-only-requirements-that-oscal-defines
[D7]: #d7-the-corpus
[CNS-010]: specs/constraint-validation/spec.md#requirement-cns-010-a-matches-entry-checks-the-full-value-against-its-pattern
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
