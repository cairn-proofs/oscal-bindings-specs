# Upstream reports

Each section is a draft for the NIST repository that owns the source. The contract store keeps these drafts with
change `313-departures-ledger-gaps`. It posts none of them.

## D-029: The date patterns reject offsets in use

### Sources

1. NIST OSCAL v1.2.3, `oscal_complete_schema.json`: `DateDatatype` at line 5884 and
   `DateTimeWithTimezoneDatatype` at line 5889. Both definitions hold the same timezone branch.
2. NIST Metaschema v0.9.1, `metaschema-datatypes.xsd`: `DateDatatype` at line 29,
   `DateWithTimezoneDatatype` at line 38, `DateTimeDatatype` at line 47, and
   `DateTimeWithTimezoneDatatype` at line 56.
3. RFC 3339, section 5.6, defines `time-numoffset` as a sign and `time-hour ":" time-minute`, with hours from
   `00` to `23`.

### Value

`2026-07-01T12:00:00-02:30`.

### Expected result

The value is valid. RFC 3339 allows the offset `-02:30`. The XSD base type `xs:dateTime` allows it too.

### Actual result

The timezone branch of the patterns accepts only whole hours from `-12:00` to `+14:00` and eleven other offsets. It
rejects `-02:30`. The branch lists offsets one by one, so it also rejects other offsets in use, such as `+13:45`.

## D-031: The JSON Schema pattern of `Base64Datatype` accepts invalid encodings

### Sources

1. NIST OSCAL v1.2.3, `oscal_complete_schema.json`: `Base64Datatype` at line 5876 has the pattern
   `^[0-9A-Za-z+/]+={0,2}$` and no `format`.
2. NIST Metaschema v0.9.1, `metaschema-datatypes.xsd`: `Base64Datatype` at lines 5 to 11 restricts
   `xs:base64Binary`.
3. RFC 4648, section 4, requires padding unless the referring specification states otherwise. It also requires zero
   pad bits.

### Value

`QQ`.

### Expected result

The value is not a valid base64 encoding. It has no padding, so the XSD datatype rejects it.

### Actual result

The JSON Schema pattern accepts `QQ`. The pattern makes padding optional and does not check the pad bits. It also
accepts `abc` and `QR==`, which RFC 4648 does not allow.

## D-032: Two `matches` constraints do not say whether the match is full

### Sources

1. NIST OSCAL v1.2.3, `oscal_metadata_metaschema.xml`:
   `oscal-metadata-link-resource-fragment-datatype` at line 782 has a regex with no `^` and no `$`.
2. NIST OSCAL v1.2.3, `oscal_metadata_metaschema.xml`:
   `oscal-metadata-location-address-country-regex` at line 1087 has the regex `[A-Z]{2}` with no `^` and no `$`.
3. The field description at line 1086 of the same module says that the value is an ISO 3166-1 alpha-2 country code.

### Value

`USA` in the `country` field of a location address.

### Expected result

A full-match reading rejects the value, because an ISO 3166-1 alpha-2 code has two letters.

### Actual result

A search reading finds `US` in `USA` and accepts the value. NIST does not state which reading a `matches` constraint
requires, so two tools can give different results for the same document.

## D-033: A key field can select more than one value

### Sources

1. NIST OSCAL v1.2.3, `oscal_implementation-common_metaschema.xml`: the `index-has-key` constraint
   `oscal-index-inventory-item-responsible-party-party-uuid` at lines 589 to 590 targets `responsible-party`, and its
   key field is `party-uuid`.
2. NIST OSCAL v1.2.3, `oscal_metadata_metaschema.xml`: `oscal-metadata-action-name-index-metadata-party-uuid` at
   lines 886 to 887 has the same key field.
3. NIST OSCAL v1.2.3, `oscal_ssp_metaschema.xml`: `oscal-implemented-requirement-index-metadata-party-uuid` at lines
   736 to 737 has the same key field.

### Value

A responsible party holds two `party-uuid` values:

1. `11111111-1111-4111-8111-111111111111`, which the party index holds.
2. `22222222-2222-4222-8222-222222222222`, which the party index does not hold.

### Expected result

Each value is one key. The constraint gives one failure for the second value, and the document is not valid.

### Actual result

A tool that checks only the first value gives no failure. NIST does not state which value is the key when the key
field selects more than one child, so two tools can give different results for the same document.
