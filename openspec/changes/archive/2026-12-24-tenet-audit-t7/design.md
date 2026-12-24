# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. profile-resolution has `implemented-by` `binding` in `openspec/spec-ids.yaml`, and `next` of
   `PRR` is 54. The ledger retires no `PRR` identifier.
2. `openspec/specs/profile-resolution/spec.md` holds 53 requirements, 133 scenarios and 47
   `Source:` lines. PRR-001, PRR-002, PRR-039, PRR-044, PRR-045 and PRR-047 are on `missing-source`
   in `openspec/oscal-classification.yaml`. Each other requirement of the capability has the value
   `true` and a `Source:` line.
3. Today `npm run requirements:check` prints `182 requirements`, `npm run coverage:check` prints
   `959 scenarios: 864 checked, 95 by-design, 0 gap`, `npm run corpus:check` prints `599 cases`
   and `npm run departures:check` prints `20 entries`. `VERSION` is `0.14.0+oscal.1.2.3`, and the
   latest release tag is `v0.13.0+oscal.1.2.3`.
4. `openspec validate --strict` fails for a requirement description longer than 500 characters.
   PRR-038 has 486 characters today.
5. In the main spec, PRR-004 cites PRR-031, PRR-030 cites PRR-050 and PRR-038 cites PRR-053. No
   other spec and no document cites a requirement that this change retires.
6. These files cite a scenario or a requirement that this change retires:
   1. `corpus/1.2.3/cases.json`: `resolve-profile/cycle-chain` cites PRR-004.01,
      `resolve-profile/two-imports` cites PRR-031.01, `resolve-profile/not-included` cites
      PRR-043.01, `resolve-profile/start-part` cites PRR-022.01, `resolve-profile/nested-alter`
      cites PRR-024.01, `resolve-profile/unused-param` cites PRR-030.01 and PRR-050.01, and
      `resolve-profile/marker-title` cites PRR-053.01.
   2. `corpus/1.2.3/documents/resolution/README.md`, which `npm run corpus:write` generates from
      the cases.
   3. `scripts/profile-resolver.ts`: the self-tests that start with `PRR-004.01:`, `PRR-031.01:`,
      `PRR-043.01:`, `PRR-022.01:`, `PRR-024.01:`, `PRR-053.01:` and `PRR-050.01:`, the three
      self-tests that start with `PRR-053:`, the self-test that starts with
      `PRR-052: a title on a nested control`, and the comments of lines 517, 615, 719, 901, 961,
      968, 1314 and 1650.
   4. `openspec/coverage.json`, `openspec/requirements.json` and
      `openspec/oscal-classification.yaml`.
7. `scripts/departures.ts` resolves a `metaschema` source against the top-level definitions only.
   `add` and `remove` are local definitions of the top-level assembly `modify` of the module
   `oscal-profile`. A `constraint` source resolves against the constraints of the release.
8. The NIST sources at `v1.2.3` that this change reads:
   1. `profile-resolution-specml.xml`, `req-include-all`: "ALL controls and groups in the
      referenced document (including nested controls) MUST be included".
   2. The same file, `id-structure-as-is-list-1`: "Any group that holds an included control MUST
      appear in the output". The section `import-group` says that implementations "may find it
      more performant to look ahead and prune unused groups early".
   3. The same file, `req-modify-alter-add-implicit-position`: "the position values before and
      after MUST be treated like starting and ending, respectively".
   4. `oscal_profile_metaschema_RESOLVED.xml`, the remarks of `add`: "Only position values of
      "starting" or "ending" are permitted when there is no by-id". The flag `position` has
      `default="ending"`.
   5. `profile-resolution-specml.xml`, section `target-metadata`: "tools are free to use any and
      all of the objects inside metadata". `req-meta-resolution-tool` says that a `prop` with the
      name `resolution-tool` "SHOULD be created".
   6. The same file, `req-meta-source-profile`: "A child prop object with name:source-profile MUST
      be created". `oscal_catalog_metaschema_RESOLVED.xml` allows the `prop` names
      `resolution-tool` and `source-profile-uuid` (`oscal-catalog-metadata-prop-name`), and the
      `link` `rel` `source-profile` (`oscal-catalog-metadata-link-rel-type`).
   7. The metaschema, the allowed values `oscal-profile-insert-controls-order-values`:
      "ascending alphanumeric order by their ID". No NIST source defines alphanumeric order.
   8. `profile-resolution-specml.xml`, `req-modify-alter-remove-name-ref` and
      `req-modify-alter-remove-item-name` name the criteria `name-ref` and `item-name`. The flags
      of `remove` in the metaschema are `by-name` and `by-item-name`. usnistgov/OSCAL#1246 reports
      the old names. It is closed, and `v1.2.3` still holds them.
   9. `requirement-tests/req-merge-usefirst1.xml` has `combine` with `method="use-first"`. Its
      expected output `req-merge-usefirst1_RESOLVED.xml` holds no two controls with one `id`.
   10. `requirement-tests/output-expected/req-include-all-flat_RESOLVED.xml` keeps the control
       `c3.a` nested in `c3` under a `flat` merge.
   11. usnistgov/OSCAL#2269 reports that `add/title` can give an invalid resolved catalog.
