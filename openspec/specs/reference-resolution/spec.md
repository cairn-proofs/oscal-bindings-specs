# reference-resolution Specification

## Purpose

Defines how a binding follows a reference in an OSCAL document to the document or the back-matter
resource that the reference names. Each binding then reads the same target for the same reference.

## Requirements

### Requirement: REF-001 A resolver from the caller reads each target

An operation that reads a target SHALL take a resolver from the caller. A resolver takes an
absolute URI with no fragment, and gives one of these results:

1. The bytes at the URI, and the retrieval URI, which is the URI that it read the bytes from.
2. An error in the not-found or the read-error category of [ERR-001].

The operation SHALL read a target only through the resolver. It SHALL report an error of the
resolver in its category, and another failure of the resolver as a read error.

#### Scenario: REF-001.01 The resolver reads the target

- **WHEN** the caller resolves the import `https://example.org/c/catalog.json` of a profile with a
  resolver that gives the bytes of a catalog for that URI
- **THEN** the binding gives that URI to the resolver, and returns the catalog

#### Scenario: REF-001.02 A not-found error of the resolver

- **WHEN** the resolver reports the not-found category for the URI of an import
- **THEN** the resolution reports the not-found category

#### Scenario: REF-001.03 A read error of the resolver

- **WHEN** the resolver reports the read-error category for the URI of an import
- **THEN** the resolution reports the read-error category

### Requirement: REF-012 A resolver that a binding offers reports a refused URI as a read error

A binding can offer a public operation that gives a resolver. That resolver SHALL give only the
results of [REF-001]. It SHALL report a URI that it does not read by its policy, for example a URI
with a scheme that it does not accept, in the read-error category of [ERR-001]. The binding SHALL
document the URI schemes that each such resolver reads.

#### Scenario: REF-012.01 A refused scheme

- **WHEN** a resolver that the binding offers reads only `https` URIs, and it gets a `file` URI
- **THEN** the resolver reports the read-error category

### Requirement: REF-002 The caller gives the base URI of a document

An operation of this capability that reads a target SHALL take the base URI of the document from
the caller, or no base URI. Before any other step, the binding SHALL check that a base URI matches
the production `URI` of RFC 3986, which has a scheme. The binding ignores the fragment of the base
URI. A base URI that does not match SHALL report the reference-error category of [ERR-001].

#### Scenario: REF-002.01 A base URI that is relative

- **WHEN** the caller resolves the import `catalog.json` of a profile with the base URI
  `p/profile.json`
- **THEN** the resolution reports the reference-error category

#### Scenario: REF-002.02 A relative base URI and an absolute href

- **WHEN** the caller resolves the import `https://example.org/c/catalog.json` of a profile with the
  base URI `p/profile.json`
- **THEN** the resolution reports the reference-error category, and the binding does not call the
  resolver

#### Scenario: REF-002.03 A base URI with a fragment

- **WHEN** the base URI is `https://example.org/p/profile.json#top` and the `href` of the import is
  `catalog.json`
- **THEN** the binding gives `https://example.org/p/catalog.json` to the resolver

### Requirement: REF-003 An href resolves against the base URI

A fragment reference is an `href` of an import or of a `link` that starts with `#`. The binding
SHALL resolve each other `href` with the base URI by RFC 3986, Section 5, with a strict parser, as
the NIST OSCAL Profile Resolution specification states. It SHALL also transform an absolute `href`,
remove the fragment, apply no other normalization, and give the result to the resolver. A relative
`href` with no base URI SHALL report the reference-error category of [ERR-001].

#### Scenario: REF-003.01 A relative href

- **WHEN** the base URI is `https://example.org/a/b/ssp.json` and the `href` of the import is
  `../profiles/moderate.json`
- **THEN** the binding gives `https://example.org/a/profiles/moderate.json` to the resolver

#### Scenario: REF-003.02 An absolute href with no base URI

- **WHEN** the caller gives no base URI and the `href` of the import is
  `https://example.org/c/catalog.json`
- **THEN** the binding gives `https://example.org/c/catalog.json` to the resolver

#### Scenario: REF-003.03 A relative href with no base URI

- **WHEN** the caller gives no base URI and the `href` of the import is `catalog.json`
- **THEN** the resolution reports the reference-error category, and the binding does not call the
  resolver

#### Scenario: REF-003.04 An href with a fragment

