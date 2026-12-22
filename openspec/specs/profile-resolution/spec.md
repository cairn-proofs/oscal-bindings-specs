# profile-resolution Specification

## Purpose

Defines how a binding resolves an OSCAL profile and its imports into one catalog, as the NIST
OSCAL Profile Resolution specification states. Each binding then produces the same catalog from
the same profile, imports, base URI, resolver, and timestamp.

## Requirements

### Requirement: PRR-001 Resolve a profile to a catalog

The binding SHALL provide an operation that resolves a profile to a catalog. The operation takes
the profile, a base URI or none, a resolver of [REF-001], and a timestamp. The timestamp is a
value of `DateTimeWithTimezoneDatatype`, with the correction of [PRS-028]. The check of the base
URI in [REF-002] comes first. A document of another type SHALL report the access-error category of
[ERR-001].

#### Scenario: PRR-001.01 A profile resolves

- **WHEN** the caller resolves a profile with a base URI, a resolver, and a timestamp
- **THEN** the operation returns the resolved catalog

#### Scenario: PRR-001.02 A catalog input

- **WHEN** the caller gives a catalog to the operation
- **THEN** the operation reports the access-error category

#### Scenario: PRR-001.03 A relative base URI

- **WHEN** the base URI is `p/profile.json`
- **THEN** the operation reports the reference-error category, and it does not call the resolver

### Requirement: PRR-002 The resolved catalog is schema-valid

The catalog that the operation returns SHALL conform to the schema of the active release, with the
correction of [PRS-028]. The catalog that an imported profile resolves to SHALL conform too, even when the returned catalog
would not hold the invalid object. Each of these catalogs can fail the constraint manifest. A
catalog that would not conform to the schema SHALL report the resolution-error category of
[ERR-001].

#### Scenario: PRR-002.01 Two controls with one id

- **WHEN** a profile imports one catalog twice, and the two selections both include the control
  `ac-1`
- **THEN** the operation returns a catalog that holds two controls with the `id` `ac-1`

#### Scenario: PRR-002.02 A set-parameter that gives a schema-invalid param

- **WHEN** a `set-parameter` adds `values` to a param that has `select`
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-002.03 An invalid object that the import excludes

- **WHEN** profile A imports profile B, a `set-parameter` of profile B gives a schema-invalid
  param, and the import of profile A excludes the control that holds the param
- **THEN** the operation reports the resolution-error category

### Requirement: PRR-003 Each import resolves as REF-010 states

The operation SHALL resolve each `import`, in document order, as [REF-010] states, with the base
URI of the profile and the resolver. The target type SHALL be a catalog or a profile, as [REF-004]
states. A profile target SHALL first resolve to a catalog, with its base URI and the resolver. The
operation SHALL import that catalog. It SHALL NOT check a target against the constraint manifest,
so its constraint failures are not errors.

Source: NIST `req-circular-resolve` and `req-resolve-profile`.

#### Scenario: PRR-003.01 A catalog import

- **WHEN** the `href` of an import is `catalog.json`, and the resolver gives a catalog
- **THEN** the operation includes the controls of that catalog

#### Scenario: PRR-003.02 A profile imports a profile

- **WHEN** profile A imports profile B, and profile B imports a catalog
- **THEN** the operation resolves profile B first, and imports the catalog that B resolves to

#### Scenario: PRR-003.03 A target that fails the constraint manifest

- **WHEN** the target of an import conforms to the schema, and it fails the constraint manifest
- **THEN** the operation returns the resolved catalog, and it reports no error

### Requirement: PRR-031 Cycle identity

The operation SHALL track the profiles on the current import chain. For each profile on the
chain, it tracks the `uuid` of the profile, the URI that it gave to the resolver to read that
profile, and the retrieval URI of that profile. The base URI of the caller, without its fragment,
is a tracked URI of the first profile. When the resolution of a profile returns, the operation
SHALL remove that profile from the chain. A catalog target is not circular.

Source: NIST `req-circular-error`.

#### Scenario: PRR-031.01 One catalog in two imports

- **WHEN** a profile imports one catalog twice
- **THEN** the operation returns the resolved catalog, and it reports no resolution error

### Requirement: PRR-042 A tracked URI of the chain

The URI of an import can be a tracked URI of a profile on the chain. The operation SHALL then
report the resolution-error category of [ERR-001]. It SHALL NOT call the resolver.

Source: NIST `req-circular-error`.

#### Scenario: PRR-042.01 A profile imports itself

- **WHEN** the `href` of an import of a profile resolves to the base URI of the profile
- **THEN** the operation reports the resolution-error category, and it does not call the resolver
  for that import

#### Scenario: PRR-042.02 A tracked URI from an rlink

- **WHEN** the `href` of an import is `#` and the `uuid` of a resource, and the `href` of its
  `rlink` resolves to the base URI of the profile
- **THEN** the operation reports the resolution-error category, and it does not call the resolver

### Requirement: PRR-040 A profile that the chain already holds

The `uuid` or the retrieval URI of a target profile can already be tracked on the chain. The
operation SHALL then report the resolution-error category of [ERR-001] and stop.

Source: NIST `req-circular-error`.

#### Scenario: PRR-040.01 The same profile from another URI

- **WHEN** profile B imports a URI that the resolver reads, and the retrieval URI gives a profile
  with the `uuid` of profile A
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-040.02 An embedded profile

- **WHEN** the caller gives a base URI, and an import of the profile reads another profile from a
  `base64` object
- **THEN** the operation returns the resolved catalog

### Requirement: PRR-004 A circular import is a resolution error

A profile that imports itself, directly or through a chain of profiles, SHALL report the
resolution-error category of [ERR-001], as [PRR-031] states.