9. A search of the issues and discussions of usnistgov/OSCAL found no report for the departures of
   D-021, D-022, D-024, D-025 and D-027 below.

## Goals / Non-Goals

**Goals:**

1. Each rule of profile-resolution has one statement.
2. A requirement points to a NIST requirement where it would copy one.
3. The departure record names each departure from a NIST source of the changed requirements.
4. No tracked file outside the ledger and `openspec/changes/` names a retired identifier.

**Non-Goals:**

1. No observable behavior of a binding changes. No existing corpus input, expected output,
   schema, manifest, evaluator file or workflow changes. The corpus gets one new case, input and
   expected output for PRR-023.04 (D3).
2. The `Source:` lines of PRR-034, PRR-048 and PRR-052, which name the section `add-to-element`,
   stay. #254 does not list them.
3. No upstream report is filed. See D15.

## Decisions

### D1: PRR-042 and PRR-040 hold the rules of PRR-031 and PRR-004

Decision: PRR-042 defines the import chain as the profiles whose resolution has started and not
returned, and the tracked URIs of a profile on it, with the base URI of the caller for the first
profile. PRR-040 compares the `uuid` and the retrieval URI of a target with the chain of PRR-042,
and states that the chain holds no catalog. PRR-031 and PRR-004 retire. Source: the analysis on
#254, which moves the rules and the scenario of PRR-031 to PRR-042 and PRR-040.

1. PRR-042 keeps its title, because its text defines "tracked URI".
2. PRR-004.01 moves to PRR-042.03, because a profile that comes back has a tracked URI. PRR-031.01
   moves to PRR-040.03, because PRR-040 states the catalog rule that the scenario tests. Each keeps
   its title and text.
3. PRR-040 cites PRR-042, which is above it in the main spec.

### D2: PRR-021 points to NIST and holds the rule of PRR-022

Decision: PRR-021 says that an `add` with no `by-id` applies to the control as NIST
`req-modify-alter-add-implicit`, `req-modify-alter-add-implicit0contents`,
`req-modify-alter-add-implicit-position` and `req-modify-alter-add-implicit-order` state. An
absent `position` has the default of the `position` flag of `add` in the metaschema. The `title`
sentence stays. PRR-022 retires, because `req-modify-alter-add-implicit-order` states its rule.
PRR-022.01 moves to PRR-021.04. Source: #254, duplicate list and item 5 of "Copies and Source
lines".

1. D-022 records that PRR-021 follows `req-modify-alter-add-implicit-position` and departs from the
   remarks of `add` (Context item 8.3 and 8.4).
2. D-023 records that the `title` sentence fills a NIST silence, with usnistgov/OSCAL#2269.

### D3: PRR-020 and PRR-023 hold the rules of PRR-024

Decision: PRR-020 says that an `alter` applies to an included control "also when that control is
nested in another control". Its `Source:` line adds `req-modify-alter-add-nested`. PRR-023 gets
the sentence "A nested control of the control, and each object inside a nested control, is such an
object." PRR-024 retires, and PRR-024.01 moves to PRR-020.04. Source: #254, duplicate list.