- **WHEN** the base URI is `https://example.org/p/profile.json` and the `href` of the import is
  `catalog.json#part-1`
- **THEN** the binding gives `https://example.org/p/catalog.json` to the resolver

#### Scenario: REF-003.05 An absolute href with dot segments

- **WHEN** the caller gives no base URI and the `href` of the import is
  `https://example.org/a/../c/catalog.json`
- **THEN** the binding gives `https://example.org/c/catalog.json` to the resolver

#### Scenario: REF-003.06 No other normalization

- **WHEN** the caller gives no base URI and the `href` of the import is
  `https://EXAMPLE.org/c/catalog.json`
- **THEN** the binding gives `https://EXAMPLE.org/c/catalog.json` to the resolver

#### Scenario: REF-003.07 More dot segments than the base path has

- **WHEN** the base URI is `https://example.org/b/c/profile.json` and the `href` of the import is
  `../../../catalog.json`
- **THEN** the binding gives `https://example.org/catalog.json` to the resolver

#### Scenario: REF-003.08 A strict parser

- **WHEN** the base URI is `http://example.org/b/c/profile.json` and the `href` of the import is
  `http:catalog.json`
- **THEN** the binding gives `http:catalog.json` to the resolver

### Requirement: REF-004 Each import reference allows document types

An import reference is the `href` of `import`, `import-profile`, `import-ssp`, `import-ap` or
`import-component-definition`. The target SHALL be of a document type that the vendored metaschema
names in the description of that `href`. For `import-component-definition`, whose `href`
description names no type, it SHALL be a component definition. Another type SHALL report the
document-type mismatch category of [ERR-001], with a message that names each allowed type.

#### Scenario: REF-004.01 A system security plan imports a catalog

- **WHEN** the `import-profile` of a system security plan resolves to a catalog
- **THEN** the resolution returns the catalog

#### Scenario: REF-004.02 An assessment plan imports a profile

- **WHEN** the `import-ssp` of an assessment plan resolves to a profile
- **THEN** the resolution reports the document-type mismatch category, and the message names the
  system security plan type

#### Scenario: REF-004.03 A profile imports a profile

- **WHEN** the `import` of a profile resolves to a profile
- **THEN** the resolution returns the profile

#### Scenario: REF-004.04 Assessment results import a system security plan

- **WHEN** the `import-ap` of assessment results resolves to a system security plan
- **THEN** the resolution reports the document-type mismatch category, and the message names the
  assessment plan type

#### Scenario: REF-004.05 A component definition imports a component definition

- **WHEN** the `import-component-definition` of a component definition resolves to a component
  definition
- **THEN** the resolution returns the component definition

#### Scenario: REF-004.06 A profile imports a system security plan

- **WHEN** the `import` of a profile resolves to a system security plan
- **THEN** the resolution reports the document-type mismatch category, and the message names the
  catalog type and the profile type

### Requirement: REF-005 A fragment reference names a back-matter resource

A fragment reference SHALL name the first `resource` whose `uuid` is the text after `#`, character
for character. The binding SHALL search, in order:

1. The back-matter of the document that holds the `href`, as the NIST OSCAL Profile Resolution
   specification requires for a profile import.
2. For an `import-component-definition`, the back-matter of the target of each earlier
   `import-component-definition`, in document order.

No match SHALL report the not-found category of [ERR-001].

#### Scenario: REF-005.01 A profile import names a resource of the profile

- **WHEN** the `href` of the import of a profile is `#` and the `uuid` of a resource in the
  back-matter of the profile
- **THEN** the binding reads the content of that resource

#### Scenario: REF-005.02 A fragment with no resource

- **WHEN** the `href` of the import of a profile is `#` and a UUID that no resource of the profile
  has
- **THEN** the resolution reports the not-found category, and the binding does not call the resolver

#### Scenario: REF-005.03 A profile import does not search another import

- **WHEN** a profile has two imports, the `href` of the second import is `#` and the `uuid` of a
  resource in the target of the first import, and no resource of the profile has that `uuid`
- **THEN** the resolution of the second import reports the not-found category

#### Scenario: REF-005.04 A component definition import names a resource of an earlier import

- **WHEN** a component definition has two imports, the `href` of the second import is `#` and the
  `uuid` of a resource in the target of the first import, and no resource of the component
  definition has that `uuid`
