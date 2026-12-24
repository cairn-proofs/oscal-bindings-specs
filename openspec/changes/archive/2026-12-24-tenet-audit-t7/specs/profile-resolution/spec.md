## MODIFIED Requirements

### Requirement: PRR-042 A tracked URI of the chain

The import chain holds each profile whose resolution has started and not returned. The tracked
URIs of a profile on the chain are the URI that the operation gave to the resolver for it, its
retrieval URI and, for the first profile, the base URI of the caller without its fragment. When
the URI of an import is a tracked URI of a profile on the chain, the operation SHALL report the
resolution-error category of [ERR-001], and SHALL NOT call the resolver for it.

Source: NIST `req-circular-error`.

#### Scenario: PRR-042.01 A profile imports itself

- **WHEN** the `href` of an import of a profile resolves to the base URI of the profile
- **THEN** the operation reports the resolution-error category, and it does not call the resolver
  for that import

#### Scenario: PRR-042.02 A tracked URI from an rlink

- **WHEN** the `href` of an import is `#` and the `uuid` of a resource, and the `href` of its
  `rlink` resolves to the base URI of the profile
- **THEN** the operation reports the resolution-error category, and it does not call the resolver

#### Scenario: PRR-042.03 A chain that comes back

- **WHEN** profile A imports profile B, and profile B imports profile A
- **THEN** the operation reports the resolution-error category

### Requirement: PRR-040 A profile that the chain already holds

The `uuid` of a target profile can be the `uuid` of a profile on the import chain of [PRR-042],
or its retrieval URI can be a tracked URI of [PRR-042]. The operation SHALL then report the
resolution-error category of [ERR-001] and stop. The chain holds no catalog, so a catalog target
SHALL NOT report this error.

Source: NIST `req-circular-error`.

#### Scenario: PRR-040.01 The same profile from another URI

- **WHEN** profile B imports a URI that the resolver reads, and the retrieval URI gives a profile
  with the `uuid` of profile A
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-040.02 An embedded profile

- **WHEN** the caller gives a base URI, and an import of the profile reads another profile from a
  `base64` object
- **THEN** the operation returns the resolved catalog

#### Scenario: PRR-040.03 One catalog in two imports

- **WHEN** a profile imports one catalog twice
- **THEN** the operation returns the resolved catalog, and it reports no resolution error

### Requirement: PRR-005 include-all includes each control and group

An `include-all` of an import SHALL include each control of the imported catalog or resolved
catalog as NIST `req-include-all` states. It SHALL include each group that holds an included
control.

Source: NIST `req-include-all`.

#### Scenario: PRR-005.01 Each control and each group with a control

- **WHEN** an import has `include-all`, and the imported catalog holds a group with a control and
  a group with no control, and the `merge` is `as-is`
- **THEN** the result holds each control, and the group that holds a control

### Requirement: PRR-006 with-ids includes the named controls

A `with-ids` entry of an `include-controls` or `exclude-controls` SHALL select controls as NIST
`req-include-by-id` states.

Source: NIST `req-include-by-id`.

#### Scenario: PRR-006.01 A control with the id

- **WHEN** `with-ids` holds `ac-1`, and the imported catalog holds the control `ac-1`
- **THEN** the result holds `ac-1`

### Requirement: PRR-008 with-child-controls

A `with-child-controls` of a selection SHALL include or leave out the descendants of the selected
control as NIST `req-with-child-controls-yes`, `req-with-child-controls-no` and
`req-with-child-controls-none` state.

Source: NIST `req-with-child-controls-yes`, `req-with-child-controls-no` and `req-with-child-controls-none`.

#### Scenario: PRR-008.01 Descendants included

- **WHEN** `with-ids` holds `ac-2`, and `with-child-controls` is `yes`
- **THEN** the result holds `ac-2` and each descendant control of `ac-2`

#### Scenario: PRR-008.02 No with-child-controls

- **WHEN** `with-ids` holds `ac-2`, and the selection has no `with-child-controls`
- **THEN** the result holds `ac-2`, and it does not hold the descendants of `ac-2`

#### Scenario: PRR-008.03 A child that is not included

- **WHEN** `with-ids` holds `ac-2`, `with-child-controls` is `no`, and the `merge` is `flat`
- **THEN** the result holds `ac-2`, and it does not hold `ac-2.1`

### Requirement: PRR-009 exclude-controls

An `exclude-controls` SHALL remove controls from the inclusion of its import as NIST
`req-exclude` and `req-exclude-additional` state.

