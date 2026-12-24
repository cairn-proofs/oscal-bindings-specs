## MODIFIED Requirements

### Requirement: REF-007 The bytes of a candidate are its content

The bytes of an `rlink` SHALL be the bytes that the resolver gives for its `href`, which resolves as
[REF-003] states. The bytes of a `base64` object SHALL be its value, decoded by RFC 4648, Section 4,
as the NIST OSCAL Profile Resolution specification states.

#### Scenario: REF-007.01 A relative rlink

- **WHEN** the base URI is `https://example.org/p/x/profile.json`, and the `href` of the candidate
  `rlink` is `../../c/catalog.json`
- **THEN** the binding gives `https://example.org/c/catalog.json` to the resolver

#### Scenario: REF-007.02 The value of a base64 object

- **WHEN** the candidate is a `base64` object whose value encodes a catalog
- **THEN** the resolution returns that catalog

#### Scenario: REF-007.05 An rlink href that starts with `#`

- **WHEN** the base URI is `https://example.org/p/profile.json`, and the `href` of the candidate
  `rlink` is `#top`
- **THEN** the binding gives `https://example.org/p/profile.json` to the resolver
