# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. These facts of the repository shape the
approach:

1. `CONTENTS` of `scripts/build-archive.ts` holds `"docs"` and the two items
   `":(exclude)docs/oscal-departures.json"` and `":(exclude)docs/oscal-departures.md"`. The
   self-test `STO-104.03 the spec artifact holds the other files of docs/, and holds neither
   departure report file` checks the archive of `HEAD`.
2. `scripts/check-shipped.ts` (STO-067) reads the tracked Markdown and JSON files of `CONTENTS`.
   When the report files ship, it reads them too. It fails for a citation in square brackets of a
   contract store requirement, and for a link to or the path of the `contract-store` spec.
3. `docs/oscal-departures.md` has six relative links whose target the archive does not hold:
   `../openspec/oscal-departures.yaml` (2), `../openspec/oscal-departures.schema.json` (1),
   `../openspec/specs/contract-store/spec.md` (2, both STO-092) and `../CONTRIBUTING.md` (1). All
   come from `scripts/oscal-departures.template.md`: the placeholder `{{STO-092}}` (2) and the
   literal links of "About this report" and "Where to go next". The other relative links go to the
   specs of binding capabilities, which the archive holds.
4. `docs/oscal-departures.json` has `format` 1, a `description`, and 33 entries, all `open`. Each
   entry holds the members of its ledger entry and `capabilities`. `scripts/departures.ts` builds
   it (`buildReport`, `reportEntry`) and validates the ledger with Ajv against
   `openspec/oscal-departures.schema.json` (`checkLedgerSchema`).
5. Three self-tests of `scripts/departures.ts` need `{{STO-092}}` in the repository template:
   `STO-121: an unknown requirement identifier fails with its line`, `STO-121: a requirement
   placeholder links to the heading of the requirement`, and `STO-121: the template and the main
   spec of the repository give an introduction without failures`. The last one also expects the
   texts `openspec/oscal-departures.schema.json` and `CONTRIBUTING.md#find-oscal-facts`.
6. Shipped places that explain a departure identifier and name the ledger or no file:
   1. `manifest/constraints.schema.json`, definition `departure`: "The id of the entry of
      openspec/oscal-departures.yaml ...".
   2. `manifest/1.2.3/README.md`, item 2: the ledger "of the contract store repository, which this
      archive does not hold".
   3. `docs/constraint-manifest.md`, section "The departure of an entry".
   4. `corpus/1.2.3/README.md`, the `departure` of `expected-constraints` and the item 20
      `expected-departures`: "the `id` of an entry of the departure ledger".
   5. ERR-017 in `openspec/specs/error-model/spec.md`, and STO-110 in
      `openspec/specs/contract-store/spec.md`.
   6. `templates/binding/AGENTS.md` names no departure.
7. `manifest/1.2.3/constraint-exclusions.json` gives `oscal-profile-req-merge-combine` the reason
   "The ledger entries D-003 and D-004 of openspec/oscal-departures.yaml record this gap ...".
8. `manifest/1.2.3/constraints.json` has 13 entries with `departure`. `corpus/1.2.3/cases.json` has
   57 objects with `departure` and 28 cases with `expected-departures`.
9. `openspec/specs/contract-store/spec.md` has 108 requirements and 378 scenarios.
   `openspec/specs/error-model/spec.md` has 8 requirements and 20 scenarios. The ledger
   `openspec/spec-ids.yaml` gives `STO` the `next` 128.
10. `VERSION` is `0.14.0+oscal.1.2.3`, and the latest release tag is `v0.14.0+oscal.1.2.3`.
11. `openspec validate --strict` rejects a MODIFIED block that drops a scenario heading of the main
    spec. The archive matches a scenario by its heading.

## Goals / Non-Goals

**Goals:**

1. A consumer with only the archive finds the full entry of each departure identifier. The
   identifier can come from the index, the manifest, the corpus or a parse error. The entries
   include each excluded constraint and its reason.
2. Three checks keep the report usable in the archive. STO-067 checks the citations. The new link
   check checks the relative links. The new schema check checks the JSON shape.

**Non-Goals:**

1. The published site does not show departures.
2. `constraints.json` gets no list of the excluded constraints.
3. No other shipped file gets a general check of its relative links. The link rule applies to the
   Markdown report only.

## Decisions