Source: NIST `req-exclude` and `req-exclude-additional`.

#### Scenario: PRR-009.01 Exclusion wins

- **WHEN** an import includes `ac-1` with `with-ids`, and excludes controls with the `matching`
  pattern `ac-*`
- **THEN** the selection does not hold `ac-1`

#### Scenario: PRR-009.02 An excluded child keeps its parent

- **WHEN** an import includes all controls, and excludes `ac-2.1` with `with-ids`
- **THEN** the selection does not hold `ac-2.1`, and it holds `ac-2`

### Requirement: PRR-020 An alter targets an included control

An `alter` SHALL apply to the included control whose `id` equals its `control-id`, also when that
control is nested in another control. An `alter` whose `control-id` matches no included control
SHALL be ignored.

Source: NIST `control-altering` and `req-modify-alter-add-nested`.

#### Scenario: PRR-020.01 An included control

- **WHEN** `control-id` is `ac-1`, and the import includes `ac-1`
- **THEN** the operation applies the `alter` to `ac-1`

#### Scenario: PRR-020.02 No included control with the id

- **WHEN** `control-id` is `ac-9`, and no included control has that `id`
- **THEN** the operation ignores the `alter`

#### Scenario: PRR-020.03 Two controls with one id

- **WHEN** two imports include `ac-1`, and an `alter` has the `control-id` `ac-1`
- **THEN** the operation applies the `alter` to the first `ac-1` only

#### Scenario: PRR-020.04 An alter of a nested control

- **WHEN** the control `ac-2` holds the control `ac-2.1`, and the `control-id` of an `alter` is
  `ac-2.1`
- **THEN** the operation applies the `alter` to `ac-2.1`

### Requirement: PRR-021 An add without by-id applies to the control

An `add` with no `by-id` SHALL apply to the control as NIST `req-modify-alter-add-implicit`,
`req-modify-alter-add-implicit0contents`, `req-modify-alter-add-implicit-position` and
`req-modify-alter-add-implicit-order` state. An absent `position` SHALL have the default value of
the `position` flag of `add` in the metaschema. A `title` of the `add` SHALL replace the `title` of
the control.

Source: NIST `add-to-control`.

#### Scenario: PRR-021.01 Starting

- **WHEN** an `add` has `position` `starting` and a `link`, and the control has a `link`
- **THEN** the new `link` comes before the existing `link`

#### Scenario: PRR-021.02 No position

- **WHEN** an `add` has no `position` and a `prop`
- **THEN** the `prop` comes after each existing `prop` of the control

#### Scenario: PRR-021.03 Before

- **WHEN** an `add` has `position` `before` and a `part`
- **THEN** the operation applies the `add` as for `starting`

#### Scenario: PRR-021.04 A part at the start

- **WHEN** an `add` with `starting` adds a `part`, and the control has a `part`
- **THEN** the new `part` comes before the existing `part`

### Requirement: PRR-023 An add with by-id applies to one object

An `add` with a `by-id` SHALL apply to one object inside the control as NIST
`req-modify-alter-add-explicit`, `req-modify-alter-add-explicit-id`,
`req-modify-alter-add-explicit-id-ignore`, `req-modify-alter-add-explicit-inside` and
`req-modify-alter-add-explicit-outside` state. A nested control of the control, and each object
inside a nested control, is such an object.

Source: NIST `add-to-element`.

#### Scenario: PRR-023.01 Inside the target

- **WHEN** an `add` has `by-id` `ac-1_smt` and `position` `starting`, and a `part` has that `id`
- **THEN** the contents go at the start of the contents of that `part`

#### Scenario: PRR-023.02 No object with the id

- **WHEN** the `by-id` of an `add` matches no object in the control
- **THEN** the operation ignores the `add`

#### Scenario: PRR-023.03 Two objects with one id

- **WHEN** two `part` objects in a control have the `id` `p1`, and an `add` has the `by-id` `p1`
- **THEN** the operation adds the contents to the first `part` only

#### Scenario: PRR-023.04 A nested control

- **WHEN** the control `ac-2` holds the control `ac-2.1`, the `control-id` of an `alter` is
  `ac-2`, and an `add` has the `by-id` `ac-2.1` and a `prop`
- **THEN** the operation adds the `prop` to `ac-2.1`

### Requirement: PRR-033 The order of insert-controls

