# Proposal

## Why

[Issue #171](https://github.com/cairn-proofs/oscal-bindings-specs/issues/171) asks what a binding
does with a document whose `metadata/oscal-version` is not the release of the binding ([VER-002]).
No requirement reads `oscal-version` at parse time. A binding for 1.2.3 parses a 2.0.0 document as
if it were 1.2.3. When the document fails, the caller sees a generic parse error. When it passes,
the caller cannot see that the versions differ.

The [decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/171#issuecomment-7711808336)
sets one principle: the contract does not specify a format that NIST does not require. The
[defect comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/171#issuecomment-7711976937)
finds that [PRR-027] breaks this principle. It reports a resolution error for an `oscal-version`
that is not `MAJOR.MINOR.PATCH`, for example `1.0.0-rc2`. NIST gives `1.0.0-milestone1` as an
example value of the field. Both rules need one definition of the major number, so one change
holds both (decision 10).

## What Changes

1. A new requirement [PRS-025] defines the declared version of a document and the major number of
   a value. The major number is the integer of the leading ASCII digits, so `10.0.0` has the major
   number 10. A value such as `abc` has no major number. The `oscal-version` of a `revisions` entry
   is not the declared version.
2. **BREAKING.** A new requirement [PRS-026] makes a parse report a parse error when the major
   number of the declared version differs from the major number of the active release. The fault
   is a fault of the schema, with one structured entry at the `oscal-version` value. A value with
   no major number is accepted. The validity check returns false. The text states that NIST sets
   no such rule and that the contract sets it.
3. A new requirement [PRS-027] states when a parse error carries a new portable property, the
   version property. A parse error carries it when the declared version is not the same text as
   the active release. The property holds the declared version and the active release.
4. [ERR-010] names the version property in its list of properties. [ERR-002] names the rule of
   [PRS-026] in its definition of a conformant document.
5. **BREAKING.** [PRR-027] compares only values that are three decimal numbers with no leading
   zero, separated by `.`. It skips each other value, and reports no error for it. When no value is comparable, the
   result is the active release. [PRR-027.04] changes from a resolution error to a resolved
   catalog.
6. [PRR-041] uses the major number of [PRS-025]. When the parse of an imported document fails (other than for a
   limit of [PRS-010], a duplicate key or a lone surrogate) and its major number differs, the operation reports the resolution error, not the parse error. The
   text states that NIST says SHOULD and that the contract makes it a SHALL.
7. The corpus gets parse cases for the rejected and the accepted values, a new case field for the
   version property, and changed cases for [PRR-027.04] and [PRR-041].
8. The reference resolvers and the corpus checker apply the new rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-parsing`: the new requirements [PRS-025] (the declared version and its major
   number), [PRS-026] (the parse rule) and [PRS-027] (the version property).
2. `error-model`: [ERR-010] lists the version property. [ERR-002] names the rule of [PRS-026] in
   its definition of a conformant document.
3. `profile-resolution`: [PRR-027] skips a value that it cannot compare, with the changed scenario
   [PRR-027.04] and the new scenarios `PRR-027.05` to `PRR-027.07`. [PRR-041] uses the major number of [PRS-025]
   and gives the resolution error for an imported document of another major version, with the
   new scenarios [PRR-041.02] to `PRR-041.05`.

## Impact

1. `openspec/specs/document-parsing/spec.md`, `openspec/specs/error-model/spec.md` and
   `openspec/specs/profile-resolution/spec.md`: the requirements above, at the sync.
2. `scripts/`: a new module for the declared version and its major number. `check-corpus.ts`,
   `reference-resolver.ts` and `profile-resolver.ts` use it.
3. `corpus/1.2.3/`: new documents and cases, the new case field `expected-version-property`, the
   changed cases `resolve-profile/version-bad` and `resolve-profile/major`, the changed input
   `rp-profile-major.json`, and the README.
4. `openspec/requirements.json` and `openspec/coverage.json`: regenerated.
5. `openspec/spec-ids.yaml`: `next` for `PRS` goes from 25 to 28, in the sync commit.
6. `VERSION` stays `0.13.0+oscal.1.2.3`. The change is a break ([STO-001.03]), and `0.13.0` is not
   released yet.
7. Bindings: each binding applies the parse rule, the version property, and the changed
   [PRR-027] and [PRR-041]. Each binding runner reads the new case field. That work goes to the
   tracker of each binding after the release, through the pin-move issue.

[VER-002]: ../../specs/schema-versioning/spec.md#requirement-ver-002-a-binding-is-generated-from-exactly-one-active-oscal-release
[STO-001.03]: ../../specs/contract-store/spec.md#scenario-sto-00103-stricter-parse-rule-or-changed-error-category-is-a-break
[PRS-010]: ../../../specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses
[PRS-025]: specs/document-parsing/spec.md#requirement-prs-025-the-declared-version-and-its-major-number
[PRS-026]: specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error
[PRS-027]: specs/document-parsing/spec.md#requirement-prs-027-a-parse-error-carries-the-version-property-of-another-release
[ERR-002]: specs/error-model/spec.md#requirement-err-002-a-non-raising-validity-check-is-available
[ERR-010]: specs/error-model/spec.md#requirement-err-010-an-error-can-carry-portable-properties
[PRR-027]: specs/profile-resolution/spec.md#requirement-prr-027-the-oscal-version-of-the-result
[PRR-027.04]: specs/profile-resolution/spec.md#scenario-prr-02704-a-version-that-is-not-numeric
[PRR-027.05]: specs/profile-resolution/spec.md#scenario-prr-02705-no-comparable-value
[PRR-041]: specs/profile-resolution/spec.md#requirement-prr-041-a-major-version-that-differs
[PRR-041.02]: specs/profile-resolution/spec.md#scenario-prr-04102-an-imported-document-of-another-major-version
