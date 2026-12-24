## MODIFIED Requirements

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

### Requirement: STO-026 The generation checks the manifest of the previous release before use

Before the generation of [STO-025] uses the manifest of the previous OSCAL release, it MUST check
that manifest against [STO-122], [STO-123], [STO-021], and the hash of the previous schema.

#### Scenario: STO-026.01 Previous manifest with a wrong schema hash

- **WHEN** the schema hash that the previous manifest records differs from the hash of the previous schema
- **THEN** the check of the previous manifest fails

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

## REMOVED Requirements

### Requirement: STO-016 The manifest records each canonical type with its name, kind, and kind data

**Reason**: `manifest/names.schema.json` states the members of `names.json`, and [STO-123] checks
the schema hash.

**Migration**: Read `manifest/names.schema.json` for the members. [STO-123.03] holds the scenario
[STO-016.03].

### Requirement: STO-017 Each kind of manifest entry adds fixed data

**Reason**: `manifest/names.schema.json` states each kind and the data that it adds.

**Migration**: Read `manifest/names.schema.json`. [STO-037.01], [STO-039.02], [STO-044.03] and
[STO-046.01] hold the scenarios [STO-017.01] to [STO-017.04].

### Requirement: STO-018 The manifest records no field names, enum values, or enum member names

**Reason**: `manifest/names.schema.json` defines no such member, and [STO-021] fails for a member
that the JSON Schema does not define.

**Migration**: [STO-021.05] holds the rule of the scenarios [STO-018.01] and [STO-018.02].

### Requirement: STO-020 Each manifest format holds its format version in the member `format`

**Reason**: [STO-122] and [STO-124] fail for a `names.json` that is not a JSON object or has no
`format` member. Each JSON Schema of `manifest/` requires `format`.

**Migration**: [STO-122.05] holds the scenario [STO-020.01].

### Requirement: STO-022 The JSON Schemas of the manifest files constrain every string

**Reason**: `manifest/names.schema.json` holds the patterns, and [STO-021] fails for a file that
does not conform.

**Migration**: [STO-021.04] and [STO-021.05] hold the scenarios [STO-022.01] and [STO-022.02].

### Requirement: STO-030 The latest released artifact is the release tag with the highest precedence

**Reason**: [STO-029] defines the latest released spec artifact.

**Migration**: [STO-029.05] holds the scenario [STO-030.01].

### Requirement: STO-036 An override name has the status of a rule-derived name

**Reason**: [STO-023] lists the canonical names that replace a rule-derived name, and the
generation writes them to `names.json`.

**Migration**: [STO-023.03] holds the rule of the scenario [STO-036.01].

### Requirement: STO-040 A distinguishing property identifies a branch only when an object holds it

**Reason**: [STO-039] states which property the naming manifest records for each branch.

**Migration**: [STO-039.04] holds the scenario [STO-040.01].

### Requirement: STO-050 Merged places are structurally identical

**Reason**: [STO-049] states that two places that merge are structurally identical.

**Migration**: [STO-049.05] holds the scenario [STO-050.01].

### Requirement: STO-051 A merge is not a name collision

**Reason**: [STO-049] states when two places merge, and [STO-038] keeps two definitions with one
local name distinct.

**Migration**: [STO-038.01] holds the rule of the scenario [STO-051.01].

### Requirement: STO-052 Derivation guards abort on a missing singular name, an ambiguous branch, or an unequal merge

**Reason**: [STO-041] holds each derivation guard.

**Migration**: [STO-041.04] to [STO-041.07] hold the scenarios [STO-052.01] to [STO-052.04].

## RENAMED Requirements

- FROM: `### Requirement: STO-041 Derivation guards abort on ambiguity, count mismatch, or uncovered collision`
- TO: `### Requirement: STO-041 Derivation guards abort and name each failure`
