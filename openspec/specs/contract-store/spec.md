# contract-store Specification

## Purpose
Defines what the contract store builds, publishes and checks: the spec artifact and its version, the vendored
metaschema, the constraint manifest, the naming manifest and the rules that derive it, the conformance corpus rules, the
requirement index, the traceability record JSON Schema, and the binding templates. A requirement in this capability
applies to the contract store. It does not apply to a binding.

## Requirements

### Requirement: STO-001 The shared spec artifact uses Semantic Versioning for its own compatibility

The shared spec artifact SHALL carry a version that follows
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). The version MUST NOT have a pre-release label. The
artifact is the files of the release archive. The artifact is the public API of the version. Each change to the
artifact is a break, an addition or a fix, and Semantic Versioning 2.0.0 gives the version increment for each kind.

#### Scenario: STO-001.01 Renamed canonical type is a break

- **WHEN** a canonical type is renamed in the naming manifest
- **THEN** the change is a break

#### Scenario: STO-001.02 Corpus fixture fix is a fix

- **WHEN** a conformance fixture is fixed without changing any required behavior
- **THEN** the change is a fix

#### Scenario: STO-001.03 Stricter parse rule or changed error category is a break

- **WHEN** the contract makes a parse rule stricter, or changes the error category of a situation
- **THEN** the change is a break

#### Scenario: STO-001.04 Addition to the contract is an addition

- **WHEN** the spec artifact adds a corpus case, an optional capability, or newly specified behavior, and changes no
  existing contract
- **THEN** the change is an addition

#### Scenario: STO-001.05 Prose clarification is a fix

- **WHEN** the prose of a requirement becomes clearer, and no required behavior changes
- **THEN** the change is a fix

#### Scenario: STO-001.06 Pre-release label fails the version check

- **WHEN** `VERSION` holds `1.0.0-rc.1+oscal.1.2.3`
- **THEN** the contract store checks fail

### Requirement: STO-002 The OSCAL release is recorded as Semantic Versioning build metadata

The spec artifact version SHALL carry the OSCAL release it describes as Semantic Versioning build metadata. A new
OSCAL release SHALL always update this build metadata. The kind of the change, as [STO-001] defines it, depends on how
the new OSCAL release changes the contract. A backward-compatible OSCAL release is an addition. A new OSCAL major
version is a break.

#### Scenario: STO-002.01 OSCAL release appears as build metadata

- **WHEN** the spec artifact describes OSCAL release 1.2.3
- **THEN** the version carries `+oscal.1.2.3` as build metadata

#### Scenario: STO-002.02 Compatible OSCAL release is an addition

- **WHEN** the spec moves to a backward-compatible OSCAL release that adds optional fields
- **THEN** the change is an addition, and the build metadata updates to the new OSCAL release

#### Scenario: STO-002.03 New OSCAL major version is a break

- **WHEN** the spec moves to a new OSCAL major version with breaking changes
- **THEN** the change is a break, and the build metadata updates to the new OSCAL release

#### Scenario: STO-002.04 Build metadata does not change precedence

- **WHEN** two versions are `2.4.1+oscal.1.2.3` and `2.4.1+oscal.1.2.4`
- **THEN** the two versions have the same precedence

### Requirement: STO-003 Dependencies run from bindings to the contract store, never back

The contract store SHALL NOT hold content whose correctness depends on the state of a binding. It
includes:

1. The known defects, expected failures, or conformance results of a binding.
2. The versions that a binding supports.
3. A link to an individual issue or pull request in a binding repository.

The corpus states one expected result for every binding. The contract store MAY link the repository
and issue tracker of each known implementation. An OpenSpec change MAY name a binding issue.

#### Scenario: STO-003.01 A corpus case carries no binding-specific data

- **WHEN** `npm run corpus:check` reads a case that has a `known-defects` field, or a corpus that has a `defect-twins`
  field
- **THEN** the check fails

#### Scenario: STO-003.02 Contract contract store content links no individual binding issue

- **WHEN** a tracked file outside `openspec/changes/` contains a link to an individual issue or pull request in a
  binding repository
- **THEN** the contract store checks fail

#### Scenario: STO-003.03 A listed implementation links only its repository and tracker

- **WHEN** the contract store lists a known implementation with a link to its repository and a link to its issue tracker
- **THEN** the contract store checks pass

### Requirement: STO-129 A binding duty that a shipped doc states has a requirement of a binding capability

A statement gives a binding a duty when a binding that ignores it gives another result, or another
traceability record, conformance report, evaluator copy or README sticker. A step that tells a
person how to run a tool is not a duty. Each duty that a file of `docs/` or `templates/binding/`
states SHALL have a requirement, with a scenario, in a capability that a binding implements. The
file can explain the duty and cite that requirement.

#### Scenario: STO-129.01 Link target of the badge

- **WHEN** `docs/sticker.md` states that the badge links to the conformance report of the binding
- **THEN** a requirement of `binding-surface` states the link target, and a scenario of that
  requirement checks it

#### Scenario: STO-129.02 Step of a tool

- **WHEN** the agent guide of the templates tells a person not to skip the pre-commit hook with
  `--no-verify`
- **THEN** no requirement has to state the step

#### Scenario: STO-129.03 New duty in a doc only

- **WHEN** a change adds to a file of `docs/` a duty that no requirement of a capability that a
  binding implements states
- **THEN** the change does not meet this rule

### Requirement: STO-130 A requirement that the contract store implements states no binding duty

A requirement of a capability that the contract store implements SHALL state only what the
contract store builds, publishes and checks, and what its tools do. It SHALL NOT state a duty of a
binding of [STO-129]. A scenario of such a requirement can name a binding and its files as the
input of a tool.

#### Scenario: STO-130.01 Place of the conformance report

- **WHEN** a change adds a rule that states where a binding keeps its conformance report
- **THEN** the rule is in a requirement of a capability that a binding implements

#### Scenario: STO-130.02 Failure of the binding checker

- **WHEN** a requirement of `contract-store` states that the binding checker fails when the
  conformance report of a binding does not exist
- **THEN** the requirement meets this rule

### Requirement: STO-125 Each release of the spec artifact is a tagged archive

The contract store SHALL distribute each release of the spec artifact as a tagged archive. The tag
is `v` followed by the artifact version, for example `v0.14.0+oscal.1.2.3`.

#### Scenario: STO-125.01 The release tag names the version

- **WHEN** the contract store releases the artifact version `0.14.0+oscal.1.2.3`
- **THEN** the tag of the release is `v0.14.0+oscal.1.2.3`, and the release holds the archive of
  that version

#### Scenario: STO-125.02 A tag that differs from the version makes no release

- **WHEN** the tag `v0.15.0+oscal.1.2.3` names a commit whose `VERSION` holds `0.14.0+oscal.1.2.3`
- **THEN** the contract store makes no release for that tag

### Requirement: STO-004 The version is the latest release or one step above it

The contract store checks SHALL compare the version in `VERSION` with the latest release. The latest release is the
release tag of [STO-125] on the main branch with the highest precedence, for all OSCAL releases. The checks MUST fail
unless the version is one of these:

1. The version of the latest release, with the same build metadata.
2. The next patch, minor or major version after the latest release.

The checks MUST fail when they cannot find the latest release.

#### Scenario: STO-004.01 One step above the latest release passes

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.8.1+oscal.1.2.3`, `0.9.0+oscal.1.2.3`
  or `1.0.0+oscal.1.2.3`
- **THEN** the version meets this requirement

#### Scenario: STO-004.02 The latest release passes

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.8.0+oscal.1.2.3`
- **THEN** the version meets this requirement

#### Scenario: STO-004.03 Two steps above the latest release fail

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.10.0+oscal.1.2.3` or
  `0.9.1+oscal.1.2.3`
- **THEN** the contract store checks fail and name the latest release

#### Scenario: STO-004.04 A version below the latest release fails

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.7.0+oscal.1.2.3`
- **THEN** the contract store checks fail and name the latest release

#### Scenario: STO-004.05 The latest version with other build metadata fails

- **WHEN** the latest release is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.8.0+oscal.1.2.4`
- **THEN** the contract store checks fail and name the latest release

#### Scenario: STO-004.06 A release for another OSCAL release is the latest release

- **WHEN** the only release tag on the main branch is `v0.8.0+oscal.1.2.3`, and `VERSION` holds `0.9.0+oscal.1.2.4`
- **THEN** the version meets this requirement

#### Scenario: STO-004.07 No release on the main branch fails the check

- **WHEN** the clone has release tags, and no release tag is on the main branch
- **THEN** the contract store checks fail

### Requirement: STO-005 The valid corpus uses each listed key pair

The valid corpus SHALL use each key pair that the file `required-keys.json` of the release lists. A pair `a>b` is used
when a JSON document in `documents/valid/` has the key `b` in an object that is the value of the key `a`, or in an item
of an array that is the value of `a`. The corpus check MUST fail when a listed pair is not used.

#### Scenario: STO-005.01 A listed key pair that no valid document uses fails the check

- **WHEN** no JSON document in `documents/valid/` uses a pair that `required-keys.json` lists
- **THEN** the corpus check fails and names the pair

### Requirement: STO-006 The contract store vendors the metaschema of each vendored OSCAL release

For each vendored OSCAL release, `metaschema/<release>/` SHALL hold these files:

1. The `oscal_*_metaschema_RESOLVED.xml` modules that the release of `usnistgov/OSCAL` publishes
   as assets.
2. `metaschema-datatypes.xsd` of `usnistgov/metaschema`, at the commit that `SOURCE.md` records.

Each file SHALL have the bytes of its source, and `SHA256SUMS` SHALL list its digest. The contract store
checks SHALL fail on a digest that does not match. The spec artifact SHALL hold the directory.

#### Scenario: STO-006.01 A changed module fails the contract store checks

- **WHEN** a file in `metaschema/1.2.3/` differs from the digest that `SHA256SUMS` lists for it
- **THEN** the contract store checks fail

#### Scenario: STO-006.02 The spec artifact holds the metaschema

- **WHEN** a consumer reads the spec artifact
- **THEN** it holds `metaschema/1.2.3/` with each module, `metaschema-datatypes.xsd` and its
  `SHA256SUMS`

### Requirement: STO-092 The departure ledger records each departure from OSCAL

A departure is a place where the contract gives a result that a tool that follows the NIST sources
of OSCAL would not give. The contract store SHALL record each departure in one entry of the
hand-edited ledger `openspec/oscal-departures.yaml`. No other file SHALL record a departure. The
ledger SHALL conform to `openspec/oscal-departures.schema.json`. The contract store checks SHALL
fail when it does not, and name the entry.

#### Scenario: STO-092.01 An entry without a reason

- **WHEN** an entry of the ledger has no `reason`
- **THEN** the contract store checks fail and name the `id` of the entry

#### Scenario: STO-092.02 An entry with an unknown member

- **WHEN** an entry of the ledger holds a member that the JSON Schema does not define
- **THEN** the contract store checks fail and name the `id` of the entry

### Requirement: STO-093 The kind of an entry says how the contract departs

The `kind` of a ledger entry SHALL be one of:

1. `fills-silence`: NIST sets no rule, and the contract chooses one.
2. `corrects-defect`: a NIST source is defective, and the contract follows its intent.
3. `chooses-between-sources`: NIST sources disagree, and the contract follows one of them.
4. `restricts`: the contract is stricter than NIST.
5. `omits`: the contract does not enforce a rule that NIST states.

#### Scenario: STO-093.01 An unknown kind

- **WHEN** an entry has the `kind` `extends`
- **THEN** the contract store checks fail and name the `id` of the entry

### Requirement: STO-094 Each ledger entry holds the members of a departure

Each ledger entry SHALL hold:

1. `id`: `D-` and three digits, unique in the ledger.
2. `requirements`: the identifiers of the requirements that it affects, one or more.
3. `kind`, as [STO-093] states.
4. `oscal-release`: a release in `metaschema/`.
5. `nist-source`: one or more NIST sources that the contract does not follow or that set no rule.
6. `follows`: the sources that the contract follows, one or more for `chooses-between-sources`.
7. `difference`, `reason` and `status`.

#### Scenario: STO-094.01 Two entries with the same identifier

- **WHEN** two entries have the `id` `D-004`
- **THEN** the contract store checks fail and name `D-004`

#### Scenario: STO-094.02 A choice between sources that follows no source

- **WHEN** an entry has the `kind` `chooses-between-sources` and an empty `follows`
- **THEN** the contract store checks fail and name the `id` of the entry

#### Scenario: STO-094.03 A release that the store does not vendor

- **WHEN** an entry has the `oscal-release` `1.0.0`, and `metaschema/1.0.0/` does not exist
- **THEN** the contract store checks fail and name the `id` of the entry

### Requirement: STO-095 Each ledger entry names its upstream report or the reason that it has none

Each ledger entry SHALL hold `upstream`. Its value SHALL be the URL of an issue or a discussion of
`usnistgov/OSCAL` or `usnistgov/metaschema`, or the value `none`. An entry with the value `none`
SHALL hold `upstream-reason`, the reason that no upstream report exists. No other entry SHALL hold
`upstream-reason`.

#### Scenario: STO-095.01 A link to another repository

- **WHEN** the `upstream` of an entry is `https://github.com/other/repo/issues/1`
- **THEN** the contract store checks fail and name the `id` of the entry

#### Scenario: STO-095.02 No upstream report and no reason

- **WHEN** the `upstream` of an entry is `none`, and the entry has no `upstream-reason`
- **THEN** the contract store checks fail and name the `id` of the entry

#### Scenario: STO-095.03 A discussion of the metaschema repository

- **WHEN** the `upstream` of an entry is `https://github.com/usnistgov/metaschema/discussions/7`
- **THEN** the `upstream` of the entry passes the contract store checks

### Requirement: STO-096 The identifier of a ledger entry is permanent

The `status` of a ledger entry SHALL be one of:

1. `open`: the contract departs.
2. `resolved-upstream`: an upstream fix ended the departure.
3. `retired`: another cause ended the departure.

An entry stays in the ledger when its departure ends. The contract store checks SHALL fail when
the ledger at the base ref holds an `id` that the ledger does not hold. When the base ref has no
ledger, this check passes.

#### Scenario: STO-096.01 A removed entry

- **WHEN** the ledger at the base ref holds `D-003`, and the ledger does not
- **THEN** the contract store checks fail and name `D-003`

#### Scenario: STO-096.02 A changed status

- **WHEN** the ledger at the base ref holds `D-003` with the status `open`, and the ledger holds
  `D-003` with the status `retired`
- **THEN** the identifier check passes

### Requirement: STO-007 A constraint that cannot work as written is defective

A constraint is an `allowed-values`, `matches`, `has-cardinality`, `is-unique`, `index`,
`index-has-key` or `expect` element. The contract store SHALL treat an ERROR or CRITICAL
constraint as defective when:

1. Its target selects nothing in any document that conforms to the schema.
2. It fails for a node that a filter of its target excludes.
3. It fails for each node that it selects in each document that the schema and other
   constraints allow.
4. It gives a Metapath error for a target node.

#### Scenario: STO-007.01 A target that selects nothing

- **WHEN** a constraint targets a child `type` of `action`, and `type` is a flag of `action`
- **THEN** the constraint is defective

#### Scenario: STO-007.02 A failure for an excluded node

- **WHEN** a `has-cardinality` constraint on assessment parts has a minimum of 1 and a target
  that starts with a filter on `@name='objective'`, and an assessment part has another name
- **THEN** the constraint fails for that part, and the constraint is defective

#### Scenario: STO-007.03 A has-cardinality constraint that no document meets

- **WHEN** a `has-cardinality` constraint on local objectives has a minimum of 1, and no other
  constraint allows its target
- **THEN** the constraint fails for each local objective, and the constraint is defective

### Requirement: STO-089 An index-has-key constraint whose key keeps the fragment prefix is defective

The contract store SHALL also treat an ERROR or CRITICAL `index-has-key` constraint as defective
when:

1. Each `index` constraint with the name of its index has the one key field `@uuid`, so that the
   index holds bare UUIDs.
2. A key field has no pattern, and its target is the `@href` of a `link` that can be `#` and a
   UUID in a schema-valid document.

Such a key keeps the `#` of a fragment reference, so it never matches a key of the index.

#### Scenario: STO-089.01 A depends-on link with a fragment reference

- **WHEN** an `index-has-key` constraint targets the `depends-on` links of components, its index
  holds the `uuid` of each component, and its key field `@href` has no pattern
- **THEN** the constraint is defective

#### Scenario: STO-089.02 A key field that removes the fragment prefix

- **WHEN** an `index-has-key` constraint has the key field `@href` with the pattern `#(.*)`
- **THEN** the constraint is not defective by this requirement

