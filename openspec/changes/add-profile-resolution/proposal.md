# Proposal

## Why

The contract has no operation that resolves an OSCAL profile. A binding cannot turn a profile
and its imports into the catalog that NIST defines. Two bindings can then produce different
catalogs from the same profile. Reference resolution (#167, PR #177) now gives the rules for one
import. This change builds profile resolution on those rules (#161).

## What Changes

1. Add the `profile-resolution` capability, with the prefix `PRR`. A binding implements it.
2. Add one operation that resolves a profile to a catalog. It takes the profile, a base URI or none,
   a resolver of [REF-001], and a timestamp. It returns the resolved catalog. The operation is one
   contract. A binding implements all of it, or marks requirements `not-implemented` and records
   its expected failures ([SRF-016], [VER-007]). The contract defines no subset behavior.
3. Import phase: resolve a chain of profile imports, detect a cycle, and apply include-all,
   include-controls with `with-ids` or `matching`, exclude-controls, `with-child-controls`, and
   loose params.
4. Merge phase: keep duplicate controls, and apply the `flat`, `as-is` and `custom` structuring
   directives, custom groups, and `insert-controls` with its order. A `combine` object has no
   member in OSCAL 1.2.3 and does not change the result.
5. Modify phase: apply `set-parameter`, and `alter` with `add` (implicit and explicit binding) and
   `remove` (by-id, by-name, by-ns, by-class, by-item-name).
6. Final assembly: merge the back-matter with the `keep:always` rule, prune unused objects, and
   write the metadata. The operation returns a catalog that is schema-valid by construction. The
   catalog can be constraint-invalid, for example when `keep` holds two controls with one `id`.
7. Metadata contract. The `uuid` of the catalog is a UUIDv5 of the canonical resolved `catalog`
   object without its `uuid` member. The metadata holds exactly these members:
   1. `version`: copied from the profile.
   2. `oscal-version`: the NIST rule, capped at the active release of the binding.
   3. `last-modified`: the timestamp of the caller.
   4. `title`: copied from the profile.
   5. The `source-profile` link or prop. A `link` with `rel` `source-profile` and the base URI
      as `href` when the caller gives one. A `prop` with name `source-profile-uuid` and the
      `uuid` of the profile when the caller gives no base URI.
   6. Each role and party of an imported document with a `prop` of name `keep` and value
      `always`, copied as is.

   No other metadata copies.
8. **BREAKING** for each binding: [ERR-001] gets a new category, resolution error. A cycle, a
   result that is not schema-valid, an `oscal-version` that is not `MAJOR.MINOR.PATCH`, and a
   major version that differs report it.
9. Corpus: add the operation `resolve-profile`, its case fields, the input profiles and catalogs,
   the expected resolved catalogs, and a reference oracle that proves each case. A
   `resolve-profile` target is schema-valid. It can fail the constraint manifest.

## Capabilities

### New Capabilities

1. `profile-resolution`: the resolve operation, the three phases, the final assembly, the metadata
   contract, and the cycle and result rules. It cites the reference-resolution capability for the
   resolution of one import.

### Modified Capabilities

1. `error-model`: [ERR-001] lists eleven categories. A new requirement states that the
   resolution-error category has no parent category.

## Impact

1. `openspec/specs/profile-resolution/spec.md`: a new capability, after sync.
2. `openspec/specs/error-model/spec.md`: a changed requirement and a new requirement, after sync.
3. `openspec/spec-ids.yaml`: the new prefix `PRR`. `openspec/requirements.json` and
   `openspec/coverage.json`: regenerate. `openspec/scenario-checks.yaml`: a `by-design` reason for
   each scenario that no store script can check.
4. `corpus/1.2.3/`: the new operation and its fields in `README.md`, the cases and their input
   documents, and the expected resolved catalogs.
5. `scripts/`: a profile-resolution reference oracle with a self-test, and the checks of the new
   operation in `scripts/check-corpus.ts`. `scripts/build-archive.ts` lists the new spec in
   `CONTENTS`.
6. `VERSION`: no change. It holds `0.11.0+oscal.1.2.3`, one break step above the latest release
   `v0.10.0+oscal.1.2.3`.
7. Bindings: each binding implements the capability and the new error category after it moves its
   pin. Each binding gets an issue in its own tracker.

[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[REF-001]: ../../specs/reference-resolution/spec.md#requirement-ref-001-a-resolver-from-the-caller-reads-each-target
[REF-016]: ../../specs/reference-resolution/spec.md#requirement-ref-016-resolve-a-document-link
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
