# Proposal

## Why

The tenet audit (#238, theme T5) found that the serialization and document-facade requirements
overlap (#252). It also found that some of them state structure that the OSCAL JSON Schema already
states.
Tenet 1 says that the contract does not restate standards, and tenet 3 asks for the smallest
durable change.

## What Changes

1. **BREAKING** SER-001 and SER-002 fold into SER-001. The folded rule says that the output of
   each serialization path conforms to the schema in `schemas/<release>/`. It applies to a
   document that conforms to the schema, and it adds no duty to validate a document on
   serialization. SER-002 retires, and its two scenarios move to SER-001 as SER-001.03 and
   SER-001.04. SER-001 gets a new title.
2. **BREAKING** SER-003 retires without a replacement. A difference in whitespace does not change
   a conformance result, so each binding chooses the whitespace of its output.
3. SER-004 and SER-005 stop copying the text of `docs/canonical-json.md` and point to it. SER-005
   keeps its own duty: serialization keeps the offset and each significant fraction digit of a
   datetime.
4. **BREAKING** FAC-001 and FAC-002 fold into FAC-001. The sentences that state the structure of
   the schema leave. The duty that the accessors do not fail for a validly parsed document stays.
   FAC-002 retires, and its two scenarios move to FAC-001 as FAC-001.03 and FAC-001.04.
5. FAC-003 points to PRS-001 and PRS-002, because construction of the facade only composes them.
6. YML-008 cites SER-001 and SER-005 and no longer cites SER-002 and SER-003.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `serialization`: SER-002 and SER-003 are removed. SER-001 holds the folded rule. SER-004 and
  SER-005 point to the canonical JSON document.
- `document-facade`: FAC-002 is removed. FAC-001 holds the folded rule. FAC-003 points to the
  parse operations.
- `yaml-documents`: YML-008 changes its citations.

## Impact

1. Specs: `openspec/specs/serialization/spec.md`, `openspec/specs/document-facade/spec.md` and
   `openspec/specs/yaml-documents/spec.md`. The Purpose of the serialization spec changes by hand.
2. Generated index: `openspec/requirements.json` loses SER-002, SER-003 and FAC-002 and gets the
   new title of SER-001. It then holds 185 requirements in place of 188.
3. Ledger: `openspec/spec-ids.yaml` gets three retired requirements and four retired scenarios
   with a `replaced_by`. The `next` numbers do not change.
4. `openspec/oscal-classification.yaml` loses SER-002, SER-003 and FAC-002. Its `missing-source`
   list loses SER-002. `openspec/scenario-checks.yaml` loses the `by-design` entries of SER-003,
   and the entry of SER-002.02 moves to SER-001.04. `openspec/coverage.json` is regenerated.
5. Corpus: nine cases in `corpus/1.2.3/cases.json` cite SER-002.01, FAC-002.01 or FAC-002.02 and
   get the new scenario identifiers. The generated `corpus/1.2.3/documents/valid/README.md`
   follows. No expected output and no input document changes.
6. One self-test fixture in `scripts/requirements.ts` stops citing FAC-002. No check changes what
   it checks. No manifest, schema, evaluator file or binding template changes.
7. Bindings: a break. A binding traceability record that cites SER-002, SER-003 or FAC-002 changes
   the citation. The ledger names the replacement of each. The binding gets the new text through
   the pin-move issue of the next release. `VERSION` stays `0.14.0+oscal.1.2.3`, the same release
   as the other tenet audit changes.
8. FAC-006 is not in this change (#247).