Source: NIST `req-circular-error`.

#### Scenario: PRR-004.01 A chain that comes back

- **WHEN** profile A imports profile B, and profile B imports profile A
- **THEN** the operation reports the resolution-error category

### Requirement: PRR-005 include-all includes each control and group

An `include-all` of an import SHALL include each control of the imported catalog or resolved
catalog, including each nested control. It SHALL include each group that holds an included
control.

Source: NIST `req-include-all`.

#### Scenario: PRR-005.01 Each control and each group with a control

- **WHEN** an import has `include-all`, and the imported catalog holds a group with a control and
  a group with no control, and the `merge` is `as-is`
- **THEN** the result holds each control, and the group that holds a control

### Requirement: PRR-006 with-ids includes the named controls

A `with-ids` entry of an `include-controls` or `exclude-controls` SHALL select each control whose
`id` equals the entry.

Source: NIST `req-include-by-id`.

#### Scenario: PRR-006.01 A control with the id

- **WHEN** `with-ids` holds `ac-1`, and the imported catalog holds the control `ac-1`
- **THEN** the result holds `ac-1`

### Requirement: PRR-007 matching selects controls by glob

A `matching` entry SHALL select each control whose `id` matches its `pattern` as a glob over the
whole `id`. In the glob, `*` matches zero or more characters, `?` matches one character, and each
other character matches itself. A `matching` entry with no `pattern` SHALL select no control.

Source: NIST `req-include-by-match` and `req-include-by-match-empty`.

#### Scenario: PRR-007.01 A glob pattern

- **WHEN** the `pattern` is `ac-*`, and the imported catalog holds `ac-1`, `ac-2`, and `au-1`
- **THEN** the result holds `ac-1` and `ac-2`, and it does not hold `au-1`

#### Scenario: PRR-007.02 No pattern

- **WHEN** a `matching` entry has no `pattern`
- **THEN** the entry selects no control

#### Scenario: PRR-007.03 One character

- **WHEN** the `pattern` is `ac-?`, and the imported catalog holds `ac-1` and `ac-10`
- **THEN** the result holds `ac-1`, and it does not hold `ac-10`

### Requirement: PRR-008 with-child-controls

A `with-child-controls` of `yes` SHALL also include each descendant of the selected control. `no`
SHALL include only the selected control. An absent `with-child-controls` SHALL have the effect of
`no`.

Source: NIST `include-child-controls`.

#### Scenario: PRR-008.01 Descendants included

- **WHEN** `with-ids` holds `ac-2`, and `with-child-controls` is `yes`
- **THEN** the result holds `ac-2` and each descendant control of `ac-2`

#### Scenario: PRR-008.02 No with-child-controls

- **WHEN** `with-ids` holds `ac-2`, and the selection has no `with-child-controls`
- **THEN** the result holds `ac-2`, and it does not hold the descendants of `ac-2`

### Requirement: PRR-009 exclude-controls

An `exclude-controls` SHALL remove controls from the inclusion of its import. It SHALL select
them with the `with-ids` and `matching` selectors of [PRR-006] and [PRR-007], and with the
`with-child-controls` rule of [PRR-008]. A control that is both included and excluded SHALL be
excluded, irrespective of the specificity of the selectors.

Source: NIST `req-exclude` and `req-exclude-additional`.

#### Scenario: PRR-009.01 Exclusion wins

- **WHEN** an import includes `ac-1` with `with-ids`, and excludes controls with the `matching`
  pattern `ac-*`
- **THEN** the selection does not hold `ac-1`

#### Scenario: PRR-009.02 An excluded child keeps its parent

- **WHEN** an import includes all controls, and excludes `ac-2.1` with `with-ids`
- **THEN** the selection does not hold `ac-2.1`, and it holds `ac-2`

### Requirement: PRR-010 The selections of one import are cumulative

Each inclusion and exclusion of one import SHALL apply to the same selection. A control that is
selected more than once SHALL be included or excluded once. [PRR-009] gives exclusion priority.
The inclusion of a control also includes each ancestor control and group of that control, unless
an `exclude-controls` excludes the ancestor. The selections of different imports SHALL stay
separate until the merge phase.

Source: NIST `req-redundant` and `rq-multiple-imports`, and section `import-nested`.

#### Scenario: PRR-010.01 Two inclusions of one control

- **WHEN** one import includes `ac-1` with `with-ids` and with the `matching` pattern `ac-*`
- **THEN** the result holds `ac-1` once

#### Scenario: PRR-010.02 Two imports of one catalog

- **WHEN** a profile imports one catalog twice, and each import includes a different control
- **THEN** each import gives a separate selection

#### Scenario: PRR-010.03 An ancestor of an included control

- **WHEN** `with-ids` holds `ac-2.1`, and the control `ac-2.1` is inside the control `ac-2`
- **THEN** the result holds `ac-2.1` and its ancestor `ac-2`

### Requirement: PRR-011 A loose param

A loose param is a `param` that is not directly under a control. The operation SHALL hold one
pool of loose params. The pool holds each loose param of each imported document. A loose param
that stays in a group of the result SHALL NOT also appear under `catalog`. A loose param of the
pool SHALL appear directly under `catalog` when no group that holds it appears in the result.

Source: NIST `req-loose-param`.

#### Scenario: PRR-011.01 A loose param of an imported catalog

- **WHEN** an imported catalog holds a `param` at its top level, the param has a `prop` of name
  `keep` and value `always`, and the `merge` is `flat`
- **THEN** the result holds that param directly under `catalog`

#### Scenario: PRR-011.02 Two loose params with one id

- **WHEN** two imported catalogs each hold a loose param with the `id` `p1` and `keep` `always`,
  and the `merge` is `flat`
- **THEN** the result holds both params directly under `catalog`

