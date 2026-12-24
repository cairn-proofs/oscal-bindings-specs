# Proposal

## Why

Issue [#313] lists nine gaps in the OSCAL 1.2.3 sources that the departure ledger
`openspec/oscal-departures.yaml` does not record. At some of these gaps the contract follows a
defective NIST source. At others the contract already departs from NIST, and no ledger entry says
so. The [analysis comment] and the [decision comment] of #313 decide each gap. Tenet 4 tells the
contract to close each gap by the intent of the standard now, and to report it upstream.

## What Changes

1. **Closed prop-name lists of components.** The manifest entry of the closed list
   `oscal-component-prop-name` of `defined-component` also allows the names
   `implementation-point`, `inherited-uuid` and `physical-location`. The manifest entry of
   `oscal-component-prop-name-values` of `system-component` also allows `physical-location`. The
   constraints on the values of these props then apply. A new ledger entry of the kind
   `corrects-defect` records the correction. Its upstream report is [usnistgov/OSCAL#2328].
2. **UTC offsets of a date and a date-time.** The patterns of `DateDatatype` and
   `DateTimeWithTimezoneDatatype`, and the three date `matches` constraints of the manifest, accept
   each offset from `-14:00` to `+14:00`. Examples: `-02:30` and `+13:45` become valid. `+14:30`
   stays invalid. A new ledger entry of the kind `corrects-defect` records the correction.
3. **Flags that the Metaschema requires.** Six flags are required in the Metaschema, and no object
   variant of the JSON Schema lists them as `required`. An object without one of them is a schema
   failure of the parse, at that object. Example: the party `{"type": "person"}` gives a parse
   error. A new ledger entry of the kind `chooses-between-sources` records that the contract
   follows the Metaschema and not the JSON Schema. Its upstream report is
   [usnistgov/OSCAL#2312].
4. **Base64 values.** A value of `Base64Datatype` must be a valid encoding of RFC 4648, Section 4,
   with its padding and with pad bits of zero. Parsing, element validation and the builders reject
   another value. Example: `QQ` and `abc` give a parse error, `QQ==` passes. A new ledger entry of
   the kind `chooses-between-sources` records that the contract follows the XSD and RFC 4648 and
   not the JSON Schema pattern.
5. **Reference resolution of a base64 object.** A parsed document holds only valid base64 values,
   so the reference error of [REF-007] for a value that does not decode can no longer occur. The
   rule and its two scenarios leave [REF-007]. Their two test values move to parse cases of the
   new base64 requirement.
6. **Key field that selects several values.** A new ledger entry of the kind `fills-silence`
   records the rule of [CNS-015] for the three `index-has-key` constraints whose key field
   `party-uuid` can select more than one child.
7. **Full match of a pattern.** A new ledger entry of the kind `fills-silence` records the rule of
   [CNS-010] for the two `matches` constraints whose regex has no anchors. [CNS-010] gets a
   `Source:` line.
8. **Text of two entries.** `D-012` also names `DateTimeWithTimezoneDatatype` and
   `19-02-29T00:00:00Z`. `D-008` also records that the XSD pattern of `uri-reference` rejects the
   empty string, which the contract accepts.
9. **No change for two gaps.** The missing peer uniqueness of `responsible-role` and
   `responsible-party` (item 7 of #313) and the unreachable constraint on
   `match-with-child-controls` (item 8) get no rule and no entry, as the analysis comment decides.
10. The vendored schema and metaschema files do not change.

Changes 2, 3 and 4 change the result of a parse for some inputs. Changes 3 and 4 make a binding
reject input that it accepts today. The project is before version 1.0, and `VERSION` is already
one minor step above the latest release, so `VERSION` does not change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-parsing`: [PRS-028] also corrects the offsets of the date patterns. New requirements
   for the six required flags and for base64 values. [PRS-016] names `Base64Datatype` with the
   datatypes that get a rule of the contract.
2. `reference-resolution`: [REF-007] loses the reference error for a base64 value that does not
   decode.
3. `constraint-validation`: [CNS-010] gets a `Source:` line.
4. `contract-store`: [STO-107] also corrects the offsets of the date `matches` entries. A new
   requirement for the names that the manifest entries of the two closed prop-name lists add.

## Impact

1. Bindings: each binding applies the corrected offsets and the two new parse rules. A binding that
   compiles the vendored JSON Schema adds the six `required` flags and the base64 rule to its own
   copy. A binding that reads the constraint manifest gets the corrected prop-name lists and the
   corrected date patterns from the manifest, with no code of its own.
2. Store tooling: `scripts/datatype-rules.ts`, the four scripts that compile the schema,
   `scripts/metaschema.ts`, `scripts/check-constraint-exclusions.ts`, `scripts/constraints-lib.ts`,
   `scripts/check-corpus.ts`, `scripts/reference-resolver.ts` and their self-tests.
3. Generated files: `manifest/1.2.3/constraints.json`, the generated corpus cases and expected
   outputs, `openspec/requirements.json`, `openspec/coverage.json` and the departure report in
   `docs/`.
4. Hand-edited files: `openspec/oscal-departures.yaml`, `openspec/oscal-classification.yaml`,
   `openspec/spec-ids.yaml`, `corpus/1.2.3/cases.json`, `corpus/1.2.3/document-register.yaml`, the
   corpus documents and `docs/constraint-manifest.md`.
5. NIST: [usnistgov/OSCAL#2328] reports the prop-name lists. Each new entry that no upstream issue
   covers gets a drafted report in the change directory.

[#313]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/313
[analysis comment]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/313#issuecomment-8043123332
[decision comment]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/313#issuecomment-8045308610
[usnistgov/OSCAL#2312]: https://github.com/usnistgov/OSCAL/issues/2312
[usnistgov/OSCAL#2328]: https://github.com/usnistgov/OSCAL/issues/2328
[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-028]: ../../specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
[REF-007]: ../../specs/reference-resolution/spec.md#requirement-ref-007-the-bytes-of-a-candidate-are-its-content
[CNS-010]: ../../specs/constraint-validation/spec.md#requirement-cns-010-a-matches-entry-checks-the-full-value-against-its-pattern
[CNS-015]: ../../specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[STO-107]: ../../specs/contract-store/spec.md#requirement-sto-107-the-manifest-entry-of-a-date-constraint-accepts-a-leap-day-from-1904-to-1996