The `ascending` and `descending` values of the `order` of an `insert-controls` SHALL order the
controls of all the imports together, and the selected controls nested in each selected control.
They SHALL compare the `id` values by Unicode code point. Controls with equal `id` values SHALL
keep their `keep` order. An absent `order` SHALL be `keep`.

Source: NIST `req-custom-select`.

#### Scenario: PRR-033.01 Ascending order

- **WHEN** `insert-controls` has `include-all` and `order` `ascending`, and the included controls
  are `ac-2` and `ac-1`, in that order
- **THEN** the result holds `ac-1` and then `ac-2`

#### Scenario: PRR-033.02 Code point order

- **WHEN** the included controls are `ac-1` and `AC-1`, and the `order` is `ascending`
- **THEN** the result holds `AC-1` and then `ac-1`

#### Scenario: PRR-033.03 Ascending order across imports

- **WHEN** the first import includes `ac-2`, the second import includes `ac-1`, and
  `insert-controls` has `include-all` and `order` `ascending`
- **THEN** the result holds `ac-1` and then `ac-2`

#### Scenario: PRR-033.04 A character above U+FFFF

- **WHEN** one control `id` is the character U+1D400, another is the character U+FF21, and the
  `order` is `ascending`
- **THEN** the result holds the control U+FF21 first

#### Scenario: PRR-033.05 Nested controls in ascending order

- **WHEN** `insert-controls` has `include-all` and `order` `ascending`, and the included controls
  are `c2`, with the children `c2.b` and `c2.a` in that order, and then `c1`
- **THEN** the result holds `c1` and then `c2`, and `c2` holds `c2.a` and then `c2.b`

#### Scenario: PRR-033.06 Equal identifiers in descending order

- **WHEN** the first import includes `ac-1` with the `title` `First`, the second import includes
  `ac-1` with the `title` `Second` and then `ac-2`, and `insert-controls` has `include-all` and
  `order` `descending`
- **THEN** the result holds `ac-2`, then the `ac-1` with the `title` `First`, and then the `ac-1`
  with the `title` `Second`

### Requirement: PRR-049 The criteria of a remove

`by-id` SHALL match `id`. `by-name` SHALL match `name`. `by-ns` SHALL apply only to a `part` and
a `prop`. It SHALL match `ns`, and SHALL match the OSCAL namespace when the object has no `ns`.
`by-class` SHALL match `class`. `by-item-name` SHALL match the singular name of the object. The
allowed `by-item-name` values are those of `oscal-profile-alter-by-item-name-values` in
`metaschema/1.2.3/oscal_profile_metaschema_RESOLVED.xml`.

Source: NIST `remove-directive`.

#### Scenario: PRR-049.01 The default namespace

- **WHEN** a `remove` has `by-ns` `http://csrc.nist.gov/ns/oscal`, and a `prop` has no `ns`
- **THEN** the operation removes the `prop`

#### Scenario: PRR-049.02 Two criteria

- **WHEN** a `remove` has `by-item-name` `prop` and `by-class` `test`, and a `prop` has the class
  `other`
- **THEN** the operation does not remove that `prop`

### Requirement: PRR-035 The source-profile link and prop

When the caller gives a base URI, the metadata SHALL hold a `link` with `rel` `source-profile`
and the base URI without its fragment as `href`. When the caller gives no base URI, the metadata
SHALL hold a `prop` with name `source-profile-uuid` and the `uuid` of the profile as value.

Source: NIST metaschema, `oscal-catalog-metadata-link-rel-type` and `oscal-catalog-metadata-prop-name` of `catalog`.

#### Scenario: PRR-035.01 A base URI

- **WHEN** the caller resolves a profile with the base URI `https://example.org/p/profile.json`
- **THEN** the metadata holds a `link` with `rel` `source-profile` and `href`
  `https://example.org/p/profile.json`

#### Scenario: PRR-035.02 No base URI

- **WHEN** the caller resolves a profile with no base URI, and the `uuid` of the profile is
  `11111111-1111-4111-8111-111111111111`
- **THEN** the metadata holds a `prop` with name `source-profile-uuid` and value
  `11111111-1111-4111-8111-111111111111`

### Requirement: PRR-038 A reference

A reference SHALL be a `#<id>` text in any string value of the result, or an insert marker in a
markup value. A markup value is a string of a member of the OSCAL type `MarkupLine` or
`MarkupMultiline`. An insert marker is `{{`, `insert`, `:`, `param`, `,`, the `id` and `}}`, in
that order, with optional whitespace between the tokens. A `#` reference names each object whose
`id` or `uuid` is the longest identifier that matches after the `#`.