#### Scenario: PRR-011.03 A param of a group

- **WHEN** an `as-is` merge keeps a group with a `param`, the pool holds that param, and a control
  references the param
- **THEN** the result holds the param in the group, and not also under `catalog`

#### Scenario: PRR-011.04 A param of a discarded group

- **WHEN** a `flat` merge discards a group with a `param`, and a control references the param
- **THEN** the result holds the param directly under `catalog`

### Requirement: PRR-012 keep is the combination rule

The operation SHALL keep each included control, also when two included controls have the same
`id`, except a control that no `insert-controls` selects under `custom`. A `combine` object has
no member in OSCAL 1.2.3 and SHALL NOT change the result.

Source: NIST `req-merge-keep`.

#### Scenario: PRR-012.01 Two imports hold one control

- **WHEN** two imports of one catalog both include `ac-1`
- **THEN** the result holds two controls with the `id` `ac-1`

#### Scenario: PRR-012.02 A combine object

- **WHEN** the `merge` of a profile holds `combine` and `flat`
- **THEN** the result is the same as for `flat` without `combine`

### Requirement: PRR-013 flat structuring

A `flat` directive SHALL write each included control as a flat list directly under `catalog`.
Each control keeps its nested controls, in their order. The controls appear in the order of the
imports, depth-first. The directive SHALL discard each group, also a group with a `prop` of name
`keep` and value `always`.

Source: NIST `merge-flat`.

#### Scenario: PRR-013.01 A grouped catalog becomes flat

- **WHEN** the imported catalog holds a group with two controls, and the `merge` is `flat`
- **THEN** the result holds the two controls directly under `catalog`, and it holds no group

#### Scenario: PRR-013.02 A nested control stays nested

- **WHEN** the imported catalog holds the control `ac-2` with the nested control `ac-2.1`, and the
  `merge` is `flat`
- **THEN** the result holds `ac-2` with `ac-2.1` nested in it

### Requirement: PRR-014 as-is structuring

An `as-is` of `true` SHALL keep the groups and nested controls of the imports. The value `false`
SHALL act as `flat`. A group SHALL appear if, and only if, it holds an included control or a group
that appears, or it has a `prop` of name `keep` and value `always`. Such a group SHALL
hold its `title`, `param`, `prop`, `link` and `part` objects. Pruning can remove its params. An
included control with an excluded parent SHALL move up to `catalog` or an included control.

Source: NIST `merge-as-is`.

#### Scenario: PRR-014.01 Groups stay

- **WHEN** the imported catalog holds a group with an included control, and the `merge` is `as-is`
- **THEN** the result holds the group with its `title` and each non-control child

#### Scenario: PRR-014.02 A control moves up

- **WHEN** `with-ids` holds `ac-2.1`, an `exclude-controls` holds `ac-2`, and the `merge` is `as-is`
- **THEN** the result holds `ac-2.1` directly under `catalog`

#### Scenario: PRR-014.03 as-is false

- **WHEN** the `merge` is `as-is` with the value `false`
- **THEN** the result is the same as for `flat`

#### Scenario: PRR-014.04 A group with no included control

- **WHEN** an import has `include-all`, an `exclude-controls` excludes each control of one group,
  and the `merge` is `as-is`
- **THEN** the result does not hold that group

#### Scenario: PRR-014.05 An empty subgroup

- **WHEN** a group holds an included control and an empty subgroup, and the `merge` is `as-is`
- **THEN** the result holds the group, and it does not hold the empty subgroup

#### Scenario: PRR-014.06 A subgroup that is kept

- **WHEN** a group holds only a subgroup with a `prop` of name `keep` and value `always`, and the
  `merge` is `as-is`
- **THEN** the result holds the group, and the subgroup inside it

### Requirement: PRR-043 A control that no import included

A control that no import included SHALL NOT appear in the result, also when an included control
holds it.

Source: NIST `req-with-child-controls-no`.

#### Scenario: PRR-043.01 A child that is not included

- **WHEN** `with-ids` holds `ac-2`, `with-child-controls` is `no`, and the `merge` is `flat`
- **THEN** the result holds `ac-2`, and it does not hold `ac-2.1`

### Requirement: PRR-044 Two groups with one id

Two groups with the same `id` from different imports SHALL stay separate, as [PRR-012] keeps
controls.

#### Scenario: PRR-044.01 One group in two imports

- **WHEN** a profile imports one catalog twice, and both imports include the group `g1`, and the
  `merge` is `as-is`
- **THEN** the result holds two groups with the `id` `g1`

### Requirement: PRR-015 custom groups

A `group` under `custom` SHALL give a group with the same content, without its `insert-controls`,
except the content that an included group with the same `id` replaces. The result SHALL hold no
group that `custom` does not declare, also a group with a `prop` of name `keep` and value
`always`.

Source: NIST `req-custom-group`.

#### Scenario: PRR-015.01 A custom group

- **WHEN** `custom` holds a group with a `title` and an `insert-controls`
- **THEN** the result holds the group with the `title`, and it does not hold the `insert-controls`

### Requirement: PRR-032 A custom group with an included group

The `id` of a custom group can equal the `id` of one or more included groups. The operation SHALL
then copy the members of each such group into the custom group, in import order and then in
document order. These members are `title`, `class`, `params`, `props`, `links` and `parts`. The
last copied `title` and `class` replace those of the custom group. Copied array items follow the
items of the custom group, in copy order, then source order.

Source: NIST `req-custom-group-contents`.

#### Scenario: PRR-032.01 The title of the included group

- **WHEN** `custom` holds a group with the `id` `g1` and the `title` `Custom`, and an included
  group has the `id` `g1` and the `title` `Source`
