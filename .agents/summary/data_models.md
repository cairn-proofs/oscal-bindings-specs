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

## Requirement index and coverage

1. `requirements.ts` generates `openspec/requirements.json`. It lists `{ id, capability, title }`
   for requirements of binding-implemented capabilities.
2. `coverage.ts` generates `openspec/coverage.json`. Each scenario entry can have `corpus`,
   `self-test`, `by-design` or `gap`.
3. `openspec/scenario-checks.yaml` holds `by-design` reasons and `gap` issue numbers. The `gap` list
   can only shrink.
4. A self-test named with a scenario identifier is a coverage check for that scenario.

## Binding traceability record

`openspec/traceability.schema.json` defines format 2. The main members are:

| Member | Meaning |
|---|---|
| `format` | Constant `2` |
| `pin` | `{ archive, sha256 }` for the pinned release |
| `operations` | Public operations mapped to contract or binding-local requirements |
| `requirements` | Map from contract requirement identifier to `implemented` or `not-implemented` |
| `badge` | Derived badge text |
| `evaluator` | Optional `{ language, path }`. `language` is `javascript`, `python` or `go` |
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

`constraint-exclusions.json` has `excluded` and `cannot-fail` lists. Each item identifies exactly
one Metaschema constraint.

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
| `docs/evaluator.md` | Evaluator API, language layouts, vendoring and examples |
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
9. The benchmark writes JSON to `tmp/evaluator-bench/`. `formal/benchmark-baseline.json` holds the
   committed baseline.

## `VERSION`

`VERSION` is one line in `MAJOR.MINOR.PATCH+oscal.<release>` form. It has no pre-release label. It
must equal the latest release or one allowed Semantic Versioning step above it.
