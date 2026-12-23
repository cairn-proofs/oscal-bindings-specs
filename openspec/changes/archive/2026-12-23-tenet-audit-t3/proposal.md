# Proposal

## Why

The tenet audit (#238, theme T3) found rules on the content of the constraint manifest in the
constraint-validation capability (#250). A binding cannot observe these rules. It only reads the
manifest. Some CNS requirements also state a procedure ("A binding SHALL run") in place of a result
that a consumer can observe. Tenet 2 says that the contract governs only what a consumer can
observe. The contract store generates the manifest, so the contract-store capability owns the rules
on its content.

## What Changes

1. CNS-006, CNS-007, CNS-023 and CNS-027 state the nodes that each query selects, in place of the
   steps that a binding runs. Their titles change.
2. CNS-010, CNS-013, CNS-014, CNS-016, CNS-023, CNS-024 and CNS-027 lose each rule on the content
   of the manifest. CNS keeps what a consumer does with the manifest, and it names
   `constraints.json` where it reads data from the manifest.
3. STO-059 gets the two `matches` rules of CNS-010: the pattern of each `matches` entry is an
   I-Regexp, and the generation fails for a pattern that it cannot write as an I-Regexp.
4. STO-060 gets three rules: the single-or-many rule of CNS-023, the target query rule of CNS-024
   and the key field rule of CNS-013. It gets the scenarios STO-060.03 to STO-060.05.
5. STO-069 gets the rule of CNS-014 that says when an `index` entry is partial, and the scenario
   STO-069.03. STO-069.03 replaces CNS-014.02, which leaves the main spec after the archive.
6. The change retires no requirement identifier. It retires only the scenario identifier
   CNS-014.02.
7. The self-tests that check a moved rule get the identifier of its new owner. No check changes
   what it checks. No manifest, schema, corpus file or evaluator file changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `constraint-validation`: CNS-006, CNS-007, CNS-010, CNS-013, CNS-014, CNS-016, CNS-023, CNS-024
  and CNS-027 state only consumer results.
- `contract-store`: STO-059, STO-060 and STO-069 hold the rules on the content of the manifest that
  leave CNS.

## Impact

1. Specs: `openspec/specs/constraint-validation/spec.md` and `openspec/specs/contract-store/spec.md`.
2. Generated index: `openspec/requirements.json` gets the four new CNS titles. It keeps 192
   requirements.
3. Self-test names in `scripts/constraints.ts` and `scripts/constraint-reference.ts`, and
   `openspec/coverage.json`.
4. `formal/REPORT.md`: one line names the new owner of the key field rule.
5. `openspec/spec-ids.yaml`: one `retired` entry for CNS-014.02, after the archive.
6. Bindings: a binding traces CNS requirement identifiers, and each of them stays. The binding gets
   the new text through the pin-move issue of the next release. `VERSION` stays
   `0.14.0+oscal.1.2.3`.