- **THEN** the result holds the group with the `title` `Source`

#### Scenario: PRR-032.02 The props of the two groups

- **WHEN** a custom group has a `prop` `p1`, and the included group with the same `id` has a `prop`
  `p2`
- **THEN** the result holds `p1` and then `p2` in the `props` of the group

#### Scenario: PRR-032.03 Two included groups with the id

- **WHEN** import 1 includes a group `g1` with the `title` `S1` and a `prop` `p-a`, import 2
  includes a group `g1` with the `title` `S2` and a `prop` `p-b` and no `class`, and a custom group
  `g1` has the `title` `Custom` and a `prop` `p-c`; the group of import 1 has the `class` `c1`
- **THEN** the result holds one group `g1` with the `title` `S2`, the `class` `c1` and the props
  `p-c`, `p-a` and `p-b`, in that order

### Requirement: PRR-016 insert-controls

An `insert-controls` SHALL select from the included controls with its `include-all`,
`include-controls` and `exclude-controls`, as [PRR-005], [PRR-006], [PRR-007], [PRR-008] and
[PRR-009] state. It selects only the controls that its selectors name, and not the ancestors of
those controls. A selection that matches no included control SHALL be ignored. An included
control that no `insert-controls` selects SHALL NOT appear in the result.

Source: NIST `custom-selection`.

#### Scenario: PRR-016.01 A selection with no match

- **WHEN** `insert-controls` has `with-ids` with `xx-1`, and no included control has that `id`
- **THEN** the operation ignores the selection, and the result holds no control for it

#### Scenario: PRR-016.02 A selected child has no ancestor

- **WHEN** `insert-controls` has `with-ids` with `ac-2.1`, and the included controls hold `ac-2`
  and its child `ac-2.1`
- **THEN** the result holds `ac-2.1`, and it does not hold `ac-2`

### Requirement: PRR-047 A selected control in custom

A selected control keeps its selected descendants nested inside it. A control that two
`insert-controls` select SHALL appear at each location.

#### Scenario: PRR-047.01 A selected parent and child

- **WHEN** one `insert-controls` selects `ac-2` and `ac-2.1`, and `ac-2.1` is nested in `ac-2`
- **THEN** the result holds `ac-2.1` nested in `ac-2`

#### Scenario: PRR-047.02 Two insert-controls select one control

- **WHEN** two `insert-controls` select `ac-1`
- **THEN** the result holds `ac-1` at each of the two locations

### Requirement: PRR-033 The order of insert-controls

The `order` of an `insert-controls` SHALL be `keep` (the depth-first order of the imports),
`ascending` or `descending` by `id`. `ascending` and `descending` SHALL order the controls of all
the imports together, and the selected controls nested in each selected control. They SHALL
compare the `id` values by Unicode code point. Controls with equal `id` values SHALL keep their
`keep` order. An absent `order` SHALL be `keep`.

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

### Requirement: PRR-017 No merge directive gives keep and flat

When the profile has no `merge`, the operation SHALL apply [PRR-012] and [PRR-013].

Source: NIST `req-merge-none` and `req-structure-none`.

#### Scenario: PRR-017.01 No merge

- **WHEN** a profile has no `merge`
- **THEN** the result keeps each included control, and it holds the controls as a flat list

### Requirement: PRR-045 Document order

Document order SHALL be a depth-first traversal of the catalog in the model order of the
vendored metaschema. When more than one object matches a modify target, the first in document
order is the target.

#### Scenario: PRR-045.01 A loose param before a control param

- **WHEN** a catalog holds a loose param `p1` and a control param `p1`, and a `set-parameter` has
  the `param-id` `p1`
- **THEN** the operation applies the `set-parameter` to the loose param

### Requirement: PRR-018 set-parameter finds its target

A `set-parameter` SHALL find the param whose `id` equals its `param-id` among the loose params and
the params of the included controls and groups. When no param matches, the operation SHALL
continue.

Source: NIST `param-setting`.

#### Scenario: PRR-018.01 A param of a control

- **WHEN** `param-id` is `ac-1_prm_1`, and the control `ac-1` holds that param
- **THEN** the operation applies the `set-parameter` to that param

#### Scenario: PRR-018.02 No param with the id

- **WHEN** no param has the `param-id` of a `set-parameter`
- **THEN** the operation continues, and it reports no error

#### Scenario: PRR-018.03 Two params with one id

- **WHEN** two included controls each hold a param with the `id` `p1`, and a `set-parameter` has
  the `param-id` `p1`
- **THEN** the operation applies the `set-parameter` to the param of the first control only

### Requirement: PRR-019 set-parameter changes the target

For `class`, `depends-on`, `label`, `usage`, `values` and `select`, the operation SHALL remove each
existing object of the target with the same name and copy the object of the `set-parameter`. For
`prop`, `link`, `constraint` and `guideline`, the operation SHALL add the objects. For a `prop`
with a `uuid` that the target has, the operation SHALL remove the existing `prop` first. A `link`
has no identifier, so the operation removes no `link`.

Source: NIST `param-setting`.

#### Scenario: PRR-019.01 A value replaces the values

- **WHEN** the target param has two `values`, and the `set-parameter` has one `values`
- **THEN** the target holds only the `values` of the `set-parameter`

#### Scenario: PRR-019.02 A prop with the same uuid

- **WHEN** the target param has a `prop` with the `uuid` `u1`, and the `set-parameter` has a `prop`
  with the `uuid` `u1`
- **THEN** the target holds one `prop` with the `uuid` `u1`, and it is the `prop` of the
  `set-parameter`

#### Scenario: PRR-019.03 Links add

- **WHEN** the target param has a `link`, and the `set-parameter` has a `link`
- **THEN** the target holds the two links

