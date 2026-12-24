# Proposal

## Why

A caller cannot get the typed document of an input that conforms to the schema and fails the
constraint manifest (#302). [PRS-015] makes each parse operation report a parse error for such an
input, and the validity check gives only `false`. A consumer that reads OSCAL from its own users
must then reject the input or keep a second parser. Many constraint failures do not stop a reader
from using the document, for example a control with no `statement` part.

## What Changes

1. A new requirement [PRS-031] in `document-parsing` adds a report form of each JSON parse
   operation. These are parse from text or bytes ([PRS-001]), parse from a file path ([PRS-002])
   and the eight typed parsers ([PRS-003]). An input can fail only the constraint manifest. Then
   one call to the report form returns the typed document and the structured entries of
   [PRS-015]. A conformant input gives the document and no entries. Each other input gives the
   error of the parse operation. Examples are a schema fault, an input that is not JSON, a
   documented limit of the report form and another OSCAL major version.
2. A new requirement [YML-012] in `yaml-documents` adds a report form of each YAML parse operation
   that a binding offers. It is conditional, as the other YAML requirements are.
3. `openspec/conditional-requirements.yaml` lists YML-012. PRS-031 applies to every binding.
4. The corpus gets six operations, one for each report form, and 17 cases. The cases use one new
   JSON catalog and its YAML twin. Each gives two failures without a departure and one failure
   with a departure.
5. `scripts/check-corpus.ts` proves the new cases and gets a self-test for each new rule.
   `corpus/1.2.3/README.md` describes the new operations.

No existing requirement changes. `Parse`, the validity check and the command-line validator keep
their behavior. The manifest, the evaluator and the templates do not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-parsing`: adds PRS-031.
2. `yaml-documents`: adds YML-012.

## Impact

1. Specs: `openspec/specs/document-parsing/spec.md` and `openspec/specs/yaml-documents/spec.md`.
   The ledger `openspec/spec-ids.yaml` gets `next: 32` for `PRS` and `next: 13` for `YML`.
2. Generated records: `openspec/requirements.json` gets 2 requirements (175 to 177), and
   `openspec/coverage.json` gets 21 scenarios (944 to 965).
3. Hand-edited records: `openspec/conditional-requirements.yaml`,
   `openspec/oscal-classification.yaml` and `openspec/scenario-checks.yaml`.
4. Corpus: `corpus/1.2.3/cases.json` (600 to 617 cases), two documents in
   `corpus/1.2.3/documents/invalid/`, one expected file, `corpus/1.2.3/document-register.yaml`, the
   generated `README.md` indexes under `corpus/1.2.3/documents/` and `corpus/1.2.3/README.md`.
5. Tooling: `scripts/check-corpus.ts`.
6. Bindings: each binding must implement PRS-031, and each binding that offers YAML must implement
   YML-012. Until it does, its badge shows a lower implemented share. The Go binding changes its
   own requirement OPS-001.04 in its repository. `VERSION` stays `0.14.0+oscal.1.2.3`, because the
   unreleased version already has a minor increment over `v0.13.0+oscal.1.2.3`.

[PRS-001]: ../../specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes
[PRS-002]: ../../specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path
[PRS-003]: ../../specs/document-parsing/spec.md#requirement-prs-003-typed-parsers-return-the-matching-document-type-or-report-a-type-mismatch
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-031]: specs/document-parsing/spec.md#requirement-prs-031-a-report-form-of-a-parse-operation-returns-the-document-and-its-constraint-failures
[YML-012]: specs/yaml-documents/spec.md#requirement-yml-012-each-yaml-parse-operation-has-a-report-form
