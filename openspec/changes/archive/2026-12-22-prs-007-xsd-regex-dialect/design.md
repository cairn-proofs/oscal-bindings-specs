# Design

## Context

See [proposal.md, Why](proposal.md#why) for the problem and
[proposal.md, The decision](proposal.md#the-decision) for the chosen dialect. This design covers
how the contract store states and checks the XSD reading.

The current state, checked against the repository:

1. The vendored JSON Schema holds ten distinct `pattern` values. Three of them hold a token that
   the dialect changes: `^\S(.*\S)?$` (`StringDatatype`), `^.+@.+$` (`EmailAddressDatatype`) and
   `^[a-zA-Z][a-zA-Z0-9+\-.]+:.+$` (`URIDatatype`). The token pattern
   `^(\p{L}|_)(\p{L}|\p{N}|[.\-_])*$` uses `\p{L}` and `\p{N}`. No pattern holds `\d`, `\w`, `\i`,
   `\c` or a class subtraction.
2. Five Ajv instances compile the vendored schema. Each instance but `writtenAjv` compiles it
   after `correctDatePatterns`:
   1. `loadSchema` in `scripts/check-corpus.ts`: the validator of the contract (`ajv`) and the
      validator of the schema as NIST writes it (`writtenAjv`, no `format` check). PRS-030 compares
      the faults of the two. `scripts/coverage-faults.ts` calls `loadSchema`.
   2. `schemaValidator` in `scripts/constraints-docs.ts`. `scripts/evaluate-content.ts` calls it.
   3. `schemaProblem` in `scripts/profile-resolver.ts`.
   4. `documentValidator` in `scripts/yaml-reader.ts`. `scripts/reference-resolver.ts` calls it.

   Each instance has the default option `unicodeRegExp: true`, so Ajv reads each pattern as an
   ECMA-262 regular expression with the `u` flag.
3. The constraint manifest and the shipped evaluator already use the XSD reading.
   `scripts/constraints-regex.ts` writes `\S` as `[^ \t\n\r]` (`NO_WHITE_SPACE`), and four entries
   of `manifest/1.2.3/constraints.json` hold `[^ \t\n\r](.*[^ \t\n\r])?`. `docs/evaluator.md`,
   "Supported patterns", says that `.` passes each character but LF and CR. Neither changes.
4. `openspec/oscal-departures.yaml` holds 19 entries, `D-001` to `D-019`. `PRS-007` is on the
   `missing-source` list of `openspec/oscal-classification.yaml` and has the value `true`.
5. No corpus input holds U+00A0, U+FEFF, U+3000, U+000B or U+2028, or a CR inside a string value.

## Goals / Non-Goals

**Goals:**

1. [PRS-007] states the XSD reading as a rule that a binding can apply in any regex engine.
2. The corpus states the result of the six values of the proposal for each binding.
3. The store checkers give the results that the corpus states.

**Non-Goals:**

1. A general XSD regex engine. The store translates only the tokens that the rule names.
2. A change to the constraint manifest, to the evaluator or to `docs/evaluator.md`.
3. The Unicode version of `\p{L}` and `\p{N}`.

## Decisions

### D1. PRS-007 states the meaning of each token, and keeps its title and its scenarios

The requirement lists the meaning of `\s`, `\S`, `.`, `\p{L}` and `\p{N}` in the XSD reading. A
binding can then build an equivalent pattern in any engine without an XSD library. The alternative,
a reference to the regular expression appendix of XML Schema Part 2, makes each binding read a
standard of about 30 pages for five tokens.

The title "A pattern gives the same result in each regex engine" stays true, so the change uses
`MODIFIED` and not `RENAMED`. PRS-007.01 and PRS-007.03 stay unchanged: the rules of the spec
config forbid a rename or a removal of a scenario in place. The new scenarios are PRS-007.04 to
PRS-007.06, because PRS-007.03 is the highest live or retired scenario of PRS-007.

The `Source:` line is `Source: NIST metaschema-datatypes.xsd.`, because the contract follows that
source (CONTRIBUTING.md, "Find OSCAL facts", step 5.1: one line that points to NIST).

CR is in `\s` because the XSD pattern decides and the datatype prose does not (decision comment of
issue 290, rule item 3).

### D2. The store checkers read each pattern through one Ajv `RegExpEngine`

`scripts/datatype-rules.ts` gets the export `xsdRegExp`, an Ajv `RegExpEngine`
(`(pattern: string, flags: string) => RegExp`, with the string property `code`). Each of the five
Ajv instances of the context gets the option `code: { regExp: xsdRegExp }`. Ajv calls the engine
once for each distinct pattern when it compiles the schema.

`xsdRegExp(pattern, flags)` returns `new RegExp(toEcmaPattern(pattern), flags)`. The exported
function `toEcmaPattern(pattern)` reads the pattern from left to right and keeps one state, inside
or outside a character class:

| Token | Outside a class | Inside a class |
|---|---|---|
| `\s` | `[\t\n\r ]` | `\t\n\r ` |
| `\S` | `[^\t\n\r ]` | Error |
| `.` | `[^\n\r]` | `.` (a literal) |
| `\d`, `\D`, `\w`, `\W`, `\i`, `\I`, `\c`, `\C` | Error | Error |
| `-[` (a class subtraction) | not a token | Error |
| `\p{...}`, `\P{...}` and each other escape | unchanged | unchanged |
| `[` | starts a class | unchanged |
| `]` | unchanged | ends the class |
| Each other character | unchanged | unchanged |

`^` and `$` stay. The JSON Schema writes them as anchors, and ECMA-262 without the `m` flag reads
them as the start and the end of the string. The `u` flag from Ajv stays, so `\p{L}` and `\p{N}`
keep their Unicode meaning. PRS-007 states this as rule item 4: `^` and `$` match only at the start
and at the end of the string. A trailing LF (`ab` followed by U+000A) is a value that engines with a
`$` that matches before a final LF (Python `re`, Java, .NET) accept unless the binding anchors with
`\z` or an equivalent. The corpus holds no case for it, because the decision of issue 290 lists
the six values and the cases of D6. A binding follows rule item 4 without a case of the corpus.

The alternatives:

1. Rewrite the `pattern` strings of the parsed schema, as `correctDatePatterns` does. This is
   rejected. A `pattern` error then names the translated text in `params.pattern`, and the
   messages of the checkers no longer show the NIST pattern. Each caller must also walk the whole
   schema.
2. A regex library with an XSD mode. No library in `package.json` reads XSD regular expressions,
   and a new dependency for five tokens does not meet tenet 3.

`correctDatePatterns` stays and runs before the compile. The date patterns hold no token of the
table, so the PRS-028 row of `CONTRACT_RULES`, which compares `params.pattern` with the corrected
text, still matches.

### D3. The validator of the schema as NIST writes it uses the same reading

`writtenAjv` in `loadSchema` also gets `code: { regExp: xsdRegExp }`. PRS-030 compares the
contract with "the vendored schema as NIST writes it, without the `format` keyword". After this
change, [PRS-007] defines what a NIST pattern matches, so the pattern as NIST writes it has the XSD
reading. A binding that implements PRS-030 has one reading of each pattern. With the ECMA-262
reading in `writtenAjv`, a fault of a contract rule at a value with U+2028 would carry no departure
in the store and a departure in a binding. The comment of `loadSchema` changes from "the vendored
schema with no change" to "the vendored schema with no correction, in the XSD reading of PRS-007".

PRS-030 gets a MODIFIED block in the delta: it states that the schema as NIST writes it is read with
each pattern in the reading of PRS-007, and the scenario PRS-030.08 gives `a`, U+000D, `b` no
departure. Without it, a binding that reads "as NIST writes it" with its own engine accepts the
value and attaches `D-020` to it, and the case `parse/string-interior-carriage-return` fails for a
reason that no spec text shows. `PRS-030.07` is the highest scenario of PRS-030.

The XSD reading of each vendored pattern accepts each value that the ECMA-262 reading accepts,
because the XSD sets of `\S` and `.` hold the ECMA-262 sets. So the dialect adds no fault, and
`CONTRACT_RULES` gets no row for PRS-007.

### D4. Error handling of the translation

`toEcmaPattern` throws an `Error` for each token that the table marks "Error". The message names
the token, its index and the first 60 characters of the pattern, for example
`the pattern holds \d at 3, which PRS-007 gives no meaning: ^[0-9]\d...`. The error is fatal. Ajv
calls the engine during the compile, so the error goes out of `ajv.getSchema` or `ajv.compile`, and
the script stops with a non-zero exit code and the message. No vendored pattern of release 1.2.3
throws. A new OSCAL release with such a token then fails each check until a person gives the token
a meaning in PRS-007. This is the same rule as `correctLeapYears`: a silent pass would apply a
reading that the contract does not state.

`new RegExp` can throw a `SyntaxError` for a pattern that ECMA-262 cannot read. The engine does not
catch it. Ajv already gives the same error today.

### D5. The ledger entry D-020

`openspec/oscal-departures.yaml` gets this entry after `D-019`:

```yaml
  - id: D-020
    requirements: [PRS-007]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - schema: "#/definitions/StringDatatype/pattern"
      - url: https://json-schema.org/draft-07/json-schema-validation
    follows:
      - url: https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd
    difference: >-
      The NIST sources disagree on the regex dialect of a pattern. The JSON Schema declares draft-07, which says that
      a pattern SHOULD be valid ECMA-262. The datatypes XSD holds the pattern of `StringDatatype` as an XSD regular expression, which the JSON Schema repeats with anchors. The
      contract follows the XSD reading, in which `\s` is TAB, LF, CR and SPACE, and `.` is each character except LF
      and CR. ECMA-262 rejects five values of `StringDatatype` that the XSD reading accepts, such as U+00A0, `a`.
    reason: >-
      Each regex engine reads `\s`, `\S` and `.` in its own way, so bindings that follow their engines give different
      results for the same value. The XSD reading is also the reading of the constraint manifest and of the shipped
      evaluator.
    upstream: https://github.com/usnistgov/metaschema/issues/325
    status: open
```

The `difference` has 499 characters and the `reason` 232, under the limit of 500 of the ledger
schema. The `follows` URL is the upstream of the vendored datatypes XSD
(CONTRIBUTING.md, "Know the sources", tier A). `PRS-007` leaves the `missing-source` list and keeps
the value `true`. The list gets shorter, which STO-102 permits.

### D6. The corpus cases

Each new document is written for the corpus and starts from the minimal catalog of
`documents/invalid/uri-no-path-after-scheme.json` (uuid `2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a10`,
title `Minimal catalog`, `last-modified` `2024-01-02T03:04:05Z`, `version` `1.0`, `oscal-version`
`1.2.3`). A party is `{ "uuid": "9d8c7b6a-5e4f-4a3b-8c2d-1e0f9a8b7c65", "type": "person",
"email-addresses": [...] }`. A property has the `ns` `https://example.org/ns`, so the OSCAL
`allowed-values` constraints of the property `name` do not apply. The files write each test
character as a JSON escape, for example `\u00a0`.

| File | Values | Case |
|---|---|---|
| `documents/valid/xsd-white-space.json` | Five properties of the metadata with the `name` and `value` pairs `no-break-space` `\u00a0a`, `byte-order-mark` `\ufeffa`, `ideographic-space` `\u3000a`, `line-tabulation` `\u000ba` and `line-separator` `a\u2028b`. One party with the email address `a\u2028b@example.org` | `round-trip/xsd-white-space`, `document-type` `catalog`, `expected` `expected/xsd-white-space.json`, requirements `PRS-007.04`, `PRS-007.05` |
| `documents/invalid/string-interior-carriage-return.json` | The `version` of the metadata is `a\rb` | `parse/string-interior-carriage-return`, location `$['catalog']['metadata']['version']`, requirements `PRS-007.06` |
| `documents/invalid/email-interior-carriage-return.json` | One party with the email address `a\rb@example.org` | `parse/email-interior-carriage-return`, location `$['catalog']['metadata']['parties'][0]['email-addresses'][0]`, requirements `PRS-018` |
| `documents/invalid/uri-interior-carriage-return.json` | One property `{ "name": "x", "ns": "ab:c\rd", "value": "v" }` | `parse/uri-interior-carriage-return`, location `$['catalog']['metadata']['props'][0]['ns']`, requirements `PRS-017` |
| `documents/invalid/uri-interior-line-separator.json` | One property `{ "name": "x", "ns": "ab:c\u2028d", "value": "v" }` | `parse/uri-interior-line-separator`, location `$['catalog']['metadata']['props'][0]['ns']`, `expected-departures` `D-008` at that location, requirements `PRS-007`, `PRS-017`, `PRS-030` |

Each `parse` case has `expected-category` `parse-error`, `expected-min-failures` 1,
`expected-max-failures` 1 and the one location of the table. Each case has a `notes` text that
starts with "Written for this corpus for issue 290." The URI scheme `ab` has two letters, because
the URI pattern needs two or more characters before the colon.

The results of the four `parse` cases:

1. `a\rb` fails the pattern of `StringDatatype`, in both validators. No departure.
2. `a\rb@example.org` fails the email pattern, the pattern of `StringDatatype` and the `email`
   format (PRS-018). The validator of the schema as NIST writes it also rejects it at that
   location. No departure.
3. `ab:c\rd` fails the URI pattern and the `uri` format. The validator of the schema as NIST writes
   it also rejects it. No departure.

Only `parse/string-interior-carriage-return` tests the rule `.` and `\S` for CR, and PRS-007.06
names only that input. The email and the URI input of results 2 and 3 fail for another reason
too: the `email` format rejects each character from U+0000 to U+001F, and RFC 3986 allows no CR in
a URI. A binding that reads `.` in its own engine still rejects both inputs at the same location.
So the two cases carry `PRS-018` and `PRS-017`, and a `notes` sentence that the contract and the
schema as NIST writes it reject the same value. The U+2028 cases of the table show the `.` rule.
4. `ab:c\u2028d` matches the URI pattern in the XSD reading and fails the `uri` format of PRS-017,
   because RFC 3986 permits no character outside ASCII. Only a contract rule rejects it, so the
   fault carries `D-008`, the first departure of PRS-017 (D3). The case shows that the store reads
   `.` in the URI pattern in the XSD reading. With the ECMA-262 reading the fault carries no
   departure.

`corpus/1.2.3/document-register.yaml` gets one entry for each file, with `use`, `origin: written`
and, for an invalid file, `fault`. The round-trip case goes after `round-trip/leap-day-date-time`
in `cases.json`, and the four `parse` cases go after `parse/email-delete-character`.

### D7. `VERSION` stays `0.14.0+oscal.1.2.3`

The latest release tag is `v0.13.0+oscal.1.2.3`, and `VERSION` holds `0.14.0+oscal.1.2.3`. At
major 0, a minor increment is a breaking increment (STO-029), and changes between two releases
share one increment (CONTRIBUTING.md, "Version", item 2). So each kind that a reviewer can give
this change, a break, an addition or a fix, needs no other edit of `VERSION`. The reviewer confirms
the kind in the review of the pull request.

### D8. The self-test of the translation

`scripts/datatype-rules.ts` gets a function `selfTestXsdPatterns`, and `selfTest` adds its
failures. Each check name starts with `PRS-007:`. The checks:

1. Each row of the table of D2 gives the stated output or the stated error.
2. The pattern of `StringDatatype` of the vendored schema, through `xsdRegExp` with the flag `u`,
   gives the six results of the proposal.
3. The email pattern accepts `a\u2028b@example.org` and rejects `a\rb@example.org`. The URI pattern
   accepts `ab:c\u2028d` and rejects `ab:c\rd`.
4. An Ajv instance with `code: { regExp: xsdRegExp }` compiles the whole vendored schema with no
   error.
5. The error message of a pattern with `\d` names the token, the index and the pattern.

### D9. A draft of the upstream comment, which a person posts

The change writes the comment for
[usnistgov/metaschema#325](https://github.com/usnistgov/metaschema/issues/325) to
`openspec/changes/prs-007-xsd-regex-dialect/upstream-comment.md`. No task posts it, and no task
runs a `gh` command that writes to another repository. A maintainer reads the draft in the pull
request and posts it by hand. Reason: a comment in a NIST repository is outside this repository,
and the maintainer chose to post it in person.

The draft is GitHub Markdown, in this order:

1. One sentence: the contract of the OSCAL bindings must give one result for each OSCAL pattern,
   and the two NIST sources read `StringDatatype` in different ways.
2. The two quotes of [proposal.md, The sources](proposal.md#the-sources), items 1 and 2, each with
   its link at the tag: draft-07 section 6.3.3, and `metaschema-datatypes.xsd` of metaschema
   `v0.9.1` with the pattern `\S(.*\S)?` and the text "Whitespace is: U+9, U+10, U+32 or
   [ \n\t]+".
3. The table of the six values of [proposal.md, Why](proposal.md#why), with the four columns
   JavaScript, Python, Go and the XSD reading.
4. The choice of the contract: the four items of the rule of
   [proposal.md, The decision](proposal.md#the-decision).
5. One request: that NIST state the dialect of the patterns of the JSON Schema.

The draft does not link an issue or a pull request of a binding.

## Testability

1. Unit: the self-test of D8 runs with `npm run datatype-rules:self-test`, with no network.
2. Integration: `npm run corpus:check` runs the five new cases against the store validators, and
   checks the expected departures. `npm run coverage:check` counts the corpus cases of PRS-007.04
   to PRS-007.06.
3. A binding runs the same five cases. The corpus is the only check that the contract store has of
   the reading of a binding.

## Risks / Trade-offs

1. [A binding that reads the patterns as ECMA-262 fails the new cases after its pin move] → The
   proposal marks the change as breaking, and each binding gets a pin-move issue after the release.
2. [A future OSCAL release adds a token that the table does not name] → `toEcmaPattern` throws
   (D4), so the store checks fail until PRS-007 names the token.
3. [`\p{L}` and `\p{N}` depend on the Unicode version of the engine] → The proposal leaves this
   out. The new cases use no letter or digit outside ASCII in a token.