- **THEN** the binding reads the content of the resource of the first target

#### Scenario: REF-005.05 A UUID in another case

- **WHEN** the `href` of an import is `#` and the `uuid` of a resource with each letter in
  uppercase, and the `uuid` of the resource has lowercase letters
- **THEN** the resolution reports the not-found category

### Requirement: REF-014 A media type names JSON or YAML

A JSON type SHALL be a `media-type` that is `application/json` or ends in `+json`. A YAML type SHALL
be a `media-type` that is `application/yaml` or ends in `+yaml`. The comparison ignores case and
parameters.

#### Scenario: REF-014.01 A JSON type with a parameter

- **WHEN** the media type of an `rlink` is `Application/JSON; charset=utf-8`
- **THEN** it is a JSON type

#### Scenario: REF-014.02 An OSCAL YAML type

- **WHEN** the media type of an `rlink` is `application/oscal.catalog+yaml`
- **THEN** it is a YAML type

### Requirement: REF-006 The binding reads the first candidate of a resource

The candidates of a resource SHALL be its `rlink` objects with no `media-type` or a JSON type, then
those with a YAML type, each in document order, and then its `base64` object with no `media-type`
or one of these types. Only a binding that offers YAML ([YML-001]) has a candidate with a YAML type,
an `rlink` or a `base64` object. The binding
SHALL read only the first candidate. No candidate SHALL report the reference-error category of
[ERR-001].

#### Scenario: REF-006.01 Three formats of one catalog

- **WHEN** a resource has three `rlink` objects, with the media types
  `application/oscal.catalog+xml`, `application/oscal.catalog+json` and
  `application/oscal.catalog+yaml`, in that order
- **THEN** the binding reads the second `rlink`

#### Scenario: REF-006.02 No candidate

- **WHEN** the only `rlink` of a resource has the media type `application/oscal.catalog+zip`
- **THEN** the resolution reports the reference-error category, and the binding does not call the
  resolver

#### Scenario: REF-006.03 The first candidate fails

- **WHEN** a resource has two `rlink` objects with no media type, and the resolver reports the
  not-found category for the first
- **THEN** the resolution reports the not-found category, and the binding does not read the second

#### Scenario: REF-006.04 A base64 object after the rlink objects

- **WHEN** a resource has an `rlink` with the media type `application/xml` and a `base64` object
  with no media type
- **THEN** the binding reads the `base64` object, and does not call the resolver

#### Scenario: REF-006.05 A YAML rlink before a JSON rlink

- **WHEN** a resource has an `rlink` with the media type `application/yaml` and then an `rlink` with
  the media type `application/json`
- **THEN** the binding reads the second `rlink`

#### Scenario: REF-006.06 Only a YAML rlink in a binding without YAML

- **WHEN** a binding offers no YAML, and the only `rlink` of a resource has the media type
  `application/yaml`
- **THEN** the resolution reports the reference-error category

#### Scenario: REF-006.07 A YAML rlink and a base64 object in a binding with YAML

- **WHEN** a binding offers YAML, and a resource has an `rlink` with the media type
  `application/yaml` and a `base64` object with no media type
- **THEN** the binding reads the `rlink`

#### Scenario: REF-006.08 A YAML rlink and a base64 object in a binding without YAML

- **WHEN** a binding offers no YAML, and a resource has an `rlink` with the media type
  `application/yaml` and a `base64` object with no media type
- **THEN** the binding reads the `base64` object, and does not call the resolver

#### Scenario: REF-006.09 A YAML base64 object in a binding without YAML

- **WHEN** a binding offers no YAML, and the only content of a resource is a `base64` object with
  the media type `application/yaml`
- **THEN** the resolution reports the reference-error category

### Requirement: REF-007 The bytes of a candidate are its content

The bytes of an `rlink` SHALL be the bytes that the resolver gives for its `href`, which resolves as
[REF-003] states. The bytes of a `base64` object SHALL be its value, decoded by RFC 4648, Section 4,
as the NIST OSCAL Profile Resolution specification states. A value that is not a valid encoding of
that section, with its padding and with pad bits of zero, SHALL report the reference-error category
of [ERR-001].

#### Scenario: REF-007.01 A relative rlink

- **WHEN** the base URI is `https://example.org/p/x/profile.json`, and the `href` of the candidate
  `rlink` is `../../c/catalog.json`
