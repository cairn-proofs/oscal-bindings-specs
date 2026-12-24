# Proposal

## Why

The tenet audit (#238, theme T8) found defects in the naming requirements of contract-store
(#255). Some requirements restate `manifest/names.schema.json`. Some copy another requirement, and
some open with context that restates the schema. Tenet 1 says that the contract does not restate a
standard, and tenet 3 asks for the smallest durable change. #244 keeps the derivation rules STO-032
to STO-052 as store requirements, so this change removes only the copies and the context.

## What Changes

1. STO-016, STO-017, STO-018, STO-020 and STO-022 retire into STO-021. STO-021 keeps the checks that
   a JSON Schema cannot express, and names the schema hash check of STO-123. STO-021 covers
   `constraint-exclusions.json` as well, and gets the scenarios of STO-022 as STO-021.04 and
   STO-021.05, and a new scenario STO-021.06. The other scenarios of the retired
   requirements have an equal scenario in a live requirement.
2. STO-036 and STO-051 retire. STO-023 lists the override names, STO-049 states when two places
   merge, and STO-038 keeps two definitions with one local name distinct.
3. STO-044 loses the copy of STO-017 and STO-018 and the citation of PRS-009. It keeps the rule that
   an enum in an `anyOf` is open and an enum in an `allOf` is closed.
4. STO-037 loses its two context sentences. STO-038, STO-039 and STO-046 lose their opening
   context sentence. Each sentence with SHALL or MUST stays.
5. STO-030 folds into STO-029, STO-040 into STO-039 and STO-050 into STO-049. STO-052 merges into
   STO-041, which gets a new title. Each moved scenario gets a new identifier in the requirement
   that keeps its rule.
6. STO-023, STO-024, STO-026 and STO-028 stay. STO-026 stops citing STO-022.

No derivation rule and no check leaves the contract. One sentence leaves
without a replacement: STO-017 says that a union branch is also an entry of kind `object`. The
generator emits this kind, `manifest/names.schema.json` is the source for the other kinds, and the
issue retires STO-017 as a restatement of the schema. No binding changes, because the requirement
index holds no contract-store requirement and no binding traceability record can cite one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: STO-016, STO-017, STO-018, STO-020, STO-022, STO-030, STO-036, STO-040,
  STO-050, STO-051 and STO-052 are removed. STO-021, STO-026, STO-029, STO-037, STO-038, STO-039,
  STO-041, STO-044, STO-046 and STO-049 change. STO-041 gets a new title.

## Impact

1. Specs: `openspec/specs/contract-store/spec.md`. It then holds 107 requirements in place of 118,
   and 375 scenarios in place of 384.
2. Ledger: `openspec/spec-ids.yaml` gets 11 retired requirements and 19 retired scenarios. The
   `replaced_by` of 17 existing entries changes to a live identifier. `next` of `STO` stays 126.
3. Scripts: the self-test names in `scripts/names.ts` and `scripts/check-releases.ts` that start
   with a retired scenario start with its replacement. Two comments change. A new self-test in
   `scripts/check-constraint-exclusions.ts` checks STO-021.06. No check changes what it checks.
4. Coverage: `openspec/coverage.json` is regenerated and counts 951 scenarios in place of 960.
5. No change to `openspec/requirements.json`, the corpus, the manifests, the departure record or
   `VERSION`, which stays `0.14.0+oscal.1.2.3`.