### Requirement: STO-008 The departure ledger names each defective constraint with its issue

The contract store SHALL name each defective constraint of [STO-007], except a constraint of
[STO-089], in an item with the effect `excluded` of the `constraints` block of a ledger entry of
[STO-092], and no other constraint. Each item SHALL identify one constraint by its `id`, or, for a
constraint without an `id`, by its module, declaring definition and kind. The contract store checks
SHALL fail for an item that does not. The `upstream` of the entry SHALL be an issue of
`usnistgov/OSCAL`.

#### Scenario: STO-008.01 An item that identifies no constraint

- **WHEN** an item with the effect `excluded` holds a constraint `id` that no vendored module holds
- **THEN** the contract store checks fail

#### Scenario: STO-008.02 Each item holds its issue

- **WHEN** the contract store checks read an item with the effect `excluded`
- **THEN** the `upstream` of its entry is the URL of an issue of `usnistgov/OSCAL`

#### Scenario: STO-008.03 An excluded constraint without an upstream issue

- **WHEN** an entry has an item with the effect `excluded`, and its `upstream` is `none`
- **THEN** the contract store checks fail and name the `id` of the entry

### Requirement: STO-090 The departure ledger names each corrected constraint with its issue

A corrected constraint is one whose manifest entry has another rule than the constraint as
written. An item with the effect `corrected` SHALL name each corrected constraint that no item with
the effect `cannot-fail` names, and no other. An item identifies each constraint with its `id`, and
its `kind` if any, or, with no `id`, as [STO-008] states. The checks SHALL fail for an item that
does not. The `upstream` of the entry SHALL be an issue of `usnistgov/OSCAL` or
`usnistgov/metaschema`.

#### Scenario: STO-090.01 An item that the list excluded also names

- **WHEN** an item with the effect `corrected` identifies a constraint that an item with the effect
  `excluded` also identifies
- **THEN** the contract store checks fail

#### Scenario: STO-090.02 An item with no key field to correct

- **WHEN** an item with the effect `corrected` identifies an `index-has-key` constraint whose key
  fields all have a pattern
- **THEN** the contract store checks fail

#### Scenario: STO-090.03 A corrected constraint that no item names

- **WHEN** the contract store generates the manifest entry of a `matches` constraint with the
  datatype `date-time` with a corrected pattern, and no item with the effect `corrected` names the
  constraint
- **THEN** the contract store checks fail and name the constraint

#### Scenario: STO-090.04 An item for a constraint that the contract does not correct

- **WHEN** an item with the effect `corrected` identifies a `matches` constraint whose manifest
  entry has the pattern of the constraint as written
- **THEN** the contract store checks fail and name the constraint

#### Scenario: STO-090.05 An item of an entry with a metaschema issue

- **WHEN** an entry with the `upstream` `https://github.com/usnistgov/metaschema/issues/849` has an
  item with the effect `corrected` for a constraint that the contract corrects
- **THEN** the item passes the contract store checks

#### Scenario: STO-090.06 A corrected constraint that cannot fail

- **WHEN** the contract store generates the manifest entry of a `matches` constraint with a
  corrected pattern, an item with the effect `cannot-fail` names the constraint, and no item with
  the effect `corrected` names it
- **THEN** the contract store checks do not fail for the constraint

### Requirement: STO-091 The manifest entry of a corrected constraint removes the fragment prefix

The manifest entry of each constraint of [STO-089] SHALL give the prefix `#` of [CNS-012] to each
key field without a pattern. The entry keeps each other member that the constraint as written
gives it. The reference evaluator of the contract store checks SHALL apply the same prefix to that
constraint.

#### Scenario: STO-091.01 A depends-on link to a component that exists

- **WHEN** a `system-implementation` has the component `22222222-0000-4000-a000-000000000002`,
  and another component has a `depends-on` link with the `href`
  `#22222222-0000-4000-a000-000000000002`
- **THEN** the entry `oscal-system-implementation-component-depends-on-link-index` gives no
  failure

#### Scenario: STO-091.02 A depends-on link to a component that does not exist

- **WHEN** a component has a `depends-on` link with the `href`
  `#22222222-0000-4000-a000-000000000002`, and no component has that `uuid`
- **THEN** the entry `oscal-system-implementation-component-depends-on-link-index` gives one
  failure, at the location of the link

#### Scenario: STO-091.03 A uses-service link to a service that exists

- **WHEN** a `system-implementation` has a component of the `type` `service` with the `uuid`
  `22222222-0000-4000-a000-000000000002`, and another component has a `uses-service` link with
  the `href` `#22222222-0000-4000-a000-000000000002`
- **THEN** the `index-has-key` entry `oscal-index-system-implementation-component-uuid-service`
  gives no failure

#### Scenario: STO-091.04 A uses-service link to a service that does not exist

- **WHEN** a component has a `uses-service` link with the `href`
  `#22222222-0000-4000-a000-000000000002`, and no component of the `type` `service` has that
  `uuid`
- **THEN** the `index-has-key` entry `oscal-index-system-implementation-component-uuid-service`
  gives one failure, at the location of the link

#### Scenario: STO-091.05 A link without the fragment prefix

- **WHEN** a component has a `depends-on` link with the `href`
  `22222222-0000-4000-a000-000000000002`, and no component has that `uuid`
- **THEN** the link has no key, and the entry
  `oscal-system-implementation-component-depends-on-link-index` gives no failure

### Requirement: STO-097 A constraint item states the effect of a departure on one constraint

A constraint item is one of:

1. An item of the `constraints` block of a ledger entry, with the effect `excluded`, `corrected`
   or `cannot-fail`. It applies only while the entry has the status `open`.
2. An item of the list `cannot-fail` of `manifest/<release>/constraint-exclusions.json`, with its
   reason. It has the effect `cannot-fail`.

A constraint that the JSON Schema makes unable to fail SHALL have an item of form 2. Each other
constraint item SHALL have form 1.

#### Scenario: STO-097.01 A constraint that a stricter requirement makes unable to fail

- **WHEN** [PRS-017] rejects each value that the pattern of the constraint
  `oscal-diagram-datatype-uri-reference` rejects
- **THEN** its constraint item is in the `constraints` block of a ledger entry, with the effect
  `cannot-fail`

#### Scenario: STO-097.02 A constraint that the JSON Schema makes unable to fail

- **WHEN** the JSON Schema allows at most one `base64` member for each resource, so that
  `oscal-unique-resource-base64-filename` cannot fail
- **THEN** its constraint item is in the list `cannot-fail` of the exclusion list, with that reason

### Requirement: STO-098 No two constraint items name the same constraint

The contract store checks SHALL fail when two constraint items of [STO-097] of one release
identify the same constraint. The failure SHALL name the constraint.

#### Scenario: STO-098.01 A constraint in the ledger and in the exclusion list

- **WHEN** a ledger entry names `oscal-diagram-datatype-uri-reference` with the effect
  `cannot-fail`, and the list `cannot-fail` of the exclusion list also names it
- **THEN** the contract store checks fail and name `oscal-diagram-datatype-uri-reference`

#### Scenario: STO-098.02 A constraint in two ledger entries

- **WHEN** two ledger entries name `oscal-metadata-action-type-values` with the effect `excluded`
- **THEN** the contract store checks fail and name `oscal-metadata-action-type-values`

### Requirement: STO-099 Each source of a ledger entry that the store holds resolves

Each item of `nist-source` and `follows` SHALL be one of:

1. `constraint`: a constraint of the release, identified as [STO-008] states.
2. `schema`: a JSON pointer into `schemas/<release>/oscal_complete_schema.json`.
3. `metaschema`: a module and a definition `<kind>:<name>` of `metaschema/<release>/`.
4. `nist-requirement`: a requirement `id` of a NIST specification.
5. `url`: an `https` URL.

The checks SHALL fail when an item of form 1, 2 or 3 does not identify one thing.

#### Scenario: STO-099.01 A JSON pointer that does not resolve

- **WHEN** an item of `nist-source` is the `schema` pointer `#/definitions/NoSuchDatatype`
- **THEN** the contract store checks fail and name the `id` of the entry and the pointer

#### Scenario: STO-099.02 A definition that no module holds

- **WHEN** an item of `nist-source` is the `metaschema` definition `assembly:no-such-assembly` of
  the module `oscal-metadata`
- **THEN** the contract store checks fail and name the `id` of the entry and the definition

#### Scenario: STO-099.03 A source that the store does not hold

- **WHEN** an item of `follows` is the `url` `https://www.rfc-editor.org/rfc/rfc3986`
- **THEN** the contract store checks do not resolve the item, and the item passes

### Requirement: STO-009 The contract store publishes a constraint manifest for each release

The contract store SHALL publish the constraint manifest `manifest/<release>/constraints.json`. The contract store
SHALL generate it from the vendored metaschema, the naming manifest and the constraint items of
[STO-097]. The contract store checks SHALL fail when the file differs from the result of the generation.
The manifest SHALL hold its format version in the member `format`. It SHALL conform to the JSON
Schema `manifest/constraints.schema.json`. The spec artifact SHALL hold both files.

#### Scenario: STO-009.01 An edit by hand fails the contract store checks

- **WHEN** a person edits `manifest/1.2.3/constraints.json` by hand
- **THEN** the file differs from the result of the generation, and the contract store checks fail

#### Scenario: STO-009.02 The manifest conforms to its JSON Schema

- **WHEN** the contract store checks read the manifest
- **THEN** the manifest conforms to `manifest/constraints.schema.json`, or the contract store checks fail

#### Scenario: STO-009.03 A retired entry has no effect

- **WHEN** a ledger entry with the status `retired` has an item with the effect `excluded` for a
  constraint of level ERROR
- **THEN** the manifest holds an entry for the constraint

### Requirement: STO-010 The manifest holds each constraint that can decide validity

The manifest SHALL hold one entry for each constraint whose level is ERROR or CRITICAL, unless
a constraint item of [STO-097] with the effect `excluded` names it. A constraint without a level
has the level ERROR. It SHALL hold no other entry. Each entry SHALL hold the kind and the level of its constraint, and the
`id` of the constraint, or null when it has none. Two entries can have the same `id`.

#### Scenario: STO-010.01 A warning is not in the manifest

- **WHEN** a constraint has the level WARNING
- **THEN** the manifest holds no entry for it

#### Scenario: STO-010.02 An excluded constraint is not in the manifest

- **WHEN** an item with the effect `excluded` names a constraint of level ERROR
- **THEN** the manifest holds no entry for it

### Requirement: STO-011 An entry is reportable unless it cannot fail

Each entry SHALL state whether it is reportable. It is reportable unless:

1. It is an `allowed-values` entry with `allow-other` true.
2. It is an `allowed-values` entry, and the JSON Schema allows only values that it lists.
3. It is an `index-has-key` entry whose index is partial, so that no check without a resolver fails it.
4. A constraint item of [STO-097] with the effect `cannot-fail` names it.

The generation SHALL fail for a reportable entry without an `id`.

#### Scenario: STO-011.01 An open entry is not reportable

- **WHEN** an `allowed-values` entry has `allow-other` true
- **THEN** the entry is not reportable

#### Scenario: STO-011.02 A test that the schema makes always true

- **WHEN** the schema allows no node for which the test of an `expect` entry is false, and the
  list `cannot-fail` names the entry with that reason
- **THEN** the entry is not reportable

#### Scenario: STO-011.03 A pattern that a stricter requirement makes unable to fail

- **WHEN** [PRS-017] rejects each value that the pattern of the `matches` entry
  `oscal-diagram-datatype-uri-reference` rejects, and a ledger entry names the entry with the
  effect `cannot-fail`
- **THEN** the entry is not reportable

### Requirement: STO-012 The contract store checks the queries against a reference evaluator

The contract store checks SHALL evaluate the vendored constraints with a reference evaluator that reads
the metaschema and applies [CNS-011] to [CNS-017]. They SHALL fail when the queries of an entry
select other nodes than the reference evaluator selects for its constraint. The check SHALL use
the corpus documents that conform to the schema, and generated documents of each model that
conform to it and together hold each definition, flag and choice branch of the model.

#### Scenario: STO-012.01 A query that selects too many nodes

- **WHEN** the context queries of an entry select a node of another definition with the same key
  name
- **THEN** the contract store checks fail

### Requirement: STO-013 The contract store checks the failures of the manifest against the reference evaluator

The contract store checks SHALL evaluate the manifest with an RFC 9535 implementation, as [CNS-017] states
for a document and [CNS-018] for an element, on the documents of [STO-012]. They SHALL fail when the number of failures
of an entry differs from the number that the reference evaluator of [STO-012] gives for its constraint.

#### Scenario: STO-013.01 A pattern that the generation writes wrong

- **WHEN** the I-Regexp of a `matches` entry rejects a value that the pattern of its constraint
  accepts
- **THEN** the manifest gives a failure that the reference evaluator does not give, and the contract store
  checks fail

### Requirement: STO-107 The manifest entry of a date constraint accepts a leap day from 1904 to 1996 and each offset up to 14 hours

A `matches` entry whose constraint has the datatype `date`, `date-time` or `date-time-with-timezone`
SHALL use the pattern of that datatype in `metaschema-datatypes.xsd`. It SHALL also accept a value
when the pattern accepts the value after each replacement of [PRS-028] that applies. The reference
evaluator of the contract store checks SHALL apply the same rule.

#### Scenario: STO-107.01 A published date on a leap day of 1996

- **WHEN** a back-matter resource has a property `published` with the value
  `1996-02-29T00:00:00Z`
- **THEN** the entry `oscal-back-matter-resource-prop-published-datatype` gives no failure

#### Scenario: STO-107.02 A release date on 29 February of a year that is not a leap year

- **WHEN** a component has a property `release-date` with the value `1997-02-29`
- **THEN** the entry `oscal-component-release-date-value-datatype` gives one failure, at the
  location of the value

#### Scenario: STO-107.03 A release date with the offset -02:30

- **WHEN** a component has a property `release-date` with the value `2026-07-01-02:30`
- **THEN** the entry `oscal-component-release-date-value-datatype` gives no failure

#### Scenario: STO-107.04 A published date with the offset +14:30

- **WHEN** a back-matter resource has a property `published` with the value
  `2026-07-01T00:00:00+14:30`
- **THEN** the entry `oscal-back-matter-resource-prop-published-datatype` gives one failure, at
  the location of the value

### Requirement: STO-126 The closed prop-name lists of a component allow the names that its other constraints test

The manifest entry of the `allowed-values` constraint `oscal-component-prop-name` of
`defined-component` SHALL also list `implementation-point`, `inherited-uuid` and
`physical-location`. The manifest entry of `oscal-component-prop-name-values` of
`system-component` SHALL also list `physical-location`. Each entry keeps each other member that
the constraint as written gives it. The reference evaluator of the contract store checks SHALL
apply the same lists.

#### Scenario: STO-126.01 An implementation point with an allowed value

- **WHEN** a defined component has a property of the OSCAL namespace with the name
  `implementation-point` and the value `internal`
- **THEN** no entry of the manifest gives a failure for the property

#### Scenario: STO-126.02 An implementation point with another value

- **WHEN** a defined component has a property of the OSCAL namespace with the name
  `implementation-point` and the value `inside`
- **THEN** the entry `oscal-component-implementation-point-value` gives one failure, at the
  location of the value, and no `allowed-values` entry gives a failure for the name

#### Scenario: STO-126.03 A physical location of a defined component that does not exist

- **WHEN** a component definition has no location, and a defined component has a property of the
  OSCAL namespace with the name `physical-location` and the value
  `22222222-0000-4000-a000-000000000002`
- **THEN** the `index-has-key` entry `oscal-index-metadata-location-uuid` gives one failure, at the
  location of the property, and no `allowed-values` entry gives a failure for the name

#### Scenario: STO-126.04 An inherited UUID of a defined component that is not a UUID

- **WHEN** a defined component has a property of the OSCAL namespace with the name
  `inherited-uuid` and the value `x`
- **THEN** the entry `oscal-component-inherited-uuid-value-datatype` gives one failure, at the
  location of the value, and no `allowed-values` entry gives a failure for the name

#### Scenario: STO-126.05 A physical location of a system component that exists

- **WHEN** the metadata of a system security plan has the location
  `22222222-0000-4000-a000-000000000002`, and a system component has a property of the OSCAL
  namespace with the name `physical-location` and that value
- **THEN** no entry of the manifest gives a failure for the property

### Requirement: STO-111 The manifest entry of a constraint that an open departure names holds it

Each entry of the constraint manifest of [STO-009] whose constraint a constraint item of a ledger
entry with the `status` `open` identifies SHALL hold `departure`. Its value is the `id` of that
ledger entry. No other entry SHALL hold `departure`. [STO-098] makes the value unique.

#### Scenario: STO-111.01 A corrected constraint

- **WHEN** the open ledger entry `D-901` has an item with the effect `corrected` for the constraint
  of a manifest entry
- **THEN** that manifest entry holds `departure` with the value `D-901`

#### Scenario: STO-111.02 An item with a kind and two constraints with one id

- **WHEN** an `index` constraint and an `index-has-key` constraint have the same `id`, and the open
  ledger entry `D-901` has an item with the effect `corrected` for that `id` and the `kind`
  `index-has-key`
- **THEN** the `index-has-key` entry holds `departure` with the value `D-901`, and the `index`
  entry has no `departure` member

#### Scenario: STO-111.03 An item without a kind and two constraints with one id

- **WHEN** two `matches` constraints of two modules have the same `id`, and the open ledger entry
  `D-901` has an item with the effect `corrected` for that `id` and no `kind`
- **THEN** each of the two manifest entries holds `departure` with the value `D-901`

#### Scenario: STO-111.04 A constraint that an ended entry names

- **WHEN** a ledger entry with the status `retired` has an item for the constraint of a manifest
  entry
- **THEN** that manifest entry has no `departure` member

#### Scenario: STO-111.05 A constraint that only the exclusion list names

- **WHEN** the list `cannot-fail` of `manifest/1.2.3/constraint-exclusions.json` names a
  constraint, and no ledger entry names it
- **THEN** the manifest entry of that constraint has no `departure` member

#### Scenario: STO-111.06 A constraint item that a later change adds

- **WHEN** a person adds an item with the effect `cannot-fail` for a constraint of the manifest to
  an open ledger entry `D-901`, changes no other file, and regenerates the manifest
- **THEN** the manifest entry of that constraint holds `departure` with the value `D-901`

#### Scenario: STO-111.07 Two corrected items for an id that two constraints share

- **WHEN** two open items with the effect `corrected` and no `kind` have the `id` of two
  constraints of two modules
- **THEN** the contract store checks fail with `[duplicate]`, and no manifest entry takes its
  `departure` from the order of the ledger

### Requirement: STO-014 The corpus has a failing case for each reportable entry

For each reportable entry of [STO-011], the corpus SHALL hold a case with an input that conforms to
the schema and fails that entry. The case lists the `id` and the location ([CNS-024]) of each
failure, once for each failure. The contract store checks SHALL fail when such a case is missing, when the
reference evaluator of [STO-012] gives other failures (by `id` or location) than a case lists, or
when it gives a failure for an input that a case expects to be valid or for a builder case result.

#### Scenario: STO-014.01 A reportable entry without a case

- **WHEN** no corpus case expects a failure of a reportable entry
- **THEN** the contract store checks fail

#### Scenario: STO-014.02 A valid corpus document that fails an entry

- **WHEN** an input of `documents/valid/` gives a failure of an entry
- **THEN** the contract store checks fail

#### Scenario: STO-014.03 A failure at another location

- **WHEN** the reference evaluator gives a failure with the `id` that a case lists, at another
  location than the case lists
- **THEN** the contract store checks fail

### Requirement: STO-112 Each corpus parse case states the departure of each failure

For each `parse` case, the corpus SHALL state the departure of each structured entry that carries
one: in `expected-constraints` for a constraint failure, and in `expected-departures` for a fault
of the schema. The contract store checks SHALL fail when a case states another departure than the
manifest, the requirement index and the vendored schema give, or states none where they give one.

#### Scenario: STO-112.01 A schema fault without its departure

- **WHEN** the index entry of `PRS-017` holds `departures`, and a parse case whose input has the
  `href` `a b` in an rlink has no `expected-departures`
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-112.02 A departure for a value that the vendored schema also rejects

- **WHEN** a parse case whose input has the `last-modified` `1997-02-29T00:00:00Z` states a
  departure for that fault
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-112.03 A constraint failure without its departure

- **WHEN** a manifest entry holds `departure`, and an object of `expected-constraints` for a
  failure of that entry has no `departure`
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-112.04 A ledger entry that a later change adds

- **WHEN** a person adds an open ledger entry that names `PRS-018`, regenerates the index, and does
  not add the departure to the parse cases of `PRS-018`
- **THEN** the contract store checks fail and name each such case

### Requirement: STO-117 The document register has one entry for each written document

The file `document-register.yaml` of each corpus SHALL hold one entry for each document that is not
generated, and no other entry. A document is a file under `documents/` or `elements/` that is not
named `README.md`. A generated document is under `documents/invalid/constraints/`. An entry states
the use of its document and its origin: `copy`, `extract` or `written`. The contract store checks
MUST fail for a missing entry or an entry of another path, and name the path.

#### Scenario: STO-117.01 A document without an entry

- **WHEN** a person adds `documents/valid/new-catalog.json` and a case for it, and no entry
- **THEN** the contract store checks fail and name `documents/valid/new-catalog.json`

#### Scenario: STO-117.02 An entry of a removed document

- **WHEN** the register holds an entry for `documents/valid/gone.json`, and the corpus has no such
  file
- **THEN** the contract store checks fail and name `documents/valid/gone.json`

#### Scenario: STO-117.03 An entry of a generated document

- **WHEN** the register holds an entry for
  `documents/invalid/constraints/oscal-activity-values.json`
- **THEN** the contract store checks fail and name that path

#### Scenario: STO-117.04 A README file is not a document

- **WHEN** the corpus holds `documents/valid/README.md`, and no case and no entry name it
- **THEN** the corpus check reports no failure for `documents/valid/README.md`

### Requirement: STO-118 Each entry of the document register meets the rules of its origin

The contract store checks MUST fail, and name the path, for an entry that breaks a rule:

1. An `extract` entry states what was removed, and why.
2. An entry is `copy` when, and only when, its document is the `input` of a case with `source`.
3. An invalid document has a fault: it is under `documents/invalid/` or is the `input` of a case
   with `expected-valid` `false`. A document under `documents/valid/` that is not invalid has
   none. An entry of any other document MAY state one.

#### Scenario: STO-118.01 A copy without a source

- **WHEN** the entry of `documents/valid/minimal-catalog.json` has the origin `copy`, and no case
  with that `input` has `source`
- **THEN** the contract store checks fail and name `documents/valid/minimal-catalog.json`

#### Scenario: STO-118.02 A source without a copy

- **WHEN** the case `round-trip/catalog` has `source`, and the entry of
  `documents/valid/catalog.json` has the origin `written`
- **THEN** the contract store checks fail and name `documents/valid/catalog.json`

#### Scenario: STO-118.03 An extract that does not state what was removed

- **WHEN** an entry has the origin `extract` and states nothing about what was removed
- **THEN** the contract store checks fail and name the path of the entry

#### Scenario: STO-118.04 An invalid document without a fault

- **WHEN** the entry of `documents/invalid/nested-control-part-name.json` states no fault
- **THEN** the contract store checks fail and name that path

#### Scenario: STO-118.05 An invalid element without a fault

- **WHEN** a case with `expected-valid` `false` names `elements/hash-wrong-length.json`, and its
  entry states no fault
- **THEN** the contract store checks fail and name that path

#### Scenario: STO-118.06 A valid document with a fault

- **WHEN** the entry of `documents/valid/catalog.json` states a fault
- **THEN** the contract store checks fail and name `documents/valid/catalog.json`

### Requirement: STO-119 The contract store generates the corpus index

The contract store SHALL generate a `README.md` in `documents/`, in `elements/` and in each
directory under them, from the document register and `cases.json`. Each file lists each document
of its directory with its use, its origin, its fault, each case that names it as `input` or in
`resolver`, and the requirements of those cases. The checks MUST fail when a committed `README.md`
differs from the generator output, and name the file.

#### Scenario: STO-119.01 A new case without a new index

- **WHEN** a person adds a case whose `resolver` names `documents/valid/catalog.json`, and does
  not regenerate the index
- **THEN** the contract store checks fail and name `documents/valid/README.md`

#### Scenario: STO-119.02 An index edit by hand

- **WHEN** a person edits `documents/resolution/README.md` by hand
- **THEN** the contract store checks fail and name `documents/resolution/README.md`

#### Scenario: STO-119.03 A document that only a resolver table names

- **WHEN** only the `resolver` tables of cases name `documents/resolution/rp-basic.json`
- **THEN** its entry in the index lists each of those cases as a use through a resolver table, and
  the requirements of those cases

#### Scenario: STO-119.04 A copy

- **WHEN** the case `round-trip/catalog` has `source`, and the entry of
  `documents/valid/catalog.json` has the origin `copy`
- **THEN** the index gives the repository, the commit, the path and the `sha256` of that `source`
  in the entry of `documents/valid/catalog.json`

#### Scenario: STO-119.05 A generated document

- **WHEN** the generated case `parse/constraint/oscal-activity-values` has the `input`
  `documents/invalid/constraints/oscal-activity-values.json`
- **THEN** the entry of that document in `documents/invalid/constraints/README.md` states that a
  generator wrote it, and lists the case
- **THEN** the fault of the entry lists the `id` and the location of each item of
  `expected-constraints` of the case

### Requirement: STO-120 The corpus index states the limits of the corpus

The `README.md` of `documents/` SHALL state each limit of the document register: a thing that the
corpus does not cover, and the reason. It SHALL also state the path and the size in bytes of the
largest document.

#### Scenario: STO-120.01 A limit of the register

- **WHEN** the register holds a limit with its reason
- **THEN** the `README.md` of `documents/` states the limit and the reason

#### Scenario: STO-120.02 A larger document

- **WHEN** a person adds `documents/valid/large-catalog.json` with 30000 bytes, the largest
  document, and regenerates the index
- **THEN** the `README.md` of `documents/` names `documents/valid/large-catalog.json` and states
  30000 bytes

### Requirement: STO-015 A type is identified by JSON pointers into the complete schema

The naming manifest SHALL identify each canonical type by the set of places in the schema that
define it. Each place is a site. A site is `#` and a JSON pointer (RFC 6901), with the escapes `~0`
and `~1` and no percent-encoding. Each site is relative to the complete OSCAL schema of the release
that the manifest describes.

#### Scenario: STO-015.01 Definition identified by its definition pointer

- **WHEN** the manifest records the `hash` definition
- **THEN** its entry holds the pointer `#/definitions/oscal-complete-oscal-metadata:hash`

#### Scenario: STO-015.02 A site with an escape

- **WHEN** a site holds the escape `~1` in a segment
- **THEN** the contract store checks resolve the segment to the key with `/` in place of `~1`

### Requirement: STO-122 The contract store checks the names of each naming manifest

The contract store checks MUST fail for a naming manifest, `names.json`, unless all of these rules
are true:

1. It is a JSON object, and it conforms to `manifest/names.schema.json`.
2. Each canonical name is unique and matches the name pattern `^[A-Z][A-Za-z0-9]*$` over the full
   string.
3. Each type reference names an entry and matches the name pattern. A branch type, an item type and
   a member of the document union are type references.

#### Scenario: STO-122.01 Name with a non-identifier character fails

- **WHEN** an entry of `names.json` has the name `Bad-Name` or a name that holds a space or a quote
  character
- **THEN** the contract store checks fail

#### Scenario: STO-122.02 Duplicate name fails

- **WHEN** two entries of `names.json` have the same name
- **THEN** the contract store checks fail

#### Scenario: STO-122.03 Name with a final newline fails

- **WHEN** an entry of `names.json` has a name that ends with a newline character after valid
  letters
- **THEN** the contract store checks fail

#### Scenario: STO-122.04 Reference to a missing entry fails

- **WHEN** a union entry of `names.json` lists a branch type that is not the name of an entry
- **THEN** the contract store checks fail

#### Scenario: STO-122.05 Manifest without a format version fails

- **WHEN** `names.json` is not a JSON object, or it has no `format` member
- **THEN** the contract store checks fail

### Requirement: STO-123 The contract store checks the format version, the release and the schema hash of each naming manifest

The contract store checks MUST fail for the naming manifest of `manifest/<release>/` unless all of
these rules are true:

1. The format version is a version that the contract store checks support.
2. The OSCAL release that the manifest records is `<release>`.
3. The SHA-256 hash that the manifest records is the hash of the complete schema in
   `schemas/<release>/`.

#### Scenario: STO-123.01 Unknown format version fails

- **WHEN** `names.json` holds a format version that the contract store checks do not support
- **THEN** the contract store checks fail

#### Scenario: STO-123.02 Manifest of another OSCAL release fails

- **WHEN** the `names.json` of `manifest/1.2.3/` records another OSCAL release
- **THEN** the contract store checks fail

#### Scenario: STO-123.03 Manifest of another schema fails

- **WHEN** the schema hash that `names.json` records differs from the hash of the complete schema of
  its release
- **THEN** the contract store checks fail

### Requirement: STO-124 The contract store checks read the format version of a naming manifest first

The contract store checks MUST read `format` of a naming manifest before they check the manifest
against `manifest/names.schema.json`. When the checks do not support the value, they MUST fail and
state that the format version is not supported. They MUST apply the other checks of [STO-122] and
[STO-123] only to a manifest whose format version they support.

#### Scenario: STO-124.01 The checks state the unsupported format version

- **WHEN** the contract store checks support only format 1, and `names.json` holds `format` 2
- **THEN** the contract store checks fail and state that format 2 is not supported

#### Scenario: STO-124.02 Format version is the first check

- **WHEN** the contract store checks support only format 1, and `names.json` holds `format` 2 and
  an unknown member
- **THEN** the contract store checks state that format 2 is not supported, and they report no JSON
  Schema failure

### Requirement: STO-021 The contract store publishes a JSON Schema for each manifest file

The contract store SHALL publish a JSON Schema for each manifest file: `names.json`,
`overrides.json` and `constraint-exclusions.json`. Each manifest file MUST conform to its JSON Schema. The contract
store checks MUST fail when a file does not conform. The contract store checks SHALL also check the
rules that a JSON Schema cannot express, for example the schema hash of [STO-123], uniqueness across
entries, pointers that resolve, and property names that are keys at their pointer.

#### Scenario: STO-021.01 Nonconforming manifest fails the contract store checks

- **WHEN** `names.json` has an entry without a kind
- **THEN** the contract store checks fail and name the entry

#### Scenario: STO-021.03 Distinguishing property that is not a key fails the contract store checks

- **WHEN** a union entry names a distinguishing property that is not a property key of the branch at its pointer
- **THEN** the contract store checks fail and name the entry

#### Scenario: STO-021.04 Schema file name with a path fails the contract store checks

- **WHEN** the schema file name in `names.json` holds a directory part, for example `../schema.json`
- **THEN** the contract store checks fail

#### Scenario: STO-021.05 Unknown member fails the contract store checks

- **WHEN** an entry of `names.json` holds a member that the JSON Schema does not define
- **THEN** the contract store checks fail

#### Scenario: STO-021.06 Constraint exclusions file without format fails the contract store checks

- **WHEN** `constraint-exclusions.json` has no `format` member
- **THEN** the contract store checks fail

### Requirement: STO-023 The override data is the only hand-edited naming input

The contract store SHALL hold one override file, `overrides.json`, for each OSCAL release. It is the only naming data
that a person edits. It holds these items:

1. The singular local name of each list item, keyed by the pointer of the item.
2. The canonical names that replace a rule-derived name, keyed by pointer.
3. The explicit merges. Each merge is a set of two or more pointers that produce one type.

#### Scenario: STO-023.03 A name change is an override edit

- **WHEN** a person changes the canonical name of a type
- **THEN** the person edits `overrides.json`, and the generation writes the new name to `names.json`

### Requirement: STO-024 Each override resolves and has an effect

Each pointer in the override file of [STO-023] MUST resolve in the complete schema. Each override MUST have an effect
on the generated manifest. The generation MUST fail and name the entry when an override has an unresolvable pointer or
no effect.

#### Scenario: STO-024.01 Override with an unknown pointer fails

- **WHEN** the override file names a pointer that does not resolve in the complete schema
- **THEN** the generation fails and names the pointer

#### Scenario: STO-024.02 Unused override fails

- **WHEN** the override file replaces the name of a pointer with the name that the rules already give it
- **THEN** the generation fails and names the override

#### Scenario: STO-024.03 Explicit merge with an unknown pointer fails

- **WHEN** an explicit merge of the override file lists a pointer that does not resolve in the complete schema
- **THEN** the generation fails and names the pointer

### Requirement: STO-025 The manifest is generated from fixed inputs and is reproducible

The manifest SHALL be the output of a generation step with only these inputs:

1. The complete schema of the release.
2. The override file of the release.
3. The manifest of the previous OSCAL release, when the contract store holds one.

Two runs with the same inputs SHALL produce byte-identical files. The contract store checks SHALL run the generation for
each OSCAL release, in release order. The checks MUST fail when a result differs from the committed
`names.json` of that release.

#### Scenario: STO-025.01 Hand edit of the manifest fails the check

- **WHEN** a person changes a name in `names.json` and does not change the override file
- **THEN** the contract store checks fail, because the generated manifest differs from the committed file

#### Scenario: STO-025.02 Generation is reproducible

- **WHEN** the generation runs twice on the same inputs
- **THEN** the two output files are byte-identical

#### Scenario: STO-025.03 Edit of a previous release manifest fails the check

- **WHEN** a pull request changes a name in the manifest of a previous OSCAL release
- **THEN** the contract store checks fail, because the regenerated manifest of that release differs from the committed
  file

### Requirement: STO-026 The generation checks the manifest of the previous release before use

Before the generation of [STO-025] uses the manifest of the previous OSCAL release, it MUST check
that manifest against [STO-122], [STO-123], [STO-021], and the hash of the previous schema.

#### Scenario: STO-026.01 Previous manifest with a wrong schema hash

- **WHEN** the schema hash that the previous manifest records differs from the hash of the previous schema
- **THEN** the check of the previous manifest fails

### Requirement: STO-027 Published names stay the same in later releases

When the contract store holds the manifest of a previous OSCAL release, the generation SHALL keep the name of each type
whose pointer occurs in both releases. The derivation rules of this capability SHALL name only the types with new
pointers.

1. A new type whose rule-derived name equals a kept name MUST get another name: the module-prefixed name for a
   definition, or an override name for another type.
2. A kept name changes only through an override name, and the change is a breaking change.

#### Scenario: STO-027.01 Existing type keeps its name

- **WHEN** the previous manifest names a definition `Status`, and the new release keeps that definition
- **THEN** the new manifest also names it `Status`

#### Scenario: STO-027.02 New clashing definition is qualified

- **WHEN** a new release adds a definition with local name `status` in another module, and the previous manifest
  names an existing definition `Status`
- **THEN** the existing definition keeps `Status`, and the new definition gets the module-prefixed name

### Requirement: STO-028 The generation reports each dropped name

The generation of [STO-027] MUST report each name of the previous manifest that it drops, because its pointer is not
in the new schema.

#### Scenario: STO-028.01 Dropped name is reported

- **WHEN** a pointer of the previous manifest does not resolve in the new schema
- **THEN** the generation reports the name of that entry as dropped

#### Scenario: STO-028.02 Each dropped name is reported

- **WHEN** the pointers of two entries of the previous manifest do not resolve in the new schema
- **THEN** the generation reports the names of both entries as dropped

### Requirement: STO-029 A changed released name needs a breaking version increment

The contract store checks SHALL compare `names.json` with the manifest of the same OSCAL release in
the latest release: the release tag on the main branch with the highest Semantic Versioning
precedence for that OSCAL release. The checks MUST fail when a released name is changed or
removed, unless the version increments the major component, or the minor component when the major
component is 0. The checks SHALL list each changed or removed name, also when the version permits
the change.

#### Scenario: STO-029.01 Rename without a breaking increment fails

- **WHEN** a pull request changes a released canonical name and keeps the major and minor components of the version
- **THEN** the contract store checks fail and name the changed type

#### Scenario: STO-029.02 Added type passes without a breaking increment

- **WHEN** a pull request adds an entry for a new type and changes no released name
- **THEN** the name check passes

#### Scenario: STO-029.04 Permitted rename is listed

- **WHEN** a pull request renames a released type and increments the version as a breaking change
- **THEN** the name check passes and lists the old name and the new name

#### Scenario: STO-029.05 Highest precedence tag is the latest release

- **WHEN** the main branch has the release tags `v0.5.0+oscal.1.2.3` and `v0.6.0+oscal.1.2.3`
- **THEN** the name check compares with the manifest of `v0.6.0+oscal.1.2.3`

### Requirement: STO-031 The name check fails when it cannot read the release tags

The checks of [STO-029] MUST fail when they cannot read the release tags or the history of the main branch. The checks
pass without a comparison only when they read the tags, and no release tag for that OSCAL release holds a manifest.

#### Scenario: STO-031.01 Unreadable tags fail the check

- **WHEN** the checks run in a clone that has no release tags or only part of the history
- **THEN** the name check fails, and it does not pass as if no released manifest exists

#### Scenario: STO-031.02 No released manifest

- **WHEN** the checks read the release tags, and no release tag for the OSCAL release holds a manifest
- **THEN** the name check passes without a comparison

### Requirement: STO-032 Canonical type names derive from OSCAL name scopes, not from generator ordinals

The canonical name of each type SHALL derive from the place in the complete OSCAL schema that defines the type, and
from the name scope that OSCAL gives that place. It MUST NOT derive from the order in which a code generator walks the
schema.

#### Scenario: STO-032.02 Schema reorder does not change names

- **WHEN** a later OSCAL release reorders the top-level document definitions
- **THEN** every canonical type name stays the same, because names derive from the definition identity and not from
  position

### Requirement: STO-033 Each place in the schema has a local name

The local name of a place in the complete schema SHALL be one of these:

1. For a definition with key `<namespace>:<local-name>`: `<local-name>`.
2. For an object that a property holds directly: the property key.
3. For the item of a list property: the singular name of one item, for example `origin` for the list `origins`. The
   override data of the naming manifest records it, because the schema does not hold it.
4. For a union branch: the local name of the union.

#### Scenario: STO-033.01 Local name of a definition

- **WHEN** the schema defines the key `oscal-complete-oscal-metadata:hash`
- **THEN** the local name of the definition is `hash`

#### Scenario: STO-033.02 Local name of a list item

- **WHEN** the list property `methods` of the `observation` definition holds items, and the override data records the
  singular name `method` for them
- **THEN** the local name of the item is `method`, not `methods`

### Requirement: STO-034 A definition is named from its local name

The canonical name of a definition SHALL be the PascalCase form of its local name, as [STO-033] defines.

#### Scenario: STO-034.01 Local name maps to PascalCase

- **WHEN** the schema defines a type with key `oscal-complete-oscal-control-common:parameter`
- **THEN** the canonical type name is `Parameter`

### Requirement: STO-035 The root schema is named OscalDocument

The root schema is the union of the document wrappers. Its canonical name SHALL be `OscalDocument`.

#### Scenario: STO-035.01 Root schema name

- **WHEN** the derivation names the root schema
- **THEN** the canonical name is `OscalDocument`

### Requirement: STO-037 Document wrapper names derive from each wrapper's single body field

The implementation SHALL name each document wrapper `<PascalCaseBodyField>Document`. It SHALL read
the body field ([PRS-013]) from the wrapper itself, with the `$schema` directive field excluded.

#### Scenario: STO-037.01 Wrapper named from its body field

- **WHEN** a wrapper type holds a single body field `system-security-plan` plus the `$schema` directive field
- **THEN** the wrapper's canonical name is `SystemSecurityPlanDocument`

#### Scenario: STO-037.02 Schema directive field is excluded from derivation

- **WHEN** the derivation inspects a wrapper's fields to find its body field
- **THEN** the `$schema` directive field is not treated as the body field

#### Scenario: STO-037.03 The eight wrapper names

- **WHEN** the derivation names the document wrappers of the complete schema
- **THEN** the names are `CatalogDocument`, `ProfileDocument`, `ComponentDefinitionDocument`,
  `SystemSecurityPlanDocument`, `AssessmentPlanDocument`, `AssessmentResultsDocument`,
  `PlanOfActionAndMilestonesDocument`, and `MappingCollectionDocument`

### Requirement: STO-038 Definitions that share a local name across modules get module-prefixed names

The derivation MUST keep definitions in different modules that share a local name distinct, and
MUST NOT merge them. When two or more definitions share a local name, the canonical name of each
SHALL be the PascalCase module name, then the PascalCase local name. The module name is the part of
the namespace after `oscal-complete-oscal-`. A name that the naming manifest pins for a definition
has precedence over this rule.

#### Scenario: STO-038.01 Colliding short names get namespace-qualified names

- **WHEN** two definitions in different modules both have local name `control-implementation`
- **THEN** one becomes `ComponentDefinitionControlImplementation` and the other becomes `SspControlImplementation`

#### Scenario: STO-038.03 A definition that clashes only with an inline type keeps its local name

- **WHEN** the `ssp` module defines `status`, and an inline object under `system-component` has local name `status`
- **THEN** the definition is named `Status` and the inline type is named `SystemComponentStatus`, because the inline
  type carries the canonical name of its parent

### Requirement: STO-039 Union branches are named from the union and the property that only the branch has

Each branch of a union SHALL have a distinguishing property that no other branch has. The branch
requires that property, or only the branch defines it. The canonical name of a branch
SHALL be the canonical name of the union, then `With`, then the PascalCase name of the
distinguishing property. The canonical name of the union comes from the rules for its place in the
schema. The naming manifest SHALL record the distinguishing property of each branch, also when the
branch defines it as optional.

#### Scenario: STO-039.01 Numbered variant gets a meaningful name

- **WHEN** the profile `merge` union has three branches that require `flat`, `as-is`, and `custom`
- **THEN** the branches are named `MergeWithFlat`, `MergeWithAsIs`, and `MergeWithCustom`, and no name carries an
  ordinal

#### Scenario: STO-039.02 Branch named from its distinguishing property

- **WHEN** one branch of the `catalog:group` union defines `groups`, the other branch defines `controls`, and the
  naming manifest has no override for the branches
- **THEN** the branches are named `CatalogGroupWithGroups` and `CatalogGroupWithControls`

#### Scenario: STO-039.03 Union named from its place

- **WHEN** the `profile:merge` definition is a union
- **THEN** the canonical name of the union is `Merge`, as for any definition, and each branch name starts with `Merge`

#### Scenario: STO-039.04 Variant records its distinguishing property when the branch defines it as optional

- **WHEN** the `CatalogGroup` entry records the distinguishing properties `groups` and `controls`, and each branch
  defines its distinguishing property as optional
- **THEN** the `property` member of the two variants is `groups` and `controls`

### Requirement: STO-043 Inline types are named from the canonical name of their parent and their own local name

An inline type is an object or a union in the complete schema that is not a definition. The canonical name of an
inline type SHALL be the canonical name of its parent type, followed by its own PascalCase local name. The parent type
is the nearest definition, inline type, or union that holds the inline type. When a union branch holds the inline
type, the parent type is the union, not the branch. The canonical name of the parent includes any override name of the
parent.

#### Scenario: STO-043.01 Inline object named from its parent

- **WHEN** the `system-component` definition holds an inline object in its `status` property
- **THEN** the canonical name of the inline type is `SystemComponentStatus`

#### Scenario: STO-043.02 Two inline types with the same local name stay distinct

- **WHEN** the `system-component` definition and the `finding-target` definition each hold a different inline object
  in a `status` property
- **THEN** the inline types are named `SystemComponentStatus` and `FindingTargetStatus`

#### Scenario: STO-043.03 Nested inline type uses the canonical name of its parent

- **WHEN** the `back-matter` definition holds the list item `resource`, and that item holds an inline object in its
  `citation` property
- **THEN** the item type is named `BackMatterResource`, and the inline object is named `BackMatterResourceCitation`

#### Scenario: STO-043.04 Inline type in a union branch uses the name of the union

- **WHEN** a branch of the inline union `TaskTiming` holds an inline object in its `on-date` property
- **THEN** the canonical name of the inline object is `TaskTimingOnDate`

#### Scenario: STO-043.05 Override name of a parent carries down

- **WHEN** the override data names the inline object `risk-log` of the `risk` definition `RiskLog`, and that object
  holds the list item `entry`
- **THEN** the canonical name of the item type is `RiskLogEntry`

#### Scenario: STO-043.06 List items use the singular local name

- **WHEN** the list property `origins` of the `poam-item` definition holds inline objects, and the override data
  records the singular name `origin`
- **THEN** the canonical name of the item type is `PoamItemOrigin`

### Requirement: STO-044 Each enum site is a named type, marked open or closed

Each enum site SHALL produce a canonical enum type, also for a closed enum. The kinds of enum are:

1. An enum in an `anyOf` with its base datatype is open.
2. An enum in an `allOf` with its base datatype is closed.

#### Scenario: STO-044.02 Closed enum gets a type

- **WHEN** the `parameter-selection` definition holds the values `one` and `one-or-more` in an `allOf` with a token
  datatype, in its `how-many` property
- **THEN** the derivation produces a closed enum type named `ParameterSelectionHowMany`

#### Scenario: STO-044.03 Open enum is marked open

- **WHEN** the `hash` definition holds the `algorithm` enum in an `anyOf` with a string datatype
- **THEN** the naming manifest marks `HashAlgorithm` as open

### Requirement: STO-045 An enum is named from its owner type and its property

The canonical name of an enum SHALL be the canonical name of its owner type, then the PascalCase local
name of its property. The owner type is the nearest definition, inline type, or union that holds the property, as
[STO-043] defines for a parent type. For a list property, the local name is the singular name of an item, as
[STO-033] defines. An enum that a definition holds directly, as its own `anyOf` or `allOf` with a base datatype, SHALL
take the canonical name of the definition.

#### Scenario: STO-045.01 Enum named from owner and property

- **WHEN** the `hash` definition holds an enum in its `algorithm` property
- **THEN** the canonical name of the enum is `HashAlgorithm`

#### Scenario: STO-045.02 Enum held directly by a definition

- **WHEN** the `assessment-common:risk-status` definition is an `anyOf` of a token datatype and an enum
- **THEN** the derivation produces an open enum type named `RiskStatus`

#### Scenario: STO-045.03 Enums of an inline owner share its canonical name

- **WHEN** the inline `status` object of the `finding-target` definition holds an enum in its `state` property and an
  enum in its `reason` property
- **THEN** the enums are named `FindingTargetStatusState` and `FindingTargetStatusReason`

#### Scenario: STO-045.04 Enums with the same owner local name stay distinct

- **WHEN** the `ssp:status` definition, the inline `status` object of `system-component`, and the inline `status`
  object of `finding-target` each hold an enum in a `state` property
- **THEN** the enums are named `StatusState`, `SystemComponentStatusState`, and `FindingTargetStatusState`

#### Scenario: STO-045.05 Enum in a list property uses the singular name

- **WHEN** the `observation` definition holds an enum in the items of its list property `methods`, and the override
  data records the singular name `method`
- **THEN** the canonical name of the enum is `ObservationMethod`

### Requirement: STO-046 A property that holds one item or a list of items is a single-or-many type

A property that the complete schema expresses as a union of one item and a list of one or more of
the same item SHALL produce a type of the single-or-many kind, not a union with named branches. The
canonical name of the type SHALL be the canonical name of the nearest definition, inline type, or
union that holds the property, followed by the PascalCase property key. The naming manifest SHALL
record the canonical name of the item type.

#### Scenario: STO-046.01 One-or-list property is a single-or-many type

- **WHEN** the `mappings` property of the `mapping-collection` definition accepts one `mapping` or a list of
  `mapping` items
- **THEN** the derivation produces a single-or-many type named `MappingCollectionMappings` with item type `Mapping`

### Requirement: STO-048 Each pointer of an entry resolves and belongs to that entry only

The pointers of [STO-015] SHALL meet these constraints:

1. Each entry has one or more pointers. An entry has more than one pointer only when the derivation rules of this
   capability merge those places into one type.
2. A pointer occurs in no more than one entry.
3. Each pointer resolves to a subschema of the complete schema.
4. A scalar definition of [GEN-006] has no entry, unless it holds an enum directly, as [STO-045] defines.

#### Scenario: STO-048.01 Merged type holds every place

- **WHEN** one type comes from the two branches of the `parties` union
- **THEN** its entry holds the pointer of the place in each branch, and no other entry holds either pointer

#### Scenario: STO-048.02 Unresolvable pointer is invalid

- **WHEN** a manifest entry holds a pointer that does not resolve in the complete schema
- **THEN** the manifest is invalid

#### Scenario: STO-048.03 Scalar definition with an enum has an entry

- **WHEN** the `assessment-common:risk-status` definition holds an enum directly
- **THEN** the manifest has an entry of kind `enum` named `RiskStatus` for the definition

#### Scenario: STO-048.04 Scalar definition without an enum has no entry

- **WHEN** a definition wraps one constrained string value and holds no enum
- **THEN** no entry of the manifest holds the pointer of that definition

### Requirement: STO-049 Types deduplicate only for union-branch copies and explicit merges

Each element type that several document types use, for example `metadata`, SHALL produce one
canonical type. Two places SHALL produce one canonical type only when one of these is true:

1. The JSON pointers of the two places differ only in the index of one or more union branches.
2. The naming manifest lists the two places as an explicit merge.

Equal structure alone MUST NOT merge two places. Two places that merge MUST be structurally
identical: the same fields, field types and constraints.

#### Scenario: STO-049.01 A shared type referenced by many document types yields one canonical type

- **WHEN** several document types use the `metadata` element type
- **THEN** the derivation produces a single `Metadata` type, not one Metadata type per document type

#### Scenario: STO-049.02 Same name but different structure is not deduplicated

- **WHEN** two definitions share a local name but differ in their fields or constraints
- **THEN** the derivation keeps them as two distinct types and does not merge them

#### Scenario: STO-049.03 Copies in union branches merge

- **WHEN** the two branches of the `parties` union each hold an `external-ids` list with the same item structure
- **THEN** the derivation produces one canonical type for the item, and the naming manifest records both places for it

#### Scenario: STO-049.04 Equal enum values at unrelated places do not merge

- **WHEN** two enums at unrelated places have the same values, and the naming manifest does not list them as an
  explicit merge
- **THEN** the derivation produces two enum types

#### Scenario: STO-049.05 Identical places merge

- **WHEN** the override data lists two places as an explicit merge, and the two places have the same fields, field
  types, and constraints
- **THEN** the derivation produces one canonical type, and the naming manifest records both places for it
### Requirement: STO-041 Derivation guards abort and name each failure

The derivation MUST abort and name each failure when a guard fails:

1. A wrapper does not have exactly one body field of [STO-037].
2. There are more or fewer wrappers than top-level document types.
3. No override covers a duplicate canonical name.
4. A list item has no singular local name of [STO-033].
5. A branch does not have exactly one distinguishing property of [STO-039].
6. Two places that [STO-049] merges are not structurally identical.

Guards 3 to 6 report every failure at once.

#### Scenario: STO-041.01 Ambiguous wrapper aborts

- **WHEN** a wrapper has two body fields after the `$schema` directive field is excluded
- **THEN** the derivation stops and names that wrapper

#### Scenario: STO-041.02 Wrapper count mismatch aborts

- **WHEN** the number of derived wrappers does not equal the number of top-level document types in the schema
- **THEN** the derivation stops

#### Scenario: STO-041.03 Uncovered collisions are all reported

- **WHEN** two distinct definitions still resolve to the same canonical name and no override covers them
- **THEN** the derivation stops and reports every uncovered collision, not just the first one found

#### Scenario: STO-041.04 Missing singular name aborts

- **WHEN** a list property holds inline items, and the override data has no singular local name for the items
- **THEN** the derivation stops and names the list property

#### Scenario: STO-041.05 Branch without a distinguishing property aborts

- **WHEN** every property of a union branch also occurs in another branch of the same union
- **THEN** the derivation stops and names the branch

#### Scenario: STO-041.06 Merge of different structures aborts

- **WHEN** the override data lists two places as an explicit merge, and the two places have different fields
- **THEN** the derivation stops and names both places

#### Scenario: STO-041.07 Each missing singular name is reported

- **WHEN** two list properties hold inline items, and the override data has no singular local name for either
- **THEN** the derivation stops and names both list properties

### Requirement: STO-061 The ledger says who implements the requirements of each capability

Each prefix entry of `openspec/spec-ids.yaml` SHALL hold `implemented-by`. The value is `binding` when a binding
implements the requirements of the capability, and `contract-store` when the contract store implements them. The
contract store checks MUST fail when a prefix entry has no `implemented-by`, or has another value.

#### Scenario: STO-061.01 Prefix entry without the flag fails

- **WHEN** a prefix entry of the ledger has no `implemented-by`
- **THEN** the contract store checks fail and name the prefix

#### Scenario: STO-061.02 New capability needs the flag

- **WHEN** a pull request adds a capability and its prefix entry has no `implemented-by`
- **THEN** the contract store checks fail

### Requirement: STO-053 The contract store publishes a requirement index

The contract store SHALL publish `openspec/requirements.json`, generated from the main specs. It holds a format version
and one entry for each requirement of each capability that the ledger gives `implemented-by` `binding` ([STO-061]), in
identifier order. Each entry holds the identifier, the capability, and the title. The contract store checks MUST fail
when the committed index differs from the generator output. The spec artifact SHALL hold the index.

#### Scenario: STO-053.01 Index entry of a requirement

- **WHEN** the main specs hold [PRS-001] in the document-parsing capability
- **THEN** the index has an entry with the identifier `PRS-001`, the capability `document-parsing`, and the title
  `Parse an OSCAL document from text or bytes`

#### Scenario: STO-053.02 Stale index fails the contract store checks

- **WHEN** a pull request adds a requirement to the main specs and does not regenerate the index
- **THEN** the contract store checks fail

#### Scenario: STO-053.03 Retired requirement has no entry

- **WHEN** the ledger retires a requirement identifier
- **THEN** the index has no entry for that identifier

#### Scenario: STO-053.04 Spec artifact holds the index

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `openspec/requirements.json`

#### Scenario: STO-053.05 Requirement that a binding implements has an entry

- **WHEN** the ledger gives the document-parsing capability `implemented-by` `binding`
- **THEN** the index has an entry for [PRS-001]

#### Scenario: STO-053.06 Requirement that the contract store implements has no entry

- **WHEN** the ledger gives the contract-store capability `implemented-by` `contract-store`
- **THEN** the index has no entry for [STO-053]

### Requirement: STO-087 The requirement index marks each conditional requirement

The contract store SHALL keep `openspec/conditional-requirements.yaml`, the list of the
identifiers of the conditional requirements of [SRF-016]. In the requirement index, the entry of
each listed requirement SHALL hold `conditional` with the value `true`, and no other entry SHALL
hold `conditional`. The contract store checks MUST fail when the list names an identifier that the
index does not hold, or names one identifier more than once.

#### Scenario: STO-087.01 Listed requirement is marked

- **WHEN** the list holds `REF-012`
- **THEN** the index entry of `REF-012` holds `conditional` with the value `true`

#### Scenario: STO-087.02 Requirement that is not listed has no marker

- **WHEN** the list does not hold `PRS-001`
- **THEN** the index entry of `PRS-001` has no `conditional` member

#### Scenario: STO-087.03 Listed identifier that the index does not hold fails

- **WHEN** the list holds `STO-053`, a requirement that the contract store implements
- **THEN** the contract store checks fail and name `STO-053`

### Requirement: STO-110 The requirement index names the open departures of each requirement

In the requirement index of [STO-053], the entry of each requirement that the `requirements` of a
ledger entry with the `status` `open` names SHALL hold `departures`. Its value is the `id` of each
such ledger entry, in `id` order. `docs/oscal-departures.json` holds the entry of each such `id`.
No other entry SHALL hold `departures`. The contract store checks SHALL fail when the committed
index differs from the generator output.

#### Scenario: STO-110.01 A requirement that one open entry names

- **WHEN** the ledger entry `D-901` has the status `open` and names `PRS-017`, and no other open
  entry names `PRS-017`
- **THEN** the index entry of `PRS-017` holds `departures` with the value `["D-901"]`

#### Scenario: STO-110.02 A requirement that two open entries name

- **WHEN** the ledger entries `D-901` and `D-902` have the status `open`, and each names `PRS-017`
- **THEN** the index entry of `PRS-017` holds `departures` with the value `["D-901", "D-902"]`

#### Scenario: STO-110.03 A requirement that only an ended entry names

- **WHEN** the only ledger entry that names `PRS-018` has the status `retired`
- **THEN** the index entry of `PRS-018` has no `departures` member

#### Scenario: STO-110.04 A ledger edit without a new index

- **WHEN** a person adds `PRS-019` to the `requirements` of an open ledger entry, and does not
  regenerate the index
- **THEN** the contract store checks fail

#### Scenario: STO-110.05 A ledger entry that a later change adds

- **WHEN** a person adds an open ledger entry `D-901` that names `PRS-016`, changes no other file,
  and regenerates the index
- **THEN** the index entry of `PRS-016` holds `departures` with the value `["D-901"]`, and the
  contract store checks pass for the index

### Requirement: STO-100 Each requirement of the index has a classification

The contract store SHALL keep `openspec/oscal-classification.yaml`. Its map `classification` SHALL
give each requirement of the index of [STO-053] the value `true` or `false`. The value is `true`
when the requirement addresses normative behavior that OSCAL defines, or fills a NIST silence on a
topic that OSCAL covers. The contract store checks SHALL fail when a requirement of the index has
no value, or when the map names an identifier that the index does not hold.

#### Scenario: STO-100.01 A requirement without a value

- **WHEN** the index holds `PRS-001`, and the map `classification` does not name it
- **THEN** the contract store checks fail and name `PRS-001`

#### Scenario: STO-100.02 An identifier that the index does not hold

- **WHEN** the map `classification` names `STO-053`
- **THEN** the contract store checks fail and name `STO-053`

#### Scenario: STO-100.03 The spec artifact does not hold the classification

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive does not hold `openspec/oscal-classification.yaml`, and
  `openspec/requirements.json` holds no classification

### Requirement: STO-101 Each requirement that OSCAL defines has a Source line

Each requirement with the value `true` in the classification of [STO-100] SHALL have a line that
starts with `Source: ` above its first scenario, or SHALL be on the list `missing-source` of the
classification file. The contract store checks SHALL fail for a requirement that has neither. They
SHALL also fail when the list names a requirement that has such a line, that has the value
`false`, or that the index does not hold.

#### Scenario: STO-101.01 A requirement without a Source line

- **WHEN** `PRS-017` has the value `true`, its text has no `Source: ` line, and the list
  `missing-source` does not name it
- **THEN** the contract store checks fail and name `PRS-017`

#### Scenario: STO-101.02 A listed requirement that has a Source line

- **WHEN** the list `missing-source` names `PRR-003`, and the text of `PRR-003` has a `Source: `
  line
- **THEN** the contract store checks fail and name `PRR-003`

#### Scenario: STO-101.03 A requirement outside OSCAL

- **WHEN** `BMB-001` has the value `false`, and its text has no `Source: ` line
- **THEN** the Source line check passes for `BMB-001`

### Requirement: STO-102 The list of requirements without a Source line does not get longer

The contract store checks SHALL fail when the list `missing-source` of [STO-101] names a
requirement that the list at the base ref does not name. When the base ref has no classification
file, this check passes.

#### Scenario: STO-102.01 A new requirement on the list

- **WHEN** the list at the base ref does not name `PRS-028`, and the list names it
- **THEN** the contract store checks fail and name `PRS-028`

#### Scenario: STO-102.02 A shorter list

- **WHEN** the list at the base ref names `PRS-017` and `PRS-018`, and the list names only
  `PRS-018`
- **THEN** the ratchet check passes

### Requirement: STO-103 An open ledger entry names only requirements that OSCAL defines

Each identifier of `requirements` of a ledger entry of [STO-094] with the `status` `open` SHALL be
in the requirement index and SHALL have the value `true` in the classification of [STO-100]. The
contract store checks SHALL fail for an identifier that does not, and name the entry and the
identifier. An entry with another `status` records a departure that ended, and it can name a
requirement that was later removed.

#### Scenario: STO-103.01 A requirement that the index does not hold

- **WHEN** an `open` entry names `STO-008`
- **THEN** the contract store checks fail and name the `id` of the entry and `STO-008`

#### Scenario: STO-103.02 A requirement with the value false

- **WHEN** an `open` entry names `BMB-001`, and `BMB-001` has the value `false`
- **THEN** the contract store checks fail and name the `id` of the entry and `BMB-001`

#### Scenario: STO-103.03 An ended entry

- **WHEN** an entry with the status `retired` names a requirement that the index does not hold
- **THEN** the check of the requirements of the entry passes

### Requirement: STO-104 The contract store generates the departure report from the ledger

The contract store SHALL generate `docs/oscal-departures.json` from the ledger, and
`docs/oscal-departures.md` from the JSON file. The report SHALL hold each ledger entry and no
other entry. The member `description` of the JSON file SHALL state what the file holds and name
the Markdown file. The contract store checks SHALL fail when a committed file differs from the
generator output. The spec artifact SHALL hold both files, and the target of each relative link
of the Markdown file.

#### Scenario: STO-104.01 A ledger edit without a new report

- **WHEN** a person changes the `reason` of an entry and does not regenerate the report
- **THEN** the contract store checks fail and name `docs/oscal-departures.json`

#### Scenario: STO-104.02 A report edit by hand

- **WHEN** a person edits `docs/oscal-departures.md` by hand
- **THEN** the contract store checks fail and name `docs/oscal-departures.md`

#### Scenario: STO-104.03 The spec artifact holds the report

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds each file of `docs/`, with `docs/oscal-departures.json` and
  `docs/oscal-departures.md`, and the target of each relative link of `docs/oscal-departures.md`

#### Scenario: STO-104.04 The JSON report describes itself

- **WHEN** the contract store generates `docs/oscal-departures.json`
- **THEN** its top-level member `description` states that each entry comes from the ledger, and
  names `docs/oscal-departures.md`

#### Scenario: STO-104.05 A link to a file that the spec artifact does not hold

- **WHEN** `docs/oscal-departures.md` links `../openspec/oscal-departures.yaml`, and the spec
  artifact does not hold the ledger
- **THEN** the contract store checks fail and name the link

#### Scenario: STO-104.06 A reference definition to a file that the spec artifact does not hold

- **WHEN** `docs/oscal-departures.md` holds the reference definition
  `[ledger]: ../openspec/oscal-departures.yaml`, and the spec artifact does not hold the ledger
- **THEN** the contract store checks fail and name the link

### Requirement: STO-128 The JSON departure report has a JSON Schema and a format version

The contract store SHALL publish `docs/oscal-departures.schema.json`, the JSON Schema of
`docs/oscal-departures.json`, in the spec artifact. The report SHALL hold its format version in
`format`, conform to the schema, and the schema `title` SHALL end with that version. The checks
SHALL fail otherwise, and when a property is gone or `required` gains a member against the schema
at the base ref while the `const` of `format` is unchanged.

#### Scenario: STO-128.01 A report entry with a member that the JSON Schema does not define

- **WHEN** the generator gives the entry `D-901` a member that `docs/oscal-departures.schema.json`
  does not define
- **THEN** the contract store checks fail and name `docs/oscal-departures.json` and `D-901`

#### Scenario: STO-128.02 A report of another format version

- **WHEN** the JSON Schema accepts only the `format` 2, and the generator writes the `format` 1
- **THEN** the contract store checks fail and name `docs/oscal-departures.json`

#### Scenario: STO-128.03 The spec artifact holds the JSON Schema

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `docs/oscal-departures.schema.json`

#### Scenario: STO-128.04 A format version that the title of the JSON Schema does not follow

- **WHEN** the JSON Schema has the `const` 2 for `format` and the `title`
  `OSCAL departure report, format 1`
- **THEN** the contract store checks fail and name `docs/oscal-departures.schema.json`

#### Scenario: STO-128.05 A removed member without a new format version

- **WHEN** the JSON Schema at the base ref defines the property `reason` of `entry`, the JSON
  Schema of the change does not, and both have the `const` 1 for `format`
- **THEN** the contract store checks fail and name `docs/oscal-departures.schema.json` and `reason`

### Requirement: STO-121 The departure report starts with an introduction

The Markdown report SHALL start with an introduction that states:

1. What a departure is.
2. Who reads the report, and what a departure means for a binding.
3. The meaning of each member of an entry. Each kind and each status has the text of its item in
   [STO-093] or [STO-096].
4. When the data of the report changes.
5. Where to add or dispute an entry.

#### Scenario: STO-121.01 A kind with another definition

- **WHEN** the item `fills-silence` of [STO-093] has another text
- **THEN** the introduction holds that text for `fills-silence`, and the introduction comes before
  each other section of the report

### Requirement: STO-105 The departure report has an introduction, a summary, three indexes and the entries

The Markdown report SHALL hold, in this order:

1. An introduction, as [STO-121] states.
2. The count of entries of each kind, of each status and with the `upstream` `none`.
3. Tables by kind, by requirement and by capability that link each entry. An entry is in the row
   of each requirement that it names, and of the capability of each such requirement in the
   requirement index.
4. The body of each `open` entry, in `id` order.
5. A closing section with the body of each other entry, in `id` order.

#### Scenario: STO-105.01 An entry of two capabilities

- **WHEN** an entry names `CNS-017` and `ELV-001`
- **THEN** the table by capability links the entry in the row of `constraint-validation` and in the
  row of `element-validation`

#### Scenario: STO-105.02 A retired entry

- **WHEN** `D-002` has the status `retired`
- **THEN** the body of `D-002` is in the closing section, and the summary counts it under
  `retired`

#### Scenario: STO-105.03 A choice between sources

- **WHEN** an entry has the `kind` `chooses-between-sources`
- **THEN** its body names each source of `follows` as the source that the contract follows, and
  each source of `nist-source` as a source that gives another result