### Requirement: PRR-020 An alter targets an included control

An `alter` SHALL apply to the included control whose `id` equals its `control-id`. An `alter`
whose `control-id` matches no included control SHALL be ignored.

Source: NIST `control-altering`.

#### Scenario: PRR-020.01 An included control

- **WHEN** `control-id` is `ac-1`, and the import includes `ac-1`
- **THEN** the operation applies the `alter` to `ac-1`

#### Scenario: PRR-020.02 No included control with the id

- **WHEN** `control-id` is `ac-9`, and no included control has that `id`
- **THEN** the operation ignores the `alter`

#### Scenario: PRR-020.03 Two controls with one id

- **WHEN** two imports include `ac-1`, and an `alter` has the `control-id` `ac-1`
- **THEN** the operation applies the `alter` to the first `ac-1` only

### Requirement: PRR-021 An add without by-id applies to the control

An `add` with no `by-id` SHALL add its `title`, `params`, `props`, `links` and `parts` to the
control. A `title` of the `add` SHALL replace the `title` of the control. `position` `starting`
SHALL add the contents after the `title`. `ending` or an absent `position` SHALL add them at the
end. `before` SHALL have the effect of `starting`, and `after` SHALL have the effect of `ending`.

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

### Requirement: PRR-022 Control contents keep the model order after an add

The `params`, `props`, `links` and `parts` of an `add` with no `by-id` SHALL go in their arrays.
They SHALL come before the existing items for `starting`, and after the existing items for
`ending`.

Source: NIST `req-modify-alter-add-implicit-order`.

#### Scenario: PRR-022.01 A part at the start

- **WHEN** an `add` with `starting` adds a `part`, and the control has a `part`
- **THEN** the new `part` comes before the existing `part`

### Requirement: PRR-023 An add with by-id applies to one object

An `add` with a `by-id` SHALL apply to the object inside the control whose `id` equals `by-id`,
and not to the control itself. `starting` and `ending` SHALL add the contents inside the target.
`before` and `after` SHALL add the contents outside the target. A `by-id` that matches no object
SHALL make the `add` inoperative.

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

### Requirement: PRR-034 The arrays of an explicit add

For `starting` and `ending`, the operation SHALL put the contents in the array of the target that
holds objects of their kind. It SHALL create the array when the target has none. `starting` puts
them before the existing items of that array, and `ending` puts them after.

Source: NIST `add-to-element`.

#### Scenario: PRR-034.01 A prop at the start of a part

- **WHEN** an `add` with `starting` adds a `prop` to a `part` that has a `prop`
- **THEN** the new `prop` comes before the existing `prop` in the `props` of the `part`

### Requirement: PRR-048 An explicit add before or after the target

For `before` and `after`, the operation SHALL put the contents of the kind of the target directly
before or after the target. It SHALL put the contents of another kind in the array of the parent
that holds objects of their kind. `before` puts them at the start, and `after` puts them at the
end.

Source: NIST `add-to-element`.

#### Scenario: PRR-048.01 After the target

- **WHEN** an `add` has `by-id` `ac-1_smt` and `position` `after`, adds a `part`, and a `part` of
  the control has that `id`
- **THEN** the new `part` comes directly after the target `part`, in the `parts` of the control

#### Scenario: PRR-048.02 A prop after a part

- **WHEN** an `add` with `after` adds a `prop` to a `part`, and the control has a `prop`
- **THEN** the new `prop` comes after the existing `prop` in the `props` of the control

### Requirement: PRR-052 The title of an explicit add

The `title` of an `add` with a `by-id` SHALL change the target only:

1. For `starting` and `ending`, it SHALL replace the `title` of the target, or give the target
   one. When the model of the target has no `title`, as for a param, the operation SHALL ignore
   it.
2. For `before` and `after`, the operation SHALL ignore it.

The other contents of the `add` SHALL apply as [PRR-034] and [PRR-048] state.

Source: NIST `add-to-element`.

#### Scenario: PRR-052.01 A title inside a part

- **WHEN** an `add` has `by-id` `s1`, `position` `starting` and the `title` `New`, and `s1` is a
  `part` of the control `c1`
- **THEN** the `part` `s1` has the `title` `New`, and the `title` of `c1` does not change

#### Scenario: PRR-052.02 A title for a param

- **WHEN** an `add` has the `by-id` of a param, `position` `starting`, the `title` `New` and a
  `prop`
- **THEN** the param holds the `prop`, and no `title` of the result changes

#### Scenario: PRR-052.03 A title after a part

- **WHEN** an `add` has `by-id` `s1`, `position` `after`, the `title` `New` and a `part`, and `s1`
  is a `part` of the control `c1`
- **THEN** the new `part` comes directly after `s1`, and no `title` of the result changes

### Requirement: PRR-024 An alter applies to nested controls

An `add` SHALL also apply to a nested control. The `control-id` or the `by-id` names the nested
control or an object in it. A `remove` SHALL apply to a nested control when the `control-id`
names it.

Source: NIST `nested-controls`.

#### Scenario: PRR-024.01 An alter of a nested control

- **WHEN** the control `ac-2` holds the control `ac-2.1`, and the `control-id` of an `alter` is
  `ac-2.1`
- **THEN** the operation applies the `alter` to `ac-2.1`

### Requirement: PRR-049 The criteria of a remove

`by-id` SHALL match `id`. `by-name` SHALL match `name`. `by-ns` SHALL apply only to a `part` and
a `prop`. It SHALL match `ns`, and SHALL match the OSCAL namespace when the object has no `ns`.
`by-class` SHALL match `class`. `by-item-name` SHALL match the singular name of the object. The
allowed `by-item-name` values are those of `oscal-profile-alter-by-item-name-values` in
`manifest/1.2.3/constraints.json`.

