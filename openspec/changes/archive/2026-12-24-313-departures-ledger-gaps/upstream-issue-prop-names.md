Closed prop-name lists of `defined-component` and `system-component` reject props that other constraints of the same component test

## Summary

In OSCAL v1.2.3, two components each list their allowed prop names in a closed list. Other constraints on the same components select prop names that these lists do not allow.

Each list rejects every other name, because `allow-other` is not `yes`. A prop in the OSCAL namespace with one of these names is therefore an error. The constraint that checks the value of that prop can never apply to a valid document.

| Definition | Constraint that selects the prop | Prop name | Closed lists that do not allow the name |
|---|---|---|---|
| `defined-component` | `oscal-component-implementation-point-value` ([L207][c207]) | `implementation-point` | `oscal-component-prop-name` ([L155][c155]). Also `oscal-software-component-prop-name` ([L228][c228]) when `type` is `software`. |
| `defined-component` | `oscal-index-metadata-location-uuid` ([L213][c213]) | `physical-location` | The same two lists. |
| `defined-component` | `oscal-component-inherited-uuid-value-datatype` ([L217][c217]) | `inherited-uuid` | The same two lists. |
| `system-component` | `oscal-component-prop-physical-location` ([L148][i148]) | `physical-location` | `oscal-component-prop-name-values` ([L91][i91]) and the lists for each component type. |

The `system-component` list already allows `implementation-point` ([L93][i93]) and `inherited-uuid` ([L95][i95]). The `inventory-item` list allows `physical-location` ([L557][i557]). This suggests that the authors intended all three names, and that the lists omit them by mistake.

## Reproducer 1: `defined-component` with `implementation-point`

The base document is [`example-component-definition.json`][cd-file] from `usnistgov/oscal-content`, at commit `78650f02ad9321bb7b817846f8fbd4f2bcd620de`. Its component "MongoDB" ([L32][cd-l32]) implements controls of the SP 800-53 rev5 Moderate baseline (`sc-8`, `sc-8.1`, `sa-4.9`).

Make two edits:

1. In `metadata`, change `oscal-version` ([L9][cd-l9]) from `1.1.2` to `1.2.3`.
2. Add this member to the component with `uuid` `91f646c5-b1b6-4786-9ec3-2305a044e217` ([L32][cd-l32]):

```json
"props": [
  { "name": "implementation-point", "value": "internal" }
]
```

The value `internal` is one of the two values that `oscal-component-implementation-point-value` allows.

## Reproducer 2: `system-component` with `physical-location`

The base document is [`ssp-example.json`][ssp-file] at the same commit. It imports the SP 800-53 rev5 Moderate baseline.

Make three edits:

1. In `metadata` ([L4][ssp-l4]), change `oscal-version` ([L9][ssp-l9]) from `1.2.2` to `1.2.3`.
2. Add this member to `metadata`:

```json
"locations": [
  { "uuid": "2c1a6a3e-6f4b-4c1e-9a4e-8d0f3b7c5a11", "title": "Primary data center" }
]
```

3. Add this member to the component with `uuid` `e00acdcf-911b-437d-a42f-b0b558cc4f03` ([L201][ssp-l201]). Its title is "Logging Server" and its `type` is `software`. The prop names the location from edit 2.

```json
"props": [
  { "name": "physical-location", "value": "2c1a6a3e-6f4b-4c1e-9a4e-8d0f3b7c5a11" }
]
```

## Both documents conform to the JSON Schema

We checked both edited documents with Ajv 8.17.1 and ajv-formats 3.0.1. The settings were draft-07, `allErrors: true` and `strict: false`.

The schemas are the [v1.2.3 release assets][release] `oscal_component_schema.json`, `oscal_ssp_schema.json` and `oscal_complete_schema.json`. Each result is `valid`. The unedited examples are also `valid`.

## Expected and actual result

Expected result: both documents are valid.

- In reproducer 1, `oscal-component-implementation-point-value` checks the value `internal`. The check passes.
- In reproducer 2, `oscal-component-prop-physical-location` finds the location in the index `index-metadata-location-uuid`. The check passes.

Actual result: the closed prop-name lists reject the prop name when we apply the metaschema as written.

We evaluated the constraints of the v1.2.3 metaschema with our own evaluator, which uses Metapath. It is not a NIST tool. We did not run oscal-cli. The evaluator reports these failures at the `name` of the new prop:

1. Reproducer 1: `oscal-component-prop-name` and `oscal-metadata-prop-name-values`. Each fails once.
2. Reproducer 2: `oscal-component-prop-name-values`, `oscal-component-hardware-service-software-prop-name-values`, `oscal-component-software-prop-name-values`, `oscal-component-interconnection-service-software-system-prop-name-values` and `oscal-metadata-prop-name-values`. Each fails once.

The evaluator reports no failure for the unedited examples.

## Suggested fix

1. In `defined-component`, add `implementation-point`, `inherited-uuid` and `physical-location` to `oscal-component-prop-name` ([L155][c155]).
2. In `system-component`, add `physical-location` to `oscal-component-prop-name-values` ([L91][i91]).

No other list needs a change. A closed list is met when any list of the same node allows the name.

## Context

The [OSCAL bindings contract][store] applies this fix in its constraint manifest until NIST fixes the lists. It records the fix in its [departure ledger][ledger].

[c155]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_component_metaschema.xml#L155
[c207]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_component_metaschema.xml#L207
[c213]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_component_metaschema.xml#L213
[c217]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_component_metaschema.xml#L217
[c228]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_component_metaschema.xml#L228
[i91]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_implementation-common_metaschema.xml#L91
[i93]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_implementation-common_metaschema.xml#L93
[i95]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_implementation-common_metaschema.xml#L95
[i148]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_implementation-common_metaschema.xml#L148
[i557]: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/metaschema/oscal_implementation-common_metaschema.xml#L557
[cd-file]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/component-definition/json/example-component-definition.json
[cd-l9]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/component-definition/json/example-component-definition.json#L9
[cd-l32]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/component-definition/json/example-component-definition.json#L32
[ssp-file]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/ssp/json/ssp-example.json
[ssp-l4]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/ssp/json/ssp-example.json#L4
[ssp-l9]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/ssp/json/ssp-example.json#L9
[ssp-l201]: https://github.com/usnistgov/oscal-content/blob/78650f02ad9321bb7b817846f8fbd4f2bcd620de/examples/ssp/json/ssp-example.json#L201
[release]: https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3
[store]: https://github.com/cairn-proofs/oscal-bindings-specs
[ledger]: https://github.com/cairn-proofs/oscal-bindings-specs/blob/main/openspec/oscal-departures.yaml
