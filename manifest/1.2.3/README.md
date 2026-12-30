# Naming manifest for OSCAL 1.2.3

This directory holds the naming manifest for OSCAL 1.2.3. It has two files. A person edits the first. The generator of
the contract store writes the second, and a binding reads it.

1. `overrides.json` is the only naming data that a person edits. It holds the singular local name of each list item,
   the names that replace a rule-derived name, and the explicit merges.
2. `names.json` is the generated manifest: one entry for each canonical type, with its kind and the JSON pointers of
   its places in `schemas/1.2.3/oscal_complete_schema.json`. Do not edit it. A binding reads only this file.

To change a name, edit `overrides.json`, run `npm run names:write`, and commit both files. `npm run names:check`
fails when `names.json` differs from the generator output.

The singular local names come from the OSCAL v1.2.3 Metaschema sources (`src/metaschema/` at the tag `v1.2.3` of
`usnistgov/OSCAL`). Each is the `name` or `ref` of the element that holds the `group-as` of the list. Each explicit
merge joins places that reference one `define-flag` in those sources.

The constraint manifest holds the constraints of the OSCAL Metaschema modules that the JSON Schema cannot state. The
constraint-validation capability in `openspec/specs/` defines it, and `constraints.schema.json` is its JSON Schema.
1. `constraints.json` is the generated constraint manifest: one entry for each constraint of
   `metaschema/1.2.3/`, with its kind, its queries, and whether a binding reports its failure. Do not edit it. A
   binding reads only this file.
2. `constraint-exclusions.json` holds each constraint that no document can fail because the JSON Schema guarantees
   its test, with the reason. These constraints are not departures (see
   [docs/constraint-manifest.md](../../docs/constraint-manifest.md#two-lists-of-constraints-that-cannot-fail)). A
   person edits this file, and `constraint-exclusions.schema.json` is its JSON Schema.
   The constraints that the manifest leaves out or corrects, and those that cannot fail because a requirement is
   stricter than NIST, are in the departure ledger of the contract store repository.
   `docs/oscal-departures.json` of this archive holds each ledger entry with each of its members, also the items with
   the effect `excluded`, and `docs/oscal-departures.md` is its readable form. Each defective constraint has an entry
   with its issue in `usnistgov/OSCAL` or `usnistgov/metaschema`. A defective constraint that the manifest keeps with
   a correction has an item with the effect `corrected`. For an `index-has-key` constraint, the correction is the key
   field prefix `#`. For a `matches` constraint with the datatype `date`, `date-time` or
   `date-time-with-timezone`, it is a pattern that also accepts 29 February of 1904 to 1996. An entry of
   `constraints.json` has the member `departure` when an item of an `open` ledger entry identifies its constraint.
   The value is the `id` of that ledger entry and of its entry in `docs/oscal-departures.json`.
[docs/constraint-manifest.md](../../docs/constraint-manifest.md) explains how the generator builds the manifest and how
the contract store checks it.

To change the constraint manifest, edit the ledger or `constraint-exclusions.json` if needed, run
`npm run constraints:write`, and commit the files. `npm run constraints:check` fails when `constraints.json` differs from the generator output.