- **THEN** the binding gives `https://example.org/c/catalog.json` to the resolver

#### Scenario: REF-007.02 The value of a base64 object

- **WHEN** the candidate is a `base64` object whose value encodes a catalog
- **THEN** the resolution returns that catalog

#### Scenario: REF-007.03 A base64 value without its padding

- **WHEN** the candidate is a `base64` object whose value is `QQ`
- **THEN** the resolution reports the reference-error category

#### Scenario: REF-007.04 A base64 value with pad bits that are not zero

- **WHEN** the candidate is a `base64` object whose value is `QR==`
- **THEN** the resolution reports the reference-error category

#### Scenario: REF-007.05 An rlink href that starts with `#`

- **WHEN** the base URI is `https://example.org/p/profile.json`, and the `href` of the candidate
  `rlink` is `#top`
- **THEN** the binding gives `https://example.org/p/profile.json` to the resolver

### Requirement: REF-008 The binding checks each hash of an rlink

Before it parses the bytes of an `rlink`, the binding SHALL check each `hash` of the `rlink`. For an
algorithm that it supports, it SHALL compare the digest of the bytes with the value, as the vendored
metaschema describes. A digest that differs, or an algorithm that it does not support, SHALL fail
the `rlink` with the integrity-error category of [ERR-001]. The message names an algorithm that it
does not support.

Source: NIST metaschema, `hash` of `rlink`. NIST sets no rule for an algorithm.

#### Scenario: REF-008.01 A hash that matches

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash of the bytes
  that the resolver gives
- **THEN** the resolution returns the target

#### Scenario: REF-008.02 A hash that differs

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash, and the
  resolver gives other bytes
- **THEN** the resolution reports the integrity-error category

#### Scenario: REF-008.03 Uppercase hexadecimal digits

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash of the bytes in
  uppercase hexadecimal digits
- **THEN** the resolution returns the target

#### Scenario: REF-008.04 A hash of an algorithm that the binding does not support

- **WHEN** the candidate `rlink` has one `hash`, and the binding does not support its algorithm
- **THEN** the binding gives the URI of the `rlink` to the resolver, and the resolution reports the
  integrity-error category with a message that names the algorithm

#### Scenario: REF-008.05 A hash that matches and a hash that the binding cannot check

- **WHEN** a binding supports SHA-256, and the candidate `rlink` has a SHA-256 hash of the bytes
  that the resolver gives, and then a `hash` of an algorithm that the binding does not support
- **THEN** the resolution reports the integrity-error category

### Requirement: REF-009 The first byte selects JSON or YAML

The binding SHALL find the first byte of a target that is not a UTF-8 byte order mark, a space, a
tab, a line feed or a carriage return. When it is `{`, the binding SHALL parse the bytes as JSON, by
[PRS-001]. Otherwise it SHALL parse them as YAML, by [YML-005]. A binding that offers no YAML
([YML-001]) SHALL report the parse-error category of [ERR-001] for bytes that it parses as YAML.
The skip only selects the format. RFC 8259, Section 8.1, lets the JSON parse accept or reject the
mark.

#### Scenario: REF-009.01 A JSON target

- **WHEN** the bytes of a target start with a line feed and `{`
- **THEN** the binding parses them as JSON

#### Scenario: REF-009.02 A YAML target

- **WHEN** a binding offers YAML, and the bytes of a target start with `catalog:`
- **THEN** the binding parses them as YAML

#### Scenario: REF-009.03 An XML target

- **WHEN** the bytes of a target start with `<?xml`
- **THEN** the resolution reports the parse-error category

#### Scenario: REF-009.04 A YAML target in a binding without YAML

- **WHEN** a binding offers no YAML, and the bytes of a target start with `catalog:`
- **THEN** the resolution reports the parse-error category

#### Scenario: REF-009.05 A byte order mark before a JSON target

- **WHEN** the bytes of a target start with the bytes `EF BB BF` and then `{`
- **THEN** the binding selects the JSON parse of [PRS-001], and not the YAML parse

### Requirement: REF-010 Resolve an import reference

The binding SHALL provide an operation that resolves one import reference of a document. It takes
the document, the import reference, a base URI or none, and a resolver. It SHALL return the parsed
target and the base URI of the target:

1. The retrieval URI, for the bytes that the resolver gives. A retrieval URI that does not match the
   production `URI` of RFC 3986 SHALL report the read-error category of [ERR-001].
