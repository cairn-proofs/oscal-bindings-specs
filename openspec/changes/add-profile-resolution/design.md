# Design

## Context

See `proposal.md` for the motivation. The constraints that shape the approach:

1. The store holds no runtime code. A reference oracle in `scripts/` proves each corpus case
   without a binding. `scripts/reference-resolver.ts` is the oracle of the reference-resolution
   capability, and `scripts/check-corpus.ts` runs it.
2. The corpus compares canonical JSON. `docs/canonical-json.md` defines the canonical form, and
   `scripts/canonical-json.ts` implements it. Array order is significant. Object member order is
   not.
3. A binding reads JSON or YAML into a typed model, and it writes a typed model. The model cannot
   hold a schema-invalid object order, for example a `prop` after a `part`. It can hold two
   controls with one `id`.
4. The OSCAL 1.2.3 schema does not hold two constructs of the NIST Profile Resolution
   specification. An import has no `mapping` member. A `combine` object has no member. The typed
   parser rejects both constructs as unknown fields ([PRS-004]).
5. `VERSION` is `0.11.0+oscal.1.2.3`, one break step above the latest release
   `v0.10.0+oscal.1.2.3`. A new error category needs no version change.

## Goals / Non-Goals

**Goals:**

1. One resolve operation, the three NIST phases, and the final assembly, in one capability.
2. A deterministic result. Two bindings that get the same profile, imports, base URI, and
   timestamp produce the same catalog.
3. A corpus operation and a reference oracle that prove each requirement.

**Non-Goals:**

1. No subset behavior. A binding implements the whole operation, or it marks requirements
   `not-implemented` and records expected failures.
