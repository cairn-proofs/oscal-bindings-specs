## Context

See [proposal.md](proposal.md#why) for the motivation. These facts shape the approach:

1. NIST states the rules for a profile import in the Profile Resolution specification, section
   "Import href Requirements", at the OSCAL release tag `v1.2.3`. The base URI is "the absolute URI
   of the containing profile". A fragment names an object in the `resources` of the source. Tools
   "MAY use any of the `rlink` or `base64` objects". A tool that cannot acquire a resource "MUST
   cease processing and provide an error". Two more rules of the section "Internal References"
   need a reading:
   1. `req-internal-resolve3`: an `rlink` "MUST be resolved by using a HTTP request". The NIST
      baselines use relative `rlink` values to local files, and the section "Import Resource
      Acquisition" accepts "a cached version of an import" or "some other (but automatic) means".
      usnistgov/OSCAL#1752 questions the HTTP rule. This change lets the resolver read any scheme
      (D1).
   2. `req-internal-resolve5`: "Regardless of its source, the Byte Stream MUST be decoded" by
      RFC 4648, Section 4. Read for an `rlink`, this would base64-decode a JSON file.
      usnistgov/OSCAL#1752 calls the rule spurious, and usnistgov/OSCAL#1140 shows it was written
      for `base64`. This change applies it to `base64` only ([REF-007]).
2. The vendored metaschema gives each import `href` the same remark: a fragment points "to a
   `back-matter` resource in this or an imported document". The `href` description of each import
   names the document types that it allows, except for `import-component-definition`, whose `href`
   description names none. Its assembly description says "Loads a component definition". The
   description of `import-ssp` names its importers, not its target, so [REF-004] reads the `href`
   descriptions only. usnistgov/OSCAL#2307 asks NIST to reconcile the remark with the Profile
   Resolution specification.
3. NIST states no rule for these: which candidate a tool reads, the format of the bytes, and a
   document with no location. For the hash, the metaschema describes the check ("retrieving the
   resource, calculating a hash, and comparing the result to this value"), but says nothing about
   when a tool makes it. usnistgov/OSCAL#746 records that the NIST XSLT resolver
   reads the first `rlink` with an XML media type. usnistgov/OSCAL#1140 records that `base64` is for
   attachments more than for linked OSCAL documents.
4. `usnistgov/oscal-content` at commit `78650f02ad9321bb7b817846f8fbd4f2bcd620de`, which the corpus
   already copies from, has these import references in its JSON files:
   1. The SP 800-53 rev5 baseline profiles: a fragment to a resource with three relative `rlink`
      objects, in the order XML, JSON and YAML. The rev5 catalog is 10 MB.
   2. `ssp-example.json` and the two leveraged-authorization SSPs: a fragment to a resource whose
      only `rlink` is a `.zip` with a `+zip` media type.
   3. The assessment plan, assessment results, POA&M and basic profile examples: a relative `href`
      to an `.xml` file.
5. `scripts/check-corpus.ts` proves each corpus case without a binding. It fails when a corpus file
   has no case, and when a category in `cases.json` has no case.

## Goals / Non-Goals

**Goals:**

1. Two bindings give the same URIs to the resolver, in the same order, and return the same target
   or the same error category, for each corpus case.
2. The corpus checker proves each resolution case with a reference resolver in `scripts/`, as it
   proves the YAML cases with the reference YAML reader.

**Non-Goals:**

1. The search of imported documents for the fragment of a `link`. For an imported profile, that
   search reads the resolved catalog, which profile resolution (#161) defines. A later change adds
   the search to this capability.
2. A `link` whose `href` names a whole document. Cross-document constraint evaluation (#175) needs
   it, and adds it to this capability.
3. Resolution of a chain of imports, and a reference cycle. The operation resolves one reference.
   The only exception is [REF-013], which resolves earlier imports of the same component
   definition. Each of them is earlier in the document, so they cannot form a cycle. A cycle needs
   a document type that imports its own type, which is a profile or a component definition.
   Profile resolution owns the profile chain.
4. A resolver that a binding must ship. A binding can offer a file or an HTTP resolver, under the
   rules of [REF-012].
5. A change to a binding. Each binding implements the capability in its own repository.
6. Checks across documents, for example that the control identifiers of an SSP exist in its
   baseline. They are constraint evaluation, and #175 holds the cross-document constraints of the
   constraint manifest.

## Decisions

### D1. The caller gives the resolver, and the contract has no default

A binding reads a target only through the resolver of the call ([REF-001]). The resolver owns the
transport: the schemes that it accepts, redirects, timeouts, TLS and caches. The contract sees only
its result.

The alternatives were a default resolver that reads `file:` URIs only, and a default resolver that
also reads HTTP. Each default needs rules for its transport, or the bindings differ. An HTTP default
also lets a crafted `href` make a caller read an internal host. With no default, the caller decides
which URIs a document can reach, and a corpus case can describe every result of a resolver.

A resolver reports not-found or read-error. A URI that a resolver refuses by its policy, a timeout
and each other failure are read errors. A resolver does not report limit-exceeded, because the
limit property of [ERR-010] identifies a documented limit of the binding, and the limit of a
resolver belongs to the caller. A binding that offers a resolver is under [REF-012], because a
resolver composes no contract operation, so [SRF-002] does not make it binding-local.

### D2. The caller gives the base URI

The operation takes the base URI from the caller ([REF-002]). A caller that parsed the document
from a file gives the `file` URI of the path. The result of [REF-010] gives the base URI of the
target, so a caller can resolve the imports of the target in turn.

The alternative was a base URI that the binding takes from the path of a file parse. Each parsed
document would then keep its path, which changes the document-parsing capability, and a document
parsed from text or bytes would still need a base from the caller.

### D3. The fragment search follows the NIST text for each import

[REF-005] item 1 applies to each import. For a profile, the Profile Resolution specification
requires it. For an SSP, an assessment plan, a POA&M and assessment results, the document has one
import, and that import is the one that resolves. The "imported document" of the metaschema remark
is then the target itself, so the own back-matter is the only search that is possible.

For a component definition, only the metaschema remark applies, so [REF-005] item 2 also searches
the targets of the other imports. The remark states no order, so this change adds one: only earlier
imports, in document order. If each import could search each other import, two imports could each
need the target of the other.

[REF-013] states the rules that the search needs. Each one follows from a rule above it:

1. An earlier import resolves only when the search reaches it, and the search stops at the first
   match, because [REF-005] names the first match in order.
2. An error of an earlier import is the error of the resolution, because the search cannot finish
   without that target. NIST requires an error when a tool cannot acquire an import.
3. A resource found in a target resolves against the base URI of that target. The metaschema gives
   an `href` the base URI of the document that holds it.
4. An earlier import resolves at most once in one resolution. Without this rule, a chain of
   fragments over n imports gives about 2^n resolver calls, and a binding that keeps results and a
   binding that does not give different request lists.

The comparison of the `uuid` is exact. The constraint manifest compares a `link` fragment with a
resource `uuid` in the same way, in the entry
`oscal-metadata-link-reference-index-back-matter-resource`.

### D4. The first candidate, with no fallback

[REF-006] gives one candidate list, and the binding reads only the first candidate. A fallback to the
next candidate would make the result depend on which server answers, and would hide a broken
reference. The media-type filter skips the XML `rlink` of the NIST baselines, as usnistgov/OSCAL#746
does for XML in the NIST resolver. `base64` comes last, because usnistgov/OSCAL#1140 records it as
an attachment form.

[REF-014] compares a media type with its type and subtype, and ignores case and parameters. The
JSON and untyped `rlink` objects come before the YAML ones, so each binding reads the same JSON or
untyped `rlink` when the resource has one. A candidate with a YAML type, `rlink` or `base64`,
exists only in a binding that offers YAML ([YML-001]). Two resources still give a different
result in a binding without YAML:

1. A YAML `rlink` and a `base64` object that every binding reads. A YAML binding reads the `rlink`,
   and a binding without YAML reads the `base64` object.
2. Only YAML candidates. A YAML binding reads one, and a binding without YAML reports a reference
   error.

Each of these has a scenario, and a corpus case for each kind of binding.

### D5. The first byte selects the format

[REF-009] reads the bytes. A resolver result has no media type, so one rule covers each resolver.
The test looks past a UTF-8 byte order mark, so that a mark does not send JSON bytes to the YAML
parser. The parse gets the bytes unchanged. RFC 8259, Section 8.1, lets a JSON parser ignore the
mark or reject it, and the contract does not choose.
An `rlink` media type selects the candidate, but does not select the format. A YAML document that
starts with a flow mapping that is not JSON gives a parse error. No NIST content starts this way.

### D6. Two new categories with no parent

A reference error is a reference that gives no URI or no bytes to read: a base URI that is not a
URI with a scheme, a relative `href` with no base URI, a resource with no candidate, and a `base64`
value that does not decode, also because its pad bits are not zero. A retrieval URI with no scheme
is a read error, because it is a failure of the resolver. A fragment with no resource is a
not-found error, as a missing file is. A relative `href` with a spelling error is also a broken
document, and the resolver reports not-found for it. An integrity error is a hash that differs.
Neither category is under parse error, because the target was not parsed ([ERR-014], [ERR-015]).

[REF-011] applies only to a `link` at a location that an entry of the constraint manifest ties to
a back-matter resource. Three of the four entries select by location as well as by `rel`, so the
operation takes the location of the `link`, as a corpus case does. It reports another `link` in the
existing access-error category, as a type-restricted accessor does
for a document type that it does not support. A not-found error from it then always means a
broken reference.

### D7. The corpus describes the resolver

A case of the new operations gives the runner a table, and the runner uses the table as the
resolver. The table maps each absolute URI to one result:

1. `input`: a corpus file, whose bytes the resolver gives. The retrieval URI is the URI of the key.
2. `input` and `retrieval-uri`: the same, with another retrieval URI, as after a redirect.
3. `category`: `not-found` or `read-error`.

A URI that is not in the table gives `not-found`. The case fields are:

1. `operation`: `resolve-import` or `resolve-link`.
2. `input`: the document that holds the reference.
3. `reference`: for `resolve-import`, the Normalized Path of the `href`, for example
   `$['profile']['imports'][0]['href']`. For `resolve-link`, the Normalized Path of the `link`.
4. `base-uri`: the base URI, or absent for no base URI. Only a `resolve-import` case has it,
   because [REF-002] applies to an operation that reads a target.
5. `resolver`: the table, for `resolve-import`.
6. `yaml`: `true` when only a binding that offers YAML runs the case, and `false` when only a
   binding without YAML runs it. Absent when each binding runs it. The checker runs a case with no
   `yaml` field with both values, and fails when the two results or request lists differ.
7. One expected result:
   1. For `resolve-import`: `expected`, the canonical form of the target, which is an existing file
      in `expected/` when the target is a corpus document, with `expected-base-uri`. Or
      `expected-category`.
   2. For `resolve-link`: `expected-element`, the JSON of the resource. Or `expected-category`.
8. `expected-requests`: the URIs that the binding gives to the resolver, in order. It is present in
   each `resolve-import` case. An empty list states that the binding does not call the resolver.
9. `expected-base-uri`: the base URI of the target, or `null` when the target has no base URI. A
   `base64` target of a document with no base URI has none.

The hash cases use SHA-256. A binding that does not support it gives another result for them, and
records them as expected failures in its own repository ([VER-007]), as for any case that it does
not pass.

The checker validates each case `input`, and each table `input` that a case returns as its target,
against the schema and the constraint manifest. It checks the `sha256` of each `source`, and
`--write` writes the `expected` file of a `resolve-import` case. A `resolve-link` case can hold
`expected-element`, which the checker today allows only for a builder case.

### D8. The cases use NIST content where it exists

1. The rev5 low baseline profile, copied with its `source`. The base URI is its location in
   `usnistgov/oscal-content` at the corpus commit. The table maps the URI of the JSON catalog to the
   corpus `catalog.json`, because the 10 MB rev5 catalog is too large for the corpus. The case tests
   which URI the binding reads and the parse of the bytes. The content of the catalog is not part of
   resolution. This case covers [REF-006.01] and [REF-007.01].
2. The corpus `system-security-plan.json` (`ssp-example.json`): its fragment names a resource with a
   `+zip` `rlink`. This covers [REF-006.02].
3. The corpus `assessment-plan.json`, `assessment-results.json` and
   `plan-of-action-and-milestones.json`: each `href` names an `.xml` file. The table maps each one
   to a short XML file. These cases cover [REF-009.03] for the `import-ssp` and `import-ap`
   references.
4. The corpus `system-security-plan.json`: three links with the `rel` `implements-policy` name a
   component by its `uuid`. The `resolve-link` case covers [REF-011.03], which reports an access
   error.

Hand-written documents in `corpus/1.2.3/documents/resolution/` cover each other scenario. They are
not in `documents/valid/`, so the key-pair rule of [STO-005] does not read them.

### D9. A reference resolver in the store

`scripts/reference-resolver.ts` follows [REF-001] to [REF-011], [REF-013] and [REF-014] for the
table of a case. It resolves a reference by the algorithm of RFC 3986, Section 5.2, with a strict
parser, and not by the WHATWG `URL` parser, which differs from RFC 3986 for some inputs.
`scripts/check-corpus.ts` runs it for each case of the new operations, and fails when its result
differs from the expected result of the case. A self-test covers the normal and the abnormal
examples of RFC 3986, Sections 5.4.1 and 5.4.2.

The resolver proves corpus cases only, as `scripts/yaml-reader.ts` does for the YAML cases. It is
not in `CONTENTS` of `scripts/build-archive.ts`, so the archive does not ship it, and no binding
uses it.

## Risks / Trade-offs

1. [A binding uses a URL library that differs from RFC 3986] → The scenarios of [REF-003] include
   inputs where common libraries differ: an absolute `href` with dot segments, a host in uppercase,
   and more dot segments than the base path has. A binding whose library differs fails those
   cases, and must transform the reference itself.
2. [The fragment of a `reference` link in an SSP names a resource of the baseline] → The
   constraint manifest rejects that document when it parses, because the index of back-matter
   resources covers one document. A later change that adds the search of imported documents
   (Non-Goal 1) needs the cross-document constraint work of #175.
3. [NIST answers usnistgov/OSCAL#2307 with another rule] → A later change follows the answer. The
   corpus case of [REF-005.03] then changes.
4. [A caller passes a resolver that reads any URI, or uses a resolver that a binding offers with a
   wide policy] → The contract cannot stop that, and D1 leaves the decision to the caller. A
   resolver that a binding offers documents the schemes that it reads ([REF-012]).
5. [The stand-in catalog in the rev5 case] → The case does not test the content of the NIST
   catalog. The case notes state it.

[SRF-002]: ../../specs/binding-surface/spec.md#requirement-srf-002-a-binding-local-operation-adds-no-contract-behavior
[ERR-010]: ../../specs/error-model/spec.md#requirement-err-010-an-error-can-carry-portable-properties
[REF-012]: specs/reference-resolution/spec.md#requirement-ref-012-a-resolver-that-a-binding-offers-reports-a-refused-uri-as-a-read-error
[REF-003]: specs/reference-resolution/spec.md#requirement-ref-003-an-href-resolves-against-the-base-uri
[REF-011.03]: specs/reference-resolution/spec.md#scenario-ref-01103-a-link-to-a-component
[YML-001]: ../../specs/yaml-documents/spec.md#requirement-yml-001-yaml-support-is-optional-and-a-binding-that-offers-it-conforms-in-full
[STO-005]: ../../specs/contract-store/spec.md#requirement-sto-005-the-valid-corpus-uses-each-listed-key-pair
[ERR-014]: specs/error-model/spec.md#requirement-err-014-a-reference-error-has-no-parent-category
[ERR-015]: specs/error-model/spec.md#requirement-err-015-an-integrity-error-has-no-parent-category
[REF-001]: specs/reference-resolution/spec.md#requirement-ref-001-a-resolver-from-the-caller-reads-each-target
[REF-002]: specs/reference-resolution/spec.md#requirement-ref-002-the-caller-gives-the-base-uri-of-a-document
[REF-005]: specs/reference-resolution/spec.md#requirement-ref-005-a-fragment-reference-names-a-back-matter-resource
[REF-005.03]: specs/reference-resolution/spec.md#scenario-ref-00503-a-profile-import-does-not-search-another-import
[REF-006]: specs/reference-resolution/spec.md#requirement-ref-006-the-binding-reads-the-first-candidate-of-a-resource
[REF-006.01]: specs/reference-resolution/spec.md#scenario-ref-00601-three-formats-of-one-catalog
[REF-006.02]: specs/reference-resolution/spec.md#scenario-ref-00602-no-candidate
[REF-007.01]: specs/reference-resolution/spec.md#scenario-ref-00701-a-relative-rlink
[REF-009]: specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-009.03]: specs/reference-resolution/spec.md#scenario-ref-00903-an-xml-target
[REF-010]: specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference
[REF-011]: specs/reference-resolution/spec.md#requirement-ref-011-resolve-a-link-to-a-back-matter-resource
[REF-013]: specs/reference-resolution/spec.md#requirement-ref-013-an-earlier-component-definition-import-resolves-when-the-search-reaches-it
[REF-004]: specs/reference-resolution/spec.md#requirement-ref-004-each-import-reference-allows-document-types
[REF-007]: specs/reference-resolution/spec.md#requirement-ref-007-the-bytes-of-a-candidate-are-its-content
[REF-014]: specs/reference-resolution/spec.md#requirement-ref-014-a-media-type-names-json-or-yaml
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
