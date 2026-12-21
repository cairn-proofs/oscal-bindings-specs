# Proposal

## Why

The tenet audit (#238) found two themes. In theme T1 (#248), the error-model capability states
rules again that document-parsing, document-facade and element-validation already state. In theme
T2 (#249), document-parsing states the schema again, or states one rule twice. Tenet 2 (govern only
what we must) and tenet 3 (smallest durable change) say that the contract keeps one statement of
each rule.

The archived change `2026-11-05-split-long-requirements` (design D5) gave each error category its
own requirement in error-model. This change moves each such rule to the requirement of the
operation that reports the error. That requirement already states the situation, and a binding
traces the operation to it. A rule in error-model then states the same situation a second time.
error-model keeps the taxonomy and the rules that no other capability owns.

One change carries both issues. #248 retires ERR-004, so the two issues edit PRS-001 and PRS-004
together (decision on #248). The tenet audit changes land before v1.0 in one release, so that each
binding remaps its traceability record one time.

## What Changes

1. **BREAKING** Retire ERR-003, ERR-004, ERR-005, ERR-006, ERR-007 and ERR-008. The requirement
   that owns each rule names the category of [ERR-001]:
   1. [PRS-006] and [PRS-022] own the structured entries of ERR-003. [ERR-017] cites [PRS-006].
   2. [PRS-001], [PRS-004], [PRS-010], [PRS-015], [PRS-020], [PRS-023] and the YAML requirements
      own the inputs of ERR-004. [PRS-001] gets the scenario "input that is not valid JSON is a
      parse error". [PRS-004] becomes the general rule "input that does not conform to the schema
      is a parse error".
   3. [PRS-003] owns ERR-005 and names the document-type mismatch category.
   4. [PRS-002] owns ERR-006, names the not-found category and gets the scenario "not-found is not
      a parse error". [CLI-003] and [ERR-012] cite [PRS-002].
   5. [FAC-004] owns ERR-007 and names the access-error category of [ERR-001].
   6. [ELV-003] owns ERR-008. It already names the unknown-element-type category.
2. **BREAKING** Fold ERR-014, ERR-015 and ERR-016 into [ERR-009]. [ERR-009] states the tree: the
   parent of the document-type mismatch category is the parse-error category, and no other category
   has a parent. Their three scenarios move to [ERR-009]. Five requirements of profile-resolution
   cite [ERR-001] in place of ERR-016.
3. [ERR-001]: each error situation maps to "the one most specific" category, not to "exactly one"
   category. No corpus result changes.
4. **BREAKING** Retire PRS-005, because [PRS-004] states the same rule.
5. [PRS-007]: keep only the rule that a consumer can observe. Remove the documented mapping and
   "document the deviation".
6. [PRS-008]: remove the sentence that rejects a datetime with no timezone, because it states the
   pattern again. [PRS-008] keeps the retention rule, because [FAC-007] cites it, and gets the
   scenario [PRS-008.02]. [SER-005] cites [PRS-008] in place of its copy of that rule.
7. [PRS-009]: keep only the retention of a value of an open enum. [STO-044] stops citing [PRS-009]
   for a closed enum.
8. Items 5, 6 and 7 remove the rules of four scenarios: PRS-007.02, PRS-008.01, PRS-009.01 and
   PRS-009.03. These scenarios leave the main specs in a step after the archive, because OpenSpec
   cannot remove a scenario from a modified requirement.
9. **BREAKING** Fold PRS-011 into [PRS-012], and PRS-024 into [PRS-014]. [ELV-004] stops citing
   PRS-011.
10. [PRS-015]: remove the text that states the `id` and the location of a constraint failure
    again, because [CNS-017] states them.
11. [PRS-026]: remove the false statement that a document of another major version does not
    conform to the schema. The schema gives `oscal-version` the type `StringDatatype`. The
    structured entry, its location and its departure do not change.

The change keeps ERR-011, ERR-012 and ERR-013 with their sentences "It is not a parse error", and
it keeps ERR-017 in error-model (decisions on #248).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `error-model`: [ERR-001], [ERR-009], [ERR-012] and [ERR-017] change. ERR-003 to ERR-008 and
  ERR-014 to ERR-016 are retired.
- `document-parsing`: [PRS-001], [PRS-002], [PRS-003], [PRS-004], [PRS-007], [PRS-008],
  [PRS-009], [PRS-012], [PRS-014], [PRS-015] and [PRS-026] change. PRS-005, PRS-011 and PRS-024
  are retired.
- `document-facade`: [FAC-004] names the access-error category of [ERR-001].
- `element-validation`: [ELV-004] cites only [PRS-012].
- `serialization`: [SER-005] cites [PRS-008] for the value that serialization writes.
- `command-line-validator`: [CLI-003] cites [PRS-002] for the not-found error.
- `profile-resolution`: [PRR-002], [PRR-004], [PRR-040], [PRR-041] and [PRR-042] cite [ERR-001]
  for the resolution-error category.
- `contract-store`: [STO-044] does not cite [PRS-009] for a closed enum.

## Impact

1. Bindings: a break. A binding traceability record that cites one of the 12 retired requirements
   remaps it to the requirement that owns its rule. The ledger gives each retired identifier its
   reason, and `replaced_by` where one requirement holds the rule. No behavior of a binding
   changes.
2. Contract store files: `openspec/spec-ids.yaml`, `openspec/requirements.json`,
   `openspec/oscal-classification.yaml`, `openspec/scenario-checks.yaml`, `openspec/coverage.json`
   and the `requirements` fields of `corpus/1.2.3/cases.json`.
3. No change to a script, the schema, the manifests, a corpus input, an expected output or the
   evaluator.
4. `VERSION` stays `0.14.0+oscal.1.2.3`.

[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[ERR-009]: ../../specs/error-model/spec.md#requirement-err-009-error-categories-form-a-tree
[ERR-012]: ../../specs/error-model/spec.md#requirement-err-012-a-path-that-cannot-be-read-is-a-read-error
[ERR-017]: ../../specs/error-model/spec.md#requirement-err-017-a-structured-entry-of-a-parse-error-can-carry-a-departure
[PRS-001]: ../../specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes
[PRS-002]: ../../specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path
[PRS-003]: ../../specs/document-parsing/spec.md#requirement-prs-003-typed-parsers-return-the-matching-document-type-or-report-a-type-mismatch
[PRS-004]: ../../specs/document-parsing/spec.md#requirement-prs-004-input-that-does-not-conform-to-the-schema-is-a-parse-error
[PRS-006]: ../../specs/document-parsing/spec.md#requirement-prs-006-schema-validation-failures-carry-structured-error-detail
[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-a-pattern-gives-the-same-result-in-each-regex-engine
[PRS-008]: ../../specs/document-parsing/spec.md#requirement-prs-008-parsing-keeps-the-instant-the-offset-and-the-fraction-digits-of-a-datetime
[PRS-008.02]: ../../specs/document-parsing/spec.md#scenario-prs-00802-a-datetime-keeps-seven-fraction-digits
[PRS-009]: ../../specs/document-parsing/spec.md#requirement-prs-009-parsing-keeps-a-value-of-an-open-enum-that-is-not-in-the-enum
[PRS-010]: ../../specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses
[PRS-012]: ../../specs/document-parsing/spec.md#requirement-prs-012-a-parse-error-carries-each-entry-or-100-entries-or-more
[PRS-014]: ../../specs/document-parsing/spec.md#requirement-prs-014-a-distinguishing-property-selects-the-nested-union-branch-of-parse-failures
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-020]: ../../specs/document-parsing/spec.md#requirement-prs-020-a-json-object-has-no-two-members-with-the-same-key
[PRS-022]: ../../specs/document-parsing/spec.md#requirement-prs-022-each-fault-of-the-selected-failures-gives-one-structured-entry
[PRS-023]: ../../specs/document-parsing/spec.md#requirement-prs-023-a-json-string-has-no-lone-surrogate-escape
[PRS-026]: ../../specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[FAC-004]: ../../specs/document-facade/spec.md#requirement-fac-004-the-assessment-period-accessor-is-restricted-to-assessment-plan-and-assessment-results
[FAC-007]: ../../specs/document-facade/spec.md#requirement-fac-007-the-bounds-of-the-assessment-period-are-datetime-values-ordered-by-instant
[ELV-003]: ../../specs/element-validation/spec.md#requirement-elv-003-an-unknown-element-type-is-reported-not-silently-accepted
[ELV-004]: ../../specs/element-validation/spec.md#requirement-elv-004-a-binding-can-limit-the-resources-that-element-validation-uses
[SER-005]: ../../specs/serialization/spec.md#requirement-ser-005-a-datetime-keeps-its-instant-and-offset
[CLI-003]: ../../specs/command-line-validator/spec.md#requirement-cli-003-the-exit-status-of-the-command-line-validator
[CNS-017]: ../../specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[PRR-002]: ../../specs/profile-resolution/spec.md#requirement-prr-002-the-resolved-catalog-is-schema-valid
[PRR-004]: ../../specs/profile-resolution/spec.md#requirement-prr-004-a-circular-import-is-a-resolution-error
[PRR-040]: ../../specs/profile-resolution/spec.md#requirement-prr-040-a-profile-that-the-chain-already-holds
[PRR-041]: ../../specs/profile-resolution/spec.md#requirement-prr-041-a-major-version-that-differs
[PRR-042]: ../../specs/profile-resolution/spec.md#requirement-prr-042-a-tracked-uri-of-the-chain
[STO-044]: ../../specs/contract-store/spec.md#requirement-sto-044-each-enum-site-is-a-named-type-marked-open-or-closed