Source: NIST `remove-directive`.

#### Scenario: PRR-049.01 The default namespace

- **WHEN** a `remove` has `by-ns` `http://csrc.nist.gov/ns/oscal`, and a `prop` has no `ns`
- **THEN** the operation removes the `prop`

#### Scenario: PRR-049.02 Two criteria

- **WHEN** a `remove` has `by-item-name` `prop` and `by-class` `test`, and a `prop` has the class
  `other`
- **THEN** the operation does not remove that `prop`

### Requirement: PRR-025 remove

A `remove` SHALL remove each object at any depth in the control, including its parts, and
excluding its nested controls, that meets each criterion of [PRR-049]. A `remove` with no
criterion SHALL remove no object.

Source: NIST `remove-directive`.

#### Scenario: PRR-025.01 All props

- **WHEN** a `remove` has `by-item-name` `prop`
- **THEN** the operation removes each `prop` of the control, and the control has no `props` member

#### Scenario: PRR-025.02 No criterion

- **WHEN** a `remove` has no criterion
- **THEN** the operation removes no object

#### Scenario: PRR-025.03 A nested control

- **WHEN** the control `ac-2` holds a `part` with a `prop`, and holds the control `ac-2.1` with a
  `prop`, and a `remove` of `ac-2` has `by-item-name` `prop`
- **THEN** the operation removes the `prop` of the `part`, and it does not remove the `prop` of
  `ac-2.1`

#### Scenario: PRR-025.04 A param of a control

- **WHEN** a param of a control holds a `prop`, and a `remove` of the control has `by-item-name`
  `prop`
- **THEN** the operation removes the `prop` of the param

### Requirement: PRR-039 The order of alters

The operation SHALL apply the `alters` of a profile in document order. In one `alter`, it SHALL
apply each `remove` before each `add`.

#### Scenario: PRR-039.01 A remove before an add

- **WHEN** one `alter` removes a `part` with the `id` `p1`, and adds a `part` with the `id` `p1`
- **THEN** the result holds the `part` of the `add`

### Requirement: PRR-051 set-parameters apply before alters

The operation SHALL apply all `set-parameters` before the `alters`.

Source: NIST `param-setting` and `remove-directive`.

#### Scenario: PRR-051.01 A param that an alter adds

- **WHEN** the control `c1` holds no param `p1`, an `alter` adds to `c1` the param `p1` with the
  `label` `added`, and a `set-parameter` has the `param-id` `p1` and the `values` `v`
- **THEN** the result holds the param `p1` with the `label` `added` and no `values`, and the
  operation reports no error

#### Scenario: PRR-051.02 A remove of a prop that a set-parameter adds

- **WHEN** a `set-parameter` adds the prop `foo` to a param of the control `ac-1`, and an `alter`
  of `ac-1` holds a `remove` with the `by-name` `foo`
- **THEN** the param of the result does not hold the prop `foo`

### Requirement: PRR-026 The uuid of the result

