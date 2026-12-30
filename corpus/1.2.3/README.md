# Conformance corpus for OSCAL 1.2.3

A binding conforms when it gives the expected result for each case in `cases.json`. Every binding runs the same corpus.
A binding that fails a case records the expected failure in its own repository, not in this corpus
([VER-007](../../openspec/specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures)).

## Layout

1. `cases.json`: the case index. Each case names an operation, an input, and an expected result. An `element-types`
   case and a builder case (`build-hash`, `build-rlink`, or `build-resource`) have no input.
2. `documents/valid/`: valid OSCAL documents, one or more for each of the eight document types. A `.json` file is a
   JSON input, and a `.yaml` file is a YAML input.
3. `documents/invalid/`: documents that a binding must reject. Each is a minimal document with one fault. An input for
   a case that counts failures with `expected-min-failures` above 1, for example `two-failures.json` and
   `many-failures.json`, has the faults that the case counts. The other JSON inputs are minimal catalogs. A YAML input is a minimal document of the type that its fault needs.
   The directory `documents/invalid/constraints/` holds one document for each reportable entry of
   the constraint manifest. Each document conforms to the schema and fails that entry. The command
   `npm run corpus:cases` writes these documents and the `parse/constraint/` cases that use them.
   Do not edit them by hand.
4. `documents/resolution/`: the documents of the `resolve-import`, `resolve-link`, `resolve-document-link`, `resolve-profile`, and
   `check-remote-constraints` cases that no other directory holds: a document that holds a reference, a document that a resolver gives as a
   target, a profile and the catalogs that it imports, and a file that is not OSCAL.
5. `elements/`: standalone OSCAL elements for element validation.
6. `expected/`: the canonical form of each `round-trip` and `yaml-round-trip` input, and of each target that a
   `resolve-import`, `resolve-document-link`, or `resolve-profile` case returns. It also holds the list of element-type names of the `element-types` case.
   `npm run corpus:write` generates these files. Do not edit them.
7. `document-register.yaml`: the use, the origin and, for an invalid document, the fault of each document in
   `documents/` and `elements/`, and the limits of the corpus. People write it. The documents in
   `documents/invalid/constraints/` have no entry, because `npm run corpus:cases` writes them.

Each directory of `documents/` and `elements/` holds a generated `README.md` with the index of its documents: each
document with its use, its origin, its fault, the cases that use it and the requirements of those cases.
`documents/README.md` also states the limits of the corpus, and the path and size of the largest document.
`npm run corpus:write` generates these files from `document-register.yaml` and `cases.json`. Do not edit them. A
`README.md` is not a document, and no case uses it. A binding runs the cases of `cases.json`, and the inputs are the
files that the cases name, so a binding that reads every file of a directory must skip each `README.md`.

## Cases

Each case has these fields:

