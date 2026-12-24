# Spec Delta

## MODIFIED Requirements

### Requirement: CNS-018 An element meets the manifest when no entry that it can decide fails

An element of an element type meets the constraint manifest when no entry gives a failure for it,
with the element context queries of that type. An entry that has no element context queries for
that type gives no failure for the element. For an element, the index of [CNS-014] holds the keys
of the target nodes in the element. Each failure SHALL have a location and an identifier, as
[CNS-017] states for a document.

#### Scenario: CNS-018.01 A reference in an element

- **WHEN** an element of the type `responsible-party` holds a reference to a party, and the
  element holds no party
- **THEN** the element meets the constraint manifest, if no other entry fails for it

#### Scenario: CNS-018.02 A hash element with the wrong length

- **WHEN** an element of the type `hash` has the algorithm `SHA-256` and a value of 63
  hexadecimal digits
- **THEN** the element does not meet the constraint manifest

#### Scenario: CNS-018.03 A property name that a parent entry allows

- **WHEN** a standalone property has the name `sort-id`, the entry on `property` lists only the name
  `marking`, and that entry has no element context queries for the type `property`
- **THEN** the element meets the constraint manifest, if no other entry fails for it

#### Scenario: CNS-018.04 Two components with the same identifier in a system implementation

- **WHEN** an element of the type `system-implementation` holds two components with the same
  `uuid`
- **THEN** the entry `oscal-system-implementation-component-uuid-index` gives one failure, at the
  second component

#### Scenario: CNS-018.05 A depends-on link to no component in a system implementation

- **WHEN** an element of the type `system-implementation` holds a component with a `link` that has
  the `rel` `depends-on` and the `href` `#` and a `uuid`, and no component of the element has that
  `uuid`
- **THEN** the entry `oscal-system-implementation-component-depends-on-link-index` gives one
  failure, at the `link`