The `uuid` of the catalog SHALL be the UUIDv5 of RFC 9562, Section 5.5, with the namespace
`97163b2a-fc30-5474-beff-01068438979c`. The name is the canonical form of the `catalog` object
without its `uuid` member, as
[Canonical JSON for conformance comparison](../../../docs/canonical-json.md#rules) states.

Source: NIST `req-meta-uuid`.

#### Scenario: PRR-026.01 The same resolution gives the same uuid

- **WHEN** the caller resolves one profile twice with the same base URI, resolver, and timestamp
- **THEN** the two catalogs have the same `uuid`

#### Scenario: PRR-026.02 The timestamp changes the uuid

- **WHEN** the caller resolves one profile twice with two different timestamps, and the same base
  URI and resolver
- **THEN** the two catalogs have different `uuid` values, and different `last-modified` values

#### Scenario: PRR-026.03 Other content gives another uuid

- **WHEN** two profiles differ in one control, and the caller resolves them with the same base
  URI, resolver, and timestamp
- **THEN** the two catalogs have different `uuid` values

#### Scenario: PRR-026.04 The uuid of a small catalog

- **WHEN** the caller resolves a profile with the base URI `https://example.org/p/profile.json`
  and the timestamp `2026-01-02T00:00:00Z`
- **AND** the profile has the `uuid` `00000000-0000-4000-8000-000000000001`, the `title` `P`,
  the `version` `1`, and the `oscal-version` `1.2.3`
- **AND** the import gives a catalog with one control `ac-1` with the `title` `AC-1`
- **THEN** the `uuid` of the result is `5baeecf4-8287-5d31-8cdf-cba771b23982`

### Requirement: PRR-027 The oscal-version of the result

The `oscal-version` SHALL be the highest comparable `oscal-version` of the profile and the
imported documents, by major, minor, and patch. A comparable value is three integers of ASCII
digits, separated by `.`, none with a leading zero. Another value takes no part, and this
requirement reports no error for it. When no value is comparable, or the highest is more recent
than the active release of the binding, the `oscal-version` SHALL be the active release.

Source: NIST `req-meta-oscal-version`.

#### Scenario: PRR-027.01 The most recent minor version

- **WHEN** the profile has `oscal-version` `1.2.3`, and an imported catalog has `1.1.0`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.02 A version that is more recent than the binding

- **WHEN** the active release of the binding is `1.2.3`, and an imported document has
  `oscal-version` `1.3.0`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.03 A later patch version

- **WHEN** the profile has `oscal-version` `1.2.0`, and an imported catalog has `1.2.3`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.04 A version that is not numeric

- **WHEN** the profile has `oscal-version` `1.2.3`, and an imported document has `1.0.0-rc2`
- **THEN** the operation returns the resolved catalog, and its `oscal-version` is `1.2.3`

#### Scenario: PRR-027.05 No comparable value

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `abc`, and
  an imported catalog has `1.0.0-rc2`
- **THEN** the `oscal-version` of the result is `1.2.3`

#### Scenario: PRR-027.06 A leading zero

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.1.0`,
  and an imported catalog has `1.02.0`
- **THEN** the `oscal-version` of the result is `1.1.0`

#### Scenario: PRR-027.07 Numeric order

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.1.9`,
  and an imported catalog has `1.1.10`
- **THEN** the `oscal-version` of the result is `1.1.10`

### Requirement: PRR-041 A major version that differs

The major number of [PRS-025] of the `oscal-version` of the profile or of an import can differ
from that of the active release. The operation SHALL report the resolution-error category of
[ERR-001], not a parse error. A differing major number of the profile keeps this result when an
import fails to parse. Otherwise, the declared version is the one in the version property of
[PRS-027]. With no such property, the operation SHALL report the parse error.

Source: NIST `req-meta-oscalversion-error`.

#### Scenario: PRR-041.01 Another major version

- **WHEN** the profile and each imported document have `oscal-version` `2.0.0`, and the active
  release of the binding is `1.2.3`
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-041.02 An imported document of another major version

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.2.3`,
  and an imported catalog has `2.0.0`
- **THEN** the operation reports the resolution-error category, and a test for the parse-error
  category is false

#### Scenario: PRR-041.03 A value that is not comparable

- **WHEN** the active release of the binding is `1.2.3`, and the profile has `oscal-version`
  `2.0.0-rc1`
- **THEN** the operation reports the resolution-error category

#### Scenario: PRR-041.04 An imported document that fails the schema

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.2.3`,
  and an imported catalog has `2.0.0` and a member that the schema does not define
- **THEN** the operation reports the resolution-error category, and a test for the parse-error
  category is false

#### Scenario: PRR-041.05 An imported document that a limit stops

- **WHEN** a binding documents a limit of [PRS-010], and the limit stops the parse of an imported
  document of another major version
- **THEN** the operation reports the parse error that identifies the limit

#### Scenario: PRR-041.06 An imported document that is not well-formed YAML

- **WHEN** the active release of the binding is `1.2.3`, the profile has `oscal-version` `1.2.3`,
  and the bytes of an imported catalog start with `catalog:`, hold the `oscal-version` `2.0.0`,
  and are not well-formed YAML
- **THEN** the operation reports the parse-error category, and a test for the resolution-error
  category is false

#### Scenario: PRR-041.07 An imported YAML document of another major version

- **WHEN** a binding offers YAML, the active release of the binding is `1.2.3`, the profile has
  `oscal-version` `1.2.3`, and an imported catalog is valid YAML, except that its `oscal-version`
  is `2.0.0`
- **THEN** the operation reports the resolution-error category, and a test for the parse-error
  category is false

### Requirement: PRR-035 The source-profile link and prop

When the caller gives a base URI, the metadata SHALL hold a `link` with `rel` `source-profile`
and the base URI without its fragment as `href`. When the caller gives no base URI, the metadata
SHALL hold a `prop` with name `source-profile-uuid` and the `uuid` of the profile as value.

Source: `oscal-catalog-metadata-link-rel-type` and `oscal-catalog-metadata-prop-name` in `manifest/1.2.3/constraints.json`.

#### Scenario: PRR-035.01 A base URI

- **WHEN** the caller resolves a profile with the base URI `https://example.org/p/profile.json`
- **THEN** the metadata holds a `link` with `rel` `source-profile` and `href`
  `https://example.org/p/profile.json`

#### Scenario: PRR-035.02 No base URI

- **WHEN** the caller resolves a profile with no base URI, and the `uuid` of the profile is
  `11111111-1111-4111-8111-111111111111`
- **THEN** the metadata holds a `prop` with name `source-profile-uuid` and value
  `11111111-1111-4111-8111-111111111111`

### Requirement: PRR-036 Roles and parties with keep always

The metadata SHALL hold each role and party of an imported catalog and resolved catalog with a
`prop` of name `keep` and value `always`. It SHALL copy them as is, in import order and then in
document order.

Source: NIST `req-meta-keep`.

#### Scenario: PRR-036.01 A role with keep always

- **WHEN** an imported catalog has a role with a `prop` of name `keep` and value `always`
- **THEN** the metadata of the result holds that role

### Requirement: PRR-028 The metadata of the result

The metadata of the result SHALL hold exactly these members:

1. `version`, copied from the profile.
2. `oscal-version`, as [PRR-027] states.
3. `last-modified`, the timestamp of the caller.
4. `title`, copied from the profile.
5. The `source-profile` link or prop of [PRR-035].
6. The roles and parties of [PRR-036].

The `uuid` of the catalog is [PRR-026], and not a metadata member.

Source: NIST `req-meta-version` and `req-meta-last-modified`.

#### Scenario: PRR-028.01 The members of the metadata

- **WHEN** the caller resolves a profile with a base URI, and no imported document has a role or
  party with `keep` `always`
- **THEN** the metadata holds `version`, `oscal-version`, `last-modified`, `title`, and the
  `source-profile` link, and no other member

### Requirement: PRR-029 Back-matter

The back-matter of the result SHALL hold, in this order:

1. The resources of the imported and resolved catalogs, in import order.
2. The resources of the profile, in document order.

A resource SHALL replace an earlier resource of the same `uuid`, at the position of the earlier one,
for each `merge`. A resource with a `prop` of name `keep` and value `always` (`keep`
`always`) SHALL NOT be replaced, unless the later resource also has `keep` `always`.

Source: NIST `target-back-matter`.

#### Scenario: PRR-029.01 The order of the resources

- **WHEN** the profile imports two catalogs with resources, the profile has a resource, and a link
  of a kept control references each resource
- **THEN** the resources of the first catalog come first, and the resource of the profile comes
  last

#### Scenario: PRR-029.02 A resource with the same uuid

- **WHEN** two imported catalogs hold a resource with the same `uuid`, neither has `keep`
  `always`, and a link of a kept control references the resource
- **THEN** the result holds only the resource of the later import

#### Scenario: PRR-029.03 A resource with keep always

- **WHEN** the earlier resource has a `prop` of name `keep` and value `always`, and the later
  resource with the same `uuid` does not
- **THEN** the result holds the earlier resource

#### Scenario: PRR-029.04 Both resources with keep always

- **WHEN** two imported catalogs hold a resource with the same `uuid`, and both resources have a
  `prop` of name `keep` and value `always`
- **THEN** the result holds only the resource of the later import

#### Scenario: PRR-029.05 A replaced resource keeps its position

- **WHEN** import 1 gives the resources `A` and `B`, import 2 gives a resource `A'` with the `uuid`
  of `A`, no resource has `keep` `always`, and links of kept controls reference each resource
- **THEN** the `resources` of the result are `A'` and then `B`

### Requirement: PRR-053 A markup value

A markup value SHALL be a string of a member whose OSCAL type is `MarkupLine` or `MarkupMultiline`.
A string of a member of another type, such as the `value` of a `prop`, SHALL NOT be a markup value.

Source: NIST `cleanup`.

#### Scenario: PRR-053.01 A markup member and a non-markup member

- **WHEN** a control holds the `prose` `A` and a `prop` with the `value` `B`
- **THEN** `A` is a markup value, and `B` is not

### Requirement: PRR-038 A reference

A reference SHALL be a `#<id>` text in any string value of the result, or an insert marker in a
markup value ([PRR-053]). An insert marker is `{{`, then `insert`, then `:`, then `param`, then
`,`, then the `id`, then `}}`, with optional whitespace between the tokens and around the `id`.
A `#` reference names each object with the `id` or `uuid` that matches after the `#`. When two
identifiers match, the reference names the objects with the longest identifier.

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

### Requirement: PRR-046 A reference that counts

A reference SHALL count only when the object that holds it meets one of these conditions:

1. It has `keep` `always`.
2. It is a control or a group of the result.
3. A `custom` or a `modify` section references it.
4. A reference of [PRR-038] that counts names it.

A control does not hold its nested controls. A group does not hold its `params`, `controls` or
`groups`. A `custom` section references each `param` of a custom group, also one that [PRR-032]
copies.

Source: NIST `req-prune-ref`.

#### Scenario: PRR-046.01 Two unused objects that reference each other

- **WHEN** two unused objects hold a reference to each other, and no kept object references them
- **THEN** the result holds neither object

#### Scenario: PRR-046.02 A param that a custom group copies

- **WHEN** a custom group and an included group have the `id` `g1`, no reference names the param
  `p1` of the included group, and `p1` holds a link to a back-matter resource
- **THEN** the result holds `p1` in the group `g1`, and it holds the resource

#### Scenario: PRR-046.03 An ancestor control

- **WHEN** `with-ids` holds `ac-2.1`, its ancestor `ac-2` has a link to the resource `r1`, and no
  other object references `r1`
- **THEN** the result holds `r1`

#### Scenario: PRR-046.04 A kept group

- **WHEN** the `merge` is `as-is`, an import includes a control of the group `ac`, the group `ac`
  has a link to the resource `r1`, and no other object references `r1`
- **THEN** the result holds `r1`

#### Scenario: PRR-046.05 A param of a kept group

- **WHEN** the `merge` is `as-is`, the result keeps a group with the param `gp`, no reference names
  `gp`, and `gp` has the only link to the resource `r1`
- **THEN** the result holds neither `gp` nor `r1`

### Requirement: PRR-050 The objects that pruning covers

The operation SHALL remove each of these objects when it is not used:

1. A loose param.
2. A back-matter resource.

Source: NIST `req-prune`.

#### Scenario: PRR-050.01 A prop is not in the scope

- **WHEN** the result holds a loose param that no reference names, and a control with a `prop` that
  no reference names
- **THEN** the result does not hold the loose param, and it holds the `prop`

### Requirement: PRR-030 Pruning

The operation SHALL remove each object of [PRR-050] that is not used. It SHALL NOT remove an
object that meets one of these conditions:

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

### Requirement: PRR-037 An emptied array

When the operation removes the last member of an array, it SHALL remove the array. When it
removes the last member of `back-matter`, it SHALL remove the `back-matter`.

Source: NIST `req-modify-alter-remove-item-name-array`.

#### Scenario: PRR-037.01 The last prop

- **WHEN** a `remove` removes the last `prop` of a control
- **THEN** the control has no `props` member

#### Scenario: PRR-037.02 The last resource

- **WHEN** pruning removes the last resource of the back-matter
- **THEN** the result has no `back-matter`

[ERR-001]: ../../specs/error-model/spec.md#requirement-err-001-error-situations-map-to-a-fixed-taxonomy
[PRS-028]: ../../specs/document-parsing/spec.md#requirement-prs-028-a-leap-day-from-1904-to-1996-is-a-valid-date
[REF-001]: ../../specs/reference-resolution/spec.md#requirement-ref-001-a-resolver-from-the-caller-reads-each-target
[REF-002]: ../../specs/reference-resolution/spec.md#requirement-ref-002-the-caller-gives-the-base-uri-of-a-document
[REF-004]: ../../specs/reference-resolution/spec.md#requirement-ref-004-each-import-reference-allows-document-types
[REF-010]: ../../specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
