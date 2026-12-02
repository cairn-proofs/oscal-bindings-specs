## ADDED Requirements

### Requirement: REF-015 A document link allows the document type that its doc() call names

A document link is a `link` whose `href` a `doc()` call in a constraint of the vendored metaschema
reads. The target of a document link SHALL be of the document type that the path after that
`doc()` call names. Another type SHALL report the document-type mismatch category of [ERR-001],
with a message that names the allowed type.

#### Scenario: REF-015.01 A leveraged authorization links a system security plan

- **WHEN** the `link` with the `rel` `system-security-plan` of a leveraged authorization resolves
  to a system security plan
- **THEN** the resolution returns the system security plan

#### Scenario: REF-015.02 A leveraged authorization links a catalog

- **WHEN** the `link` with the `rel` `system-security-plan` of a leveraged authorization resolves
  to a catalog
- **THEN** the resolution reports the document-type mismatch category, and the message names the
  system security plan type

### Requirement: REF-016 Resolve a document link

The binding SHALL provide an operation that resolves one document link of [REF-015]. It takes the
document, the location of the `link`, a base URI or none, and a resolver. It SHALL return the
parsed target and the base URI of the target, as [REF-010] items 1 and 2 state. The check of the
base URI in [REF-002] comes first. Another `link` SHALL report the access-error category of [ERR-001].

#### Scenario: REF-016.01 An absolute href

- **WHEN** the caller gives no base URI. A leveraged authorization has a `link` with the `rel`
  `system-security-plan` and the `href` `https://example.org/l/ssp.json`. The resolver gives the
  bytes of a system security plan for that URI
- **THEN** the binding gives `https://example.org/l/ssp.json` to the resolver, and returns the
  system security plan with the base URI `https://example.org/l/ssp.json`

#### Scenario: REF-016.02 A fragment href

- **WHEN** the base URI is `https://example.org/s/ssp.json`. A leveraged authorization has a `link`
  with the `rel` `system-security-plan`. Its `href` is `#` and the `uuid` of a resource of the
  document. The `href` of the candidate `rlink` of the resource is `leveraged.json`
- **THEN** the binding gives `https://example.org/s/leveraged.json` to the resolver

#### Scenario: REF-016.03 A link of a leveraged authorization with another rel

- **WHEN** a `link` of a leveraged authorization has the `rel` `reference`, and its `href` is
  `https://example.org/l/ssp.json`
- **THEN** the operation reports the access-error category, and the binding does not call the
  resolver

#### Scenario: REF-016.04 A link of a component

- **WHEN** a `link` of a component of a system security plan has the `rel` `implements-policy`,
  and its `href` is `https://example.org/policy.json`
- **THEN** the operation reports the access-error category, and the binding does not call the
  resolver

#### Scenario: REF-016.05 A relative base URI and a link that is not a document link

- **WHEN** the base URI is `p/ssp.json`, and a `link` of a leveraged authorization has the `rel`
  `reference`
- **THEN** the operation reports the reference-error category, and the binding does not call the
  resolver
