# Design

## Context

See [proposal.md, Why](proposal.md#why) for the problem of #302. The facts that shape the design:

1. [PRS-015] makes a parse operation report a parse error for a document that conforms to the
   schema and fails the constraint manifest. The error carries one structured entry for each
   failure, and [PRS-029] adds the departure of the manifest entry.
2. [PRS-010] makes a binding document each of its limits with the operations that the limit
   applies to. "A parse operation" there is an operation of `document-parsing`, or an operation
   that the contract defines through one.
3. YAML support is optional ([YML-001]). `openspec/conditional-requirements.yaml` lists YML-002 to
   YML-010, and the binding checker in `scripts/traceability.ts` refuses the status `not-offered`
   for each conditional YAML requirement except YML-007 when the record cites a YAML requirement.
4. The corpus names one operation for each parse operation: `parse`, `parse-file`, `parse-typed`
   and their `yaml-` forms (`corpus/1.2.3/README.md`, "Operation list"). `scripts/check-corpus.ts`
   proves each case with the vendored schema, the reference YAML reader and the reference
   constraint evaluators (`CorpusConstraints.ofDocument`).
5. The issue decisions: one operation that returns the document and the failures from one call
   (not a decode and a check), a report form for each JSON and each YAML parse operation, and a
   requirement that every binding implements.

## Goals / Non-Goals

**Goals:**

1. A requirement for the JSON report forms that applies to every binding, and a conditional
   requirement for the YAML report forms.
2. Corpus cases that prove each testable scenario, and a corpus checker that proves the cases.

**Non-Goals:**

1. A change to `Parse`, the typed parsers, the validity check ([ERR-002]), the command-line
   validator or the document facade ([FAC-003]).
2. A filter of failures by level. The manifest holds only ERROR and CRITICAL entries, so such a
   filter gives the caller no choice.
3. A change to the evaluator, the manifest, the templates or the binding checker.

## Decisions

### D1 One requirement for the JSON report forms

[PRS-031] defines a report form of each JSON parse operation: [PRS-001], [PRS-002] and the eight
typed parsers of [PRS-003]. One call returns the typed document and the structured entries. The
requirement goes in `document-parsing`, because a report form is a parse operation in the sense of
[PRS-010]. Then [PRS-010], [PRS-020], [PRS-023], [PRS-026] and [PRS-027] apply to it with no new
text.

1. One operation and not a decode and a check: the decision of #302, because a caller then cannot
   skip the check by mistake.
2. A report form of each JSON and YAML parse operation: the decision of #302 for the parse
   operations of the problem statement.
3. Every binding implements PRS-031: the decision of #302, because tenet 2 gives consumers in
   every language the same capabilities.

Alternative: one requirement for the JSON and the YAML forms. Rejected, because a binding can omit
YAML as a whole ([YML-001]), and a conditional requirement states a feature that a binding omits
as a whole ([SRF-016]). PRS-031 would then be partly conditional.

### D2 A conditional requirement for the YAML report forms

[YML-012] makes each YAML parse operation that a binding offers ([YML-005], [YML-006] and the
optional [YML-007]) have a report form. Each YAML report form parses as its YAML parse operation
does, with the report form of PRS-031 in place of the JSON parse operation. This follows the
pattern of YML-005 to YML-007, which define the YAML operations through the JSON operations.

YML-012 is conditional, as YML-002 to YML-010 are ([YML-001], [STO-087]). It is not an exception
of the kind that YML-007 is: a binding that offers YAML offers the report forms of its YAML parse
operations. `scripts/traceability.ts` already refuses `not-offered` for YML-012 in such a binding,
because YML-012 is conditional and is not YML-007. No change to the binding checker is necessary.

### D3 PRS-015 keeps its text

PRS-031 states the exception: [PRS-015] does not apply to a report form. In its place the report
form returns the typed document and one structured entry of PRS-015 for each failure. The text of
PRS-015 does not change, because the analysis comment of #302 keeps it, and the exception sits in
PRS-031 only. PRS-031 also requires the returned document to be the value that the parse operation
returns for the same input when it meets the manifest. The `expected` check of [D5] enforces it,
and PRS-031.13 is its scenario.

The contract states no form of the result. A binding can return a list of entries next to the
document, or the document and a parse error value that holds the entries. Tenet 2 gives the idiom
of the language to the binding, and the analysis comment of #302 states the same.

### D4 Rules, limits and errors of a report form

A report form applies the rules of its parse operation. So it gives the same parse error, not-found
condition, read error or type mismatch as its parse operation for each input that a rule other
than PRS-015 rejects. The error is the error of [ERR-001] in the idiom of the binding, and
[PRS-027] gives it the version property as for any parse error.

A limit of [PRS-010] applies to a report form only when the binding documents it for the report
form. A binding can thus apply an entry limit of [PRS-012] to `Parse` and not to the report form.
The analysis comment of #302 states this, and PRS-010 already requires it. PRS-031.12 shows it.

A typed report form returns the wrapper of its type ([PRS-003]). For a document of another type
that conforms to the schema, it reports the type mismatch. PRS-031.11 tests it with a profile that
meets the manifest. The order of the type check and the constraint check for a document of another
type that also fails a constraint is the order of the typed parser. PRS-031 adds no rule for it.

### D5 Six corpus operations

The corpus gets one operation for each report form. The names follow the existing operations:

| Operation | Report form of | `input-form` | `document-type` | `expected-category` |
|---|---|---|---|---|
| `parse-report` | [PRS-001] | `bytes` | No | `parse-error` |
| `parse-report-file` | [PRS-002] | None | No | `not-found`, `read-error` |
| `parse-report-typed` | [PRS-003] | None | Yes | `document-type-mismatch` |
| `yaml-parse-report` | [YML-005] | `bytes` | No | `parse-error` |
| `yaml-parse-report-file` | [YML-006] | None | No | `not-found` |
| `yaml-parse-report-typed` | [YML-007] | None | Yes | `document-type-mismatch` |

The categories follow `parse`, `parse-file`, `parse-typed`, `yaml-parse-file` and
`yaml-parse-typed`. `yaml-parse-report-file` has `not-found` only, because YML-006 names no other
category.

A case of these operations has exactly one of these expected results:

1. `expected-constraints` and `expected`. The list can be empty. An object of the list can hold
   `departure`, as in a `parse` case. The runner gives the input to the report form. The report
   form must return a document and the structured entries. The triples of `id`, location and
   departure of the entries must equal the list, as multisets. The canonical form of the
   serialized document must be the same bytes as `expected`. For a typed operation, the document
   must be of `document-type`.
2. `expected-category`. The report form must report the category and return no document.

A runner that offers YAML and no typed YAML parser skips `yaml-parse-report-typed`, as it skips
`yaml-parse-typed`.

Alternative: one operation `parse-report` with `input-form` `path` for the file form and
`document-type` for the typed form. Rejected, because the corpus has one operation for each
parse operation, and a runner then reports a case as not run by its operation alone.

### D6 The corpus checker

The changes to `scripts/check-corpus.ts`:

1. A constant `REPORT_OPERATIONS` with the six names, appended to `OPERATIONS`. `INPUT_FORMS`
   gets `parse-report: ["bytes"]` and `yaml-parse-report: ["bytes"]`.
2. An exported pure function `reportCaseProblem(c: Case, twins: Set<string>): string | undefined`
   for the field rules of a report case. `twins` is the set of the `expected` files of the
   `round-trip` cases and of the JSON report cases. The function returns a message for each of
   these faults, else `undefined`:
   1. The case has both or neither of `expected-constraints` and `expected-category`.
   2. The case has `expected-constraints` and no `expected`, or `expected-category` and
      `expected`.
   3. A typed case has no `document-type`, or another case has one.
   4. The category is not one of the table of [D5] for the operation.
   5. A YAML case has an `expected` that is not in `twins`.
3. `expectedConstraintsProblem` gets `allowEmpty` and `allowDeparture` true for a report case.
   The rule that names the operations with `expected-constraints` adds the report operations.
4. `expectations().expectFailures` compares departures for a `parse` case and for a report case.
5. `documentInput` returns the document and `expected-constraints` (or `[]`) for a report case
   whose input conforms to the schema: a JSON report case reads the input as a `parse` case does,
   and a YAML report case reads it as a `yaml-parse-typed` case does. Then
   `scripts/coverage-faults.ts` selects the report cases with no change of its own.
6. A `case` block in `main` for each operation proves the case:
   1. A JSON case with `expected-constraints`: the input is UTF-8 JSON and conforms to the
      schema. `constraints.ofDocument` gives the listed failures. The canonical form of the input
      text is the content of `expected`. `--write` writes `expected` unless a `round-trip` case
      owns it.
   2. A YAML case with `expected-constraints`: the reference YAML reader accepts the input, and
      `constraints.ofDocument` of its value gives the listed failures. The canonical form of the
      JSON text of the reader is the content of `expected`. `--write` writes nothing.
   3. A typed case with `expected-constraints`: the document has the root key `document-type`.
   4. A `parse-report` case with `parse-error`: the input is not UTF-8 (then `input-form` is
      `bytes`), is not JSON, or `validateDocument` rejects it. A `yaml-parse-report` case with
      `parse-error`: the reference YAML reader rejects the input.
   5. A file case with a category: `parseFileProblem` with `parse-file` for
      `parse-report-file` and `yaml-parse-file` for `yaml-parse-report-file`. Such a case does
      not add its input to the used files.
   6. A typed case with `document-type-mismatch`: the input conforms to the schema, fails no
      entry, and `typeMismatch` gives no message.
7. The header comment gets check 26 for the report cases, and the comment of `documentInput`
   names the report operations.

Each fault calls `fail(c.id, message)`. The message names the rule, as the other checks do. The
check prints each failure and exits with 1 at the end. No fault stops the check early. A self-test
covers each rule of item 2, the new forms of item 1, and the arguments of item 3. The cases of
[D8] prove items 4 to 6 in `npm run corpus:check`.

STO-112 names the `parse` cases. The checker also compares the departures of the report cases,
because `corpus/1.2.3/README.md` states the field for them. STO-112 does not change. STO-074 reads
the `parse` cases and the valid documents, so its input set stays at 274 inputs.

### D7 Corpus documents

`corpus/1.2.3/documents/invalid/catalog-controls-without-statement.json` is this catalog:

```json
{
  "catalog": {
    "uuid": "6f1d3c52-8a47-4e0b-9c2d-5b7e1a3f9d20",
    "metadata": {
      "title": "Catalog with controls without a statement",
      "last-modified": "2024-01-02T03:04:05Z",
      "version": "1.0",
      "oscal-version": "1.2.3"
    },
    "controls": [
      { "id": "ac-1", "title": "Control one" },
      { "id": "ac-2", "title": "Control two" }
    ],
    "back-matter": {
      "resources": [
        {
          "uuid": "6f1d3c52-8a47-4e0b-9c2d-5b7e1a3f9d21",
          "props": [
            { "name": "published", "value": "zz-invalid", "ns": "http://csrc.nist.gov/ns/oscal" }
          ]
        }
      ]
    }
  }
}
```

It conforms to the vendored schema. `CorpusConstraints.ofDocument` gives exactly three failures:

| `id` | Location | `departure` |
|---|---|---|
| `oscal-catalog-control-require-statement-when-appropriate` | `$['catalog']['controls'][0]` | None |
| `oscal-catalog-control-require-statement-when-appropriate` | `$['catalog']['controls'][1]` | None |
| `oscal-back-matter-resource-prop-published-datatype` | `$['catalog']['back-matter']['resources'][0]['props'][0]['value']` | `D-012` |

`corpus/1.2.3/documents/invalid/yaml-catalog-controls-without-statement.yaml` is its YAML twin:

```yaml
catalog:
  uuid: 6f1d3c52-8a47-4e0b-9c2d-5b7e1a3f9d20
  metadata:
    title: Catalog with controls without a statement
    last-modified: "2024-01-02T03:04:05Z"
    version: "1.0"
    oscal-version: 1.2.3
  controls:
    - id: ac-1
      title: Control one
    - id: ac-2
      title: Control two
  back-matter:
    resources:
      - uuid: 6f1d3c52-8a47-4e0b-9c2d-5b7e1a3f9d21
        props:
          - name: published
            value: zz-invalid
            ns: http://csrc.nist.gov/ns/oscal
```

The reference YAML reader reads it as a value whose canonical form is the canonical form of the
JSON catalog. Both documents were checked with the reference evaluator and the reader before this
design. The expected file of both is
`corpus/1.2.3/expected/catalog-controls-without-statement.json`, which `npm run corpus:write`
writes from the JSON document.

Each document gets an entry in `corpus/1.2.3/document-register.yaml` with `origin: written`, a
`use` that names the report forms, and a `fault` that names the three failures.

### D8 Corpus cases

| `id` | `input` | Form or type | Expected | `requirements` |
|---|---|---|---|---|
| `parse-report/constraint-failures` | JSON document of [D7] | None | The three failures | `PRS-031.01`, `PRS-031.02`, `PRS-031.13` |
| `parse-report/constraint-failures-bytes` | JSON document of [D7] | `bytes` | The three failures | `PRS-031.04` |
| `parse-report/conformant` | `documents/valid/catalog.json` | None | `[]`, `expected/catalog.json` | `PRS-031.03` |
| `parse-report/unknown-field-top` | `documents/invalid/unknown-field-top.json` | None | `parse-error` | `PRS-031.07` |
| `parse-report/not-json` | `documents/invalid/not-json.json` | None | `parse-error` | `PRS-031.08` |
| `parse-report/oscal-version-major-2` | `documents/invalid/oscal-version-major-2.json` | None | `parse-error` | `PRS-031.09` |
| `parse-report-file/constraint-failures` | JSON document of [D7] | None | The three failures | `PRS-031.05` |
| `parse-report-file/missing-file` | `documents/does-not-exist.json` | None | `not-found` | `PRS-031.06` |
| `parse-report-typed/constraint-failures` | JSON document of [D7] | `catalog` | The three failures | `PRS-031.10` |
| `parse-report-typed/wrong-document-type` | `documents/valid/profile.json` | `catalog` | `document-type-mismatch` | `PRS-031.11` |
| `yaml-parse-report/constraint-failures` | YAML document of [D7] | None | The three failures | `YML-012.01` |
| `yaml-parse-report/constraint-failures-bytes` | YAML document of [D7] | `bytes` | The three failures | `YML-012.02` |
| `yaml-parse-report/unknown-field` | `documents/invalid/yaml-unknown-field.yaml` | None | `parse-error` | `YML-012.03` |
| `yaml-parse-report-file/constraint-failures` | YAML document of [D7] | None | The three failures | `YML-012.04` |
| `yaml-parse-report-file/missing-file` | `documents/does-not-exist.yaml` | None | `not-found` | `YML-012.05` |
| `yaml-parse-report-typed/constraint-failures` | YAML document of [D7] | `catalog` | The three failures | `YML-012.06` |
| `yaml-parse-report-typed/wrong-document-type` | `documents/valid/profile.yaml` | `catalog` | `document-type-mismatch` | `YML-012.07` |

Each case with the three failures has `expected` `expected/catalog-controls-without-statement.json`
and the three objects of [D7], with `"departure": "D-012"` on the third. Each case has `notes` that
name the rule. The cases go at the end of `cases.json`, in the order of the table. The corpus then
has 617 cases.

`documents/valid/catalog.json`, `documents/valid/profile.json` and `documents/valid/profile.yaml`
conform to the schema and fail no entry: the `round-trip`, `parse-typed` and `yaml-parse-typed`
cases already prove it.

### D9 Records

1. `openspec/spec-ids.yaml`: `next: 32` for `PRS` and `next: 13` for `YML`, in the sync commit.
   YML-011 is a retired identifier, so YML-012 is the next free one.
2. `openspec/conditional-requirements.yaml`: `YML-012` after `YML-010`.
3. `openspec/oscal-classification.yaml`: `PRS-031: false` after `PRS-030` and `YML-012: false`
   after `YML-010`. A report form is an API of the contract, as PRS-015 and YML-005 are, which
   have `false`. So neither requirement needs a `Source:` line.
4. `openspec/scenario-checks.yaml`: `by-design` reasons for PRS-031.12 and YML-012.08, the two
   scenarios that no store script can observe. The reasons use the text of PRS-012.04 and
   YML-007.02.
5. Generated: `openspec/requirements.json` with 177 requirements, and `openspec/coverage.json`
   with `965 scenarios: 868 checked, 97 by-design, 0 gap`. Before the change the counts are 175
   requirements and `944 scenarios: 849 checked, 95 by-design, 0 gap`.

### D10 Sync order and commits

The sync is by hand. PRS-031 goes at the end of `openspec/specs/document-parsing/spec.md`, after
PRS-027, because it cites PRS-026 and PRS-029 and a requirement cites only requirements above it.
YML-012 goes at the end of `openspec/specs/yaml-documents/spec.md`, after YML-010, because it cites
YML-005 to YML-007.

The checker of [D6] goes in a first commit, because it passes with no report case. The second
commit holds the sync, the ledger, the requirement index, the conditional list, the
classification, the scenario checks, the corpus documents and cases, and the coverage. The corpus
cases cite PRS-031 and YML-012, so `npm run corpus:check` passes only after the sync. The new
scenarios need the cases or a `by-design` reason, so `npm run coverage:check` passes only after
the cases. `CONTRIBUTING.md`, "Change a requirement", puts the index and the coverage in the
commit that adds the requirements.

### D11 Version

`VERSION` stays `0.14.0+oscal.1.2.3`. A new requirement is an addition, and the unreleased version
already has a minor increment over the last tag `v0.13.0+oscal.1.2.3` ([STO-001]).

## Risks / Trade-offs

1. [Each binding gets two requirements to implement, and its badge shows a lower implemented share
   until it does.] → The issue decision accepts this. Each binding gets an issue after the
   release ([tasks.md, Workflow follow-up](tasks.md#workflow-follow-up)).
2. [A YAML report case points at the expected file of a JSON case, so a change to the JSON
   document breaks the YAML cases.] → The check fails and names the case. This proves that the
   YAML report form gives the result of the JSON report form, as YML-005.02 does for the parse
   operation.
3. [The contract states no form of the result, so two bindings return the entries in different
   shapes.] → Tenet 2 gives the shape to the binding. The corpus compares the entries, not the
   shape.

## Migration Plan

No migration. `Parse` and each other operation keep their behavior. A binding adds the report
forms after it moves its pin to the release.

[D5]: #d5-six-corpus-operations
[D6]: #d6-the-corpus-checker
[D7]: #d7-corpus-documents
[D8]: #d8-corpus-cases
[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[ERR-002]: ../../specs/error-model/spec.md#requirement-err-002-a-non-raising-validity-check-is-available
[FAC-003]: ../../specs/document-facade/spec.md#requirement-fac-003-the-facade-can-be-built-from-text-bytes-or-a-file
[PRS-001]: ../../specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes
[PRS-002]: ../../specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path
[PRS-003]: ../../specs/document-parsing/spec.md#requirement-prs-003-typed-parsers-return-the-matching-document-type-or-report-a-type-mismatch
[PRS-010]: ../../specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses
[PRS-012]: ../../specs/document-parsing/spec.md#requirement-prs-012-a-parse-error-carries-each-entry-or-100-entries-or-more
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-020]: ../../specs/document-parsing/spec.md#requirement-prs-020-a-json-object-has-no-two-members-with-the-same-key
[PRS-023]: ../../specs/document-parsing/spec.md#requirement-prs-023-a-json-string-has-no-lone-surrogate-escape
[PRS-026]: ../../specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-027]: ../../specs/document-parsing/spec.md#requirement-prs-027-a-parse-error-carries-the-version-property-of-another-release
[PRS-029]: ../../specs/document-parsing/spec.md#requirement-prs-029-a-constraint-failure-carries-the-departure-of-its-manifest-entry
[PRS-031]: specs/document-parsing/spec.md#requirement-prs-031-a-report-form-of-a-parse-operation-returns-the-document-and-its-constraint-failures
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-087]: ../../specs/contract-store/spec.md#requirement-sto-087-the-requirement-index-marks-each-conditional-requirement
[YML-001]: ../../specs/yaml-documents/spec.md#requirement-yml-001-yaml-support-is-optional-and-a-binding-that-offers-it-conforms-in-full
[YML-005]: ../../specs/yaml-documents/spec.md#requirement-yml-005-parse-an-oscal-document-from-yaml-text-or-bytes
[YML-006]: ../../specs/yaml-documents/spec.md#requirement-yml-006-parse-an-oscal-document-from-a-yaml-file-path
[YML-007]: ../../specs/yaml-documents/spec.md#requirement-yml-007-a-typed-yaml-parser-behaves-as-a-typed-json-parser
[YML-012]: specs/yaml-documents/spec.md#requirement-yml-012-each-yaml-parse-operation-has-a-report-form