1. PRR-024 also states that the `by-id` of an `add` names a nested control or an object in it.
   `findInControl` of `scripts/profile-resolver.ts` searches nested controls, so the rule is
   behavior. PRR-023 keeps it with the new sentence, and the new scenario PRR-023.04 tests it: an
   `alter` of `ac-2` holds an `add` with the `by-id` `ac-2.1` and a `prop`, and the `prop` goes to
   `ac-2.1`.
2. The self-test `PRR-052: a title on a nested control` has this shape already, so it takes the
   name `PRR-023.04: an add by id on a nested control`. Its checks do not change. The new corpus
   case `resolve-profile/nested-by-id` has the input
   `documents/resolution/rp-profile-nested-by-id.json`, which copies
   `rp-profile-nested-alter.json` with an `alter` of `ac-2` and an `add` with the `by-id` `ac-2.1`.
   Its resolver map, `base-uri`, `timestamp` and `expected-requests` are those of
   `resolve-profile/nested-alter`, and `npm run corpus:write` generates its expected output.

### D4: PRR-006, PRR-008 and PRR-009 point to NIST, and PRR-008 holds the rule of PRR-043

Decision: each of the three requirements says that its selector works "as NIST `<id>` states", with
the NIST identifiers of its `Source:` line:

1. PRR-006: `req-include-by-id`.
2. PRR-008: `req-with-child-controls-yes`, `req-with-child-controls-no` and
   `req-with-child-controls-none`. The `Source:` line names the same three identifiers in place of
   the section `include-child-controls`.
3. PRR-009: `req-exclude` and `req-exclude-additional`.

PRR-043 retires, because `req-with-child-controls-no` leaves out each descendant that the
selection does not include. PRR-043.01 moves to PRR-008.03. Source: #254, duplicate list and item
2 of "Copies and Source lines".

### D5: PRR-030 holds the list of PRR-050

Decision: PRR-030 says that the operation removes each loose param and each back-matter resource
that is not used. PRR-050 retires, and PRR-050.01 moves to PRR-030.03. Source: the analysis on
#254, which keeps PRR-030 because it states the rule and fewer scenarios move.

### D6: PRR-038 defines a markup value

Decision: PRR-038 gets the sentence "A markup value is a string of a member of the OSCAL type
`MarkupLine` or `MarkupMultiline`." PRR-053 retires, and PRR-053.01 moves to PRR-038.05. Source:
#254, duplicate list.

1. With the new sentence, the old text would have more than 500 characters (Context item 4). Two
   sentences get a shorter form with the same rule. The insert marker becomes "`{{`, `insert`,
   `:`, `param`, `,`, the `id` and `}}`, in that order, with optional whitespace between the
   tokens", because the `id` is a token. The `#` rule becomes "names each object whose `id` or
   `uuid` is the longest identifier that matches after the `#`". The description then has fewer
   than 500 characters. Source: the 500-character rule.
2. The second sentence of PRR-053, on a string of another type, leaves. The definition excludes
   such a string, and PRR-038.04 and PRR-038.05 show it.

### D7: PRR-005 points to req-include-all and keeps the group sentence

Decision: PRR-005 says that an `include-all` includes each control "as NIST `req-include-all`
states", and keeps "It SHALL include each group that holds an included control." D-021 records the
departure. Source: #254, item 1 of "Copies and Source lines", and item 5 of the analysis on #254,
which shows that `req-include-all` includes every group (Context item 8.1).

1. D-021 has the kind `chooses-between-sources`. It follows `id-structure-as-is-list-1`, which
   names the groups that hold an included control (Context item 8.2).

### D8: PRR-023 points to the explicit-binding requirements

Decision: PRR-023 says that an `add` with a `by-id` applies to one object inside the control as
NIST `req-modify-alter-add-explicit`, `req-modify-alter-add-explicit-id`,
`req-modify-alter-add-explicit-id-ignore`, `req-modify-alter-add-explicit-inside` and
`req-modify-alter-add-explicit-outside` state. PRR-023.03 stays without a change. Source: #254,
item 6, and item 4 of the analysis on #254, which names the identifiers.