### D1. The archive holds the two report files and the report schema

The build removes the two `:(exclude)` items from `CONTENTS`. The item `"docs"` then ships
`docs/oscal-departures.json`, `docs/oscal-departures.md` and the new
`docs/oscal-departures.schema.json`. The ledger and its schema stay out of the archive. Source:
the decision comment of [#348], which ships both report files and keeps the ledger out.

### D2. The report schema is a hand-written file that follows the ledger schema

`docs/oscal-departures.schema.json` is a draft-07 JSON Schema, written by hand like
`manifest/constraints.schema.json`. Source: the decision comment of [#348], which gives the report
its own schema and makes its format follow the constraint manifest.

1. `$id`: `https://github.com/cairn-proofs/oscal-bindings-specs/docs/oscal-departures.schema.json`.
   `title`: `OSCAL departure report, format 1`.
2. `description`: "The departures of the contract for OSCAL data bindings from OSCAL, as
   docs/oscal-departures.json holds them. Each entry holds the members of one entry of the
   departure ledger, a file of the contract store repository, and the capabilities of its
   requirements. docs/oscal-departures.md explains each member." The text names no contract store
   requirement and no path under `openspec/specs/`, so STO-067 passes.
3. Top level: `type` `object`, `additionalProperties` `false`, `required` `format`, `description`
   and `entries`. `format` is `{ "const": 1 }`. `description` is a string with `minLength` 1.
   `entries` is an array of `#/definitions/entry`.
4. `definitions`: a copy of each definition of `openspec/oscal-departures.schema.json`, with the
   same keywords. The definition `entry` also gets the property `capabilities` and lists it in
   `required`. `capabilities` is an array with `uniqueItems` `true`, and each item is a string
   with the pattern `^[a-z][a-z0-9-]*$`. The array can be empty, because a requirement that an
   ended entry names can be gone from the main specs.

Alternative: generate the report schema from the ledger schema in `departures:write`. It cannot
drift, but it adds a generator and a comparison for one file, and the two manifest schemas are
hand-written. The new check of D3 fails on a drift that matters. A new member or a wider value in
the report does not conform to the old report schema.

`format` follows the constraint manifest: the report keeps `format` 1 while a reader of format 1
can read it. A removed member, a renamed member or a new required member is a change that a reader
of format 1 cannot read. Such a change sets a new value in three places together: `FORMAT` of
`scripts/departures.ts`, and the `const` and the `title` of the schema (STO-128). The check of D3
enforces both ties: the `title` ends with `format ` and the value of `format`, and an incompatible
change against the schema at the base ref needs a new `const`.

### D3. The departures check validates the report against its schema

`scripts/departures.ts` gets the constant `REPORT_SCHEMA = "docs/oscal-departures.schema.json"`
and the exported function `checkReportSchema(schema: object, report: Report): string[]`. It
compiles the schema with `new Ajv({ allErrors: true, strict: false })`, as `checkLedgerSchema`
does, and validates `JSON.parse(reportJson(report))`, so that a member with the value `undefined`
is absent as in the file. Each failure starts with `docs/oscal-departures.json: `. A failure of an
entry names its `id`, and one at the top level names the instance path. A failure of
`additionalProperties` names the member. Repeated messages are given once.

`checkReportSchema` also fails with `docs/oscal-departures.schema.json: the title does not end
with "format <n>"` when `schema.title` does not end with `format ${report.format}`.

The exported function `incompatibleSchemaChange(base: object, current: object): string[]` compares
the schema at the base ref with the current one. It returns no failure when `properties.format.const`
differs. Otherwise it gives one failure `docs/oscal-departures.schema.json: <definition>.<member>
is gone and format stays <n>` for each property of the top level or of a definition of `base` that
`current` lacks, and one `docs/oscal-departures.schema.json: <definition>: required gains <member>
and format stays <n>` for each member that `current` adds to a `required` list. `runChecks` reads
the file at the base ref with `readBaseTexts` (extended by the member `reportSchema`) and calls the
function only when the base holds the file. A base without the file (the first release of the
schema) gives no failure. A base file that is not JSON gives the failure `at the base ref: <message>`,
as `baseParsed` does for the classification. A ref that does not resolve keeps its existing failure.

`runChecks` reads the schema file from the root and calls `checkReportSchema` after
`buildReport` and before the Markdown fill. `departures:check` and `departures:write` both use
`runChecks`, so `--write` writes no report that fails the schema. The check validates the
generated report. `compareReport` already fails when the committed file differs from it.

### D4. The JSON description names the ledger as a file of the contract store repository

`REPORT_DESCRIPTION` becomes: "Departures from OSCAL of the contract for OSCAL data bindings. A
departure is a place where the contract gives a result that a tool that follows the NIST sources of
OSCAL would not give. Each entry holds the members of one entry of the departure ledger
openspec/oscal-departures.yaml, a file of the contract store repository, and the capabilities of
its requirements. docs/oscal-departures.schema.json is the JSON Schema of this file.
docs/oscal-departures.md explains each member." It stays one line. Source: the decision comment
of [#348], which calls the ledger a file of the contract store repository in the JSON
description. The comments of `REPORT_JSON` and `REPORT_MD` change from "It is not in the spec
artifact (STO-104)" to "The spec artifact holds it (STO-104)".

### D5. The Markdown template has no link that the archive cannot resolve

The template edits fix the six links of [Context](#context) item 3. Source: the decision comment
of [#348], which names the six links and the fix of each.

1. "About this report", first paragraph: drop ` ({{STO-092}})`. The ledger becomes "the ledger
   `openspec/oscal-departures.yaml` of the contract store repository", in code format and without
   a link.
2. "Where to go next" becomes three items:
   1. "[`oscal-departures.json`](oscal-departures.json): the entries of this report as data. Its
      JSON Schema is [`oscal-departures.schema.json`](oscal-departures.schema.json)." The issue
      gives this link as the example of a link that resolves in the archive.
   2. "The ledger `openspec/oscal-departures.yaml` and its JSON Schema
      `openspec/oscal-departures.schema.json`, files of the contract store repository. A person
      records each departure in the ledger, and the contract store generates this report from
      it." No link.
   3. "[`CONTRIBUTING.md`, "Find OSCAL facts"](https://github.com/cairn-proofs/oscal-bindings-specs/blob/main/CONTRIBUTING.md#find-oscal-facts):
      how to add an entry and how to dispute one." STO-121 item 5 needs this text. The URL names
      `main`, because a person adds or disputes an entry on `main`.
3. The item "{{STO-092}} and the requirements after it" goes. After the edit, the template holds
   no requirement placeholder.

The generator keeps its support for a requirement placeholder. The three self-tests of
[Context](#context) item 5 change so that they do not need one in the repository template:

1. `STO-121: an unknown requirement identifier fails with its line` inserts ` {{STO-999}}` at the
   end of the first line of "About this report" in a copy of the template.
2. `STO-121: a requirement placeholder links to the heading of the requirement` inserts
   ` {{STO-092}}` in the same way, and fills the copy with `fillWith`.
3. `STO-121: the template and the main spec of the repository give an introduction without
   failures` expects `### Who reads it`, `### How to read an entry`, `### When it changes`,
   `### Where to go next`, `openspec/oscal-departures.yaml`,
   `[`oscal-departures.json`](oscal-departures.json)` and
   `https://github.com/cairn-proofs/oscal-bindings-specs/blob/main/CONTRIBUTING.md#find-oscal-facts`.
   It also expects that the introduction holds no `](../openspec/oscal-departures` and no
   `contract-store/spec.md`.

`STO-104.04: the JSON report holds description after format, and the text names
docs/oscal-departures.md` also expects the text `contract store repository`.

### D6. The archive self-test checks each relative link of the Markdown report

`scripts/build-archive.ts` gets the exported function
`unresolvedLinks(file: string, text: string, paths: string[]): string[]`. It reads the prose lines
of `text` with `proseLines` and `withoutCode` and finds links with `LINK`, all from
`scripts/spec-markdown.ts`. A reference definition (`[label]: target`, at most three spaces of
indentation, the target with or without angle brackets) gives a target too, with the pattern
`REFERENCE_DEFINITION` that the function holds, as `LINK_TARGET` of `scripts/check-shipped.ts` does
for the same form. The module already comes in through `scripts/spec-ids.ts`, so there is
no import cycle. For each target:

1. Skip a target that is empty after the `#` part is cut, that starts with a URI scheme
   (`^[a-z][a-z0-9+.-]*:`), or that starts with `/`.
2. Cut the `#` part, resolve the rest against `path.posix.dirname(file)` with
   `path.posix.normalize(path.posix.join(...))`.
3. Give the failure `[contents] <file>:<line>: the link <target> names <resolved>, which the
   archive does not hold.` when `paths` does not hold the resolved path.

The check covers the file part of a link. The generator takes each anchor from a heading of a main
spec (`requirementLinks`). The archive holds the same spec files, so only the file part can differ
between the repository and the archive.

The self-tests change as follows:

1. `STO-104.03 the spec artifact holds each file of docs/ and the target of each relative link of
   the Markdown report`. It keeps the "is not committed" message for an untracked report file. It
   passes when the archive of `HEAD` holds each tracked file of `docs/` (from `git ls-files docs`),
   and `unresolvedLinks("docs/oscal-departures.md", <text at HEAD>, inArchive)` is empty. It reads
   the text with `git show HEAD:docs/oscal-departures.md`, because the archive is built from
   `HEAD`.
2. `STO-104.05 a link of the Markdown report to a file that the archive does not hold fails and
   names the link`. It calls `unresolvedLinks` on a fixture line with
   `[ledger](../openspec/oscal-departures.yaml)`, a link to `../openspec/specs/error-model/spec.md#x`,
   a link `#d-001` and a link `https://example.com/a`, with `inArchive`. It passes when there is
   exactly one failure and it names `../openspec/oscal-departures.yaml`.
3. `STO-104.06 a reference definition of the Markdown report to a file that the archive does not
   hold fails and names the link`. It calls `unresolvedLinks` on a fixture line
   `[ledger]: ../openspec/oscal-departures.yaml`, with `inArchive`. It passes when there is exactly
   one failure and it names `../openspec/oscal-departures.yaml`.
4. `STO-128.03 the spec artifact holds the JSON Schema of the departure report`. It passes when
   `inArchive` holds `docs/oscal-departures.schema.json`, and gives the "is not committed" message
   when the file is not tracked.

The STO-128.01 and STO-128.02 self-tests go in `scripts/departures.ts`, with the self-tests STO-128.04,
STO-128.05 and the two named `STO-128:`:

1. `STO-128.01 a report entry with a member that the JSON Schema does not define fails and names
   the entry`: `checkReportSchema` on a report whose entry `D-901` has the member `extra`. It
   passes when a failure starts with `docs/oscal-departures.json: D-901` and names `extra`.
2. `STO-128.02 a report of another format version fails and names the report`: the repository
   schema with `properties.format.const` set to 2, and a report with `format` 1. It passes when
   a failure starts with `docs/oscal-departures.json`.
3. `STO-128: the report of the repository conforms to its JSON Schema`: `checkReportSchema` on
   the report of the repository ledger gives no failure.
4. `STO-128.04 a title that does not follow the format version fails and names the schema`: the
   repository schema with `properties.format.const` 2 and the title of format 1. It passes when a
   failure starts with `docs/oscal-departures.schema.json`.
5. `STO-128.05 a removed member without a new format version fails and names the member`:
   `incompatibleSchemaChange` on a base schema with `definitions.entry.properties.reason` and a
   current one without it, both with the `const` 1. It passes when one failure names
   `docs/oscal-departures.schema.json` and `reason`, and the same call with the `const` 2 in the
   current schema gives no failure.
6. `STO-128: a member of a ledger entry is in its report entry`: each own property of each ledger
   entry of the repository, except `capabilities`, is in the report entry with an equal value. It
   keeps `reportEntry` complete when the ledger schema gains an optional member.

### D7. The shipped places that explain a departure identifier name the JSON report

Each place of [Context](#context) item 6 names `docs/oscal-departures.json`. A shipped file that
only mentions a departure does not change. Source: the decision comment of [#348], which limits the
naming to the shipped places that explain a departure identifier.

1. `manifest/constraints.schema.json`, `definitions.departure.description`: "The id of the entry of
   docs/oscal-departures.json with the status open that names the constraint of this entry in a
   constraint item (STO-111). That entry holds each member of the departure."
2. `manifest/1.2.3/README.md`, item 2, second paragraph: the ledger becomes "the departure ledger
   of the contract store repository", and the clause "which this archive does not hold" goes. A new
   sentence follows it: "`docs/oscal-departures.json` of this archive holds each ledger entry with
   each of its members, also the items with the effect `excluded`, and `docs/oscal-departures.md`
   is its readable form." The sentence about `departure` ends with "The value is the `id` of that
   ledger entry and of its entry in `docs/oscal-departures.json`".
3. `docs/constraint-manifest.md`, "The departure of an entry", first paragraph, gets after
   "for example `D-007`": "`docs/oscal-departures.json` holds the entry of each such `id` with each
   of its members. It also holds each item with the effect `excluded`, with the reason of its
   entry, so it explains each constraint that the manifest leaves out." The pipeline table and
   "Change the manifest" keep the ledger: they state what a maintainer of the contract store edits.
4. `corpus/1.2.3/README.md`: "the `id` of an entry of the departure ledger" becomes "the `id` of
   an entry of [`docs/oscal-departures.json`](../../docs/oscal-departures.json)" in the
   `expected-constraints` item, and "the `id` of an entry of `docs/oscal-departures.json`" in item
   20.
5. ERR-017 and STO-110 name the file, as the delta specs state. The requirement index has no
   member that can name a file: it holds `format` and `requirements`, and `departures` holds only
   identifiers. STO-110 states the link for the index, and `templates/binding/AGENTS.md` states it
   for a binding author.
6. `templates/binding/AGENTS.md`, section "How this binding reads the contract store", gets item 4:
   "A departure identifier, such as `D-008`, is the `id` of an entry of
   `docs/oscal-departures.json` of the pinned archive. The member `departures` of the requirement
   index, the member `departure` of a manifest entry or of a corpus case, and the departure of a
   structured entry [ERR-017] hold such identifiers. The entry holds each member of the departure,
   with its reason. `docs/oscal-departures.md` is its readable form." [ERR-017] is a requirement
   of a binding capability, so `templates:check` passes.
7. `templates/binding/README.md` does not change. `scripts/templates.ts` generates it with the
   install steps and the packages of the bundle, and it explains no departure identifier.

### D8. The cannot-fail reason names the report

The reason of `oscal-profile-req-merge-combine` in `manifest/1.2.3/constraint-exclusions.json`
changes "The ledger entries D-003 and D-004 of openspec/oscal-departures.yaml record this gap" to
"The entries D-003 and D-004 of docs/oscal-departures.json record this gap". Source: [#348], which is
done when no shipped file names a departure file that the archive does not hold. The decision
comment of [#348] still names the ledger in the report, as a file of the contract store
repository, so that form stays allowed. The comment line at the top of `docs/oscal-departures.md`
names the ledger as an input of the generator, as the header of each generated file does. It does
not change.
`manifest/constraint-exclusions.schema.json` already names the ledger "in the contract store
repository" and does not change.

### D9. The sync is by hand, and STO-104.03 gets its new heading at the sync

The build copies each block of the delta specs into the main specs by hand, as the archived
changes `2026-12-24-tenet-audit-t9` (D11) and `2026-12-24-313-departures-ledger-gaps` (D10) did.
Source: [Context](#context) item 11, and the spec rule that a scenario heading changes outside a
delta.

1. The delta keeps the heading `STO-104.03 The spec artifact does not hold the report` with the
   new text, so `openspec validate --strict` passes before the sync.
2. The sync replaces the blocks of STO-110 and STO-104 in place. The heading of STO-104.03 becomes
   `#### Scenario: STO-104.03 The spec artifact holds the report`. The block of STO-128 goes
   directly below the block of STO-104. It replaces the block of ERR-017 in place. It sets `next`
   of `STO` to 129.
3. After the sync, the build changes the heading in the delta to the new heading. Each delta block
   then equals its main spec block, and the archive changes no block. The identifier does not
   change, so `openspec/spec-ids.yaml` needs no `retired` entry, and `coverage:write` keeps
   `STO-104.03`.

After the sync, `openspec/specs/contract-store/spec.md` has 109 requirements and 385 scenarios,
and `openspec/specs/error-model/spec.md` keeps 8 requirements and 20 scenarios. No title of a
requirement changes, so `openspec/requirements.json` and the anchors of the links do not change.
STO-128 is a contract store requirement, so it is not in the index and needs no classification.

### D10. VERSION becomes 0.15.0+oscal.1.2.3

The archive gains three files, an addition. `VERSION` is the latest release
`v0.14.0+oscal.1.2.3`, so it becomes `0.15.0+oscal.1.2.3`. Source: [#348], which asks for a minor
increment because the archive gains files, and `CONTRIBUTING.md`, "Version", items 2 and 3.

### D11. Store documentation

1. `DEVELOPING.md`, list of checks, item 4: "`departures:check` checks the ledger, the
   classification of the requirements and the departure report" gets "and checks the JSON report
   against `docs/oscal-departures.schema.json`".
2. `.agents/summary/architecture.md`: "`docs` (without the generated departure report)" becomes
   "`docs` (with the generated departure report and its JSON Schema)".
3. `.agents/summary/data_models.md`: the row of the report files ends with "Generated departure
   report. In the archive", and a new row `docs/oscal-departures.schema.json` reads "JSON Schema of
   the JSON departure report. Hand-written".

## Error handling

| Operation | Failure | Kind | Result |
|---|---|---|---|
| `runChecks`, read the report schema | `docs/oscal-departures.schema.json` does not exist | fatal | failure `docs/oscal-departures.schema.json is missing`. Check and write exit 1. Write writes nothing |
| `runChecks`, parse the report schema | the file is not valid JSON | fatal | failure `docs/oscal-departures.schema.json is not valid JSON: <message>`. Exit 1 |
| `checkReportSchema`, compile | Ajv rejects the schema | fatal | failure `docs/oscal-departures.schema.json: <Ajv message>`. Exit 1 |
| `checkReportSchema`, validate | the report does not conform | fatal | one failure for each distinct message, `docs/oscal-departures.json: <id or path>: <message>`. Exit 1 |
| `checkReportSchema`, title | the title does not end with `format <n>` | fatal | failure `docs/oscal-departures.schema.json: the title does not end with "format <n>"`. Exit 1 |
| `incompatibleSchemaChange` | a property is gone or `required` gains a member, and the `const` is unchanged | fatal | one failure for each, `docs/oscal-departures.schema.json: <definition>.<member> is gone and format stays <n>`. Exit 1 |
| `runChecks`, read the schema at the base ref | the base file is not valid JSON | fatal | failure `at the base ref: <message>`. Exit 1. A base without the file gives no failure |
| `unresolvedLinks` | the archive does not hold the target of a link | fatal for the self-test | `[contents] docs/oscal-departures.md:<line>: the link <target> names <path>, which the archive does not hold.` `archive:self-test` prints `FAIL` and exits 1 |
| STO-104.03, STO-128.03 self-tests | a file is not tracked | fatal for the self-test | `<file> is not committed. Commit the report before the self-test, because it reads HEAD.` |

Each failure goes to standard error through the existing `finish` of `scripts/departures.ts` or the
`test` helper of `scripts/build-archive.ts`. No check logs at another level.

## Testability

1. Unit: `checkReportSchema` and `unresolvedLinks` take text or objects, so the STO-128.01,
   STO-128.02 and STO-104.05 self-tests run on fixtures.
2. Repository: `departures:check` validates the real report, and the self-test
   `STO-128: the report of the repository conforms to its JSON Schema` proves it in
   `departures:self-test`.
3. Archive: STO-104.03 and STO-128.03 read the archive of `HEAD`. They pass only after a commit
   that holds the report files and the schema.
4. STO-067: `shipped:check` reads the shipped report files after the change, with no new code.

## Risks / Trade-offs

1. [Risk] The report schema drifts from the ledger schema. → A change that widens a value or adds
   a member of the report fails `checkReportSchema`. A change that narrows the ledger leaves the
   report schema wider, and no consumer reads a value that the ledger cannot hold.
2. [Risk] A later ledger entry names a requirement of a capability that the archive does not hold,
   so its Markdown link breaks. → STO-104.03 and STO-067 fail on such a link.
3. [Trade-off] The link check runs in `archive:self-test` and reads `HEAD`, so it runs after a
   commit. → The tasks commit before they run it, as STO-055.01 and STO-104.03 already need.

## Migration Plan

No migration. A binding that pins the new release can read `docs/oscal-departures.json`. A binding
that does not use it is not affected. The release adds files and changes no member of a shipped
file. After the release, each binding gets a pin-move issue.

[#348]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/348
