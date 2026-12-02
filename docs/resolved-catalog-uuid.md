# Resolved catalog identifiers

This document records the namespace of the `uuid` that profile resolution gives to a resolved
catalog. It has no normative rules. [PRR-026] states the rule that derives the identifier.

## The namespace

The derivation uses a UUID version 5 (RFC 9562, Section 5.5). The namespace of the UUID is
`97163b2a-fc30-5474-beff-01068438979c`. It is the UUID version 5 of this URL:

`https://oscalregistry.org/ns/oscal/resolved-catalog`

The namespace for the URL is the URL namespace of RFC 9562,
`6ba7b811-9dad-11d1-80b4-00c04fd430c8`. [PRR-026] states the namespace UUID. A binding does not
derive it again. The URL is only the record of its source.

The URL has these parts:

1. `oscal`: the standard.
2. `resolved-catalog`: the kind of object. A name then cannot give the same identifier to a
   resolved catalog and to an object of another kind.
3. No version. A version of OSCAL in the URL would give two identifiers to one resolved catalog
   in two versions of OSCAL.

The site `oscalregistry.org` is not a NIST site. The namespace is not a NIST namespace.

## The name

The name is the canonical form of the resolved `catalog` object without its `uuid` member, as
[Canonical JSON for conformance comparison](canonical-json.md#rules) states. The name includes
`metadata.last-modified` and `metadata.version`, because two documents that differ in a metadata
member are different documents.

[PRR-026]: ../openspec/specs/profile-resolution/spec.md#requirement-prr-026-the-uuid-of-the-result