### D9: PRR-033 loses the restated values

Decision: the first sentence of PRR-033 leaves. The second sentence starts "The `ascending` and
`descending` values of the `order` of an `insert-controls`", so that it names its subject. D-025
records the silence. Source: #254, item 8.

### D10: PRR-049 cites the metaschema

Decision: the last sentence of PRR-049 names
`metaschema/1.2.3/oscal_profile_metaschema_RESOLVED.xml` in place of
`manifest/1.2.3/constraints.json`. The archive ships `metaschema/`, so the spec names a shipped
file. D-026 records that the contract follows the metaschema, with usnistgov/OSCAL#1246. Source:
#254, item 9, and the rule of `openspec/config.yaml` that a binding spec names the shipped file
that holds the data.

1. D-026 has the status `open`, because `v1.2.3` holds the old names (Context item 8.8).

### D11: The Source line of PRR-035 points to the catalog metaschema

Decision: the `Source:` line of PRR-035 becomes "Source: NIST metaschema,
`oscal-catalog-metadata-link-rel-type` and `oscal-catalog-metadata-prop-name` of `catalog`." D-027
records that the contract follows the metaschema and departs from `req-meta-source-profile`. The
text of PRR-035 does not change. Source: Decision 1 on #254, which fixes this requirement in this
change, and CONTRIBUTING.md, "Find OSCAL facts", which calls a citation of `manifest/` circular.

### D12: PRR-028 keeps its text, and D-024 records its departure

Decision: PRR-028 does not change. D-024, of the kind `restricts`, records that PRR-028 allows only
the members that it lists, against the section `target-metadata` and `req-meta-resolution-tool`
(Context item 8.5). Source: #254, item 7, and D14.

### D13: D-009 and D-010 name the NIST expected outputs

Decision: two existing entries of `openspec/oscal-departures.yaml` change:

1. D-009 (PRR-012) appends the `nist-source` item
   `url: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/specifications/profile-resolution/requirement-tests/output-expected/req-merge-usefirst1_RESOLVED.xml`.
   Its `difference` becomes: "The metaschema and the requirement `req-merge-use-first` give
   `combine` a `method` flag, and the NIST expected output of `req-merge-usefirst1` applies
   `use-first`. The JSON Schema of OSCAL 1.2.3 gives the `combine` object no member. The contract
   follows the JSON Schema: a `combine` object does not change the result, and the operation keeps
   each control." Source: item 2 of the analysis on #254.
2. D-010 (PRR-013) appends the `follows` item
   `url: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/specifications/profile-resolution/requirement-tests/output-expected/req-include-all-flat_RESOLVED.xml`.
   Its `difference` becomes: "The text of `req-merge-flat` says that a flat result has no grouping
   or nesting of controls. The reference outputs of `req-with-parent-controls-none` and
   `req-include-all-flat` keep each nested control in its parent. The contract follows the
   reference outputs." Its `reason` becomes: "The reference outputs are the results that NIST
   tests a resolver with, and they keep the nesting that the control model defines." Source: #254,
   item 4, and item 3 of the analysis on #254.

The specs of PRR-012 and PRR-013 do not change.

### D14: A Source line names no departure

Decision: each departure and silence that #254 asks a `Source:` line to name goes in the departure
record. Each `Source:` line stays one line that points to NIST. Source: CONTRIBUTING.md, "Find
OSCAL facts", step 5, item 1, and item 1 of the analysis on #254.

### D15: Upstream reports

Decision: an entry cites the open or closed usnistgov/OSCAL issue that reports its departure. An
entry with no such issue has `upstream: none` and an `upstream-reason`, as D-008, D-011 and D-013
to D-019 have. This change files no issue in another repository. Source: the analysis on #254,
which allows an upstream report or a reason for none, and Context item 9.

### D16: The new departure entries

The sync commit appends these entries to `entries` of `openspec/oscal-departures.yaml`, after
D-020, each with an empty line before it:

```yaml
  - id: D-021
    requirements: [PRR-005]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - nist-requirement: req-include-all
    follows:
      - nist-requirement: id-structure-as-is-list-1
    difference: >-
      The requirement `req-include-all` includes each control and each group of the imported document. The
      requirement `id-structure-as-is-list-1` requires each group that holds an included control to appear in the
      result. The contract follows `id-structure-as-is-list-1`: an `include-all` includes a group only when the group
      holds an included control.
    reason: >-
      The section `import-group` lets a resolver prune unused groups. A binding that keeps a group with no included
      control and a binding that drops it give different results for the same profile.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that `req-include-all` includes a group
      that holds no included control.
    status: open

  - id: D-022
    requirements: [PRR-021]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - metaschema:
          module: oscal-profile
          definition: assembly:modify
    follows:
      - nist-requirement: req-modify-alter-add-implicit-position
    difference: >-
      The remarks of `add` in the metaschema permit only the `position` values `starting` and `ending` for an `add`
      with no `by-id`. The requirement `req-modify-alter-add-implicit-position` gives `before` the effect of
      `starting` and `after` the effect of `ending` for such an `add`. The contract follows the requirement.
    reason: >-
      The constraint `oscal-alter-position-values` accepts `before` and `after` for each `add`. A binding that rejects
      such a profile and a binding that resolves it give different results for the same profile.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that the remarks of `add` and
      `req-modify-alter-add-implicit-position` disagree.
    status: open

  - id: D-023
    requirements: [PRR-021]
    kind: fills-silence
    oscal-release: 1.2.3
    nist-source:
      - nist-requirement: req-modify-alter-add-implicit0contents
    follows: []
    difference: >-
      NIST sets no result for the `title` of an `add` with no `by-id`, and a control has one `title`. PRR-021 replaces
      the `title` of the control with the `title` of the `add`.
    reason: >-
      A binding that adds a second `title` gives a schema-invalid catalog, and a binding that ignores the `title` of
      the `add` keeps the old one. The two give different results for the same profile.
    upstream: https://github.com/usnistgov/OSCAL/issues/2269
    status: open

  - id: D-024
    requirements: [PRR-028]
    kind: restricts
    oscal-release: 1.2.3
    nist-source:
      - url: https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/specifications/profile-resolution/profile-resolution-specml.xml
      - nist-requirement: req-meta-resolution-tool
    follows: []
    difference: >-
      The section `target-metadata` lets a tool add any object to the metadata of the result, and
      `req-meta-resolution-tool` says that a tool SHOULD add a `prop` with the name `resolution-tool`. PRR-028 allows
      only the members that it lists, so the metadata holds no `resolution-tool` prop and no other added member.
    reason: >-
      The metadata is part of the name of the UUIDv5 of PRR-026. A binding that adds a member gives another catalog
      and another `uuid` than a binding that adds none.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that the free use of the metadata
      lets two resolvers give different catalogs for the same profile.
    status: open

  - id: D-025
    requirements: [PRR-033]
    kind: fills-silence
    oscal-release: 1.2.3
    nist-source:
      - constraint: oscal-profile-insert-controls-order-values
    follows: []
    difference: >-
      The allowed values of `order` sort the selected controls in alphanumeric order by `id`. NIST does not define
      alphanumeric order, the order of two controls with equal `id` values or the order for an absent `order`.
      PRR-033 compares by Unicode code point, keeps the `keep` order for equal values and uses `keep` for an absent
      `order`.
    reason: >-
      A binding that compares without case, by locale or by number gives another order of the same controls than a
      binding that compares by code point.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that NIST does not define the
      alphanumeric order of `order`.
    status: open

  - id: D-026
    requirements: [PRR-049]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - nist-requirement: req-modify-alter-remove-name-ref
      - nist-requirement: req-modify-alter-remove-item-name
    follows:
      - metaschema:
          module: oscal-profile
          definition: assembly:modify
    difference: >-
      The requirements `req-modify-alter-remove-name-ref` and `req-modify-alter-remove-item-name` name the criteria
      `name-ref` and `item-name`. The flags of `remove` in the metaschema are `by-name` and `by-item-name`. The
      contract follows the metaschema.
    reason: >-
      A profile that conforms to the schema holds `by-name` and `by-item-name`, and the schema has no `name-ref` and
      no `item-name` member of `remove`.
    upstream: https://github.com/usnistgov/OSCAL/issues/1246
    status: open

  - id: D-027
    requirements: [PRR-035]
    kind: chooses-between-sources
    oscal-release: 1.2.3
    nist-source:
      - nist-requirement: req-meta-source-profile
    follows:
      - constraint: oscal-catalog-metadata-link-rel-type
      - constraint: oscal-catalog-metadata-prop-name
    difference: >-
      The requirement `req-meta-source-profile` asks for a `prop` with the name `source-profile`. The allowed values
      of the catalog metaschema give no `prop` name `source-profile` in the OSCAL namespace. They give the `link`
      `rel` `source-profile` and the `prop` name `source-profile-uuid`. The contract follows the metaschema.
    reason: >-
      A catalog with a `prop` of the name `source-profile` in the OSCAL namespace fails the constraint
      `oscal-catalog-metadata-prop-name`.
    upstream: none
    upstream-reason: >-
      No issue or discussion of usnistgov/OSCAL or usnistgov/metaschema reports that `req-meta-source-profile` names a
      `prop` that the catalog metaschema does not allow.
    status: open
```

