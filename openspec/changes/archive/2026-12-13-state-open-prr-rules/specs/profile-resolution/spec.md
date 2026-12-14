## MODIFIED Requirements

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

### Requirement: PRR-033 The order of insert-controls

The `order` of an `insert-controls` SHALL be `keep` (the depth-first order of the imports),
`ascending` or `descending` by `id`. `ascending` and `descending` SHALL order the controls of all
the imports together, and the selected controls nested in each selected control. They SHALL
compare the `id` values by Unicode code point. An absent `order` SHALL be `keep`.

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

## ADDED Requirements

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
