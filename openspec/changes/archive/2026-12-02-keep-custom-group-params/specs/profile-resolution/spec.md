## MODIFIED Requirements

### Requirement: PRR-046 A reference that counts

A reference SHALL count only when the object that holds it meets one of these conditions:

1. It has a `prop` with name `keep` and value `always`.
2. An import explicitly included it.
3. A `custom` section references it.
4. A `modify` section references it.
5. It is reachable from an object that meets one of these conditions.

A `custom` section references each `param` of a custom group. This includes each `param` that
[PRR-032] copies into the group.

#### Scenario: PRR-046.01 Two unused objects that reference each other

- **WHEN** two unused objects hold a reference to each other, and no kept object references them
- **THEN** the result holds neither object

#### Scenario: PRR-046.02 A param that a custom group copies

- **WHEN** a custom group and an included group have the `id` `g1`, no reference names the param
  `p1` of the included group, and `p1` holds a link to a back-matter resource
- **THEN** the result holds `p1` in the group `g1`, and it holds the resource
