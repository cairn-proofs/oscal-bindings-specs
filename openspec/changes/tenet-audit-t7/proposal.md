# Proposal

## Why

The tenet audit (#238, theme T7) found defects in profile-resolution (#254). Seven requirements
state a rule that another requirement already states. Some requirements copy the text of the NIST
profile resolution specification at `v1.2.3` where they can point to it. Some departures from a
NIST source have no entry in the departure record. Tenet 1 says that the contract does not restate
a standard. Tenet 3 asks for the smallest durable change.

## What Changes

1. **BREAKING** Seven requirements retire, and each scenario of a retired requirement moves to the
   requirement that keeps the rule, with a new identifier:
   1. PRR-004 folds into PRR-042. PRR-004.01 becomes PRR-042.03.
   2. PRR-031 retires. PRR-042 defines the import chain and its tracked URIs, with the base URI of
      the caller and the rule that a profile leaves the chain when its resolution returns. PRR-040
      states that a catalog target is not circular. PRR-031.01 becomes PRR-040.03.
   3. PRR-022 folds into PRR-021. PRR-022.01 becomes PRR-021.04.
   4. PRR-024 folds into PRR-020 and PRR-023. PRR-024.01 becomes PRR-020.04. PRR-023.04 is new, and
      states the `by-id` rule of PRR-024.
   5. PRR-043 folds into PRR-008. PRR-043.01 becomes PRR-008.03.
   6. PRR-050 folds into PRR-030, which names the objects that pruning covers. PRR-050.01 becomes
      PRR-030.03.
   7. PRR-053 folds into PRR-038, which defines a markup value. PRR-053.01 becomes PRR-038.05.
2. PRR-005, PRR-006, PRR-008, PRR-009, PRR-021 and PRR-023 point to the NIST requirement
   identifiers in place of a copy of the NIST text. PRR-005 keeps its group sentence. PRR-021
   points to the metaschema default of `position`. PRR-023 keeps the scenario PRR-023.03, states
   that a nested control and each object inside it is a target of a `by-id`, and gets the scenario
   PRR-023.04, which carries that rule of PRR-024.
3. PRR-033 loses the sentence that restates the allowed values of `order`.
4. PRR-049 cites the allowed values of the vendored metaschema in place of the constraint manifest.
5. The `Source:` line of PRR-035 points to the catalog metaschema in place of the constraint
   manifest.
6. The departure record `openspec/oscal-departures.yaml` gets seven entries: the groups of
   PRR-005, the `position` and the `title` of PRR-021, the metadata members of PRR-028, the order
   of PRR-033, the criteria names of PRR-049 and the source-profile prop of PRR-035. D-009 also
   names the NIST expected output of `req-merge-usefirst1`, and D-010 also follows the NIST
   expected output of `req-include-all-flat`.

No observable behavior of a binding changes. The text of the retired requirements is in the
requirements that keep their rules, and the `by-id` rule of PRR-024 is in PRR-023.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `profile-resolution`: PRR-004, PRR-022, PRR-024, PRR-031, PRR-043, PRR-050 and PRR-053 are
  removed. PRR-005, PRR-006, PRR-008, PRR-009, PRR-020, PRR-021, PRR-023, PRR-030, PRR-033,
  PRR-035, PRR-038, PRR-040, PRR-042 and PRR-049 change. PRR-008, PRR-020, PRR-021, PRR-023, PRR-030,
  PRR-038, PRR-040 and PRR-042 get the moved or new scenarios.

## Impact

1. Specs: `openspec/specs/profile-resolution/spec.md`. It then holds 46 requirements in place of
   53, and 134 scenarios in place of 133.
2. Generated index: `openspec/requirements.json` loses the seven retired requirements. It then
   holds 175 requirements in place of 182. PRR-005, PRR-021, PRR-028, PRR-033, PRR-035 and PRR-049
   get a `departures` list with the identifiers of their new departure entries.
3. Ledger: `openspec/spec-ids.yaml` gets seven retired requirements and seven retired scenarios.
   `next` of `PRR` stays 54.
4. `openspec/oscal-classification.yaml` loses the seven retired requirements. The departure report
   `docs/oscal-departures.json` and `docs/oscal-departures.md` is regenerated with 27 entries in
   place of 20.
5. Corpus: seven cases in `corpus/1.2.3/cases.json` cite the moved scenarios. One new case,
   `resolve-profile/nested-by-id`, cites PRR-023.04 with a new input and a new expected output. The
   cases then number 600 in place of 599. `corpus/1.2.3/documents/resolution/README.md` is
   regenerated. No existing input and no existing expected output changes.
6. Scripts: seven self-test names, three requirement-level self-test names and the comments in
   `scripts/profile-resolver.ts` cite the new identifiers, and the self-test
   `PRR-052: a title on a nested control` is named `PRR-023.04:`. No check changes what it checks.
   `openspec/coverage.json` is regenerated and counts 960 scenarios in place of 959.
7. Bindings: a break. A binding traceability record that cites a retired requirement changes the
   citation. The ledger names the replacement of each. The binding gets the new text through the
   pin-move issue of the next release. `VERSION` stays `0.14.0+oscal.1.2.3`, the same release as
   the other tenet audit changes.