1. `id`: a unique name.
2. `operation`: the operation to run, from the list in [Operations](#operations).
3. `input`: the input path, relative to this directory. An `element-types` case and a builder case have no `input`.
4. `requirements`: the requirement and scenario identifiers that the case tests.
5. One expected result:
   1. `expected`: the path of the expected canonical form, for a round trip. For `element-types`, it is the path of the
      expected list. For `resolve-import` and `resolve-document-link`, it is the path of the canonical form of the target.
      For `resolve-profile`, it is the path of the canonical form of the resolved catalog. For a report case with
      `expected-constraints`, it is the path of the canonical form of the returned document.
   2. `expected-category`: the error category, from the `categories` list. The list holds each category of the
      error-model capability that a portable case can reach. It does not hold the limit-exceeded category, because
      only a documented limit of a binding reaches it.
   3. `expected-valid`: `true` or `false`, for element validation.
   4. `expected-period`: an object with the keys `start` and `end`, for an assessment period. Each value is a datetime
      in the canonical form of [Canonical JSON for conformance comparison](../../docs/canonical-json.md#datetimes), or
      `null` for an empty bound. A bound is empty when the facade returns no datetime for it. Both keys are always
      present.
   5. `expected-uuid`: the identifier that the resource builder derives from the key, in lowercase, for a
      `build-resource` case.
   6. `expected-element`: the JSON of the element that a builder returns, or of the resource that `resolve-link`
      returns. The canonical form of the JSON of the result must be the same bytes as the canonical form of
      `expected-element`.
6. `arguments`: for a builder case, an object with these keys:
   1. `build-hash`: `value` (a string, required) and `algorithm` (a string).
   2. `build-rlink`: `href` (a string, required), `media-type` (a string), and `hashes` (an array of hash objects).
   3. `build-resource`: `key`, `title`, and `identifier` (each a string), `rlinks` (an array of rlink objects), and
      `document-ids` (an array of document-id objects).

   For an item of `hashes`, `rlinks`, or `document-ids`, the runner gives the builder the element
   of the binding with the same JSON. The runner does not validate the item. The builder must
   report the error of an invalid item.
7. Optional fields:
   1. `document-type`: the root key of the document type, for a round trip, a typed parse, or a typed report case.
   2. `element-type`: the element-type name, for element validation.
   3. `input-form`: how the input reaches the binding. The value is `bytes` or `path`. See
      [Input forms](#input-forms).
   4. `expected-min-failures`: the lowest number of structured failure entries that the parse error carries.
   5. `expected-max-failures`: the highest number of structured failure entries that the parse error carries. It
      applies only to a `parse` case. Its value is an integer of 1 or more, and not less than `expected-min-failures`.
      An input whose root keys name one document type is not valid against the schema of that document type, so the
      fault is in that type
      ([PRS-013](../../openspec/specs/document-parsing/spec.md#requirement-prs-013-the-root-key-selects-the-document-type-of-the-parse-failures)).
      An input with two or more root keys has no `expected-max-failures`, because PRS-013 sets no rule for its
      failures.
   6. `expected-constraints`: a list that holds one object for each constraint failure that the input gives. Each
      object has two strings: `id` is the `id` of the manifest entry that fails, and `location` is the location of the
      failure as the Normalized Path of [CNS-024](../../openspec/specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node). The list is in any order. Two failures with the same `id` and
      the same location are two objects, because one location can have more than one failure. The runner compares the
      list of pairs with the failures of the binding as multisets. A failure at another location than the list gives
      is a different failure. The field applies to a `parse`, `validate-element`, `check-remote-constraints`, report, or
      builder case. An object of a `parse` case or a report case has the string `departure` when the manifest entry of the
      failure has the member `departure`: the `id` of an entry of
      [`docs/oscal-departures.json`](../../docs/oscal-departures.json)
      ([ERR-017](../../openspec/specs/error-model/spec.md#requirement-err-017-a-structured-entry-of-a-parse-error-can-carry-a-departure),
      [PRS-029](../../openspec/specs/document-parsing/spec.md#requirement-prs-029-a-constraint-failure-carries-the-departure-of-its-manifest-entry)).
      An object for an entry without that member has no `departure`. The runner compares the triples of `id`, location and
      departure, as multisets. An object of another operation has no `departure`.
      The location of a failure follows these rules:
      1. For a `parse` case or a report case, the location is the Normalized Path in the document, for example
         `$['catalog']['controls'][0]['props'][0]['name']`.
      2. For a `validate-element` case with an element that is one item, the location is the Normalized Path in an
         array that holds only the element, so it starts with `$[0]`, for example `$[0]['value']`.
      3. For an element that is a list of items, the location of a failure in item k is `$[0][k]`, followed by the
         part of its location after `$[0]` in an array that holds only the item.
      4. For an `is-unique` or `index` entry, the nodes with the same key are in the order of their locations
         ([CNS-026](../../openspec/specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order)).
         The first node gives no failure. Each other node gives one failure, at its location.

      The input conforms to the JSON Schema. These cases have the field:
      1. A `parse` case whose input conforms to the schema.
      2. A `validate-element` case with `expected-valid` `false` whose input conforms to the schema.
      3. A builder case whose element conforms to the schema and fails the constraint manifest.
      4. A `check-remote-constraints` case with no `expected-category`.
      5. A report case with no `expected-category`.

      The list of a `check-remote-constraints` case or a report case can be empty. The list of each other case has one
      or more objects.

      A case whose input does not conform to the schema has no `expected-constraints`.
      An input conforms to the schema only when each of its values also meets the datatype rules of
      [PRS-016](../../openspec/specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword)
      and its declared version has no major number, or has the major number of the active release
      ([PRS-026](../../openspec/specs/document-parsing/spec.md#requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error)).
   7. `expected-locations`: a list of the Normalized Paths of the faults of the schema that the input gives
      ([PRS-021](../../openspec/specs/document-parsing/spec.md#requirement-prs-021-a-fault-of-the-schema-has-the-location-of-its-failing-node),
      [PRS-022](../../openspec/specs/document-parsing/spec.md#requirement-prs-022-each-fault-of-the-selected-failures-gives-one-structured-entry),
      [ELV-006](../../openspec/specs/element-validation/spec.md#requirement-elv-006-the-location-of-a-schema-failure-of-an-element-is-the-location-of-the-failing-node)). The list is in any
      order. Two faults at one location are two items, because one object can have more than one fault. The runner
      compares the list with the locations of the schema failures of the binding as multisets. A failure at another
      location than the list gives is a different failure. These cases have the field, and no other case has it:
      1. A `parse` case with `expected-max-failures` whose input names one document type.
      2. A `validate-element` case with `expected-valid` `false`.

      The location of a fault is the location of its failing node, as the Normalized Path of
      [CNS-024](../../openspec/specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node). It starts with `$` for a
      `parse` case and with `$[0]` for a `validate-element` case, as for `expected-constraints`. For a rejected value,
      the failing node is the value, for example `$['catalog']['metadata']['last-modified']`. For an absent member or
      a member that the schema does not define, it is the object, for example `$['catalog']['metadata']`.
      The field is not present with `expected-constraints`, because a fault of the schema gives no constraint
      failure. The number of items is not less than `expected-min-failures` and not more than `expected-max-failures`.
   8. `source`: the repository, commit, path, and `sha256` of a document copied from another repository.
   9. `notes`: an explanation for people. For a `yaml-parse` case, the notes name the fault code of the reference
      YAML reader in backticks, for example `` `grammar` ``.
   10. `expected-absent-keys`: for a `yaml-round-trip` case, the keys that the serialized YAML must not hold at any
      depth ([YML-008](../../openspec/specs/yaml-documents/spec.md#requirement-yml-008-serialize-an-oscal-document-to-yaml)).
      Each key is absent from the input, so a serializer that writes it has written an absent field.
   11. `reference`: for `resolve-import`, the Normalized Path of the `href` of the import in the input, for example
      `$['profile']['imports'][0]['href']`. For `resolve-link` and `resolve-document-link`, the Normalized Path of the
      `link`. A case of these three operations has it, and a `check-remote-constraints` case has none.
   12. `base-uri`: for `resolve-import`, `resolve-document-link`, `resolve-profile`, and `check-remote-constraints`, the base URI of the input. The
    field is absent when the input has no base URI.
   13. `resolver`: for `resolve-import`, `resolve-document-link`, `resolve-profile`, and `check-remote-constraints`, the table that the runner uses
      as the resolver. The table maps each absolute URI, with no fragment, to one of these results:
      1. `{"input": <path>}`: the bytes of the corpus file at `<path>`. The retrieval URI is the URI of the key.
      2. `{"input": <path>, "retrieval-uri": <URI>}`: the same bytes, with another retrieval URI, as after a redirect.
      3. `{"category": <category>}`: the category `not-found` or `read-error`.

      A URI that is not in the table gives not-found. Each `input` of the table is a file that the case uses. A
      `resolve-import`, `resolve-document-link`, `resolve-profile`, or `check-remote-constraints` case always has `resolver`. The table `{}` has no
      entry, for a case that gives nothing to the resolver.
   14. `yaml`: `true` when only a binding that offers YAML runs the case, and `false` when only a binding that offers no
      YAML runs it. A runner skips a case whose `yaml` field does not match the binding. A case with no `yaml` field
      has the same result in each binding.
   15. `expected-base-uri`: for `resolve-import` and `resolve-document-link` with `expected`, the base URI of the target,
      or `null` when the target has no base URI. A target that comes from a `base64` object of a document with no base
      URI has none.
   16. `expected-requests`: for `resolve-import`, `resolve-document-link`, `resolve-profile`, and `check-remote-constraints`, the
      URIs that the operation gives to the resolver, in order. An empty list states that the operation does not call the
      resolver. A `check-remote-constraints` case can omit it, and then the runner does not compare the requests.
   17. `timestamp`: for `resolve-profile`, the `last-modified` value of the resolved catalog, as a
      `DateTimeWithTimezoneDatatype`. The operation uses it for the metadata and for the content-derived `uuid`.
   18. `strict`: for `check-remote-constraints`, `true` or `false`, the strict flag of the operation. A case of this
      operation always has it.
   19. `expected-version-property`: for a `parse` or a `yaml-parse` case with `expected-category`, whether the parse
      error carries the version property
      ([PRS-027](../../openspec/specs/document-parsing/spec.md#requirement-prs-027-a-parse-error-carries-the-version-property-of-another-release)).
      The value is `null` when the parse error does not carry it. Otherwise it is an object with the strings `declared`
      and `release`: the declared version of the input and the active release, which is the `oscal-release` of
      `cases.json`. For a YAML input, the declared version is the one of the JSON text of
      [YML-005](../../openspec/specs/yaml-documents/spec.md#requirement-yml-005-parse-an-oscal-document-from-yaml-text-or-bytes).
      A case without the field does not test the property.
   20. `expected-departures`: for a `parse` case with `expected-locations`, the departure of each fault of the schema whose
      structured entry carries one
      ([PRS-030](../../openspec/specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure)).
      It is a list of objects with two strings: `location` is an item of `expected-locations`, and `departure` is the `id`
      of an entry of `docs/oscal-departures.json`. A fault with another location than the list gives carries no departure, so a
      case without the field states that no fault of its input carries one. The list is in any order, and the runner
      compares it with the departures of the structured entries of the binding as multisets. A fault carries a departure
      only when the vendored schema as NIST writes it, with no `format` check, accepts the value, and the requirement
      that rejects the value has `departures` in `openspec/requirements.json`.

## Operations

A case has three parts that do not depend on each other: the operation, the form of the input, and the expected
result. A new case can combine parts that this file defines, and a runner that supports each part needs no change for
that case. A runner reports a case as not run, and not as passed, when it does not support the operation of the case,
the `input-form` of the case, or a field of the case whose name starts with `expected`.

### Input forms

The `input-form` of a case states how the input reaches the binding. It does not change the expected result.

1. No `input-form`: the runner reads the input file as UTF-8 text and gives the text to the binding.
2. `bytes`: the runner gives the bytes of the input file to the binding, and does not decode them first
   ([PRS-001](../../openspec/specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes)).
3. `path`: the runner gives the input path to the binding, and the binding reads the file
   ([PRS-002](../../openspec/specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path)).

These operations can have an `input-form`. A case of any other operation has none.

| Operation | `bytes` | `path` |
|---|---|---|
| `round-trip` | Yes | Yes |
| `parse` | Yes | No |
| `parse-report` | Yes | No |
| `yaml-round-trip` | Yes | Yes |
| `yaml-parse` | Yes | No |
| `yaml-parse-report` | Yes | No |
| `facade` | Yes | Yes |

An operation whose name ends with `-file` always gives the input path to the binding, and its cases have no
`input-form`.

For a `round-trip` case, the form applies to the generic parse. With `bytes`, the generic parser gets the bytes. With
`path`, the parse-from-file operation gets the path and takes the place of the generic parser. The typed parser of
`document-type` gets the text of the input for each form. The descriptions of `yaml-round-trip` and `facade` state
what each form means for them.

### Operation list

1. `round-trip`: parse the input with the generic parser and with the typed parser of `document-type`. Both must
   succeed. Serialize the parsed document. The canonical form of the output must be the same bytes as `expected`. The
   canonical form is defined in [Canonical JSON for conformance comparison](../../docs/canonical-json.md).
2. `parse`: parse the input with the generic parser. The parser must report `expected-category`. The parse error must
   carry no more structured entries than `expected-max-failures`. The non-raising validity check must return false for
   the same input. With `expected-constraints`, the pairs of `id` and location of the constraint failures in the parse error
   must equal the list, with each repeat. The exception is a parse error that identifies a limit of
   [PRS-010](../../openspec/specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses).
   With `expected-locations`, the locations of the structured entries of the parse error must equal the list, with
   each repeat, in the same way. With `expected-version-property`, a test for the version property of the parse error
   must be false for `null`, and true for an object. For an object, the property must hold the declared version and
   the active release of the object. The runner also compares the departure of each structured entry of the parse
   error. The departure of an entry for a constraint failure is the `departure` of its object in
   `expected-constraints`, or none. The departure of an entry for a fault of the schema is the `departure` of the object
   in `expected-departures` with its location, or none. An entry of a location that `expected-departures` does not list
   carries no departure. A runner that does not support `expected-departures` reports the case as not run.
3. `parse-typed`: parse the input with the typed parser of `document-type`. The parser must report
   `expected-category`.
4. `parse-file`: parse the file at the input path. For the not-found category, the path does not exist.
   For the read-error category, the path is a directory. The parser must report `expected-category` and name the
   path.
5. `assessment-period`: wrap the parsed input in the document facade and request the assessment period. The facade
   must report `expected-category`, or return the start and the end of `expected-period`. The runner normalizes each
   bound that the facade returns as [Canonical JSON for conformance comparison](../../docs/canonical-json.md#datetimes)
   states, and then compares it with the value in `expected-period`. An empty bound that the facade returns matches
   `null`. The runner does not normalize an empty bound. A datetime does not match `null`, and an empty bound does not
   match a datetime. The binding chooses how the facade returns an empty bound, for example as a null value or an
   absent optional value. A string with no characters is not an empty bound.
6. `validate-element`: validate the input against `element-type`. The result must be `expected-valid`, or the
   operation must report `expected-category`. With `expected-constraints`, the pairs of `id` and location of the
   constraint failures in the result must equal the list, with each repeat, unless the result
   identifies a limit of
   [ELV-004](../../openspec/specs/element-validation/spec.md#requirement-elv-004-a-binding-can-limit-the-resources-that-element-validation-uses).
   With `expected-locations`, the locations of the failures in the result must equal the list, with each repeat, in the
   same way.
7. `yaml-round-trip`: parse the YAML input with the YAML parse operation. Serialize the parsed document to JSON. The
   canonical form of the output must be the same bytes as `expected`. Then serialize the parsed document to YAML,
   parse that output with the YAML parse operation, and serialize the result to JSON. Its canonical form must also be
   the same bytes as `expected`.
   With `input-form` `bytes`, the runner gives the YAML parse operation the raw bytes of the input, not text. With
   `input-form` `path`, the runner gives the YAML parse-from-file operation the path of the input. The second parse
   uses the same form as the first: with `bytes`, the runner gives the parse operation the UTF-8 bytes of the
   serialized YAML, and with `path`, the runner writes the serialized YAML to a file and gives the parse-from-file
   operation the path of that file. With no `input-form`, the second parse gets the serialized YAML as text.
   With `expected-absent-keys`, the runner also reads the serialized YAML as generic YAML, with no schema, and no
   mapping at any depth may have a key in the list. The runner can use any YAML reader for this check. The reader
   does not need to be part of the binding.
8. `yaml-parse`: parse the YAML input with the YAML parse operation. The parser must report `expected-category`. With
   `expected-version-property`, the runner tests the version property of the parse error as for `parse`.
9. `yaml-parse-file`: the YAML form of `parse-file`. Parse the YAML file at the input path with the YAML
   parse-from-file operation. The parser must report `expected-category` and name the path. The only category of a
   case is not-found, and the path does not exist, because
   [YML-006](../../openspec/specs/yaml-documents/spec.md#requirement-yml-006-parse-an-oscal-document-from-a-yaml-file-path) names no other category. The
   case has no `input-form`.
10. `yaml-parse-typed`: the YAML form of `parse-typed`. Parse the YAML input with the typed YAML parser of
    `document-type`. The parser must report `expected-category`. The case has no `input-form`.
11. `element-types`: request the supported element types. The result must equal the list in `expected`, item by item
   and in the same order.
12. `build-resource`: build a resource with `arguments`. Then compare the `uuid` of the resource with `expected-uuid`,
    compare the resource with `expected-element`, or check that the builder reports `expected-category`. When the
    arguments have no `key` and no `identifier`, the builder generates the identifier. `expected-element` then has no
    `uuid`. The runner checks that the `uuid` of the result matches the UUID datatype of the schema, removes `uuid`
    from the result, and compares the rest with `expected-element`.
13. `build-hash`: build a hash with `arguments`. Compare the hash with `expected-element`, or check that the builder
    reports `expected-category`. A hash with no `algorithm` has the algorithm SHA-256.
14. `build-rlink`: build an rlink with `arguments`. Compare the rlink with `expected-element`, or check that the builder
    reports `expected-category`. An omitted `media-type` or `hashes` is absent from the result.
15. `facade`: build the document facade from the input, as `input-form` states:
    1. `input-form` is absent: parse the input with the generic parser, and wrap the result in the facade.
    2. `input-form` is `bytes`: build the facade from the raw bytes of the input.
    3. `input-form` is `path`: build the facade from the input path.

    With `expected`, read the wrapper, the body, the metadata, the OSCAL version, and the body identifier through the
    facade. Let `B` be the value of the `document-type` key of `expected`. These five checks must pass:
    1. The canonical form of the wrapper is the same bytes as `expected`.
    2. The canonical form of the body is the canonical form of `B`.
    3. The canonical form of the metadata is the canonical form of the `metadata` of `B`.
    4. The OSCAL version equals the `oscal-version` of that metadata, as a string.
    5. The body identifier equals the `uuid` of `B`, as a string.

    With `expected-category`, the category is `not-found`, the form is `path`, and the input path does not exist. The
    facade must report the category and name the path, as `parse-file` does.
16. `resolve-import`: parse the input with the generic parser. Call the operation of
    [REF-010](../../openspec/specs/reference-resolution/spec.md#requirement-ref-010-resolve-an-import-reference) for
    the import whose `href` is at `reference`, with the parsed input, `base-uri` or no base URI, and a resolver that
    the runner builds from `resolver`. For a URI of the table, the resolver gives the bytes and the retrieval URI of its
    entry, or reports its category. For another URI, it reports not-found. The operation must report
    `expected-category`, or return a target. The canonical form of the target must be the same bytes as `expected`, and
    its base URI must be `expected-base-uri`. In each case, the URIs that the operation gives to the resolver must be
    equal to `expected-requests`, in the same order. The case has no `input-form`. A case expects the category
    `integrity-error` for a SHA-256 hash that differs, and for a hash of the algorithm `SHA-999`, which names no digest
    method ([REF-008](../../openspec/specs/reference-resolution/spec.md#requirement-ref-008-the-binding-checks-each-hash-of-an-rlink)).
    A case that returns a target after a SHA-256 hash that matches expects a binding that supports SHA-256. A binding
    that does not support it records the case as an expected failure
    ([VER-007](../../openspec/specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures)).
17. `resolve-link`: parse the input with the generic parser. Call the operation of
    [REF-011](../../openspec/specs/reference-resolution/spec.md#requirement-ref-011-resolve-a-link-to-a-back-matter-resource)
    for the `link` at `reference`. The operation reads no target, so the case has no resolver and no base URI. The
    operation must report `expected-category`, or return a resource. The canonical form of the resource must be the same
    bytes as the canonical form of `expected-element`. The case has no `input-form`.
18. `resolve-document-link`: parse the input with the generic parser. Call the operation of
    [REF-016](../../openspec/specs/reference-resolution/spec.md#requirement-ref-016-resolve-a-document-link)
    for the `link` at `reference`, with the parsed input, `base-uri` or no base URI, and a resolver that the runner
    builds from `resolver`, as for `resolve-import`. The operation must report `expected-category`, or return a target.
    The canonical form of the target must be the same bytes as `expected`, and its base URI must be
    `expected-base-uri`. In each case, the URIs that the operation gives to the resolver must be equal to
    `expected-requests`, in the same order. The case has no `input-form`.
19. `resolve-profile`: parse the input with the generic parser. Call the operation of
    [PRR-001](../../openspec/specs/profile-resolution/spec.md#requirement-prr-001-resolve-a-profile-to-a-catalog)
    with the parsed input, `base-uri` or no base URI, a resolver that the runner builds from `resolver` as for
    `resolve-import`, `timestamp`, and the YAML flag. The operation must report `expected-category`, or return a
    resolved catalog. The canonical form of the catalog must be the same bytes as `expected`. In each case, the URIs
    that the operation gives to the resolver must be equal to `expected-requests`, in the same order. The case has no
    `input-form`. A target is schema-valid and can fail the constraint manifest, so the runner checks the target
    against the schema only.
20. `check-remote-constraints`: parse the input with the generic parser. Call the operation of
    [CNS-028](../../openspec/specs/constraint-validation/spec.md#requirement-cns-028-check-the-entries-that-read-another-document)
    with the parsed input, `base-uri` or no base URI, a resolver that the runner builds from `resolver` as for
    `resolve-import`, and `strict`. The operation must report `expected-category`, or return failures. The pairs of `id`
    and location of the failures must equal `expected-constraints`, as multisets. When the case has `expected-requests`,
    the URIs that the operation gives to the resolver must be equal to it, in the same order. The case has no
    `input-form`. The parse operation returns no error for the input, because it reads no other document.
21. `parse-report`: call the report form of the generic parse operation of
    [PRS-031](../../openspec/specs/document-parsing/spec.md#requirement-prs-031-a-report-form-of-a-parse-operation-returns-the-document-and-its-constraint-failures).
    A case with no `input-form` gives the input as text. A case with `bytes` gives the raw bytes.
22. `parse-report-file`: call the report form of the parse-from-file operation of
    [PRS-031](../../openspec/specs/document-parsing/spec.md#requirement-prs-031-a-report-form-of-a-parse-operation-returns-the-document-and-its-constraint-failures).
    For the not-found category, the path does not exist. For the read-error category, the path is a directory. The report
    form must report `expected-category` and name the path. The case has no `input-form`.
23. `parse-report-typed`: call the report form of the typed parser of `document-type` of
    [PRS-031](../../openspec/specs/document-parsing/spec.md#requirement-prs-031-a-report-form-of-a-parse-operation-returns-the-document-and-its-constraint-failures).
    The case has no `input-form`.
24. `yaml-parse-report`: the YAML form of `parse-report`. Call the report form of the YAML parse operation of
    [YML-012](../../openspec/specs/yaml-documents/spec.md#requirement-yml-012-each-yaml-parse-operation-has-a-report-form).
    A case with no `input-form` gives the input as text. A case with `bytes` gives the raw bytes.
25. `yaml-parse-report-file`: the YAML form of `parse-report-file`. Call the report form of the YAML parse-from-file
    operation of
    [YML-012](../../openspec/specs/yaml-documents/spec.md#requirement-yml-012-each-yaml-parse-operation-has-a-report-form).
    The only category is not-found, and the path does not exist, because
    [YML-006](../../openspec/specs/yaml-documents/spec.md#requirement-yml-006-parse-an-oscal-document-from-a-yaml-file-path)
    names no other category. The report form must report the category and name the path. The case has no `input-form`.
26. `yaml-parse-report-typed`: the YAML form of `parse-report-typed`. Call the report form of the typed YAML parser of
    `document-type` of
    [YML-012](../../openspec/specs/yaml-documents/spec.md#requirement-yml-012-each-yaml-parse-operation-has-a-report-form).
    The case has no `input-form`.

For a report case with `expected-constraints`, the runner gives the input to the report form. The report form must
return the document and the structured entries. The triples of `id`, location and `departure` of the entries must
equal the list, as multisets. An absent `departure` states none. The canonical form of the serialized document must be
the same bytes as `expected`. A typed report form must return the wrapper of `document-type`. With
`expected-category`, the report form must report the category and return no document.

For a builder case with `expected-constraints`, the runner checks only that the builder reports
the validation error. It does not compare the `id` values or the locations of the failures.

For each case with `expected-category`, the runner also tests the category tree of
[ERR-009](../../openspec/specs/error-model/spec.md#requirement-err-009-error-categories-form-a-tree). A test for a
category is true when the category is `expected-category` or an ancestor of it, and false for each other category in
`categories`. The only parent in the tree is parse-error, which is the parent of document-type-mismatch. For example,
a `parse-typed` error of the category document-type-mismatch is also in the parse-error category. A `parse` error of
the category parse-error is not in the document-type-mismatch category. An error of the category not-found or
read-error is not in the parse-error category.

For each `round-trip` input, the non-raising validity check must return true. The check does not apply to a
`yaml-round-trip` input.

An operation whose name starts with `yaml-` is the YAML form of the operation with the rest of the name. It uses the
YAML operations of the binding in place of the JSON operations, and its entry in the operation list states each
step. A binding that offers no YAML skips each operation whose name starts with `yaml-`. The yaml-documents capability makes YAML optional. A binding that offers YAML and no
typed YAML parser also skips `yaml-parse-typed` and `yaml-parse-report-typed`, because
[YML-007](../../openspec/specs/yaml-documents/spec.md#requirement-yml-007-a-typed-yaml-parser-behaves-as-a-typed-json-parser) makes the typed YAML parsers
optional.

## How the corpus is checked

`npm run corpus:check` checks the corpus without any binding. It uses the vendored schema and an independent JSON
Schema validator. For a YAML input, it uses the reference YAML reader, `scripts/yaml-reader.ts`. For example, it
confirms that each valid document is valid, that each invalid document fails in the stated way, and that each expected
file is the canonical form of its input. It also runs the reference evaluator of the constraint manifest:

1. For each input with `expected-constraints`, the evaluator gives the failures that the field lists, each with its
   `id` and its location.
2. Each reportable entry of `manifest/1.2.3/constraints.json` has a case whose input fails it.
3. No input that a case expects to be valid, and no element that a builder case expects, fails an
   entry.
4. For each `parse` case and each report case, the departure of each failure equals the departure that the manifest,
   the requirement index and the vendored schema give. A constraint failure has the `departure` of its manifest entry, and
   `expected-constraints` states it. A fault of the schema has the first `id` of the `departures` that
   `openspec/requirements.json` holds for the requirements whose rules reject the value, when the vendored schema as
   NIST writes it accepts the value, and `expected-departures` states it. The check fails when a case states another
   departure, or none where one applies.

For a `resolve-import`, `resolve-link` or `resolve-document-link` case, it runs the reference resolver, `scripts/reference-resolver.ts`. The
resolver reads the `resolver` table of the case. The checker fails when the result differs from the expected result or
from `expected-requests`. It runs a case with no `yaml` field with each value of the YAML flag, and fails when the two
results differ. It also checks that the input of the case, and each target that the case returns, is valid against the
schema and meets the constraint manifest.

For a `check-remote-constraints` case, it runs the operation with the manifest evaluator, `scripts/constraints-manifest.ts`, and
with the reference evaluator, `scripts/constraint-reference.ts`, each with the `resolver` table of the case. The checker
fails when the two results differ, or when a result differs from `expected-constraints`, from `expected-category`, or from
`expected-requests`. It runs a case with no `yaml` field with each value of the YAML flag, and fails when the two results
differ. The input of the case meets the constraint manifest without the remote keys.

For a `resolve-profile` case, it runs the reference profile resolver, `scripts/profile-resolver.ts`. The resolver reads
the `resolver` table of the case. The checker fails when the result differs from the expected result or from
`expected-requests`. It runs a case with no `yaml` field with each value of the YAML flag, and fails when the two
results differ. The input of the case is valid against the schema and meets the constraint manifest. A resolved catalog
is valid against the schema only: a target can fail the constraint manifest, for example when two controls have one
`id`.

It also checks that the valid corpus uses each key pair that `required-keys.json` lists.
A pair `a>b` is used when a JSON document in `documents/valid/` has the key `b` in an object that is the value of the key
`a`, or in an item of an array that is the value of `a`. The check reads the key names only. It does not look at where
in the document the pair is, so `props>class` is used by any `props` item that has a `class`. It reads each JSON file
under `documents/valid/`, in subdirectories too.

A YAML input that copies a NIST example uses the expected file of its JSON twin. Each document in
`documents/valid/` or `documents/resolution/` that has a `source` is a public-domain example from NIST
`usnistgov/oscal-content`. The other documents were written for this corpus.
