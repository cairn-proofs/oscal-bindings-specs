# Data models

Each persistent JSON model has a schema or a generator. Use the schema or generator as the
reference. This file summarizes the shapes that an agent meets most often.

```mermaid
erDiagram
    LEDGER ||--o{ PREFIX : has
    LEDGER ||--o{ RETIRED : has
    SPEC ||--o{ REQUIREMENT : holds
    REQUIREMENT ||--o{ SCENARIO : holds
    REQUIREMENT_INDEX ||--o{ REQUIREMENT : lists
    COVERAGE ||--o{ SCENARIO : maps
    CASE }o--o{ SCENARIO : cites
    NAMES ||--o{ TYPE : lists
    CONSTRAINTS ||--o{ ENTRY : lists
    RECORD ||--o{ OPERATION : lists
    RECORD ||--o| EVALUATOR_COPY : records
    DEPARTURE_LEDGER ||--o{ DEPARTURE : holds
    DEPARTURE }o--o{ REQUIREMENT : names
    DEPARTURE ||--o{ CONSTRAINT_ITEM : lists
    OPERATION }o--o{ REQUIREMENT : covered_by
```

## Identifiers and the ledger

1. Requirement identifier: `<PREFIX>-<NNN>`. Scenario identifier: `<PREFIX>-<NNN>.<NN>`.
2. Requirements use reading order, not identifier order. The cite-only-above rule limits forward
   references.
3. `openspec/spec-ids.yaml` has `prefixes` and `retired`.
4. A prefix entry has `capability`, `next` and `implemented-by`. `next` is the next free requirement
   number.
5. `implemented-by` is `binding` or `contract-store`. Prefix entries are permanent.
6. A retired entry has `id` and `reason`, and can have `replaced_by`. Do not reuse a retired
   identifier.
7. `CLI` (command-line-validator) is a binding capability. `MDL` and `NAM` stay as prefixes of
   `contract-store` with no spec directory. `SITE` (spec-site) is a `contract-store` capability
   with a spec directory, so the requirement index leaves it out.

## Requirement index and coverage

1. `requirements.ts` generates `openspec/requirements.json`. It lists `{ id, capability, title }`
   for requirements of binding-implemented capabilities.
2. `coverage.ts` generates `openspec/coverage.json`. Each scenario entry can have `corpus`,
   `self-test`, `by-design` or `gap`.
3. `openspec/scenario-checks.yaml` holds `by-design` reasons and `gap` issue numbers. The `gap` list
   can only shrink.
4. A self-test named with a scenario identifier is a coverage check for that scenario.
5. `openspec/conditional-requirements.yaml` lists the requirements that state a property of an
   optional feature, such as `CLI-*`, `SRF-020`, `SRF-023` and `SRF-024`. `requirements.ts` marks each
   one `"conditional": true` in the index (STO-087). A binding that omits the feature gives it the
   status `not-offered`. The index also names the open departures of each requirement (STO-110).

## Departure ledger and classification

1. `openspec/oscal-departures.yaml` has `format: 1` and a list `entries`. The JSON Schema is
   `openspec/oscal-departures.schema.json`. An entry is never deleted.
2. An entry has `id` (`D-NNN`), `requirements`, `kind`, `oscal-release`, `nist-source`, `follows`,
   `difference`, `reason`, `upstream` (an issue URL, or `upstream-reason`), `status` and, for a
   constraint effect, `constraints`.
3. `kind` is `fills-silence`, `corrects-defect`, `chooses-between-sources`, `restricts` or
   `omits`. `status` is `open`, `resolved-upstream` or `retired`.
4. A constraint item has `effect` (`excluded`, `corrected` or `cannot-fail`) and names one
   constraint by `id`, or by `module`, `definition` and `kind`. `constraints.ts` and
   `check-constraint-exclusions.ts` read these items.
5. `openspec/oscal-classification.yaml` gives each requirement of the index `true` (OSCAL defines
   the behavior) or `false`, plus the list `missing-source`. It is not in the archive.
6. `departures:write` generates `docs/oscal-departures.json` and `docs/oscal-departures.md`.
   Neither is in the archive. `departures:notes` writes the release notes section.

## Binding traceability record

`openspec/traceability.schema.json` defines format 2. The main members are:

| Member | Meaning |
|---|---|
| `format` | Constant `2` |
| `pin` | `{ archive, sha256 }`. `archive` is the `https://` URL of the release asset, and `sha256` is its hash |
| `operations` | Public operations mapped to contract or binding-local requirements |
| `requirements` | Map from contract requirement identifier to `implemented`, `not-implemented` or `not-offered` |
| `badge` | Derived badge text |
| `report` | Optional path of the conformance report. The default is `docs/conformance.md` |
| `evaluator` | Optional. `{ language, path }` for `javascript` or `python`. `{ language: "go", version }` for Go, with `version` as `v<MAJOR.MINOR.PATCH>` and no path |
| `corpus` | Optional `{ cases, failed, expected }` |

The template record has an empty pin, no operations and no requirement statuses.

## Naming manifest

`manifest/<release>/names.json` has this shape:

```text
{ format, oscal-release, schema, types: [ { name, kind, sites } ] }
```

`sites` holds JSON pointers into the complete schema. Type identity is the set of pointers.
`overrides.json` is the hand-edited naming input. A released name change needs a breaking artifact
version increment.

## Constraint manifest

`manifest/<release>/constraints.json` has `{ entries, format, oscal-release }`. An entry has:

