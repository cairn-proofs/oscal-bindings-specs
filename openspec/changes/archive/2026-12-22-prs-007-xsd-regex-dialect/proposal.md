# Proposal

## Why

[PRS-007] requires the same match result as the OSCAL pattern for each string, but it names no
regex dialect. The two NIST sources read the same pattern in different ways, so two bindings give
different validity results for the same document
([issue 290](https://github.com/cairn-proofs/oscal-bindings-specs/issues/290)). NIST names no
dialect either ([usnistgov/metaschema#325](https://github.com/usnistgov/metaschema/issues/325) is
open), and the contract closes the gap now (tenets 1 and 4).

The pattern of `StringDatatype` is `^\S(.*\S)?$`. The issue tested six values with three engines:

| Value | JavaScript (`u` flag) | Python `re` | Go `regexp` | XSD reading |
|---|---|---|---|---|
| U+00A0, then `a` | rejects | rejects | accepts | accepts |
| U+FEFF, then `a` | rejects | accepts | accepts | accepts |
| U+3000, then `a` | rejects | rejects | accepts | accepts |
| U+000B, then `a` | rejects | rejects | accepts | accepts |
| `a`, U+000D, `b` | rejects | accepts | accepts | rejects |
| `a`, U+2028, `b` | rejects | accepts | accepts | accepts |

`StringDatatype` is the base of most OSCAL values. The corpus has no case with these values.

## The sources

The NIST sources disagree (CONTRIBUTING.md, "Find OSCAL facts", step 4.3):

1. Tier A, `schemas/1.2.3/oscal_complete_schema.json`: `"$schema":
   "http://json-schema.org/draft-07/schema#"`, and the pattern of `StringDatatype` is
   `^\S(.*\S)?$`. Tier B, the declared standard
   [JSON Schema draft-07 validation](https://json-schema.org/draft-07/json-schema-validation),
   section 6.3.3: the pattern "SHOULD be a valid regular expression, according to the ECMA 262
   regular expression dialect".
2. Tier A, `metaschema/1.2.3/metaschema-datatypes.xsd`, line 185: `<xs:pattern value="\S(.*\S)?">`
   in the `xs:simpleType` `StringDatatype`. Its documentation says: "Whitespace is: U+9, U+10, U+32
   or [ \n\t]+". In the regular expressions of XML Schema Part 2, `\s` is `[#x20\t\n\r]` and `.` is
   `[^\n\r]`.
3. Tier F: [usnistgov/metaschema#325](https://github.com/usnistgov/metaschema/issues/325) asks
   which dialect applies, and is open.

## The decision

The contract follows the XSD reading of each pattern
([decision comment of issue 290](https://github.com/cairn-proofs/oscal-bindings-specs/issues/290#issuecomment-7973752236)):

1. The pattern of `StringDatatype` comes from `metaschema-datatypes.xsd`. The JSON Schema repeats
   it with anchors. Draft-07 says only that a pattern SHOULD be valid ECMA-262.
2. The contract already reads patterns this way. The constraint manifest writes `StringDatatype` as
   `[^ \t\n\r](.*[^ \t\n\r])?`, and the shipped evaluator reads `.` as each character except LF and
   CR (`docs/evaluator.md`, "Supported patterns").

The rule:

1. `\s` is TAB, LF, CR and SPACE. `\S` is each other character.
2. `.` is each character except LF and CR.
3. For CR, the XSD pattern decides, not the prose of the datatype documentation. The pattern
   excludes CR from `\S`, and the prose lists only TAB, LF and SPACE.
4. `\p{L}` and `\p{N}` keep their meaning as Unicode property classes.

## What Changes

1. [PRS-007] names the XSD reading of `\s`, `\S`, `.`, `\p{L}` and `\p{N}`, and gets the line
   `Source: NIST metaschema-datatypes.xsd.` Three scenarios state the results for the six values,
   and for an email address and a URI with an interior CR or U+2028.
2. The ledger `openspec/oscal-departures.yaml` gets the entry `D-020` of the kind
   `chooses-between-sources`. It follows the XSD pattern and departs from the ECMA-262 reading of
   draft-07. PRS-007 leaves the `missing-source` list of `openspec/oscal-classification.yaml`.
3. The corpus gets one valid document and four invalid documents for the six values, and for an
   interior CR and U+2028 in an email address and a URI.
4. The store checkers read each pattern of the vendored schema in the XSD reading. Without this
   change, the corpus checker rejects the valid document, because Ajv reads the patterns as
   ECMA-262.
5. The change holds a draft of a comment for
   [usnistgov/metaschema#325](https://github.com/usnistgov/metaschema/issues/325), with the quotes
   of both sources, the six-value table and the choice of the XSD reading. A maintainer posts it
   by hand. No task writes to a repository other than this one.
6. **BREAKING** for a binding that reads the patterns as ECMA-262: the set of accepted values gets
   larger for the five values that the XSD reading accepts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-parsing`: [PRS-007] names the regex dialect of the OSCAL patterns and gets a `Source:`
  line and three scenarios. [PRS-030] states that the schema as NIST writes it is read with each
  pattern in the reading of PRS-007, with one scenario.

## Impact

1. Spec: `openspec/specs/document-parsing/spec.md`, [PRS-007].
2. Ledgers: `openspec/oscal-departures.yaml` and `openspec/oscal-classification.yaml`.
3. Generated files: `openspec/requirements.json`, `docs/oscal-departures.json`,
   `docs/oscal-departures.md`, `openspec/coverage.json`, and the corpus expected output and
   README files.
4. Corpus: `corpus/1.2.3/cases.json`, `corpus/1.2.3/document-register.yaml` and five new documents.
5. Store tooling: `scripts/datatype-rules.ts`, and the Ajv instances that compile the vendored
   schema in `scripts/check-corpus.ts`, `scripts/constraints-docs.ts`, `scripts/profile-resolver.ts`
   and `scripts/yaml-reader.ts`.
6. Version: `VERSION` holds `0.14.0+oscal.1.2.3`, a breaking increment above the latest release
   `v0.13.0+oscal.1.2.3`, so it stays. A reviewer confirms the kind of the change.
7. Bindings: a binding that reads the patterns as ECMA-262 gives other results after it moves its
   pin. Each binding gets a pin-move issue after the release. The edits of a binding are not in
   this change.
8. Upstream: `upstream-comment.md` in the change directory is the draft for
   usnistgov/metaschema#325.
9. Not in the change: the Unicode version that an engine uses for `\p{L}` and `\p{N}`. It was not
   probed.

[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-a-pattern-gives-the-same-result-in-each-regex-engine
[PRS-030]: ../../specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure
