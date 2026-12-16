## ADDED Requirements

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

The `status` of an entry is `open` while the contract departs. An entry stays in the ledger when
the departure ends. Its status is then `resolved-upstream` when an upstream fix ends the
departure, or `retired` when another cause ends it. The contract store checks SHALL fail when the
ledger at the base ref holds an `id` that the ledger does not hold. When the base ref has no
ledger, this check passes.

#### Scenario: STO-096.01 A removed entry

- **WHEN** the ledger at the base ref holds `D-003`, and the ledger does not
- **THEN** the contract store checks fail and name `D-003`

#### Scenario: STO-096.02 A changed status

- **WHEN** the ledger at the base ref holds `D-003` with the status `open`, and the ledger holds
  `D-003` with the status `retired`
- **THEN** the identifier check passes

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
`docs/oscal-departures.md` from that JSON file. The report SHALL hold each entry of the ledger
and no other entry. The contract store checks SHALL fail when a committed file differs from the
generator output. The spec artifact SHALL NOT hold the two files.

#### Scenario: STO-104.01 A ledger edit without a new report

- **WHEN** a person changes the `reason` of an entry and does not regenerate the report
- **THEN** the contract store checks fail and name `docs/oscal-departures.json`

#### Scenario: STO-104.02 A report edit by hand

- **WHEN** a person edits `docs/oscal-departures.md` by hand
- **THEN** the contract store checks fail and name `docs/oscal-departures.md`

#### Scenario: STO-104.03 The spec artifact does not hold the report

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds the other files of `docs/`, and holds neither report file

### Requirement: STO-105 The departure report has a summary, three indexes and the entries

The Markdown report SHALL hold, in this order:

1. The count of entries of each kind and of each status, and the count of entries with the
   `upstream` `none`.
2. Tables by kind, by requirement and by capability, with a link to each entry. An entry is in the
   row of each requirement that it names, and of the capability of each such requirement that the
   requirement index holds.
3. The body of each `open` entry, in `id` order.
4. A closing section with the body of each other entry, in `id` order.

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

## RENAMED Requirements

- FROM: `### Requirement: STO-008 The exclusion list names each defective constraint with its issue`
- TO: `### Requirement: STO-008 The departure ledger names each defective constraint with its issue`

- FROM: `### Requirement: STO-090 The exclusion list names each corrected constraint with its issue`
- TO: `### Requirement: STO-090 The departure ledger names each corrected constraint with its issue`

## MODIFIED Requirements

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

The contract store SHALL name each constraint of [STO-089] in an item with the effect `corrected`
of the `constraints` block of a ledger entry, and no other constraint. Each item SHALL identify one
`index-has-key` constraint with a key field without a pattern, as [STO-008] states for an item with
the effect `excluded`. The contract store checks SHALL fail for an item that does not. The
`upstream` of the entry SHALL be an issue of `usnistgov/OSCAL`.

#### Scenario: STO-090.01 An item that the list excluded also names

- **WHEN** an item with the effect `corrected` identifies a constraint that an item with the effect
  `excluded` also identifies
- **THEN** the contract store checks fail

#### Scenario: STO-090.02 An item with no key field to correct

- **WHEN** an item with the effect `corrected` identifies an `index-has-key` constraint whose key
  fields all have a pattern
- **THEN** the contract store checks fail

### Requirement: STO-091 The manifest entry of a corrected constraint removes the fragment prefix

The manifest entry of each constraint that an item of [STO-090] names SHALL give the prefix `#` of
[CNS-012] to each key field without a pattern. The entry keeps each other member that the
constraint as written gives it. The reference evaluator of the contract store checks SHALL apply
the same prefix to that constraint.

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
