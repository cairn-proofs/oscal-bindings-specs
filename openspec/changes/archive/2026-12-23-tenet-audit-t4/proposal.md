# Proposal

## Why

The tenet audit (#238, theme T4) found that the generated-models capability governs the internals
of a code generator (#251). No consumer of a binding can observe these rules. Tenet 2 says that the
contract governs only what a consumer can observe. The contract store checks already apply the
manifest rules of GEN-001, GEN-003 and GEN-004 to each naming manifest, so the contract-store
capability owns them.

## What Changes

1. **BREAKING** GEN-002 is retired. A consumer cannot observe how a code generator writes a string
   of the manifest into code.
2. **BREAKING** GEN-004 leaves generated-models. The new requirement STO-122 states its three
   rules as contract store checks, with its five scenarios and their self-tests. The rule that a
   consumer rejects an invalid manifest and generates no code from it leaves the contract.
3. **BREAKING** GEN-001 and GEN-003 leave generated-models. The new requirements STO-123 and
   STO-124 state them as contract store checks, with their five scenarios. Each scenario gets a
   self-test.
4. GEN-005 keeps only the observable result: the name that a binding gives a type. Its title
   changes. The site format, a JSON pointer with the escapes `~0` and `~1`, moves to STO-015 with
   the new scenario STO-015.02. The rule on field names, enum values and enum member names leaves
   GEN-005. The scenarios GEN-005.02 to GEN-005.04 leave the main spec after the archive.
5. GEN-006 keeps its rule in the words of tenet 2: a binding exposes a scalar value in the idiom of
   its language. "A type with the name that `names.json` records" replaces the Pydantic term
   "root-model wrapper".
6. STO-018, STO-022 and STO-026 stop citing GEN-004, GEN-001 and GEN-005. STO-022 and STO-026 cite
   STO-122 and STO-123 in place of GEN-004 and GEN-001.
7. The Purpose of generated-models no longer defines a consumer of the manifest.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `generated-models`: GEN-001 to GEN-004 are removed. GEN-005 and GEN-006 state only the names
  and forms of the types that a binding offers.
- `contract-store`: STO-122, STO-123 and STO-124 hold the manifest checks that leave
  generated-models. STO-015 states the site format. STO-018, STO-022 and STO-026 change their
  citations.

## Impact

1. Specs: `openspec/specs/generated-models/spec.md` and `openspec/specs/contract-store/spec.md`.
2. Generated index: `openspec/requirements.json` loses GEN-001 to GEN-004 and gets the new title of
   GEN-005. It then holds 188 requirements in place of 192.
3. Ledger: `openspec/spec-ids.yaml` gets the four retired GEN requirements, six existing entries
   get a live `replaced_by`, and `next` of `STO` changes from 122 to 125.
4. `openspec/oscal-classification.yaml` loses GEN-001 to GEN-004. `openspec/scenario-checks.yaml`
   loses the `by-design` entries of GEN-001.01 and GEN-002.01, and after the archive those of
   GEN-005.02 and GEN-005.03.
5. Self-tests in `scripts/names.ts` get the identifiers of the new owners, and two new self-tests
   check STO-123.01 and STO-015.02. Comments in `scripts/names-lib.ts` name the new owners.
   `openspec/coverage.json` is regenerated. No check changes what it checks.
6. No manifest, schema, corpus file, evaluator file or binding template changes.
7. Bindings: a break. A binding traceability record that cites GEN-001 to GEN-004 removes the
   citation. The ledger names the new owner of each one. The binding gets the new text
   through the pin-move issue of the next release. `VERSION` stays `0.14.0+oscal.1.2.3`.
8. #255 (T8) edits the same contract-store requirements. This change edits only the citations and
   the site format that #251 needs.
