# Proposal

## Why

[Issue #264](https://github.com/cairn-proofs/oscal-bindings-specs/issues/264) reports that no file
tells where the contract differs from OSCAL on purpose, and why. Each departure records its reason
in a different form, or in no form:

1. `manifest/1.2.3/constraint-exclusions.json` lists the constraints that the manifest leaves out,
   corrects or cannot fail. No spec or document names these items as departures.
2. The `Source:` lines of the profile-resolution spec name the NIST requirement that each
   requirement follows. Almost none says where the requirement departs from NIST.
3. The other specs have no `Source:` lines.
4. [PRS-017] is stricter than the NIST pattern of `URI-reference`. The `reason` text of four
   `cannot-fail` items repeats that fact, and nothing links the requirement to the items.
5. No check fails when a requirement departs from NIST without a record.

Tenet 1 says that the contract does not extend, override or restate standards. Tenet 4 says that
the contract closes upstream gaps by the intent of the standard and reports them upstream. Today a
reader cannot check either tenet.

The issue holds the decisions. The description gives decisions 1 to 9. The
[first decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/264#issuecomment-7782129274)
sets the report and the history. The
[second decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/264#issuecomment-7783725593)
replaces decision 8 with the classification of each requirement. The
[third decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/264#issuecomment-7783834976)
keeps the classification in a store-only file. The
[fourth decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/264#issuecomment-7784084032)
puts the report in `docs/`, out of the release archive, and moves the check of the upstream issue
state to a new issue.

## What Changes

1. A new hand-edited ledger, `openspec/oscal-departures.yaml`, is the only place where a person
   records a departure. A departure is a place where the contract gives a result that a tool that
   follows the NIST sources would not give. Each entry has a permanent identifier, the requirements
   that it affects, a kind, the OSCAL release, the NIST sources and the sources that the contract
   follows, a difference, a reason, an upstream link or `none` with a reason, and a status. A JSON
   Schema validates the ledger.
2. The kinds are a closed list: `fills-silence`, `corrects-defect`, `chooses-between-sources`,
   `restricts` and `omits`. The statuses are `open`, `resolved-upstream` and `retired`. An entry is
   never deleted.
3. The constraint departures move into the ledger. Each item of `excluded` and `corrected`, and the
   four `URI-reference` items of `cannot-fail`, becomes an item of the `constraints` block of a
   ledger entry. The constraint generator reads that block. The two `cannot-fail` items that the
   JSON Schema guarantees stay in `constraint-exclusions.json`, which then holds no departure. Its
   format goes from 1 to 2.
4. A generator writes `docs/oscal-departures.json` from the ledger, and the Markdown report
   `docs/oscal-departures.md` from that JSON file. The report has a summary, three index tables (by
   kind, by requirement, by capability), the entry bodies in identifier order, and a closing section
   for the entries that are no longer `open`. Both files are committed, and the checks fail on
   drift. The release archive does not hold them.
5. A new store-only file, `openspec/oscal-classification.yaml`, gives each requirement of the
   requirement index the value `true` (it addresses normative behavior that OSCAL defines, or fills
   a NIST silence on such a topic) or `false`. The requirement index, the release archive and
   [STO-053] do not change.
6. Each `true` requirement has a `Source:` line or is on the ratchet list of the same file. The
   ratchet list can get shorter, but not longer, against the base ref.
7. An `open` ledger entry names only requirements that the index holds and that are `true`. Each source
   that resolves in the store (a constraint, a JSON pointer of the vendored schema, a vendored Metaschema
   definition) must resolve.
8. The draft release notes get a generated section, "Departures from OSCAL". It compares the ledger
   of the release commit with the ledger at the release tag of highest precedence below `VERSION`.
9. `CONTRIBUTING.md` ("Find OSCAL facts") and `openspec/config.yaml` point to the ledger. A
   `Source:` line stays one line that points to NIST. The departure detail lives only in the
   ledger.
10. The departures that the `Source:` lines of [PRR-012], [PRR-013] and [PRR-041] record move into
    ledger entries. Each of the three lines becomes one line that points to NIST. The text of the
    requirements and their behavior do not change. The other profile-resolution departures stay
    with [issue #254](https://github.com/cairn-proofs/oscal-bindings-specs/issues/254). Source:
    the user chose this in the review of this change (Done-when 1 of #264).
11. The implementation opens a new issue for a scheduled workflow that checks the state of each
    upstream issue, as the fourth decision comment states.

## Capabilities

### New Capabilities

None. The store runs and publishes these rules, so they are requirements of `contract-store`
(AGENTS.md, rule 11 of "Find your way").

### Modified Capabilities

1. `contract-store`: new requirements for the ledger, its entries, its checks, the report, the
   classification, the ratchet list and the release notes section. [STO-008], [STO-090],
   [STO-009], [STO-010], [STO-011] and [STO-091] name the ledger as the place of the excluded,
   corrected and departure `cannot-fail` constraints.
2. `profile-resolution`: the `Source:` lines of [PRR-012], [PRR-013] and [PRR-041] lose their
   departure text. This is a prose change only.

## Impact

1. `openspec/specs/contract-store/spec.md` and `openspec/specs/profile-resolution/spec.md`: the
   requirements above, at the sync.
2. New files: `openspec/oscal-departures.yaml`, `openspec/oscal-departures.schema.json`,
   `openspec/oscal-classification.yaml`, `docs/oscal-departures.json`, `docs/oscal-departures.md`
   and `scripts/departures.ts`.
3. `manifest/1.2.3/constraint-exclusions.json` and `manifest/constraint-exclusions.schema.json`:
   only the list `cannot-fail` stays, with two items.
4. `scripts/check-constraint-exclusions.ts`, `scripts/constraints-lib.ts`,
   `scripts/constraints.ts` and `scripts/constraint-reference.ts`: read the constraint items of the
   ledger.
5. `scripts/build-archive.ts`: `CONTENTS` leaves out the two report files.
6. `package.json`: the new `departures:*` scripts, and two new steps in `check:serial`.
7. `.github/workflows/build.yml`: the `package` job writes the release notes section, and the
   `promote` job adds it to the draft release.
8. `CONTRIBUTING.md`, `openspec/config.yaml`, `AGENTS.md`, `DEVELOPING.md`,
   `docs/constraint-manifest.md` and `manifest/1.2.3/README.md`: describe the ledger.
9. `manifest/1.2.3/constraints.json` and the corpus do not change. No binding behavior, template,
   Dafny source or evaluator changes. `VERSION` becomes `0.13.1+oscal.1.2.3`: the change edits shipped files, so it is a fix under
   STO-001.05 (design decision 18).

[PRR-012]: specs/profile-resolution/spec.md#requirement-prr-012-keep-is-the-combination-rule
[PRR-013]: specs/profile-resolution/spec.md#requirement-prr-013-flat-structuring
[PRR-041]: specs/profile-resolution/spec.md#requirement-prr-041-a-major-version-that-differs
[PRS-017]: ../../specs/document-parsing/spec.md#requirement-prs-017-a-uri-value-matches-the-grammar-of-rfc-3986
[STO-008]: specs/contract-store/spec.md#requirement-sto-008-the-departure-ledger-names-each-defective-constraint-with-its-issue
[STO-009]: ../../specs/contract-store/spec.md#requirement-sto-009-the-contract-store-publishes-a-constraint-manifest-for-each-release
[STO-010]: ../../specs/contract-store/spec.md#requirement-sto-010-the-manifest-holds-each-constraint-that-can-decide-validity
[STO-011]: ../../specs/contract-store/spec.md#requirement-sto-011-an-entry-is-reportable-unless-it-cannot-fail
[STO-053]: ../../specs/contract-store/spec.md#requirement-sto-053-the-contract-store-publishes-a-requirement-index
[STO-090]: specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-091]: ../../specs/contract-store/spec.md#requirement-sto-091-the-manifest-entry-of-a-corrected-constraint-removes-the-fragment-prefix
