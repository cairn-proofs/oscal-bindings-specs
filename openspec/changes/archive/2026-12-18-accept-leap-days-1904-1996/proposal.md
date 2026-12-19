# Proposal

## Why

The vendored date pattern of OSCAL 1.2.3 rejects 29 February of the leap years 1904 to 1996, for
example `1996-02-29T00:00:00Z` (#243). In the leap-year branch, `19|2[0-9](...)` groups as `19` or
`2[0-9](...)`, so a year `19xx` never reaches the leap-year check. NIST agrees that this result is
a defect ([usnistgov/metaschema#849], [usnistgov/metaschema-xslt#125]). Tenet 4 tells the contract
to close the gap by the intent of the standard now, and not to wait for a NIST release. The
decision of #243 is option 2: correct only the leap-year branch.

## What Changes

1. A value of `DateTimeWithTimezoneDatatype` or `DateDatatype` that is 29 February of a leap year
   from 1904 to 1996 is valid. Parsing, element validation and the builders accept it.
   `1997-02-29T00:00:00Z` stays invalid.
2. The `matches` constraints that carry the same pattern accept the same leap days:
   `oscal-component-release-date-value-datatype`, `oscal-component-prop-isa-date-value-datatype`
   and `oscal-back-matter-resource-prop-published-datatype`. The generated constraint manifest
   carries the corrected pattern, and the reference evaluator of the store applies it.
3. The corpus gets the cases of the decision of #243. `1996-02-29T00:00:00Z` is valid for
   `DateTimeWithTimezoneDatatype`, `1996-02-29` is valid for `DateDatatype`, a `matches` constraint
   accepts a 1996 leap day, and `1997-02-29T00:00:00Z` stays invalid.
4. The store checker corrects its copy of the pattern for the `timestamp` of [PRR-001].
5. The departure ledger gets one entry of the kind `corrects-defect` for the correction.
6. The vendored schema and metaschema files do not change. They stay byte-for-byte copies of the
   NIST files.
7. The URI rules of [PRS-017] do not change. The email rule of [PRS-018] does not change. The
   design records the conflict between RFC 6531 and RFC 5322 for `EmailAddressDatatype`, because
   the requirements of document-parsing hold no `Source:` line for it.

The project is before version 1.0, so the release that holds this change can be any release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-parsing`: a new requirement for the leap-year correction of the patterns of
   `DateDatatype` and `DateTimeWithTimezoneDatatype`. [PRS-016] and [PRS-019] state that the
   correction applies.
2. `contract-store`: a new requirement for the corrected pattern in the `matches` entries of the
   constraint manifest and in the reference evaluator.

## Impact

1. Bindings: each binding accepts the leap days of 1904 to 1996 for the two datatypes and the three
   `matches` constraints. A binding that compiles the vendored JSON Schema applies the correction
   to its own copy of the pattern. A binding that reads the constraint manifest gets the corrected
   pattern from the manifest.
2. Store tooling: `scripts/datatype-rules.ts`, the scripts that compile the schema,
   `scripts/metaschema.ts` (the datatype pattern of a `matches` constraint) and
   `scripts/check-corpus.ts`.
3. Generated files: `manifest/1.2.3/constraints.json`, the generated corpus cases and expected
   outputs, `openspec/coverage.json`, `openspec/requirements.json` and the departure report in
   `docs/`.
4. Hand-edited files: `openspec/oscal-departures.yaml`, `openspec/oscal-classification.yaml` and
   `corpus/1.2.3/`.

[usnistgov/metaschema#849]: https://github.com/usnistgov/metaschema/issues/849
[usnistgov/metaschema-xslt#125]: https://github.com/usnistgov/metaschema-xslt/issues/125
[PRR-001]: ../../specs/profile-resolution/spec.md#requirement-prr-001-resolve-a-profile-to-a-catalog
[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-017]: ../../specs/document-parsing/spec.md#requirement-prs-017-a-uri-value-matches-the-grammar-of-rfc-3986
[PRS-018]: ../../specs/document-parsing/spec.md#requirement-prs-018-an-email-address-holds-no-control-character
[PRS-019]: ../../specs/document-parsing/spec.md#requirement-prs-019-a-date-time-value-matches-the-grammar-of-rfc-3339