### Requirement: STO-106 The draft release notes list the changed departures

The draft release notes of a release SHALL have a section `Departures from OSCAL`. The base tag
is the release tag on the main branch with the highest precedence below `VERSION`. The section
SHALL list each entry of the ledger of the release commit that, against the ledger at the base tag:

1. Is new.
2. Has another `status`.
3. Has another `difference`, `reason` or `upstream`.

Without a base tag or its ledger, each entry is new. The generation SHALL fail when it cannot read
the tags.

#### Scenario: STO-106.01 A new entry and a changed status

- **WHEN** the ledger at the base tag holds `D-001` with the status `open`, and the ledger of the
  release commit holds `D-001` with the status `resolved-upstream` and a new `D-009`
- **THEN** the section lists `D-001` with the change of its status, and `D-009` as new

#### Scenario: STO-106.02 No change

- **WHEN** the ledger at the base tag and the ledger of the release commit hold the same entries
  with the same members
- **THEN** the section states that no departure changed

#### Scenario: STO-106.03 A shallow clone

- **WHEN** the generation runs in a clone with only part of the history
- **THEN** the generation fails, and it does not list each entry as new

### Requirement: STO-054 The contract store publishes a JSON Schema for the traceability record

The contract store SHALL publish `openspec/traceability.schema.json`, the JSON Schema of the traceability record of
[SRF-003]. The spec artifact SHALL hold it.

#### Scenario: STO-054.01 Entry with both kinds of identifier is invalid

- **WHEN** a record entry holds a contract requirement identifier and a binding-local requirement identifier
- **THEN** the record does not conform to the JSON Schema

#### Scenario: STO-054.02 Scenario identifier is invalid

- **WHEN** a record entry holds the scenario identifier `PRS-001.01`
- **THEN** the record does not conform to the JSON Schema

#### Scenario: STO-054.03 Spec artifact holds the JSON Schema

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `openspec/traceability.schema.json`

### Requirement: STO-055 The spec artifact holds the binding templates

The spec artifact SHALL hold `templates/binding/`: the files that a binding installs to check its
record and its specs before each commit. They include:

1. The binding checker.
2. A POSIX shell pre-commit hook that runs the binding checker. When the staged files hold
   `openspec/spec-ids.yaml`, it also runs `openspec validate --all --strict`.
3. An install script.
4. An agent guide, `AGENTS.md`.

#### Scenario: STO-055.01 Spec artifact holds the templates

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `templates/binding/`

#### Scenario: STO-055.02 Stale binding checker fails the contract store checks

- **WHEN** a pull request changes the identifier checks of the contract store and does not
  regenerate the binding checker
- **THEN** the contract store checks fail

#### Scenario: STO-055.03 Binding checker needs no installed package

- **WHEN** a binding runs the binding checker with Node.js 22 or later and git, in a repository that
  has no `node_modules` directory
- **THEN** the checker runs and reports its result

#### Scenario: STO-055.04 Archive with another hash fails the hook

- **WHEN** the archive file differs from the hash that the hook pins
- **THEN** the hook fails before it runs the binding checker, and checks no staged file

#### Scenario: STO-055.05 Agent guide cites an unknown contract store identifier

- **WHEN** the agent guide cites a contract store identifier that is neither live nor retired in the
  contract store
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-055.06 Hook of a binding with no ledger needs no OpenSpec

- **WHEN** the staged files hold no `openspec/spec-ids.yaml`, `openspec` is not on the PATH, and the
  staged record passes the binding checker
- **THEN** the hook passes, and does not run `openspec validate`

#### Scenario: STO-055.07 Hook of a binding with a ledger runs OpenSpec

- **WHEN** the staged files hold `openspec/spec-ids.yaml`, and `openspec` is not on the PATH
- **THEN** the hook fails, and its message names `openspec`

### Requirement: STO-056 The binding checker applies the identifier rules to the specs of a binding

For a binding that has the ledger `openspec/spec-ids.yaml`, the binding checker SHALL apply each
identifier check of the contract store to the main specs and the ledger. It reads the contract store
from the pinned spec artifact. It SHALL also fail when:

1. A prefix in the ledger is a prefix of the contract store, as [SRF-010] states.
2. A citation that uses a prefix of the contract store names no live or retired identifier of a
   capability that a binding implements ([STO-061]).

#### Scenario: STO-056.01 Contract contract store prefix in the ledger of a binding fails

- **WHEN** the ledger of a binding holds the prefix `PRS`
- **THEN** the binding checker fails and names the prefix

#### Scenario: STO-056.02 Citation of a contract store identifier resolves

- **WHEN** a binding spec cites [PRS-001] or `[PRS-001.01]`, and the pinned spec artifact holds that
  identifier
- **THEN** the binding checker reports no failure for the citation

#### Scenario: STO-056.03 Citation of an unknown contract store identifier fails

- **WHEN** a binding spec cites `[PRS-999]`, and the pinned spec artifact neither holds nor retires
  it
- **THEN** the binding checker fails and names the citation

#### Scenario: STO-056.04 Identifier rule of the contract store applies to a binding

- **WHEN** a requirement heading in a binding spec has a number at or above `next` for its prefix in
  the ledger of the binding
- **THEN** the binding checker fails, as the contract store check fails for the same heading in the
  contract store

#### Scenario: STO-056.05 Citation of a requirement that the contract store implements fails

- **WHEN** a binding spec cites `[STO-053]`
- **THEN** the binding checker fails and names the citation

#### Scenario: STO-056.06 Binding with no ledger gets no identifier check

- **WHEN** a binding has no `openspec/spec-ids.yaml`, and its record has a status for each
  requirement of the index and the correct badge
- **THEN** the binding checker reports no failure

### Requirement: STO-057 The binding checker checks the traceability record

The binding checker SHALL check the traceability record of a binding against the spec artifact that the binding pins.
It SHALL fail when:

1. The record does not conform to the JSON Schema of [STO-054].
2. A contract requirement identifier is not in the index of [SRF-016].
3. A binding-local requirement identifier names no requirement in the main specs of the binding, or starts with a
   prefix of the contract store, as [SRF-010] states.
4. An operation name occurs in more than one entry.

#### Scenario: STO-057.01 Record that does not conform fails

- **WHEN** a record entry holds a contract requirement identifier and a binding-local requirement identifier
- **THEN** the binding checker fails

#### Scenario: STO-057.02 Retired contract identifier fails

- **WHEN** a record entry holds the retired identifier [MDL-004]
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-057.03 Unknown binding-local identifier fails

- **WHEN** a record entry holds the binding-local identifier `PYB-009`, and the main specs of the binding have no
  requirement `PYB-009`
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-057.04 Operation name in two entries fails

- **WHEN** two record entries have the same operation name
- **THEN** the binding checker fails and names the operation

#### Scenario: STO-057.05 Valid record passes

- **WHEN** one record entry holds [PRS-001], and one entry holds the binding-local identifier `PYB-001` of a
  requirement in the main specs of the binding
- **THEN** the binding checker reports no failure for the record

### Requirement: STO-059 The manifest selects nodes with RFC 9535 queries

Each entry of the constraint manifest SHALL select nodes with queries in the syntax of RFC 9535 (JSONPath). A query SHALL
use only the syntax and the functions of RFC 9535. Each regular expression in a query, and the pattern of each `matches`
entry, SHALL be an I-Regexp of RFC 9485. The generation SHALL fail for a `matches` constraint whose pattern or datatype
gives no pattern that it can write as an I-Regexp.

#### Scenario: STO-059.01 A pattern that is not an I-Regexp fails the contract store checks

- **WHEN** the pattern of an entry is `\d+`, which is not an I-Regexp
- **THEN** the contract store checks fail

#### Scenario: STO-059.02 Each query of the committed manifest meets RFC 9535

- **WHEN** the contract store checks the committed manifest
- **THEN** each query compiles under RFC 9535, and each pattern is an I-Regexp

### Requirement: STO-068 Each entry of the constraint manifest holds three groups of queries

Each entry SHALL hold the [CNS-007] queries, with element context queries for each element type
that can hold a context node. A later requirement states the exceptions for `allowed-values`
entries and for `index` and `index-has-key` entries. A single-or-many type SHALL have those of its
item type. A target query SHALL select only the context node or its descendants. An `is-unique`
key field SHALL select at most one value.

#### Scenario: STO-068.01 The property entry has no element context queries for the type property

- **WHEN** the entry on `property` lists only the name `marking`, and an entry declared on a control lists more names
  for the properties of the control
- **THEN** the entry on `property` has no element context queries for the type `property`

#### Scenario: STO-068.02 An entry without target queries fails the manifest JSON Schema

- **WHEN** an entry of the manifest has no `target` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

#### Scenario: STO-068.03 A target in another document

- **WHEN** the Metapath target of a constraint is a union of a path in the same document and a `doc()` path into
  another document
- **THEN** the target queries select only the nodes of that union in the same document

#### Scenario: STO-068.04 The element context queries of a single-or-many type

- **WHEN** an entry has element context queries for the type `mapping` or for the type
  `mapping-collection-mappings`
- **THEN** its element context queries for the two types are the same

#### Scenario: STO-068.05 A target query that selects the array fails the contract store checks

- **WHEN** a target query of an entry is `$`, which selects the array that holds the context node
- **THEN** the contract store checks fail

#### Scenario: STO-068.06 A key field of an is-unique constraint that can select several values

- **WHEN** a key field of an `is-unique` constraint can select several values
- **THEN** the generation fails

### Requirement: STO-127 An allowed-values or index entry has element context queries only for a type that holds what it reads

An `allowed-values`, `index` or `index-has-key` entry SHALL have the element context queries of
[STO-068] only for these types:

1. `allowed-values`: a type whose element holds the context node of each entry in the applicable
   set of [CNS-008] of each target node in it.
2. `index` or `index-has-key`: a type that can hold a context node of the entry and of each
   `index` entry with its name, if its index of [CNS-014] is not partial.

#### Scenario: STO-127.01 The entries of the component identifiers of a system implementation

- **WHEN** the `index` entry `oscal-system-implementation-component-uuid-index` is the only
  `index` entry of its name, it is not partial, and its context node is a `system-implementation`
- **THEN** that entry and the `index-has-key` entry
  `oscal-system-implementation-component-depends-on-link-index` have element context queries for
  the type `system-implementation`

#### Scenario: STO-127.02 A reference to a role that the element type cannot hold

- **WHEN** the `index` entry of the index `index-metadata-role-id` has its context node in
  `metadata`, and an element of the type `system-implementation` cannot hold a `metadata`
- **THEN** the `index-has-key` entry `oscal-index-metadata-role-id` has no element context
  queries for the type `system-implementation`

#### Scenario: STO-127.03 The entries of a partial index

- **WHEN** the index `by-component-uuid` is partial
- **THEN** its `index` entry and its `index-has-key` entry have no element context queries for
  any type

### Requirement: STO-069 A partial index entry holds the queries of its remote part

An `index` entry SHALL have `partial` true when its constraint also selects nodes in another
document, and `partial` false otherwise. An `index` entry whose index is partial SHALL hold the
member `remote` of [CNS-027], and no other entry SHALL hold it. The generation SHALL write the link
queries from the argument of the `doc()` call of the target, and the target queries from the path
after that call. The manifest JSON Schema SHALL require the member for such an entry.

#### Scenario: STO-069.01 The system security plan entry holds the remote queries

- **WHEN** the contract store generates the manifest for OSCAL 1.2.3
- **THEN** the entry `oscal-ssp-by-component-uuid-index` holds `remote`, and no other entry holds it

#### Scenario: STO-069.02 A partial entry without the member fails the manifest JSON Schema

- **WHEN** an `index` entry of the manifest has `partial` true and no `remote` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

#### Scenario: STO-069.03 An index with a part in another document

- **WHEN** the constraint of an `index` entry is a union of nodes in the same document and nodes
  that `doc()` selects in another document
- **THEN** the entry has `partial` true

### Requirement: STO-108 The traceability record names the path of the conformance report

The record JSON Schema SHALL accept as `report` only a path whose file name is `conformance.md`.
The path is relative, has no `.` or `..` segment, has no `.git` segment and has no line break. The
binding checker SHALL read and write the conformance report only at the report path of [SRF-025],
and only when the path stays in the repository.

#### Scenario: STO-108.01 Record without the member

- **WHEN** the record has no `report`
- **THEN** the report path is `docs/conformance.md`

#### Scenario: STO-108.02 Record names another report path

- **WHEN** `report` of the record is `doc/conformance.md`
- **THEN** the record conforms to the record JSON Schema, and the report path is
  `doc/conformance.md`

#### Scenario: STO-108.03 Other file name is invalid

- **WHEN** `report` of the record is `docs/report.md`
- **THEN** the record does not conform to the record JSON Schema

#### Scenario: STO-108.04 Path outside the repository is invalid

- **WHEN** `report` of the record is `../conformance.md`
- **THEN** the record does not conform to the record JSON Schema

#### Scenario: STO-108.05 Symbolic link out of the repository fails

- **WHEN** `report` of the record is `doc/conformance.md`, and `doc` is a symbolic link to a
  directory outside the repository
- **THEN** the binding checker fails, names `doc/conformance.md`, and writes no file

#### Scenario: STO-108.06 Path in the version control directory is invalid

- **WHEN** `report` of the record is `.git/conformance.md`
- **THEN** the record does not conform to the record JSON Schema

#### Scenario: STO-108.07 Path with a line break is invalid

- **WHEN** `report` of the record is `docs/conformance.md` followed by a line feed
- **THEN** the record does not conform to the record JSON Schema

### Requirement: STO-109 The conformance report restates the claims of the record

The conformance report of [STO-108] SHALL state:

1. `VERSION` of the pinned archive, and `pin.sha256`.
2. Each requirement of `requirements`, in the group of its status, with a link to it at the
   release tag of that version. An empty group says so.
3. The number of cases, each failed case and each expected failure of `corpus`, or that the record
   has no `corpus`.
4. That it restates the record and does not prove that the binding ran the corpus.
5. A link to the contract store.

#### Scenario: STO-109.01 Report states the pin

- **WHEN** `VERSION` of the pinned archive is `0.14.0+oscal.1.2.3`, and `pin.sha256` is a hash H
- **THEN** the report holds `0.14.0+oscal.1.2.3` and H

#### Scenario: STO-109.02 Requirement links to its text at the tag of the pinned version

- **WHEN** `VERSION` of the pinned archive is `0.14.0+oscal.1.2.3`, and `requirements` gives
  [PRS-001] the status `implemented`
- **THEN** the report lists `PRS-001` in the group `implemented`, and links it to
  `https://github.com/cairn-proofs/oscal-bindings-specs/blob/v0.14.0%2Boscal.1.2.3/openspec/specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes`

#### Scenario: STO-109.03 Requirements are grouped by status

- **WHEN** `requirements` gives one requirement each of the statuses `implemented`,
  `not-implemented` and `not-offered`
- **THEN** the report lists each requirement once, in the group of its status

#### Scenario: STO-109.04 Report states the corpus result

- **WHEN** `corpus` has 580 cases, two failed cases and one expected failure
- **THEN** the report states 580 cases, and lists the identifiers of the two failed cases and of the
  expected failure

#### Scenario: STO-109.05 Record without a corpus result

- **WHEN** the record has no `corpus`
- **THEN** the report states that the record has no corpus result

#### Scenario: STO-109.06 Report states its limit and links to the contract store

- **WHEN** a reader opens the report
- **THEN** the report states that it restates the record and does not prove that the binding ran
  the corpus, and it links to `https://github.com/cairn-proofs/oscal-bindings-specs`

#### Scenario: STO-109.07 Empty group says so

- **WHEN** `requirements` gives no requirement the status `not-offered`
- **THEN** the report holds the group `not-offered`, and the group states that it is empty

### Requirement: STO-062 The contract store publishes one README sticker for bindings

The contract store SHALL publish `docs/sticker.md`. The file holds the Markdown of one badge for the
README of a binding. The badge shows the `badge` member of the traceability record in the repository
of the binding. It links to the conformance report of [STO-109] in that repository. The spec
artifact SHALL hold the file.

#### Scenario: STO-062.01 Spec artifact holds the sticker file

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `docs/sticker.md`

#### Scenario: STO-062.02 Sticker file holds one badge that reads the record

- **WHEN** a reader opens `docs/sticker.md`
- **THEN** the file holds the Markdown of one badge, and its URL reads `$.badge` from the record

#### Scenario: STO-062.03 Badge links to the conformance report

- **WHEN** a reader opens `docs/sticker.md`
- **THEN** the badge links to
  `https://github.com/<owner>/<repo>/blob/<branch>/docs/conformance.md`

### Requirement: STO-063 The binding checker writes the derived members of the record

The binding checker SHALL accept `--write`. It rewrites `badge` from the other members of the
record, and it writes the conformance report of [STO-109] to the report path of [STO-108]. With
`--results <file>`, a JSON object with the arrays `failed` and `expected` of case identifiers, it
also rewrites `corpus`, and it sets `cases` to the number of cases in the pinned corpus. It changes
no other member.

#### Scenario: STO-063.01 Write regenerates the badge

- **WHEN** a binding changes a status in its record and runs the checker with `--write`
- **THEN** `badge` holds the new shares, and the checker then reports no failure

#### Scenario: STO-063.02 Results set the corpus member

- **WHEN** a binding runs the checker with `--write --results` and a file with two failed and one expected case
- **THEN** `corpus.failed` has two identifiers, `corpus.expected` has one, and `corpus.cases` is the number of cases in
  the pinned corpus

#### Scenario: STO-063.03 Other members are unchanged

- **WHEN** a binding runs the checker with `--write`
- **THEN** `pin`, `operations` and `requirements` have the same value as before

#### Scenario: STO-063.04 Write creates the report at the default path

- **WHEN** a record has no `report`, the repository has no `docs/` directory, and the binding runs
  the checker with `--write`
- **THEN** `docs/conformance.md` holds the report, and the checker then reports no failure

#### Scenario: STO-063.05 Write uses the report path of the record

- **WHEN** `report` of the record is `doc/conformance.md`, and the binding runs the checker with
  `--write`
- **THEN** `doc/conformance.md` holds the report, and the checker writes no `docs/conformance.md`

### Requirement: STO-064 The binding checker checks the derived members of the record

The binding checker SHALL fail when:

1. `badge` differs from the text that [SRF-017] defines.
2. `corpus` breaks [SRF-019].
3. `requirements` breaks [SRF-016].
4. The file at the report path of [STO-108] does not exist.
5. The file differs from the conformance report of [STO-109] for the record and the pinned
   archive, other than in line endings.

#### Scenario: STO-064.01 Stale badge fails

- **WHEN** a status changes and `badge` is not regenerated
- **THEN** the binding checker fails and names `badge`

#### Scenario: STO-064.02 Corpus count of another corpus fails

- **WHEN** `corpus.cases` is 360 and the pinned corpus has 370 cases
- **THEN** the binding checker fails and names `corpus.cases`

#### Scenario: STO-064.03 Identifier that is not a case fails

- **WHEN** `corpus.failed` holds an identifier that is not a case of the pinned corpus
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-064.04 Missing status fails

- **WHEN** the index of the pinned version holds [PRS-001], and `requirements` has no status for it
- **THEN** the binding checker fails and names `PRS-001`

#### Scenario: STO-064.05 Not-offered status of a requirement that is not conditional fails

- **WHEN** the index entry of [PRS-001] has no `conditional`, and `requirements` gives `PRS-001`
  the status `not-offered`
- **THEN** the binding checker fails and names `PRS-001`

#### Scenario: STO-064.06 Missing report fails

- **WHEN** a record has no `report`, and the repository has no `docs/conformance.md`
- **THEN** the binding checker fails and names `docs/conformance.md`

#### Scenario: STO-064.07 Stale report fails

- **WHEN** a status changes, and the binding runs no write of the checker
- **THEN** the binding checker fails and names the report path

#### Scenario: STO-064.08 Report with other line endings passes

- **WHEN** the committed report is the report of the record with CRLF line endings
- **THEN** the binding checker reports no failure for the report

### Requirement: STO-131 The binding checker checks the README sticker of a binding

The binding checker SHALL read `README.md` at the root of the repository of the binding, outside
code. A sticker is a link whose text is an image, in Markdown or in HTML (`<a href><img src></a>`)
on one line, with the image URL `https://img.shields.io/badge/dynamic/json` and `label`
`oscal-bindings-specs`. The checker SHALL fail when a sticker has a `query` other than `$.badge`,
or breaks condition 3 of [SRF-018]. With no `README.md` or no sticker, it reports no failure.

#### Scenario: STO-131.01 Repository without a README

- **WHEN** the repository of the binding has no `README.md`, and the record passes the other checks
- **THEN** the binding checker reports no failure

#### Scenario: STO-131.02 README without a sticker

- **WHEN** `README.md` shows a Shields badge with another `label`, and no sticker
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.03 Sticker that links to the contract store

- **WHEN** a sticker in `README.md` links to `https://github.com/cairn-proofs/oscal-bindings-specs`
- **THEN** the binding checker fails, and names `README.md` and the link

#### Scenario: STO-131.04 Sticker of the sticker file

- **WHEN** `README.md` holds the sticker line of `docs/sticker.md` with an owner, a repository and a
  branch in place of the placeholders, and the record has no `report`
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.05 Encoded report path

- **WHEN** `report` of the record is `docs/claims#2026/conformance.md`
- **THEN** the binding checker reports no failure for a sticker whose link ends with
  `/docs/claims%232026/conformance.md`, and fails for a sticker whose link ends with
  `/docs/claims#2026/conformance.md`

#### Scenario: STO-131.06 Sticker that reads another file

- **WHEN** the record is `openspec/traceability.json`, and the `url` of a sticker names the file
  `spec-pin.json`
- **THEN** the binding checker fails, and names `README.md` and the `url`

#### Scenario: STO-131.07 Image of the sticker without a link

- **WHEN** `README.md` shows the image of the sticker, and the image is not the text of a Markdown
  link
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.08 Sticker in a code block

- **WHEN** a sticker that links to the contract store is only in a fenced code block of `README.md`
- **THEN** the binding checker reports no failure for the README

#### Scenario: STO-131.09 Record at another path

- **WHEN** the binding checker gets `--record meta/record.json`, and the `url` of the sticker ends
  with `/meta/record.json`
- **THEN** the binding checker reports no failure for the image of the sticker

#### Scenario: STO-131.10 Sticker with another query

- **WHEN** the image URL of a sticker has `label` `oscal-bindings-specs` and `query` `%24.other`, or
  no `query`
- **THEN** the binding checker fails, and names `README.md` and the `query`

#### Scenario: STO-131.11 HTML sticker that links to the contract store

- **WHEN** a sticker in `README.md` is written as `<a href="..."><img src="..."></a>` on one line,
  and the `href` is `https://github.com/cairn-proofs/oscal-bindings-specs`
- **THEN** the binding checker fails, and names `README.md` and the link

#### Scenario: STO-131.12 HTML sticker that links to the report

- **WHEN** a sticker in `README.md` is written as `<a href="..."><img src="..."></a>` on one line,
  the `href` is the report link of `docs/sticker.md`, and the `src` has `&amp;` between its
  parameters
- **THEN** the binding checker reports no failure for the README

### Requirement: STO-078 The hook and the install script read the archive file from the caller

The pre-commit hook and the install script SHALL read the pinned archive from the file that
`OSCAL_SPECS_ARCHIVE` names, at any path. The install script also reads it from `--archive`, which
has precedence. The hook SHALL fail when `OSCAL_SPECS_ARCHIVE` is not set or names no file. Its
message SHALL hold the value of `pin.archive` and the name `OSCAL_SPECS_ARCHIVE`.

#### Scenario: STO-078.01 Hook reads an archive outside the repository

- **WHEN** `OSCAL_SPECS_ARCHIVE` names a file outside the repository, and the file has the hash in
  `pin.sha256`
- **THEN** the hook runs the binding checker of that archive on the staged files

#### Scenario: STO-078.02 No named file fails the hook

- **WHEN** `OSCAL_SPECS_ARCHIVE` is not set
- **THEN** the hook fails, and its message holds the value of `pin.archive` and the name
  `OSCAL_SPECS_ARCHIVE`

#### Scenario: STO-078.03 The argument has precedence over the variable

- **WHEN** `OSCAL_SPECS_ARCHIVE` names one archive, and `--archive` names another archive that has
  the hash in `pin.sha256`
- **THEN** the install script installs the templates of the archive that `--archive` names

#### Scenario: STO-078.04 Pin move edits one file

- **WHEN** a binding changes `pin.sha256` in its record, sets `OSCAL_SPECS_ARCHIVE` to the new
  archive, and runs the install script
- **THEN** the hook verifies the new archive, and no other file holds the old pin

### Requirement: STO-079 The hook and the install script verify the archive file by its sha256

When the record holds a pin, the hook and the install script SHALL verify the archive file by
`pin.sha256` before they use the file. When the record does not exist, the install script SHALL
take `--sha256` and verify the file by it. When the record holds a pin, the install script SHALL
fail for `--sha256` and change no file.

#### Scenario: STO-079.01 Archive with another hash changes no file

- **WHEN** the record holds a pin, and the install script gets an archive file whose hash differs
  from `pin.sha256`
- **THEN** the script fails and changes no file

#### Scenario: STO-079.02 First install with another hash changes no file

- **WHEN** a binding with no record runs the install script with an archive file whose hash differs
  from `--sha256`
- **THEN** the script fails and changes no file

#### Scenario: STO-079.03 The sha256 argument fails when the record holds a pin

- **WHEN** the record holds a pin, and the install script gets `--sha256`
- **THEN** the script fails and changes no file

### Requirement: STO-080 The install script writes the record, the archive URL and the badge

When the record does not exist, the install script SHALL write a pin that holds the `--sha256`
value. On each run, it SHALL write `pin.archive`. The value is
`https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v<VERSION>/oscal-bindings-specs-<VERSION>.tar.gz`.
Here `<VERSION>` is `VERSION` of the archive with each `+` written as `%2B`. When the record exists and holds no pin, it SHALL fail and change no file. Then it SHALL run the
binding checker with `--write`.

#### Scenario: STO-080.01 First install writes the record

- **WHEN** a binding with no record runs the install script with `--archive` and `--sha256`
- **THEN** the script writes a record that holds that `sha256`

#### Scenario: STO-080.02 Install script refreshes the badge

- **WHEN** a binding runs the install script after a pin move
- **THEN** `badge` holds the version in `VERSION` of the new archive

#### Scenario: STO-080.03 Install script moves a record of format 1

- **WHEN** a binding with a record of format 1 runs the install script with `--archive` and
  `--sha256`
- **THEN** the script fails and changes no file

#### Scenario: STO-080.04 Install script writes the release asset URL

- **WHEN** a binding runs the first install with an archive whose `VERSION` is `0.11.0+oscal.1.2.3`
- **THEN** `pin.archive` is
  `https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz`

#### Scenario: STO-080.05 Pin move rewrites the URL

- **WHEN** a binding sets `pin.sha256` to the hash of a newer archive, and runs the install script
  with that archive
- **THEN** `pin.archive` is the release asset URL for `VERSION` of the newer archive

### Requirement: STO-081 The hook names the release asset for an archive with another hash

When the archive file has another sha256 than `pin.sha256`, the message of the hook SHALL hold the
value of `pin.archive`, and SHALL state that the file is not the pinned archive.

#### Scenario: STO-081.01 Stale archive file names the release asset

- **WHEN** `OSCAL_SPECS_ARCHIVE` names a file whose sha256 differs from `pin.sha256` of the staged
  record
- **THEN** the hook fails, and its message holds the value of `pin.archive` and states that the file
  is not the pinned archive

### Requirement: STO-082 The install script rewrites only the contract store block of AGENTS.md

The install script SHALL write the block of the template between the line `<!-- BEGIN oscal-bindings-specs -->` and
the line `<!-- END oscal-bindings-specs -->` of `AGENTS.md`. A file that does not exist gets the block only. A file
with no marker line keeps its text, and gets the block at the end. When the file holds marker lines, the script SHALL
keep each line outside the block, and SHALL fail and change no file unless it holds one start line above one end line.

#### Scenario: STO-082.01 New AGENTS.md holds the block only

- **WHEN** a binding with no `AGENTS.md` runs the install script
- **THEN** `AGENTS.md` is the block of the template

#### Scenario: STO-082.02 Text outside the block stays

- **WHEN** `AGENTS.md` holds text above the start line and text below the end line, and the binding
  runs the install script of a newer archive
- **THEN** the block is the block of the newer template, and the text above and below it is
  unchanged

#### Scenario: STO-082.03 Start line without an end line fails

- **WHEN** `AGENTS.md` holds the start line and no end line
- **THEN** the install script fails and changes no file

#### Scenario: STO-082.04 Two start lines fail

- **WHEN** `AGENTS.md` holds two start lines and one end line
- **THEN** the install script fails and changes no file

#### Scenario: STO-082.05 File with no marker line gets the block at the end

- **WHEN** `AGENTS.md` holds text and no marker line, and the binding runs the install script
- **THEN** the file holds its text unchanged, and then the block

### Requirement: STO-084 The install script writes only the files that the contract owns by default

Without the option `--openspec`, the install script SHALL write only these files:

1. The pre-commit hook.
2. The contract store block of `AGENTS.md`.
3. The traceability record, as [STO-080] states.

It SHALL also set `core.hooksPath` when it is not set. It MUST NOT write `openspec/config.yaml` or
`openspec/spec-ids.yaml` of the binding.

#### Scenario: STO-084.01 Default install writes no OpenSpec file

- **WHEN** a binding with no `openspec/config.yaml` and no `openspec/spec-ids.yaml` runs the first
  install without `--openspec`
- **THEN** the install passes, and neither file exists

#### Scenario: STO-084.02 Install keeps the config of the binding

- **WHEN** a binding has its own `openspec/config.yaml`, and runs the install script after a pin
  move
- **THEN** `openspec/config.yaml` is unchanged

### Requirement: STO-085 The option --openspec writes the ledger and the scaffold config of a binding

With `--openspec`, the install script SHALL write `openspec/spec-ids.yaml` and
`openspec/config.yaml` of the binding, each only when it does not exist. The config holds only a
`references` entry whose `id` is the store id. The store id is `oscal-bindings-specs-` followed by
`VERSION` of the archive, with each run of characters that are not letters or digits written as one
`-`. When the config exists and no `references` entry names the store id, the script SHALL print the
store id.

#### Scenario: STO-085.01 First install writes the scaffold config

- **WHEN** a binding with no `openspec/config.yaml` runs the first install with `--openspec` and an
  archive whose `VERSION` is `0.13.0+oscal.1.2.3`
- **THEN** `openspec/config.yaml` holds only one `references` entry, with the `id`
  `oscal-bindings-specs-0-13-0-oscal-1-2-3` and no `remote`, and `openspec/spec-ids.yaml` exists

#### Scenario: STO-085.02 Existing files of the binding stay

- **WHEN** a binding has `openspec/config.yaml` and `openspec/spec-ids.yaml`, and runs the install
  script with `--openspec`
- **THEN** both files are unchanged

#### Scenario: STO-085.03 Config that names another store id

- **WHEN** the `references` entry of `openspec/config.yaml` names `oscal-bindings-specs`, and the
  binding runs the install script with `--openspec`
- **THEN** the script prints the store id of the archive, and `openspec/config.yaml` is unchanged

### Requirement: STO-086 The option --openspec registers the pinned archive as an OpenSpec store

With `--openspec`, the install script SHALL extract the archive to the store directory, and register the directory as
an OpenSpec store with the store id of [STO-085]. The store directory is `--store-dir`, or else
`~/openspec/<store id>`. The script SHALL fail and change no file when the directory exists and holds no
`.openspec-store/store.yaml` with `version: 1` and that id, when the id is registered at another path, or when
`openspec` is not on the PATH.

#### Scenario: STO-086.01 Install registers the store of the pinned archive

- **WHEN** a binding runs the install script with `--openspec` and `--store-dir` of a directory that
  does not exist
- **THEN** OpenSpec lists the store id at that directory, the directory holds `openspec/specs/` of the archive, and
  its `openspec/config.yaml` holds `schema: spec-driven`

#### Scenario: STO-086.02 Second install with the same archive passes

- **WHEN** a binding runs the install script with `--openspec` twice, with the same archive and
  store directory
- **THEN** both runs pass, and OpenSpec lists the store id once, at that directory

#### Scenario: STO-086.03 Directory of another kind fails

- **WHEN** `--store-dir` names a directory that exists and holds no store metadata with the store id
- **THEN** the install script fails and changes no file

#### Scenario: STO-086.04 Store id registered at another path fails

- **WHEN** the store id is registered at a path other than the store directory
- **THEN** the install script fails, names that path, and changes no file

### Requirement: STO-066 The spec artifact holds the specs of the capabilities that a binding implements

The spec artifact SHALL hold `openspec/specs/<capability>/spec.md` for each capability that the ledger gives
`implemented-by` `binding` ([STO-061]), and no other spec. The contract store checks MUST fail when the specs in the
archive differ from those capabilities.

#### Scenario: STO-066.01 Spec artifact holds the spec of a binding capability

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `openspec/specs/document-parsing/spec.md`

#### Scenario: STO-066.02 Spec artifact holds no spec of a contract store capability

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds no file in `openspec/specs/contract-store/`

#### Scenario: STO-066.03 Spec of a new binding capability must be in the archive

- **WHEN** the ledger gives a new capability `implemented-by` `binding`, and `CONTENTS` does not list its spec
- **THEN** the contract store checks fail and name the capability

### Requirement: STO-067 No file of the spec artifact cites a requirement that the contract store implements

A Markdown or JSON file of the spec artifact SHALL NOT cite a requirement or a scenario of a capability that the ledger
gives `implemented-by` `contract-store` ([STO-061]), and SHALL NOT link to or name the path of the spec of such a capability. A citation is
an identifier in square brackets, or an identifier in the `requirements` of a corpus case. The contract store checks
MUST fail for such a citation or link, and name the file.

#### Scenario: STO-067.01 Binding spec cites a requirement of the contract store

- **WHEN** a requirement of the document-parsing capability cites [STO-037]
- **THEN** the contract store checks fail and name `openspec/specs/document-parsing/spec.md`

#### Scenario: STO-067.02 Shipped document links to the contract store spec

- **WHEN** `corpus/1.2.3/README.md` links to `openspec/specs/contract-store/spec.md`
- **THEN** the contract store checks fail and name `corpus/1.2.3/README.md`

#### Scenario: STO-067.03 Corpus case names a scenario of the contract store

- **WHEN** a case in `corpus/1.2.3/cases.json` lists `STO-005.01` in its `requirements`
- **THEN** the contract store checks fail and name `corpus/1.2.3/cases.json`

#### Scenario: STO-067.04 Shipped file names the path of the contract store spec

- **WHEN** a JSON Schema of `manifest/` holds the text `See openspec/specs/contract-store`
- **THEN** the contract store checks fail and name that file

### Requirement: STO-070 The contract store checks the Dafny files

The contract store checks SHALL run `dafny verify` on every Dafny file of `formal/dafny/`. They
SHALL fail when:

1. Dafny rejects a proof.
2. a Dafny file holds `assume`, `{:axiom}`, `{:verify false}` or an `{:extern` attribute.

#### Scenario: STO-070.01 A Dafny file with an assume statement

- **WHEN** a Dafny file of `formal/dafny/` holds the statement `assume false;`
- **THEN** the contract store checks fail and name that file

#### Scenario: STO-070.02 A proof that Dafny rejects

- **WHEN** Dafny reports a verification error in a file that `Api.dfy` includes
- **THEN** the contract store checks fail

### Requirement: STO-072 The spec artifact holds the verified constraint evaluator for each language

The spec artifact SHALL hold `evaluator/<language>/` for each of `javascript`, `python` and `go`. A
directory SHALL hold the translation of the Dafny checker into that language, with the runtime that
it needs and no other dependency. The checker gives the failures of the entries that
`docs/evaluator.md` lists, as [CNS-017] states. A JavaScript or Python copy SHALL work,
with no edit, at the path that `docs/evaluator.md` gives. `evaluator/go/` SHALL be a Go module that
names no binding.

#### Scenario: STO-072.01 Spec artifact holds one directory for each language

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `evaluator/javascript/`, `evaluator/python/` and `evaluator/go/`

#### Scenario: STO-072.02 A JavaScript copy at another path works

- **WHEN** a test copies `evaluator/javascript/` to another path, in a project with no other package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-072.03 A Python copy at another path works

- **WHEN** a test copies `evaluator/python/` to another path, in an environment with no other
  package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-072.04 A Go copy in a module builds

- **WHEN** a test copies `evaluator/go/` to a directory, and creates a module that requires the
  module path of `evaluator/go/go.mod` and replaces it with that directory
- **THEN** `go build` and `go vet` of the module succeed

#### Scenario: STO-072.05 The Go module names no binding

- **WHEN** the contract store generates `evaluator/go/`
- **THEN** `evaluator/go/go.mod` gives the module path
  `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go`, and each import of a package of the
  directory starts with that module path

### Requirement: STO-073 The contract store generates the evaluator from the Dafny source with a pinned toolchain

The contract store SHALL generate each `evaluator/<language>/` from the Dafny source of the checker.
It SHALL use the Dafny and Z3 versions that it pins, and the versions of the tools that edit the
translation. It SHALL generate only from a source that Dafny proves. The contract store checks MUST
fail when Dafny does not prove the source. They MUST fail when a file of `evaluator/` differs from a
new generation, is missing from it, or is not in it.

#### Scenario: STO-073.01 A contributor edits a shipped file

- **WHEN** a contributor edits one file of `evaluator/python/` by hand
- **THEN** the contract store checks fail and name the file

#### Scenario: STO-073.02 The source changes and the evaluator does not

- **WHEN** a contributor changes the Dafny source of the checker and does not generate the evaluator
  again
- **THEN** the contract store checks fail

#### Scenario: STO-073.03 A contributor adds a file

- **WHEN** a contributor adds a file to `evaluator/go/`
- **THEN** the contract store checks fail and name the file

### Requirement: STO-113 Each edit of the translation changes packaging or the document names it

Each edit that [STO-073] makes to a translation SHALL have an identifier and a kind. A `packaging` edit SHALL change only import paths, the entry point, the bundled runtime, the
module and package files, or formatting. Each other edit is a `code` edit. `docs/evaluator.md`
SHALL name each `code` edit by identifier, under "What the proof does not cover". The checks MUST
fail when the names and the `code` edits differ, or when a generation records other edits than the
list gives.

#### Scenario: STO-113.01 A code edit that the document does not name

- **WHEN** the generation has a `code` edit whose identifier the section of `docs/evaluator.md`
  does not name
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-113.02 The document names an identifier that is not a code edit

- **WHEN** the section of `docs/evaluator.md` names the identifier of a `packaging` edit, or an
  identifier that no edit has
- **THEN** the contract store checks fail and name the identifier

#### Scenario: STO-113.03 An edit with an unknown identifier

- **WHEN** the generation applies an edit whose identifier is not in the list of edits
- **THEN** the generation fails and names the identifier

#### Scenario: STO-113.04 A listed edit that the generation did not apply

- **WHEN** the list of edits holds an identifier for a language, and the generation of that
  language does not record that identifier
- **THEN** the generation fails and names the identifier

### Requirement: STO-114 The contract store publishes the Go evaluator as a module of each release

For each release whose archive holds `evaluator/go/go.mod`, the contract store SHALL push the tag
`evaluator/go/v<MAJOR.MINOR.PATCH>` of the release version on the commit of the release tag. The
checks of that release SHALL fail when:

1. That tag does not exist, or names another commit.
2. The files of the module at that version, as Go downloads and verifies it, differ from
   `evaluator/go/` of the archive. A `LICENSE` equal to the `LICENSE` of the archive is not a
   difference.

#### Scenario: STO-114.01 A module equal to the archive passes

- **WHEN** the module at the tag of release `0.14.0+oscal.1.2.3` holds the files of
  `evaluator/go/` of its archive
- **THEN** the checks report no failure for the module

#### Scenario: STO-114.02 A file that differs fails

- **WHEN** one file of the module differs from the same file of `evaluator/go/` of the archive
- **THEN** the checks fail and name the file

#### Scenario: STO-114.03 A missing tag fails

- **WHEN** the archive of release `0.14.0+oscal.1.2.3` holds `evaluator/go/go.mod`, and the tag
  `evaluator/go/v0.14.0` does not exist
- **THEN** the checks fail and name the tag

#### Scenario: STO-114.04 A tag on another commit fails

- **WHEN** the tag `evaluator/go/v0.14.0` names a commit other than the commit of the tag
  `v0.14.0+oscal.1.2.3`
- **THEN** the checks fail and name the tag

#### Scenario: STO-114.05 The LICENSE that Go adds passes

- **WHEN** `evaluator/go/` of the archive holds no `LICENSE`, and the module holds a `LICENSE` equal
  to the `LICENSE` of the archive
- **THEN** the checks report no failure for that file

#### Scenario: STO-114.06 A release without the module

- **WHEN** the archive of a release holds no `evaluator/go/go.mod`
- **THEN** the checks do not look for a module of that release

### Requirement: STO-074 Each shipped evaluator gives the expected failures of the corpus

The contract store checks SHALL run each `evaluator/<language>/` on each `parse` case of the corpus
that has a JSON document and `expected-constraints`, and on each valid JSON document. The checks
cover the entries that `docs/evaluator.md` lists. They MUST fail when the failures of
these entries for a case differ from the expected ones in identifier or location. They MUST fail on
any failure for a valid document. They MUST fail when a runner skips an input.

#### Scenario: STO-074.01 A failure at the wrong location

- **WHEN** an evaluator gives the right identifier of an entry for a case, at another location than
  the expected one
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.02 An evaluator that gives the expected failures

- **WHEN** an evaluator gives the expected failures for each input of the sets
- **THEN** the contract store checks report no failure for that language

#### Scenario: STO-074.03 A runner that skips a case

- **WHEN** the runner of a language runs one input fewer than the sets hold
- **THEN** the contract store checks fail and name the language

#### Scenario: STO-074.04 An evaluator that omits a has-cardinality failure

- **WHEN** an evaluator gives no failure for a `has-cardinality` entry that a case expects
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.05 An evaluator that gives an is-unique failure at the first node with a key

- **WHEN** two target nodes have the same key, a case expects an `is-unique` failure at the
  second, and an evaluator gives it at the first
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.06 An evaluator that gives an index failure at the first node with a key

- **WHEN** two target nodes have the same key, a case expects an `index` failure at the second,
  and an evaluator gives it at the first
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.07 An evaluator that omits an index-has-key failure

- **WHEN** a case expects an `index-has-key` failure for a key that is not in the index, and an
  evaluator gives no failure for that entry
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.08 An evaluator that omits an expect failure

- **WHEN** an evaluator gives no failure for an `expect` entry that a case expects
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.09 An evaluator that omits a matches failure

- **WHEN** an evaluator gives no failure for a listed `matches` entry that a case expects
- **THEN** the contract store checks fail and name the case and the language

### Requirement: STO-077 The contract store checks the matches entries that the evaluator rejects

`docs/evaluator.md` SHALL name each `matches` entry of the manifest whose pattern the verified
checker does not accept. The contract store checks SHALL fail when the `matches` entries that the
checker or a shipped evaluator rejects are not exactly the entries that the document names.

#### Scenario: STO-077.01 The checker rejects an entry that the document does not name

- **WHEN** the checker rejects the pattern of a `matches` entry that `docs/evaluator.md` does not
  name
- **THEN** the contract store checks fail and name the entry

#### Scenario: STO-077.02 The document names an entry that the checker accepts

- **WHEN** `docs/evaluator.md` names a `matches` entry whose pattern the checker accepts
- **THEN** the contract store checks fail and name the entry

#### Scenario: STO-077.03 A shipped evaluator rejects an entry that the document does not name

- **WHEN** the evaluator of one language rejects the pattern of a `matches` entry that
  `docs/evaluator.md` does not name
- **THEN** the contract store checks fail and name the entry and the language

### Requirement: STO-075 Each shipped evaluator checks a large document within a time limit

The contract store checks SHALL run each `evaluator/<language>/` on a generated document of at least
10 MB that holds known failures. They MUST fail when an evaluator takes more than 60 seconds, or
when its failures differ from the known ones.

#### Scenario: STO-075.01 An evaluator that is too slow

- **WHEN** an evaluator takes 9 minutes for the document
- **THEN** the contract store checks fail and name the language

#### Scenario: STO-075.02 An evaluator that misses a known failure

- **WHEN** an evaluator gives no failure for a part that the document makes invalid
- **THEN** the contract store checks fail and name the language

### Requirement: STO-076 The binding checker checks the copy of the evaluator of a binding

The binding checker SHALL check the member `evaluator` of the traceability record, as [SRF-020]
states, when the member has a `path`. It SHALL fail when:

1. The directory that `path` names is outside the repository of the binding, or does not exist.
2. A file under the directory, at any depth, differs from the file of `evaluator/<language>/` in the
   pinned spec artifact.
3. The pinned directory has a file that the directory lacks.
4. The directory has a file that the pinned directory lacks.

#### Scenario: STO-076.01 An identical copy passes

- **WHEN** a record names `evaluator/python/` copied with no edit
- **THEN** the binding checker reports no failure for the member

#### Scenario: STO-076.02 An edited file fails

- **WHEN** a binding changes one file of its copy, in a subdirectory
- **THEN** the binding checker fails and names the file

#### Scenario: STO-076.03 An extra file fails

- **WHEN** the copy holds a file that the pinned directory does not hold
- **THEN** the binding checker fails and names the file

#### Scenario: STO-076.04 A record without the member

- **WHEN** a record has no `evaluator` member
- **THEN** the binding checker checks no copy

#### Scenario: STO-076.05 A path outside the repository fails

- **WHEN** `path` is `../evaluator`
- **THEN** the binding checker fails and names the path

### Requirement: STO-115 The binding checker checks the Go module that a binding records

For a Go member of `evaluator`, the binding checker SHALL check the record, the `go.mod` and
`go.sum` of the binding, as [SRF-023] states. It SHALL fail when:

1. `version` is not `v` plus the `MAJOR.MINOR.PATCH` of the pinned `VERSION`.
2. The `go.mod` does not exist, does not require the module path of `evaluator/go/go.mod` at that
   version, or replaces it.
3. The `go.sum` does not exist, or lacks `<path> <version> h1:<hash>` or
   `<path> <version>/go.mod h1:<hash>`.

#### Scenario: STO-115.01 A Go record at the pinned version passes

- **WHEN** `VERSION` of the pinned spec artifact is `0.14.0+oscal.1.2.3`, the record has
  `evaluator` with `language` `go` and `version` `v0.14.0`, and the `go.mod` requires the module
  at `v0.14.0`
- **THEN** the binding checker reports no failure for the member

#### Scenario: STO-115.02 A version of another release fails

- **WHEN** `version` is `v0.13.0`, and `VERSION` of the pinned spec artifact is
  `0.14.0+oscal.1.2.3`
- **THEN** the binding checker fails and names the version

#### Scenario: STO-115.03 A go.mod without the requirement fails

- **WHEN** the `go.mod` requires the module at another version, or does not require it
- **THEN** the binding checker fails and names `go.mod`

#### Scenario: STO-115.04 A replace directive fails

- **WHEN** the `go.mod` replaces the module path with a directory
- **THEN** the binding checker fails and names `go.mod`

#### Scenario: STO-115.05 A go.sum without the hashes fails

- **WHEN** the `go.sum` lacks the line of the module at the pinned version with `h1:`, or the line
  of its `go.mod` with `h1:`
- **THEN** the binding checker fails and names `go.sum`

### Requirement: STO-116 The binding checker fails another source of the Go module

For a Go member of `evaluator`, the binding checker SHALL fail when the root of the repository of
the binding holds a file or directory that [SRF-024] forbids.

#### Scenario: STO-116.01 A go.work file fails

- **WHEN** the record, the `go.mod` and the `go.sum` pass [STO-115], and a `go.work` file is at the
  root
- **THEN** the binding checker fails and names `go.work`

#### Scenario: STO-116.02 A vendored module fails

- **WHEN** the record, the `go.mod` and the `go.sum` pass [STO-115], and the directory
  `vendor/<module path>` is at the root
- **THEN** the binding checker fails and names the directory

#### Scenario: STO-116.03 A vendor directory without the module passes

- **WHEN** the record, the `go.mod` and the `go.sum` pass [STO-115], and `vendor/` holds only other
  modules
- **THEN** the binding checker reports no failure for the member

### Requirement: STO-088 The contract store publishes its tenets in the README and in the OpenSpec config

The contract store SHALL publish its tenets in the section `## Tenets` of `README.md`.
The `context` of
`openspec/config.yaml` SHALL hold a section with the same heading and text. A section ends at the
next heading of level 1 or 2. Line breaks and indentation are not part of the text.
The checks SHALL fail when:

1. A file has no such section, or more than one.
2. A section is empty.
3. The two texts differ.

#### Scenario: STO-088.01 Same text with other line breaks passes

- **WHEN** the two sections hold the same words, and the `context` of `openspec/config.yaml` breaks
  and indents the lines in other places
- **THEN** the contract store checks pass

#### Scenario: STO-088.02 Changed tenet fails

- **WHEN** one word of a tenet in `openspec/config.yaml` differs from the same tenet in `README.md`
- **THEN** the contract store checks fail and name `README.md` and `openspec/config.yaml`

#### Scenario: STO-088.03 Missing section fails

- **WHEN** `README.md` has no section `## Tenets`
- **THEN** the contract store checks fail and name `README.md`