1. `id`, when the constraint has one, `kind`, `module`, `definition`, `level` and `reportable`.
2. `context.document` and `context.elements`. Element queries use an element type name as their key.
3. Kind-specific members. `allowed-values` uses `values` and `allow-other`. `has-cardinality` uses
   `min-occurs` and `max-occurs`. Either cardinality bound can be absent. `is-unique`, `index` and
   `index-has-key` use `key-fields`, a list of `{ target, prefix }` items, and the index kinds add
   `index-name`. `index` also has `partial`. `expect` has `test`, one query text. `matches` has `pattern`, one text.

The kinds are `allowed-values`, `matches`, `has-cardinality`, `is-unique`, `index`, `index-has-key`
and `expect`. A relative query runs on a one-element array that wraps its node. `$[0]` selects that
node.

`constraint-exclusions.json` has `format: 2` and one list, `cannot-fail`. Each item identifies
exactly one Metaschema constraint that the JSON Schema makes unable to fail, and gives the reason.
Such an item is not a departure. An excluded or corrected constraint, and a constraint that a
contract rule makes unable to fail, is a constraint item of the departure ledger (STO-097).

## Corpus

`corpus/<release>/cases.json` has `{ oscal-release, categories, cases }`. A case has an `id`, an
`operation`, an `input`, operation-specific expectations and optional scenario citations.
NIST-derived inputs also have a `source` with repository, commit, path and `sha256`.

Operations include parse, round-trip, typed parse, file parse, assessment-period checks, facade and
element validation. They also include element-type listing, back-matter builders, import and link
resolution, profile resolution and YAML variants. `corpus/1.2.3/README.md` defines each operation.

`required-keys.json` has `pairs` in `parent>child` form. The valid corpus must use each pair.

## Shared rule documents

| Document | Subject |
|---|---|
| `docs/canonical-json.md` | Canonical JSON for conformance comparison |
| `docs/back-matter-keys.md` | Keys for back-matter builders |
| `docs/resolved-catalog-uuid.md` | UUID namespace and canonical name for a resolved catalog |
| `docs/sticker.md` | Binding badge content |
| `docs/evaluator.md` | Evaluator API, language layouts, the Go module, vendoring, examples and the edits that the generation makes |
| `docs/oscal-departures.json`, `docs/oscal-departures.md` | Generated departure report. In the archive |
| `docs/oscal-departures.schema.json` | JSON Schema of the JSON departure report. Hand-written |
| `docs/constraint-manifest.md` | How the constraint manifest is generated and checked |

## Evaluator values

1. `Spec.Json` is `JNull`, `JBool`, `JNum`, `JStr`, `JArr` or `JObj`. Numbers keep their source
   text. Objects keep ordered `Member(key, value)` pairs.
2. `Spec.Entry` has `id`, `docContext`, `target`, `values` and `allowOther`.
3. `Spec.CardEntry` has `id`, `docContext`, `target`, `min` and `max`. Each bound is an
   `Option<nat>`.
4. `Spec.KeyField` has `target` and an optional `prefix`. `Spec.UniqEntry` adds a list of key fields
   to the entry fields.
5. `Spec.IndexEntry` and `Spec.HasKeyEntry` add `name` and key fields. `IndexEntry` also has
   `partial`.
6. `Spec.ExpectEntry` has `id`, `docContext`, `target` and one `test` query. `Spec.MatchesEntry` has
   `id`, `docContext`, `target` and one `pattern`. A supported pattern is a class sequence or one of
   two fixed patterns.
7. `Spec.Failure` has an optional identifier and a `location`. A location contains `SKey` and `SIdx`
   steps.
8. `Spec.Failures`, `Spec.CardFailures`, `Spec.UniqFailures`, `Spec.IndexFailures` and
   `Spec.ExpectFailures` and `Spec.MatchesFailures` are the specification functions. The six API
   theorems state equality with them.
9. `EDITS` in `scripts/evaluator.ts` maps an edit identifier to `{ language, kind, what }`. `kind` is
   `packaging` or `code`. Two `code` edits exist: `js-spread-loop` and `go-vet-removal`. A change
   to the list needs the same change in `docs/evaluator.md` (STO-113).
10. The benchmark writes JSON to `tmp/evaluator-bench/`. `formal/benchmark-baseline.json` holds the
   committed baseline.

## Site files

`scripts/site.ts` writes these files into `_site/`. The TypeScript types are in `site/lookup.ts`.

1. `versions.json` is `{ main: { commit, links }, releases: [...] }`. A release has `version` (the tag
   without `v` and without build metadata, the lookup key), `tag`, `url`, `published`,
   `archive: { name, url, sha256 }` and `links`. A link is `{ label, url }`. The links name only the
   manifest and corpus files that exist at the tag.
2. `ids/main.json` is `{ version: "main", ids, retired }`. `ids` maps each live identifier in the
   published form (`BMB-001.02`) to `{ href }`, the fragment of its heading in the spek app. `retired`
   maps each retired identifier to `{ reason, replacedBy? }`.
3. The spek identifier index, which the spek action writes, is a JSON array of
   `{ id, kind, href }`. `kind` is `requirement` or `scenario`, and `href` starts with `#`.
4. The release list that the workflow writes is one `{ tag, url, published, assets, sha256sums }`
   object for each published release. It leaves out drafts. `sha256sums` is the text of the
   `SHA256SUMS` asset.
5. A lookup result is one of `home`, `bad-id`, `bad-version`, `unknown-version`, `unknown-id`,
   `forward`, `retired` or `release-without-pages`.

## `VERSION`

`VERSION` is one line in `MAJOR.MINOR.PATCH+oscal.<release>` form. It has no pre-release label. It
must equal the latest release or one allowed Semantic Versioning step above it.