Each `metaschema` source names the top-level assembly `modify`, which holds `add` and `remove`
(Context item 7). A check of these entries with `parseLedger` and `checkEntries` of
`scripts/departures.ts` reported no failure.

### D17: Ledger entries

The sync commit appends these `retired` entries to `openspec/spec-ids.yaml`, in this order.
`next` of `PRR` stays 54.

| Identifier | `replaced_by` | Reason |
|---|---|---|
| PRR-004 | PRR-042 | PRR-042 reports the resolution error for an import of a tracked URI of a profile on the import chain, which is each circular import. |
| PRR-004.01 | PRR-042.03 | The scenario moved to PRR-042. |
| PRR-031 | PRR-042 | PRR-042 defines the import chain and its tracked URIs, and PRR-040 states that a catalog target is not circular. |
| PRR-031.01 | PRR-040.03 | The scenario moved to PRR-040. |
| PRR-043 | PRR-008 | PRR-008 points to the NIST rule that leaves out each descendant that the selection does not include. |
| PRR-043.01 | PRR-008.03 | The scenario moved to PRR-008. |
| PRR-022 | PRR-021 | PRR-021 points to the NIST rule for the order of the contents of an add with no by-id. |
| PRR-022.01 | PRR-021.04 | The scenario moved to PRR-021. |
| PRR-024 | PRR-020 | PRR-020 applies an alter to an included control that is nested in another control, and PRR-023 applies an add with a by-id to a nested control and to an object inside it. |
| PRR-024.01 | PRR-020.04 | The scenario moved to PRR-020. |
| PRR-053 | PRR-038 | PRR-038 defines a markup value. |
| PRR-053.01 | PRR-038.05 | The scenario moved to PRR-038. |
| PRR-050 | PRR-030 | PRR-030 names the objects that pruning covers. |
| PRR-050.01 | PRR-030.03 | The scenario moved to PRR-030. |

### D18: Index, classification, corpus, scripts and coverage

1. `openspec/oscal-classification.yaml` loses the lines of PRR-004, PRR-022, PRR-024, PRR-031,
   PRR-043, PRR-050 and PRR-053. Each has the value `true` and is not on `missing-source`.
2. `npm run requirements:write` removes the seven entries, and gives the `departures` lists
   `D-021` to PRR-005, `D-022` and `D-023` to PRR-021, `D-024` to PRR-028, `D-025` to PRR-033,
   `D-026` to PRR-049 and `D-027` to PRR-035. `npm run requirements:check` then prints
   `175 requirements`. No title changes.
3. In `corpus/1.2.3/cases.json`, each identifier of Context item 6.1 becomes its `replaced_by` of
   D17. `resolve-profile/unused-param` then cites PRR-030.01 and PRR-030.03. The case
   `resolve-profile/nested-by-id` of D3 item 2 is new, and `npm run corpus:check` then prints
   `600 cases`. `npm run corpus:write` regenerates `corpus/1.2.3/documents/resolution/README.md`
   and the expected output of the new case. No existing input and no existing expected output
   changes.