2. No XML. No `mapping` directive. No `combine` method. The schema does not hold them.
3. No parameter insertion (#168) and no SSP parameter values (#169). Resolution keeps the insert
   markers and sets the parameters. Those changes read the markers and the values.
4. No new facade accessor and no new serialization rule. A resolved catalog is a Catalog value,
   and the existing capabilities cover it.

## Decisions

### D1. One operation, no subset semantics

[VER-007] gives one expected result for each corpus case, so a case cannot expect a different
result from a binding that implements less. [YML-001] makes a whole operation set optional, not a
part of one operation. The contract therefore defines the whole resolution, and a binding uses
[SRF-016] and [VER-007] for its progress.

Alternative: a rule that a binding reports an error for a directive that it does not implement.
Rejected, because the corpus cannot hold a per-binding expectation, and the rule would make the
operation contract depend on the status record.

### D2. The result is schema-valid, and can be constraint-invalid

The operation returns a Catalog value. A typed model builds a schema-valid object, so the
contract requires schema validity. The directives can still give a schema-invalid value, for
example a `set-parameter` that adds `values` to a param with `select`. The operation reports a
resolution error for such a result. A typed model can hold duplicate identifiers, so the
contract keeps the NIST `keep` behavior and lets the result fail the constraint manifest. Corpus
rule 20 gets a `resolve-profile` variant that requires schema validity only.

Alternative: require the result to meet the constraint manifest, and report an error for a `keep`
clash. Rejected, because `keep` is the default merge and the error would reject a common valid
profile that NIST resolves.

### D3. The metadata is an exact set, and the uuid is content-derived

The corpus compares exact canonical JSON, so each metadata member must be a function of the
inputs. The set is the one in [PRR-028]. The `resolution-tool` prop is a NIST recommendation, and
the contract omits it because it differs per binding. The `source-profile` prop is also a NIST
recommendation, but the OSCAL 1.2.3 model does not allow a metadata prop with that name. The
closed constraint `oscal-catalog-metadata-prop-name` allows only `resolution-tool` and
`source-profile-uuid`, and the catalog metaschema defines `source-profile` as a metadata `link`
rel. The contract follows the model: a `link` with `rel` `source-profile` when the caller gives a
base URI, and a `prop` with name `source-profile-uuid` when the caller gives no base URI. The
NIST specification text says a `prop` with name `source-profile`. The model and the text
disagree, and the contract records the model rule.

The `uuid` is the UUIDv5 of the canonical form of the `catalog` object without its `uuid`
member ([PRR-026]). The name includes `metadata.last-modified` and `metadata.version`, because
the OSCAL metaschema marks `catalog/@uuid` as `change-on-write`, and NIST `req-meta-uuid`
requires a unique top-level UUID. Two documents that differ in a metadata member are different
documents. The UUID stays deterministic, because the timestamp is a caller input. The namespace
is `97163b2a-fc30-5474-beff-01068438979c`, derived from
`https://oscalregistry.org/ns/oscal/resolved-catalog` by the convention of
`docs/back-matter-keys.md`. A new non-normative `docs/` file records the URL, and a check
recomputes the namespace from the URL and compares it with the spec text.

The `uuid` is a member of `catalog`, not of `metadata`. The OSCAL 1.2.3 schema requires
`catalog.uuid`, and `metadata` has no `uuid` member. The NIST specification says `metadata:uuid`,
and the schema and the NIST text disagree. The contract follows the schema, because a binding
must produce a schema-valid catalog.

This is a deliberate exception to the rule for back-matter resource keys, which never derive
their name from content. A resource key names a stable subject across OSCAL versions. A resolved
catalog is a document instance, and its content is its identity.

Alternatives:

1. A caller-supplied UUID. Rejected, because it adds an input that the caller cannot derive, and
   it gives no identity to the same content.
2. A comparison that masks `uuid` and `last-modified`. Rejected, because two bindings could then
   return different values in those members and still pass.

### D4. A new resolution-error category

A cycle and a schema-invalid result need a category. The reference-error category does not fit:
[ERR-014] scopes it to the reference-resolution capability and to a reference that cannot give a
URI. A new category keeps that scope, and [ERR-001] lists it as item 11. `VERSION` already covers
the break.

Alternative: reuse the reference-error category and extend [ERR-014] to name profile resolution.
Rejected, because a cycle is not a reference that cannot give a URI, and the extension would blur
the category.

### D5. The schema decides which NIST constructs the contract defines

The NIST specification describes an import `mapping`, a `combine` method, and a loose param of
the profile. OSCAL 1.2.3 holds none of them. A typed parser rejects all three, so a requirement
about them would have no valid input. The contract therefore omits mapping, states that
`combine` has no effect, and holds loose params from the imported documents only. It keeps the
duplicate behavior of `keep`, which is the NIST default. The pool keeps two loose params with one
`id`, because NIST includes each loose param. This can make the result constraint-invalid, as for
two controls with one `id`.

Alternative: transcribe the NIST text. Rejected, because the corpus could not hold a valid
profile with those constructs.

### D6. The oracle is a pure function of parsed values

`scripts/profile-resolver.ts` takes the parsed profile, the base URI or none, a resolver, and the
timestamp. It uses `scripts/reference-resolver.ts` for each import, and it builds the catalog as a
JSON value. It runs the phases in the NIST order: import, merge, modify, then back-matter,
metadata, and pruning. It writes no file and reads no clock. The corpus runner gives it the
resolver table of the case, and `scripts/canonical-json.ts` compares the result.

`scripts/check-corpus.ts` gets the `resolve-profile` operation and its fields: `input`,
`base-uri`, `resolver`, `timestamp`, `yaml`, `expected` or `expected-category`, and
`expected-requests`. A case with no `yaml` field runs with each value of the YAML flag, as for
`resolve-import`. `--write` writes the `expected` file. The checker validates that an `expected`
file is schema-valid, and it does not require it to meet the constraint manifest.

### D7. Pruning is a final pass

Pruning runs after modify, because modify can add a reference to a loose param or to an object.
The pass covers loose params and back-matter resources. Selection owns controls and groups, and
the pass does not cover them. It does not cover props or parts, because the NIST specification
gives no distinctive identifier to them. A reference is a `#<id>` or `#<uuid>` text in any string
value of the result, or an insert marker in a markup value. The insert marker is the retention rule for a loose param.
The parameter-insertion change (#168) owns the parsing of the marker. This change uses the marker
form for retention only, with optional whitespace. A reference counts only from an object that
the conditions of [PRR-030] keep, or from an object that is reachable from such an object. Two
unused objects that reference each other do not keep each other. A reference names each object
with the matching `id` or `uuid`, and the longest match wins. When the pass removes the last
member of an array, it removes the array.

Alternative: prune during import. Rejected, because an early prune can remove an object that
modify references.

### D8. Cycle identity uses the profile uuid and the fetch URIs

NIST defines a circular import as a profile that imports an already imported profile in its
import hierarchy. The operation tracks only the profiles on the current import chain, and it
removes a profile when its resolution returns. A catalog target is never circular, so a profile
can import one catalog twice. A profile `uuid` identifies a profile across URIs, so the operation
tracks the `uuid` of each profile on the chain. It also tracks each URI that it gives to the
resolver and each retrieval URI, so that a direct self-import does not call the resolver. The
base URI of the caller is a tracked URI of the first profile.

Alternative: track only the URI. Rejected, because a redirect or a second URI for one profile
hides the cycle.

### D9. Modify targets use the first match in document order

`keep` can put two controls with one `id` in the result. NIST writes each modify target in the
singular. The operation therefore applies `set-parameter`, `alter`, and an explicit `by-id` to
the first match in document order. This is deterministic, and it matches the NIST wording.

Alternative: apply the change to each match. Rejected, because NIST says that an explicit `add`
"applies to only a single object", and one rule for all three targets is simpler. Document order
is a depth-first traversal in the model order of the catalog metaschema ([PRR-045]).

### D10. The glob and the order use simple, language-neutral rules

A `matching` pattern is a glob over the whole `id`, with `*`, `?`, and literal characters only.
Host glob libraries differ on character classes and path separators, so the contract does not use
them. `ascending` and `descending` compare `id` values by Unicode code point, as [CNS-026] does
for locations. This gives one result in each language.

Alternative: use the glob and collation of the host language. Rejected, because two bindings
would select or order different controls.

### D11. A group param stays in its group

NIST `id-structure-as-is-list-2` and `req-merge-flat-list-2` put loose params directly under
`catalog`. A param of a group is loose by the NIST definition, and the group also holds it. The
contract keeps the param in the group when the group appears, and writes it under `catalog` only
when no group holds it. This avoids a duplicate param in the result.

Alternative: write each group param under `catalog` as NIST states. Rejected, because the same
param would also appear in its group, and the result would hold it twice.

### D12. A group appears only with an included control or group, or with keep always

NIST `req-include-all` says "ALL controls and groups", and the NIST reference output drops a group
whose controls are all excluded. The contract follows the reference output: a group appears only
when it holds an included control or group, or has `keep` `always`. `flat` and `custom` discard
each group, also a group with `keep` `always`, because these directives define the structure of
the result. `as-is` keeps a group with `keep` `always`.

Alternative: include each group for `include-all`. Rejected, because the result would hold empty
groups that the NIST reference output drops. An `as-is` value of `false` has the effect of `flat`,
because the schema types `as-is` as a boolean.

### D13. A custom group takes the source title and class, and keeps its own items first

NIST `req-custom-group-contents` says that the contents of the included group appear "in the same
order as in the source". The contract copies `title`, `class`, `params`, `props`, `links` and
`parts`. The `title` and `class` of the included group replace those of the custom group. The
items of the custom group come first, and then the items of the included group. The contract does
not copy `controls` or `groups`, because `insert-controls` selects them.

Alternative: copy `controls` and `groups` too. Rejected, because the result would hold controls
that no `insert-controls` selects, against `req-custom-select`.

### D14. A duplicate param-id is outside the contract

The constraint manifest rejects two `set-parameters` with one `param-id`
(`oscal-unique-profile-modify-set-parameter`, level ERROR), and the parse operation rejects a
document that fails the manifest. The operation therefore never sees a duplicate `param-id`.
PRR-018 states only the first-match rule for duplicate params from different documents.

Alternative: accept a constraint-invalid profile in `resolve-profile`. Rejected, because the
corpus rule 20 requires a valid input, and the operation takes a parsed profile.

### D15. A prop is replaced by uuid, and a remove with no criterion removes nothing

NIST `req-modify-set-param-objects3` removes a `prop` or `link` with the same distinctive ID, and
NIST defines distinctive IDs only for control, param, group and resource. A `prop` has a `uuid`
in OSCAL 1.2.3, and a `link` has no identifier. The contract replaces a `prop` with the same
`uuid`, and removes no `link`.

NIST `req-modify-alter-remove-match` removes an object that meets all criteria. With no criterion,
every object meets the condition. The contract removes nothing, because a `remove` with no
criterion is inoperative.

Alternative: follow the vacuous truth. Rejected, because a `remove` with no criterion would empty
the control.

### D16. An alter removes before it adds, and a title replaces the title

NIST does not order the `removes` and `adds` of one `alter`, or several `alters` of one control.
The contract applies the `alters` in document order, and each `remove` before each `add` in one
`alter`. A `title` of an `add` replaces the `title` of the control, because a control holds one
`title`.

Alternative: add before remove. Rejected, because a remove that matches added content would then
remove it, and the two orders would give different results.

### D17. Nesting, duplicate groups, and a control in two insert-controls

The NIST reference output for the default merge keeps a nested control inside its parent. The
contract keeps that nesting for `flat`. This follows the reference output of
`req-with-parent-controls-none` over the text of `req-merge-flat` and `req-merge-flat-list-1`,
which say "no grouping or nesting" and "directly under catalog". The contract removes a child
control that no import included. Two groups with one `id` from different imports stay separate,
as `keep` keeps controls. Under `custom`, a selected control keeps its selected descendants, and
a control that two `insert-controls` select appears at each location.

Alternative: flatten nested controls under `flat`, and merge duplicate groups. Rejected, because
the NIST reference output keeps the nesting, and the contract keeps duplicates for controls.

### D18. An emptied array and an empty back-matter are removed

OSCAL arrays have `minItems: 1`, and NIST removes an array when its last member is removed. The
contract removes the array. It also removes `back-matter` when the last resource is removed, so
that the result has no empty `back-matter` object.

Alternative: keep `back-matter: {}`. Rejected, because the canonical forms differ, and an empty
object has no meaning.

### D19. Selection owns controls and groups, and pruning owns params and resources

PRR-043 removes a control that no import included, and PRR-014 decides which groups appear.
Pruning does not remove a control or a group, so a reference cannot bring back an object that the
merge dropped. Pruning removes only loose params and back-matter resources. A group param stays
in its group when the group appears, and pruning can remove it when no reference names it.

Alternative: let pruning remove controls and groups. Rejected, because a reference could then
keep an object that the merge dropped, and the two phases would give different results.

### D20. The version rules

NIST `req-meta-oscal-version` says "most recent minor version", and `req-meta-oscalversion-error`
says SHOULD for a major version mismatch. The schema types `oscal-version` as a string. The
contract compares major, minor and patch, reports a resolution error for a value that is not
`MAJOR.MINOR.PATCH`, and makes the major version mismatch a SHALL. `version` and `title` copy
from the profile, because the resolved catalog is a rendering of that profile version
(`req-meta-version-track`).

Alternative: compare only the minor version. Rejected, because two values with one minor and
different patches would give one result, and a non-numeric value would have no order.

### D21. Remove scope and explicit add placement

NIST `req-modify-alter-remove-match` says "an object inside the control". The contract applies a
`remove` at any depth in the control, including its parts, and excludes its nested controls.
PRR-024 targets a nested control only when `control-id` names it.

NIST `req-modify-alter-add-explicit-outside` puts content of another kind directly before or
after the target. A JSON object has no member order. The contract therefore puts that content at
the start or the end of the array of the parent that holds objects of its kind.

Alternative: apply `remove` to nested controls, and put content of another kind directly before
or after the target. Rejected, because the first removes content of a nested control through its
parent, and the second has no JSON representation.

### D22. Pruning is required

NIST `req-prune` says SHOULD. The contract makes pruning a SHALL, because two bindings that make
different choices produce different catalogs. The scope is loose params and back-matter
resources, and the rules of PRR-030 and PRR-046 decide what stays.

Alternative: leave pruning optional. Rejected, because the corpus compares exact canonical JSON.

### D23. The requirements keep their NIST paraphrase

Tenet 2 of #176 says that a requirement names its NIST source, and its scenarios show the rule
by example. The requirements of this change name their source and also keep the rule in the
words of the contract. The corpus needs the exact behavior, and many rules are ambiguous in the
NIST prose. #176 owns the tenet rewrite of every spec, with the final wording of the tenets.

Alternative: rewrite the import, modify and assembly requirements to source and scenarios in
this change. Rejected, because #176 is a draft, and the rewrite would pre-empt its audit.

## Risks / Trade-offs

1. **The oracle is a from-scratch implementation of 30 requirements.** A wrong oracle bakes a
   wrong expected catalog into the corpus. Mitigation: one self-test per requirement, and a
   corpus case per scenario. The NIST `requirement-tests/` in `tmp/work/oscal` are a second
   source of cases, but they are XML, so the tasks convert only the cases that the corpus needs.
2. **Pruning and `keep` interact.** A `keep:always` resource, a modify reference, and a duplicate
   `uuid` can meet in one case. Mitigation: the corpus holds a case for each condition of
   [PRR-030], and for a `keep:always` resource with a later duplicate.
3. **A schema-invalid result is possible.** A `set-parameter` can add `values` to a param that
   has `select`, and a `remove` can empty an array. Mitigation: the contract removes an emptied
   array, and the corpus holds a case for the `set-parameter` result and for the emptied array.
4. **The spec is large.** Fifty requirements and their scenarios are hard to review in one
   pass. Mitigation: the tasks follow the phases, and the review starts at the seams: loose
   params, pruning, metadata, and duplicate identifiers.
5. **The `combine` and `mapping` omissions can surprise a reader of the NIST specification.**
   Mitigation: the design records the schema fact, and the spec states that `combine` has no
   effect.

## Migration Plan

1. Land the change in one pull request. The commit that syncs the deltas also updates
   `openspec/spec-ids.yaml`, `openspec/requirements.json`, `openspec/coverage.json`, and
   `openspec/scenario-checks.yaml`.
2. Archive the change in the same pull request, as `CONTRIBUTING.md` requires.
3. After the merge, cut a release, and open a pin-move issue and an implementation issue in each
   binding tracker.
4. Rollback before the release: revert the pull request. After the release: the next change
   retires or modifies the requirements, and the version rules of [STO-001] apply.

[CNS-026]: ../../specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[ERR-014]: ../../specs/error-model/spec.md#requirement-err-014-a-reference-error-has-no-parent-category
[PRR-026]: ../specs/profile-resolution/spec.md#requirement-prr-026-the-uuid-of-the-result
[PRR-028]: ../specs/profile-resolution/spec.md#requirement-prr-028-the-metadata-of-the-result
[PRR-030]: ../specs/profile-resolution/spec.md#requirement-prr-030-pruning
[PRS-004]: ../../specs/document-parsing/spec.md#requirement-prs-004-unknown-fields-are-rejected-during-parsing
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[YML-001]: ../../specs/yaml-documents/spec.md#requirement-yml-001-yaml-support-is-optional-and-a-binding-that-offers-it-conforms-in-full