Source: NIST `cleanup`.

#### Scenario: PRR-038.01 An insert marker keeps a loose param

- **WHEN** the result holds a loose param with the `id` `p1`, and the prose of a control holds
  `{{ insert: param, p1 }}`
- **THEN** the result holds that param

#### Scenario: PRR-038.02 A reference in a removed object

- **WHEN** an unused object holds a `#<id>` reference to a loose param, and no other reference
  names the param
- **THEN** the result does not hold that param

#### Scenario: PRR-038.03 The longest identifier

- **WHEN** the result holds controls with the `id` values `ac-1` and `ac-10`, and the prose of a
  control holds `#ac-10`
- **THEN** the reference names `ac-10`, and not `ac-1`

#### Scenario: PRR-038.04 An insert marker in a non-markup string

- **WHEN** the result holds a loose param with the `id` `p1`, the `value` of a `prop` of a control
  is `{{ insert: param, p1 }}`, and no other reference names `p1`
- **THEN** the result does not hold that param

#### Scenario: PRR-038.05 A markup member and a non-markup member

- **WHEN** a control holds the `prose` `A` and a `prop` with the `value` `B`
- **THEN** `A` is a markup value, and `B` is not

### Requirement: PRR-030 Pruning

The operation SHALL remove each loose param and each back-matter resource that is not used. It
SHALL NOT remove an object that meets one of these conditions:

1. It has a `prop` with name `keep` and value `always`.
2. A `custom` section references it.
3. A `modify` section references it.
4. A reference of [PRR-038] names it, and [PRR-046] counts the reference.

Source: NIST `cleanup`.

#### Scenario: PRR-030.01 An unused loose param

- **WHEN** the result holds a loose param that no reference names
- **THEN** the result does not hold that param

#### Scenario: PRR-030.02 A group with keep always

- **WHEN** a group has a `prop` with name `keep` and value `always`, no included control is in it,
  and the `merge` is `as-is`
- **THEN** the result holds that group

#### Scenario: PRR-030.03 A prop is not in the scope

- **WHEN** the result holds a loose param that no reference names, and a control with a `prop` that
  no reference names
- **THEN** the result does not hold the loose param, and it holds the `prop`

## REMOVED Requirements

### Requirement: PRR-031 Cycle identity

**Reason**: [PRR-042] defines the import chain and its tracked URIs, with the base URI of the
caller and the end of a profile on the chain when its resolution returns. [PRR-040] states that a
catalog target is not circular. So PRR-031 adds no rule.

**Migration**: Cite [PRR-042] in place of PRR-031, or [PRR-040] for a catalog target. PRR-040.03
holds the case of PRR-031.01.

### Requirement: PRR-004 A circular import is a resolution error

**Reason**: [PRR-042] reports the resolution error for an import of a tracked URI of a profile on
the import chain, which is each circular import.

**Migration**: Cite [PRR-042] in place of PRR-004. PRR-042.03 holds the case of PRR-004.01.

### Requirement: PRR-043 A control that no import included

**Reason**: [PRR-008] points to NIST `req-with-child-controls-no`, which leaves out each descendant
that the selection does not include.

**Migration**: Cite [PRR-008] in place of PRR-043. PRR-008.03 holds the case of PRR-043.01.

### Requirement: PRR-022 Control contents keep the model order after an add

**Reason**: [PRR-021] points to NIST `req-modify-alter-add-implicit-order`, which states the rule.

**Migration**: Cite [PRR-021] in place of PRR-022. PRR-021.04 holds the case of PRR-022.01.

### Requirement: PRR-024 An alter applies to nested controls

**Reason**: [PRR-020] applies an `alter` to an included control that is nested in another control,
and [PRR-023] applies an `add` with a `by-id` to a nested control and to an object inside it.

**Migration**: Cite [PRR-020] in place of PRR-024, or [PRR-023] for the `by-id` of an `add`.
PRR-020.04 holds the case of PRR-024.01, and PRR-023.04 holds the `by-id` case.

### Requirement: PRR-053 A markup value

**Reason**: [PRR-038] defines a markup value.

**Migration**: Cite [PRR-038] in place of PRR-053. PRR-038.05 holds the case of PRR-053.01.

### Requirement: PRR-050 The objects that pruning covers

**Reason**: [PRR-030] names the objects that pruning covers.

**Migration**: Cite [PRR-030] in place of PRR-050. PRR-030.03 holds the case of PRR-050.01.