4. In `scripts/profile-resolver.ts`:
   1. Each self-test name of Context item 6.3 that starts with a retired scenario starts with its
      `replaced_by` of D17. The text after the `:` does not change.
   2. The three self-test names that start with `PRR-053:` start with `PRR-038:`. The name
      `PRR-052: a title on a nested control` becomes `PRR-023.04: an add by id on a nested
      control`.
   3. The comments change as follows. Line 517: `PRR-043` becomes `PRR-008`. Line 615: `PRR-024`
      becomes `PRR-020`. Line 719: `PRR-021, PRR-022:` becomes `PRR-021:`. Lines 901 and 961:
      `(PRR-053)` becomes `(PRR-038)`. Line 968: `PRR-050` becomes `PRR-030`. Line 1314:
      `PRR-031, PRR-040, PRR-042, PRR-004:` becomes `PRR-040, PRR-042:`. Line 1650: `PRR-053.01:`
      becomes `PRR-038.05:`.
5. The change removes 7 scenarios and adds 8. Each moved scenario keeps the corpus case and the
   self-test of the scenario that it replaces. PRR-023.04 gets the self-test of D3 item 2 and the
   corpus case `resolve-profile/nested-by-id`. `npm run coverage:check` then prints
   `960 scenarios: 865 checked, 95 by-design, 0 gap`. `openspec/scenario-checks.yaml` does not
   change.
6. `npm run departures:write` regenerates `docs/oscal-departures.json` and
   `docs/oscal-departures.md` with 27 entries. The report and its counts are generated, and no
   other file holds a count that this change makes wrong.

### D19: The sync is by hand, in one commit

Decision: the build copies each block of the delta spec into the main spec by hand. Each MODIFIED
block replaces the block with the same identifier in place, and each REMOVED block leaves with its
scenarios. A dry run of the archive in a scratch copy then reports that the specs are in sync. The
ledger, the departure record, the index, the classification, the corpus, the scripts, the coverage
and the report go in the same commit, because each check fails on a state between them. Source:
the precedent of the archived change `2026-12-23-tenet-audit-t6`, D12.

### D20: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2, and
#254, which puts the change in the same release as the other tenet audit changes. The latest
release is `v0.13.0+oscal.1.2.3`, so `VERSION` already holds the minor increment, a break under
major version zero.

## Risks / Trade-offs

1. [Risk] A binding traceability record cites a retired requirement. → Each ledger entry has a
   `replaced_by` and a reason (D17). The pin-move issue of the next release lists them.
2. [Trade-off] A requirement that points to NIST holds less text than before. → The `Source:` line
   and the text name the NIST identifiers, and the scenarios keep each example.
3. [Risk] A shorter form of PRR-038 changes its rule. → D6 item 1 names each edit, and the corpus
   cases and self-tests of PRR-038 run without a change.

## Migration Plan

A binding needs no code change. A binding traceability record that cites a retired requirement
cites its `replaced_by` of D17. The pin-move issue of the next release names these items:

1. The retired requirements and their replacements, and the moved scenarios.
2. The new text of PRR-005, PRR-006, PRR-008, PRR-009, PRR-020, PRR-021, PRR-023, PRR-030,
   PRR-033, PRR-035, PRR-038, PRR-040, PRR-042 and PRR-049.
3. The new departure entries D-021 to D-027, and the changed entries D-009 and D-010.

## Error handling and testability

The change edits a spec, the identifier ledger, the departure record, generated files, corpus
citations, self-test names and comments. No operation of a script gets a new failure condition.
The tasks run the existing checks: `openspec validate`, `npm run validate`, `npm run spec-ids`,
`npm run requirements:check`, `npm run departures:check`, `npm run corpus:check`,
`npm run profile-resolver:self-test`, `npm run coverage:check`, `npm run shipped:check`,
`npm run typecheck`, `npm run lint`, `npm run version:check` and `npm run releases:check`.