2. The base URI of the document, or none, for the bytes of a `base64` object.

#### Scenario: REF-010.01 The base URI of the target

- **WHEN** the resolver gives the bytes of a profile with the retrieval URI
  `https://example.org/v2/profile.json` for the URI `https://example.org/v1/profile.json`
- **THEN** the base URI of the target is `https://example.org/v2/profile.json`

#### Scenario: REF-010.02 The base URI of a base64 target

- **WHEN** the base URI of a profile is `https://example.org/p/profile.json`, and its import reads
  a `base64` object
- **THEN** the base URI of the target is `https://example.org/p/profile.json`

#### Scenario: REF-010.03 A relative retrieval URI

- **WHEN** the resolver gives the bytes of a catalog with the retrieval URI `catalog.json`
- **THEN** the resolution reports the read-error category

### Requirement: REF-013 An earlier component definition import resolves when the search reaches it

For [REF-005] item 2, the binding SHALL resolve an earlier `import-component-definition` only when
the search reaches it, as [REF-010] states, with the same base URI and resolver, and at most once in
one resolution. The search SHALL stop at the first match. An error of an earlier import SHALL be the
error of the resolution. A resource that the search finds in a target SHALL resolve with the base
URI of that target, also for [REF-010] item 2.

#### Scenario: REF-013.01 The search stops at the first match

- **WHEN** a component definition has three imports, the `href` of the third import is `#` and the
  `uuid` of a resource in the target of the first import, and no resource of the component
  definition has that `uuid`
- **THEN** the binding resolves the first import, and does not resolve the second import

#### Scenario: REF-013.02 An earlier import that fails

- **WHEN** a component definition has two imports, the first import resolves to a profile, and the
  `href` of the second import is `#` and a UUID that no resource of the component definition has
- **THEN** the resolution of the second import reports the document-type mismatch category

#### Scenario: REF-013.03 A relative rlink of a resource in an earlier target

- **WHEN** the retrieval URI of the first target is `https://example.org/d/first.json`, the search
  for the second import finds a resource in that target, and the `href` of its `rlink` is
  `second.json`
- **THEN** the binding gives `https://example.org/d/second.json` to the resolver

#### Scenario: REF-013.04 An earlier import resolves once

- **WHEN** a component definition has three imports, the `href` of the second and of the third
  import is `#` and the `uuid` of a resource in the target of the import before it, and the caller
  resolves the third import
- **THEN** the binding gives the URI of the first target to the resolver once

### Requirement: REF-011 Resolve a link to a back-matter resource

The binding SHALL provide an operation that takes a document and the location of one of its `link`
objects, and reads no target. It applies to a `link` at a location that an `index-has-key` entry of
the constraint manifest selects for the index `index-back-matter-resource`. It SHALL return the
`resource` that [REF-005] names for the `href`, or report the not-found category of [ERR-001] when
none matches. Another `link` SHALL report the access-error category of [ERR-001].

#### Scenario: REF-011.01 A reference link to a resource

- **WHEN** a link of a control has the `rel` `reference`, and its `href` is `#` and the `uuid` of a
  resource in the back-matter of the catalog
- **THEN** the operation returns that resource

#### Scenario: REF-011.02 A reference link with no resource

- **WHEN** a link has the `rel` `reference`, and its `href` is `#` and a text that no resource of
  the document has as its `uuid`
- **THEN** the operation reports the not-found category

#### Scenario: REF-011.03 A link to a component

- **WHEN** a link has the `rel` `implements-policy`, and its `href` is `#` and the `uuid` of a
  component of the system security plan
- **THEN** the operation reports the access-error category

#### Scenario: REF-011.04 A reference link to another document

- **WHEN** a link has the `rel` `reference`, and its `href` is `https://example.org/policy.pdf`
- **THEN** the operation reports the access-error category

#### Scenario: REF-011.05 A diagram link

- **WHEN** a diagram of a system security plan has a link with the `rel` `diagram`, and its `href`
  is `#` and the `uuid` of a resource in the back-matter
- **THEN** the operation returns that resource

#### Scenario: REF-011.06 A diagram link at another location

- **WHEN** a component of a system security plan has a link with the `rel` `diagram`, and its `href`
  is `#` and the `uuid` of a resource in the back-matter
- **THEN** the operation reports the access-error category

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
