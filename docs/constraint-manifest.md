# How the constraint manifest is produced

`manifest/<release>/constraints.json` lists the rules of the OSCAL Metaschema that the JSON Schema cannot state. A
binding reads the manifest and checks a document against it. It never reads the Metaschema, which uses XML and
Metapath. This document says where each entry comes from and why a binding can rely on it. [evaluator.md](evaluator.md)
says how to run the entries.

## The pipeline

A generator in the contract store writes the manifest. Nobody edits it by hand.

| Input | What it gives |
|---|---|
| `metaschema/<release>/` | The constraints, each with its kind, level, Metapath expressions and declaring definition |
| `manifest/<release>/names.json` | The JSON keys and canonical type names that the queries use |
| `schemas/<release>/oscal_complete_schema.json` | The shape of a valid document, so a query selects only nodes that can exist |
| The departure ledger `openspec/oscal-departures.yaml` of the contract store repository | The constraints to leave out, to correct, or that cannot fail because a requirement is stricter than NIST |
| `manifest/<release>/constraint-exclusions.json` | The constraints that cannot fail because the JSON Schema guarantees their test |

The generator does these steps:

1. **Select.** It keeps each constraint of level `ERROR` or `CRITICAL`. A constraint with no level has the level
   `ERROR`. Constraints of lower levels do not decide validity, so they are not in the manifest. It drops each
   constraint that an `open` entry of the ledger names with the effect `excluded`. It corrects each constraint that
   such an entry names with the effect `corrected` (see [Corrected constraints](#corrected-constraints)).
2. **Translate the queries.** A Metapath expression becomes RFC 9535 (JSONPath) queries over the JSON keys of OSCAL.
   Each entry has three groups: the context queries for a whole document, the context queries for each type of element
   that can hold a context node, and the target queries. An `allowed-values` entry has the context queries of an
   element type only when the element holds each entry that can allow a value of the same node. An `index` or
   `index-has-key` entry has them only when the element type can hold a context node of the entry, its index is not
   partial, and the element type can hold a context node of each `index` entry with its name. An element is checked
   with the entries that have context queries for its type. A key field of a uniqueness or index entry has its own
   target queries. An `expect` entry has a test query.
3. **Translate the patterns.** A pattern of a `matches` constraint, or the pattern of a datatype, becomes an I-Regexp
   of RFC 9485. Each pattern in the manifest is an I-Regexp.
4. **Set `reportable`.** An entry is reportable unless no document can fail it. This is the case for an
   `allowed-values` entry that allows other values, for one that the JSON Schema already enforces, and for an
   `index-has-key` entry whose index is partial. It is also the case for each constraint with the effect `cannot-fail`,
   in an entry of the ledger or in `constraint-exclusions.json`, which gives a reason. A reportable entry has an `id`.
5. **Compile.** Each query must compile under RFC 9535.

If any constraint cannot be translated exactly, the generation fails and writes no manifest. It never skips a
constraint. A construct that the generator does not support shows up as a failure in the contract store, not as a hole
in the manifest.

## What is not in the manifest

1. **Constraints of level `WARNING` or lower.**
2. **Defective constraints.** An entry of the ledger names each one, with the issue that reports the defect to NIST.
   A defective constraint that an entry names with the effect `corrected` is in the manifest, with its correction.
3. **Constraints that no query can state.** A target that only a `doc()` path selects has no local part, so the
   generator reports it instead of guessing.

## Why a binding can rely on it

The generator is checked against a second, independent route to the same answer. The contract store holds a Metapath
reference evaluator that reads the Metaschema directly. On every build it checks the manifest against that evaluator,
on the conforming corpus documents and on generated documents that together contain each definition, flag and choice
branch of each model:

1. **Same nodes.** The queries of each entry select the same nodes as the reference evaluator selects for the
   constraint. A query that selects too many or too few nodes fails the build.
2. **Same failures.** An RFC 9535 evaluation of the manifest gives the same number of failures for each entry as the
   reference evaluator gives for its constraint. A pattern that is written wrong shows up here.
3. **No hand edits.** The build regenerates the manifest and fails when the committed file differs.
4. **Schema.** The manifest conforms to `manifest/constraints.schema.json`.

The conformance corpus then holds a failing case for each reportable entry, with the expected location of each
failure.

Some kinds go one step further. The evaluator in `evaluator/` is a Dafny checker that is formally proved to return
exactly the failures that its specification defines, for the kinds `allowed-values`, `has-cardinality`, `is-unique`,
`index`, `index-has-key`, `expect` and `matches`. The proof starts at the manifest: it takes the entries as given. So the
chain is: the Metaschema, the generator checked against the reference evaluator, then the manifest, then the proved
checker. For the `matches` kind, the checker accepts the supported patterns only. [The evaluator
guide](evaluator.md#the-matches-entries-that-the-evaluator-does-not-check) names the `matches` entries with another
pattern, and a binding checks them with its own code.

## Corrected constraints

A corrected constraint is one for which the generator writes another rule than the constraint as written. The
generator has three such rules:

1. An `index-has-key` constraint can be defective because its index holds bare UUIDs, and its key field `@href` has no
   pattern. The key of a link `#<uuid>` keeps the `#`, so the key never matches a key of the index. The generator gives
   each key field without a pattern the pattern `#(.*)`. The manifest entry then has the key field prefix `#`, as the
   other prefixed `index-has-key` entries have. The reference evaluator applies the same pattern, so the checks of the
   manifest cover the corrected entries. A link whose `href` has no `#` has no key and gives no failure.
2. A `matches` constraint with the datatype `date`, `date-time` or `date-time-with-timezone` gets the pattern of the
   datatype with the leap-year branch and the offset branch corrected. The pattern of NIST rejects 29 February of 1904
   to 1996, and it accepts only a subset of the offsets from `-14:00` to `+14:00`.
3. An `allowed-values` constraint of a closed prop-name list can leave out a name that the other constraints of the
   same component test. For `oscal-component-prop-name` of `assembly:defined-component`, the generator appends
   `implementation-point`, `inherited-uuid` and `physical-location`. For `oscal-component-prop-name-values` of
   `assembly:system-component`, it appends `physical-location`. The reference evaluator reads the same copy, so the
   checks of the manifest cover the corrected lists.

An entry of the ledger names each corrected constraint with the effect `corrected`, and with the issue that reports the
defect to NIST. A corrected constraint that an item with the effect `cannot-fail` names gets no item with the effect
`corrected`. The issue is in `usnistgov/OSCAL` or in `usnistgov/metaschema`.

An item identifies each constraint with its `id`, and with its `kind` when the item has one. Give the `kind` when an
`index` and an `index-has-key` constraint share the `id`. An item without a `kind` identifies each constraint with its
`id`, also in two modules. For a constraint without an `id`, the item gives the module, the declaring definition
(`kind:name`) and the kind of the constraint, as an item with the effect `excluded` does, and identifies exactly one
constraint. `exclusions:check` and the generator fail for an item that does not meet these rules:

1. The item identifies at least one constraint.
2. Each constraint that the item identifies is a corrected constraint of the level `ERROR` or `CRITICAL`. An
   `index-has-key` constraint has a key field without a pattern that targets `@href`, and each `index` constraint of
   its index name has the one key field `@uuid`, so that the index holds bare UUIDs. A `matches` constraint has a
   corrected pattern. An `allowed-values` constraint has an `id` and a declaring definition in the table of rule 3.
3. No item with the effect `excluded` names the same constraint.
4. No other item names the same constraint.

`exclusions:check` also fails for a `matches` or `allowed-values` constraint of the level `ERROR` or `CRITICAL` with a
corrected pattern or an extended list that no item names. A constraint that an item with the effect `excluded` names
needs no such item, because the manifest has no entry for it. A constraint that an item with the effect `cannot-fail`
names needs no such item, because its entry is not reportable.

When NIST fixes the constraint, set the `status` of the entry to `resolved-upstream`. The entry stays in the ledger.

## The departure of an entry

A manifest entry has the member `departure` when an item of an `open` ledger entry identifies its constraint. The value
is the `id` of that ledger entry, for example `D-007`. `docs/oscal-departures.json` holds the entry of each such `id`
with each of its members. It also holds each item with the effect `excluded`, with the reason of its entry, so it
explains each constraint that the manifest leaves out. The item can have the effect `corrected`, `cannot-fail` or
`excluded`. A constraint with the effect `excluded` has no entry, so it gives no `departure`.

A binding copies the value to the structured entry of a failure of the constraint. A caller can then tell a failure
of a rule that the contract changed from a failure of a rule of NIST. An entry that no item of an `open` ledger entry
identifies has no `departure`. This holds for an entry that only `constraint-exclusions.json` names.

An item without a `kind` that identifies two constraints gives the `departure` to both entries. The generator never
chooses between two items for one constraint: the check of the items fails first.

### Two lists of constraints that cannot fail

A departure is a place where the contract gives a result that a tool that follows the NIST sources would not give.
The cause of a constraint that cannot fail decides whether it is a departure:

1. **The JSON Schema makes the constraint unable to fail.** A tool that follows the NIST sources gives the same
   result as the contract. The constraint is not a departure. Its item is in `constraint-exclusions.json`, with the
   reason, and its entry has no `departure`. When a NIST defect causes the gap, the reason names the ledger entry
   that records the defect.
2. **A requirement of the contract that is stricter than NIST makes the constraint unable to fail.** A tool that
   follows only the NIST sources can give a failure that the contract does not give. The constraint is a departure.
   Its item has the effect `cannot-fail` in the ledger entry of that requirement, and its entry has the `departure`
   of that ledger entry.

The entry is not reportable in both cases.

## Change the manifest

Edit the departure ledger `openspec/oscal-departures.yaml` when a constraint is defective, needs a correction,
or cannot fail because a requirement is stricter than NIST. Give the reason and the NIST issue in the entry. Edit
`constraint-exclusions.json` only for a constraint that the JSON Schema guarantees cannot fail, and give the reason.
[Two lists of constraints that cannot fail](#two-lists-of-constraints-that-cannot-fail) gives the difference. Then regenerate and commit the generated files. The commands are in `DEVELOPING.md` in the
contract store repository. A change to `names.json` or to the Metaschema also changes the manifest, because the
queries use the canonical names.