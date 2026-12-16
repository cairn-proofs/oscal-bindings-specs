# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#264](https://github.com/cairn-proofs/oscal-bindings-specs/issues/264) with its four decision
comments. The [delta spec](specs/contract-store/spec.md) holds the requirements. This design
records how the store keeps, checks and publishes the ledger.

1. The stack is the existing TypeScript tooling on Node, run with `tsx`. The change uses the
   packages that the scripts use now: `yaml` to read YAML, `ajv` for JSON Schema draft-07 and
   `github-slugger` for anchors. The change adds no dependency. The stack is locked.
2. `manifest/1.2.3/constraint-exclusions.json` (format 1) has the lists `excluded` (8 items),
   `corrected` (3 items) and `cannot-fail` (6 items). `manifest/constraint-exclusions.schema.json`
   is its schema. Both files are in the release archive, because `CONTENTS` holds `manifest`.
3. `Generator` of `scripts/constraints-lib.ts` reads the exclusion list into the field
   `exclusions: Exclusions` (`{ excluded, corrected, "cannot-fail" }` of identity items).
   `Generator.select()` uses it. The self-tests of `scripts/constraints.ts` replace
   `gen.exclusions.excluded` and `gen.exclusions.corrected` in memory.
4. `scripts/check-constraint-exclusions.ts` exports `Identity`, `Exclusions`, `rows`, `identify`,
   `identifyCorrected`, `checkCorrectedItem`, `checkItems` and `checkSchema`. `npm run
   exclusions:check` runs it. `scripts/constraint-reference.ts` reads the ids of `excluded` and
   `corrected` from the exclusion list for two self-tests.
5. `scripts/requirements.ts` exports `buildIndex(files)`, which gives the requirement index from
   the main specs. `scripts/spec-ids.ts` exports `parseSpec` and `parseLedger`.
   `scripts/spec-markdown.ts` exports `readRepository`.
6. `scripts/coverage.ts` compares the `gap` list with the list at the base ref. The base ref is
   `SPEC_IDS_BASE`, or `HEAD` when it is not set. A ref that does not resolve is a failure. A file
   that the ref does not hold counts as empty.
7. `scripts/check-releases.ts` exports `Git`, `realGit` and `latestRelease`, and
   `scripts/version-lib.ts` exports `parseVersion` and `precedence`.
8. `CONTENTS` of `scripts/build-archive.ts` holds `docs`. `build-archive.ts` and
   `scripts/verify-release.sh` pass each string of `CONTENTS` to `git archive` as a pathspec.
9. In `.github/workflows/build.yml`, the `package` job runs npm code and builds the archive for a
   release candidate. The `promote` job runs no npm code. It downloads the artifact `spec-artifact`
   and writes `notes.md` for the draft release.
10. The main specs hold 189 requirements in the index. Only `profile-resolution` has `Source:`
    lines: 47 of its 53 requirements have one. The other 136 requirements have none.
11. `VERSION` is `0.13.0+oscal.1.2.3`, and `v0.13.0+oscal.1.2.3` is the latest release tag.

## Goals / Non-Goals

**Goals:**

1. The ledger is the only hand-edited record of a departure, and the generator reads the
   constraint departures from it.
2. Each rule of the delta spec has a self-test whose name starts with its scenario identifier.
3. `manifest/1.2.3/constraints.json` and the corpus stay byte for byte the same.

**Non-Goals:**

1. The scheduled check of the upstream issue state. The implementation opens a new issue for it
   (decision 17). Source: fourth decision comment, item 3.
2. `Source:` lines for the requirements on the list `missing-source`. Source: second decision
   comment, decision 8 (the list defers only that cost).
3. A classification of the `contract-store` requirements. Source: second decision comment,
   decision 2.
4. A check that a `Source:` line names a real NIST source. The ledger sources get that check
   (decision 4). A `Source:` line stays one line of prose. Source: description, decision 9.
5. A change to `.agents/summary/` or to `formal/REPORT.md`. The codebase-summary workflow
   regenerates the summary, and the report records a past proof run.

## Decisions

### 1. The ledger file and its JSON Schema

The ledger is `openspec/oscal-departures.yaml`. Source: description, decision 2. It is a YAML
mapping with two members, `format: 1` and `entries`, a sequence of entries. The schema is
`openspec/oscal-departures.schema.json`, JSON Schema draft-07, as the other schemas of the store
are. The schema sets `additionalProperties: false` on each object. This example shows each member:

```yaml
format: 1
entries:
  - id: D-008
    requirements: [PRS-017]
    kind: restricts
    oscal-release: 1.2.3
    nist-source:
      - schema: "#/definitions/URIReferenceDatatype"
    follows:
      - url: https://www.rfc-editor.org/rfc/rfc3986#section-4.1
    difference: >-
      The pattern of URIReferenceDatatype rejects only white space at an end and line breaks.
      PRS-017 also requires the production URI-reference of RFC 3986.
    reason: >-
      The description of the datatype names RFC 3986. Bindings that apply only the pattern give
      different results for the same value.
    upstream: none
    upstream-reason: No issue of usnistgov/OSCAL reports the gap between the pattern and RFC 3986.
    status: open
    constraints:
      - effect: cannot-fail
        id: oscal-metadata-link-reference-href-datatype-uri-reference
```

The example shows the shape. Decision 7 gives the `upstream` of D-008.

The validation rules of the members:

| Member | Required | Type and limits | Rule outside the schema |
|---|---|---|---|
| `format` | yes | the constant `1` | none |
| `entries` | yes | sequence, may be empty | none |
| `id` | yes | string `^D-[0-9]{3}$` | unique; permanent ([STO-096]) |
| `requirements` | yes | sequence of `^[A-Z]{2,5}-[0-9]{3}$`, 1 or more, unique | [STO-103], for an `open` entry |
| `kind` | yes | one of the five kinds of [STO-093] | none |
| `oscal-release` | yes | string `^(0\|[1-9][0-9]*)\.(0\|[1-9][0-9]*)\.(0\|[1-9][0-9]*)$` | `metaschema/<release>/` exists |
| `nist-source` | yes | sequence of sources (decision 4), 1 or more | [STO-099] |
| `follows` | yes | sequence of sources, 1 or more when `kind` is `chooses-between-sources` | [STO-099] |
| `difference` | yes | string, 1 to 500 characters | none |
| `reason` | yes | string, 1 to 500 characters | none |
| `upstream` | yes | URL of decision 5, or `none` | none |
| `upstream-reason` | only when `upstream` is `none` | string, 1 to 500 characters | none |
| `status` | yes | `open`, `resolved-upstream` or `retired` | none |
| `constraints` | no | sequence of constraint items (decision 6), 1 or more | [STO-008], [STO-090], [STO-098] |

The limit of 500 characters matches the limit of a requirement in `openspec/config.yaml`. The
`difference` points to the NIST source and states the delta. It does not copy NIST text. Source:
description, decision 3. `CONTRIBUTING.md` states this rule (decision 15), because no script can
check it.

The JSON Schema owns each rule of the table that it can state. `scripts/departures.ts` owns the
rules outside the schema, because they need the repository: the main specs, `metaschema/`,
`schemas/` and git.

### 2. An entry identifier is `D-` and three digits

Decision 3 of the description asks for a stable identifier and names no form. `D-001` cannot
be read as a requirement identifier, because the identifier pattern of `scripts/spec-ids.ts` needs
a prefix of two to five letters. A new entry takes the number above the highest number in the
ledger. Source: description, decision 3, and `REQUIREMENT_ID` of `scripts/spec-ids.ts`.

### 3. The status gives the effect of an entry

An `open` entry records a departure that exists. A `resolved-upstream` or `retired` entry stays in
the ledger and has no effect on the generation ([STO-097]). Source: first decision comment, item
5.2 (an entry is never deleted, and an entry that is no longer necessary changes status). An entry
of a release stays `open` while the store vendors that release and the departure exists in it. A
new OSCAL release gets its own entries, because `oscal-release` names one release.

### 4. The forms of a source, and the forms that resolve

Each item of `nist-source` and `follows` is a mapping with exactly one of these members:

1. `constraint`: a constraint `id` (string), a mapping `{id, kind}`, or a mapping
   `{module, definition, kind}`, as an exclusion item identifies a constraint today. It resolves
   with `identify` of `scripts/check-constraint-exclusions.ts` against the constraints of
   `oscal-release`, and must identify exactly one. An `index` and an `index-has-key` constraint
   can share an `id`, so the mapping `{id, kind}` filters the rows of `identify` on `kind`. D-007
   names `oscal-index-system-implementation-component-uuid-service` as `{id, kind: index-has-key}`.
2. `schema`: a JSON pointer that starts with `#`, for example `#/definitions/X`, as
   `parsePointer` requires. It resolves when the pointer reaches a value of any type in
   `schemas/<release>/oscal_complete_schema.json`.
3. `metaschema`: a mapping `{module, definition}`, where `definition` is `<kind>:<name>`. It
   resolves against the top-level definitions of `loadModel(release)`, with the `module` and the
   `kind` and `name` of the definition. It must identify exactly one.
4. `nist-requirement`: a string `^[a-z][a-z0-9-]*$`, the `id` of a requirement of a NIST
   specification, for example `req-merge-keep` of the profile resolution specification. The store
   does not vendor that specification, so this form does not resolve.
5. `url`: a string `^https://\S+$`. It does not resolve.

The NIST sources are the tiers A to F of "Find OSCAL facts" in `CONTRIBUTING.md`. Forms 1 to 3
cover tier A, which the store vendors. Forms 4 and 5 cover the other tiers and the standards that
the contract follows. Source: description, decision 7.4, which names the three forms that resolve,
and the source table of `CONTRIBUTING.md`.

### 5. The upstream link

`upstream` matches
`^https://github\.com/usnistgov/(OSCAL|metaschema)/(issues|discussions)/[1-9][0-9]*$`, or is
`none`. The scheduled workflow of decision 17 parses this form. Source: fourth decision comment,
item 3.5, and tier F of `CONTRIBUTING.md` (issues and discussions of both repositories).

An entry with an item of the effect `excluded` or `corrected` needs an `upstream` of the form
`https://github.com/usnistgov/OSCAL/issues/<n>`. The JSON Schema states this rule with `if` and
`then`: if `constraints` `contains` an item whose `effect` is `excluded` or `corrected`, then
`upstream` matches that pattern. Source: [STO-008] and [STO-090], which keep the rule of today.

### 6. The constraint items, and the format 2 of the exclusion list

A constraint item of the ledger is a mapping with `effect` (`excluded`, `corrected` or
`cannot-fail`) and the identity members of today: `id`, or `module`, `definition` and `kind`. An
item with the effect `corrected` has no `kind`, or the `kind` `index-has-key`, as `corrected-item`
of the exclusion schema allows today. Source: description, decision 5.

`manifest/1.2.3/constraint-exclusions.json` keeps only the list `cannot-fail` with the two items
that the JSON Schema guarantees: `oscal-profile-req-merge-combine` and
`oscal-unique-resource-base64-filename`. Source: description, decision 6.1. The file and its schema
go to `format: 2`, because the members `excluded` and `corrected` leave the format. The schema
keeps `cannot-fail-item` and drops `excluded-item`, `corrected-item` and `issue`.

1. Alternative: keep `excluded` and `corrected` as empty lists in format 1. Rejected. An empty list
   invites a new item there, and the description, decision 2, makes the ledger the only place of a
   departure. The schema of format 2 makes such an item a failure.

`scripts/departures.ts` exports `constraintExclusions(release, root)`. It reads the ledger and the
exclusion list, and gives an `Exclusions` value with the type of today:

1. `excluded` and `corrected`: the identity of each item with that effect, of each `open` entry
   whose `oscal-release` is the release, in ledger order.
2. `cannot-fail`: the items with that effect of those entries, then the items of the exclusion
   list. Each item of the ledger gets the `reason` of its entry.

`Generator` sets `this.exclusions` from `constraintExclusions` and no longer reads the file
itself. `select()`, the self-tests of `scripts/constraints.ts` and `exclusions:check` keep the
`Exclusions` shape. `scripts/constraint-reference.ts` gets the ids of `excluded` and `corrected`
from `constraintExclusions("1.2.3")`.

`checkItems` of `scripts/check-constraint-exclusions.ts` gets the duplicate rule of [STO-098]: it
fails when two items of the three lists identify the same constraint, and names the constraint.
`Generator.select()` calls `checkItems`, so the generation and `exclusions:check` give the same
failures. `checkItems` owns the rule, because it already owns the identity rules of each item.

### 7. The ledger entries of this change

The implementation writes these entries. Each gets the `status` `open` and the `oscal-release`
`1.2.3`.

| Entry | Effect and constraints | Upstream | Kind |
|---|---|---|---|
| D-001 | `excluded`: `oscal-metadata-action-type-values`, `oscal-metadata-action-system-values` | usnistgov/OSCAL#2301 | `corrects-defect` |
| D-002 | `excluded`: `oscal-inventory-item-hardware-service-software-prop-name-values` | usnistgov/OSCAL#2255 | `corrects-defect` |
| D-003 | `excluded`: `oscal-profile-merge-combine-method-values` | usnistgov/OSCAL#2259 | `corrects-defect` |
| D-004 | `excluded`: `oscal-assesment-part-objective-cardinality` | usnistgov/OSCAL#2291 | `corrects-defect` |
| D-005 | `excluded`: `oscal-assessment-method-id-cardinality` | usnistgov/OSCAL#2059 | `corrects-defect` |
| D-006 | `excluded`: the `allowed-values` of `field:relationship` and of `field:category` of `oscal-mapping-common` | usnistgov/OSCAL#2302 | `corrects-defect` |
| D-007 | `corrected`: `oscal-system-implementation-component-depends-on-link-index`, `oscal-index-system-implementation-component-uuid-service`, `oscal-system-implementation-validation-index` | usnistgov/OSCAL#2303 | `corrects-defect` |
| D-008 | `cannot-fail`: the four `*-datatype-uri-reference` constraints | see below | `restricts` |
| D-009 | none. Requirement `PRR-012` | usnistgov/OSCAL#2259 | `chooses-between-sources` |
| D-010 | none. Requirement `PRR-013` | usnistgov/OSCAL#1663 | `chooses-between-sources` |
| D-011 | none. Requirement `PRR-041` | see below | `restricts` |

One entry per upstream issue keeps the grouping of the exclusion list of today. Each excluded or
corrected constraint is defective by [STO-007] or [STO-089], so the kind is `corrects-defect`.
Source: description, decisions 4 and 5. The implementation searches the issues and discussions
of `usnistgov/OSCAL` and `usnistgov/metaschema` for a report of the gap of D-008. It links the
report that it finds, or sets `none` with the reason. D-009 to D-011 take the departure text that the three `Source:` lines hold today:

1. D-009: `follows` holds the `schema` pointer of the `combine` object of `merge`, which has no
   member. `nist-source` holds the `metaschema` definition of `combine` with its `method` flag, and
   the `nist-requirement` `req-merge-use-first`.
2. D-010: `follows` holds the `url` of the NIST reference output of
   `req-with-parent-controls-none` at the tag `v1.2.3`. `nist-source` holds the `nist-requirement`
   `req-merge-flat`.
3. D-011: `nist-source` holds the `nist-requirement` `req-meta-oscalversion-error`, which says
   SHOULD. The contract makes it a SHALL. The implementation searches for an upstream report as
   for D-008.

The `upstream` values of D-009 and D-010 come from items 3 and 4 of
[issue #254](https://github.com/cairn-proofs/oscal-bindings-specs/issues/254). The
implementation checks each issue before it writes the link. The delta of `profile-resolution`
cuts each of the three `Source:` lines to its first sentence, which points to NIST. Source: the
user chose option A in the review of this change, because Done-when 1 of #264 makes the ledger
the only record. The other profile-resolution departures stay with #254.

The `nist-source` of D-001 to D-007 holds the
`constraint` form of each constraint of the entry. The `difference` and `reason` of each entry
state the defect in the words of the issue, and do not copy NIST text.

### 8. The requirements of a constraint entry

D-001 to D-007 name `CNS-017` and `CNS-018`. A binding gives the result of a departed constraint
through these two requirements: a document or an element meets the manifest when no entry fails
for it. A tool that runs the NIST constraints gives another result there. D-008 names `PRS-017`, and D-009 to D-011 name `PRR-012`, `PRR-013` and `PRR-041`.
Source: description, decision 1 (the result that a tool that follows NIST would not give), and
second decision comment, decision 6.3 (an entry names only `true` requirements of the index).
`contract-store` requirements such as STO-008 are not in the index, so an entry cannot name them.

### 9. The classification file

The file is `openspec/oscal-classification.yaml`, with two members:

```yaml
classification:
  BMB-001: false
  CNS-017: true
missing-source:
  - CNS-017
```

1. `classification`: a mapping from each requirement identifier to `true` or `false`. YAML gives
   a failure for a key that repeats.
2. `missing-source`: a sequence of requirement identifiers, unique, in identifier order.

`scripts/departures.ts` compares the file with the index that `buildIndex` of
`scripts/requirements.ts` gives for the main specs. `requirements:check` already fails when the
committed index differs from that result, so both lists are the same. Source: second decision
comment, decision 2 (the scope is the requirements of `openspec/requirements.json`). The third
decision comment leaves the choice of the list open, and decision 2 of the second comment answers
it.

The Source line check reads each requirement with `parseSpec` of `scripts/spec-ids.ts`. A
requirement has a Source line when a line of its text, after its heading and before its first
scenario, matches `^Source: \S`. A requirement that fills a NIST silence uses the line `Source: NIST
sets no rule.` That form comes from step 4.2 of "Find OSCAL facts" ("Say in the requirement that
NIST sets no rule"). Source: second decision comment, decision 4, which asks for a form that says
that NIST is silent.

### 10. The ratchet list stays

The change keeps the list `missing-source`. The second decision comment, decision 7, keeps the
list when the count of `true` requirements without a Source line is large. 136 requirements of
the index have no Source line (context 10). Among them are the 78 requirements of
`document-parsing`, `constraint-validation`, `reference-resolution`, `serialization` and
`yaml-documents`, which address the parsing, constraints, references and formats of OSCAL. So the
count is several dozen. The 6 `profile-resolution` requirements without a Source line go on the
list too.

The ratchet compares the list with the list at the base ref, as `coverage.ts` does for the `gap`
list: `SPEC_IDS_BASE`, or `HEAD`. The same base gives the check of [STO-096]. The script reads
both files at the base ref with `resolves` and `show` of the `realGit` of `scripts/coverage.ts`, imported as
`realCoverageGit`, and it copies the `[base]` failure text of `coverage.ts`. It does not use
`readBase`, which reads only the coverage and check files. A ref that does
not resolve is a failure. A base ref without the file passes the check, so the pull request that
adds the file passes.

### 11. The report

`npm run departures:write` writes two files:

1. `docs/oscal-departures.json`: `{ "format": 1, "entries": [...] }`. Each entry holds the
   members of the ledger in the order of the table of decision 1, and `capabilities`: the
   capability of each requirement, from the prefix and `openspec/spec-ids.yaml`, unique, in
   identifier order of the first requirement. The entries are in `id` order. The serialization is
   `JSON.stringify(value, null, 2)` and a line feed, as `requirements.ts` writes the index.
2. `docs/oscal-departures.md`, from the JSON file only. It holds, in this order:
   1. A comment line that names the generator and the ledger, and says not to edit the file.
   2. `# Departures from OSCAL`.
   3. `## Summary`: a table with the count of each of the five kinds, a table with the count of
      each of the three statuses (also for a count of 0), and a sentence with the count of
      entries with the `upstream` `none`.
   4. `## By kind`: one row per entry, ordered by the kind order of [STO-093], then `id`.
   5. `## By requirement`: one row per requirement, in identifier order, with a link to each entry
      that names it.
   6. `## By capability`: one row per capability, in name order, with a link to each entry.
   7. `## Entries`: a `### D-NNN` section for each `open` entry, in `id` order.
   8. `## Resolved and retired entries`: a `### D-NNN` section for each other entry, in `id` order.

An entry section lists these members in this order: kind, status, release, requirements, sources,
upstream link or reason, constraint items, difference and reason. Each requirement is a link to
the anchor of the requirement in its spec. For the kind `chooses-between-sources`, the section
states "The contract follows <follows>. A tool that follows <nist-source> gets another result."
It does not say that a source is wrong. Source: first decision comment, item 4. The anchors come
from `github-slugger`, so `### D-001` has the anchor `d-001`.

`npm run departures:check` builds both files in memory, and fails when a committed file is missing
or differs. The failure names the file and says to run `npm run departures:write`.

### 12. The archive leaves out the report

`CONTENTS` gets two entries after `"docs"`: `":(exclude)docs/oscal-departures.json"` and
`":(exclude)docs/oscal-departures.md"`. `git archive` reads them as exclude pathspecs, so the
archive holds every other file of `docs/`. `build-archive.ts` and `verify-release.sh` pass the
strings to `git archive` unchanged, so both give the same paths. The entries are double-quoted
strings, as rule 4 of AGENTS.md requires. Source: fourth decision comment, item 1.

1. Alternative: list each file of `docs/` in `CONTENTS`. Rejected. A new document of `docs/` that
   a shipped spec cites would then stay out of the archive until a person adds it.

A new archive self-test, `STO-104.03`, checks that the archive of `HEAD` holds neither report
file and holds `docs/constraint-manifest.md`.

### 13. The release notes section

`npm run departures:notes -- --out <file>` writes the section of [STO-106]:

1. The base tag: the tags of `realReleaseGit.tags()` on main (`realReleaseGit.onMain`), parsed with
   `parseVersion`, with a precedence below `VERSION`, highest first. A shallow clone is a failure,
   as for `releases:check`.
2. The base ledger: `openspec/oscal-departures.yaml` at the base tag, with `realReleaseGit.show`. `realReleaseGit` is the `realGit` of `scripts/check-releases.ts`. No base
   tag, or no file at it, gives an empty base ledger.
3. The section: `## Departures from OSCAL`, a line that names the base tag (or "no earlier
   release"), then a numbered list in `id` order. A new entry gives "`D-NNN` is new (<kind>,
   <requirements>)." A changed entry gives "`D-NNN`:" and each change: the status from and to, and
   "the difference changed", "the reason changed" or "the upstream changed". An empty list gives
   the sentence "No departure changed."

In `.github/workflows/build.yml`:

1. The `package` job gets a step after "Build the spec artifact", for a candidate only:
   `npm run departures:notes -- --out notes/departures.md`. A step that uploads `notes/` as the
   artifact `release-notes` follows, with `retention-days: 90` and `if-no-files-found: error`.
2. The `promote` job downloads `release-notes` of the same run into `notes-in/`, after the
   download of `spec-artifact`. The step fails with `::error::Run <id> has no release-notes.` when
   the artifact is missing. The step "Create a draft release" appends a blank line and
   `notes-in/departures.md` to `notes.md`.

The `promote` job still runs no npm code, and the step "Verify the artifact" still sees only
`dist/`. Source: first decision comment, items 5.3 and 5.4 (the draft release notes get the
section, and the script needs the release tags), and the comment of the `promote` job (no npm
code).

1. Alternative: a person runs the script and pastes the section into the draft. Rejected. Item 5.3
   puts the section in the draft release notes, and a manual step can be left out.
2. Alternative: the `promote` job runs the script. Rejected. That job signs, and it runs no npm
   code by design.

### 14. The script and the check steps

`scripts/departures.ts` holds the ledger checks, the classification checks, the report generator
and the notes generator. It follows the pattern of the other scripts: exported functions on
in-memory inputs, a `main` that reads the repository, and `--self-test`. Modes:

1. No option: run each check of [STO-092] to [STO-105] that the script owns, and compare the
   report files.
2. `--write`: write the two report files. It writes nothing when a check fails.
3. `--notes --out <file>`: write the notes section.
4. `--self-test`: run the self-tests.

`package.json` gets `departures:check`, `departures:write`, `departures:notes` and
`departures:self-test`. `check:serial` gets `npm run departures:self-test && npm run
departures:check` after `npm run requirements:check`. `departures:notes` is not in `check:serial`,
because it needs the release tags. Source: first decision comment, item 5.4.

### 15. The authoring rules

1. `CONTRIBUTING.md`, "Find OSCAL facts":
   1. Step 4.2 says to write `Source: NIST sets no rule.` and to add a ledger entry of the kind
      `fills-silence`.
   2. Step 4.3.3 says to name the source that the contract follows and the source that it departs
      from in a ledger entry, not in the requirement.
   3. A new step 4.5 says: when the NIST sources disagree or are silent, add a ledger entry in the
      same change, as `openspec/oscal-departures.yaml` describes. Source: description, decision 9.
   4. Step 5.1 says: in a requirement, one `Source:` line that points to NIST. Step 5.3 says: in
      the ledger, the URL of the upstream report. The exclusion list leaves step 5.
2. `openspec/config.yaml`, `context`: after the sentence on "Find OSCAL facts", add "Record each
   departure from OSCAL in `openspec/oscal-departures.yaml`, as that section states. A `Source:`
   line is one line that points to NIST." Source: "Done when" 4 of the description.
3. `AGENTS.md`, the table of "Find your way": change the row of `constraint-exclusions.json` to
   "Constraints that cannot fail by the JSON Schema", and add rows for
   `openspec/oscal-departures.yaml` (yes), `openspec/oscal-classification.yaml` (yes) and
   `docs/oscal-departures.json` and `.md` (no, `npm run departures:write`).
4. `DEVELOPING.md`, `docs/constraint-manifest.md` and `manifest/1.2.3/README.md`: name the ledger
   as the input of the excluded, corrected and departure `cannot-fail` constraints.
   `docs/constraint-manifest.md` and `manifest/1.2.3/README.md` ship in the archive, so they name
   the ledger path as a file of the contract store repository and do not cite a `contract-store`
   requirement (`shipped:check`).

### 16. The sync of the delta spec

The sync puts each new requirement where it cites only requirements above it:

1. STO-092 to STO-096 before STO-007.
2. STO-097 and STO-098 after STO-091, before STO-009.
3. STO-099 after STO-098.
4. STO-100 to STO-105 after STO-087.
5. STO-106 after STO-105.

The sync sets `next` of `STO` in `openspec/spec-ids.yaml` to 107. The profile-resolution delta
replaces the three requirements in place, and changes no identifier.

### 17. The follow-up issue

The implementation opens an issue in this repository, titled "ci: flag ledger entries whose
upstream issue changed state". The body states the five properties of item 3 of the fourth
decision comment and links issue #264. Source: fourth decision comment, item 3 ("MUST create a
new issue").

### 18. Version

`VERSION` becomes `0.13.1+oscal.1.2.3`, a patch increment. The change edits files that ship in the
archive (`CONTENTS` of `scripts/build-archive.ts` lists `manifest` and `docs`):
`manifest/1.2.3/constraint-exclusions.json` goes from format 1 to 2, its schema changes, and
`docs/constraint-manifest.md` and `manifest/1.2.3/README.md` change. [STO-001] says each change to
the artifact is a break, an addition or a fix, and `CONTRIBUTING.md` ("Version", item 2) says the
pull request sets `VERSION`. No required behavior changes, so the change is a fix under
STO-001.05. Decision 6 of issue #264 covers a change that only records an existing departure. It
does not cover a format change to a shipped file, so the two do not conflict. The file is read only
by the store scripts, so format 2 is not a break. The generated constraint manifest and the corpus
do not change. A new `VERSION` also makes the commit a release candidate for `build.yml`. The base
tag of the release notes is `v0.13.0+oscal.1.2.3`, the tag of highest precedence below `VERSION`.

## Error handling

Each failure prints one line to standard error. The line starts with the file and, for a ledger
entry, its `id`. The script then prints the count of failures and exits with 1. A check that
passes prints one `ok` line to standard output and exits with 0. No failure is recoverable inside
the script: the person fixes the input and runs the check again.

| Operation | Failure | Result |
|---|---|---|
| Read the ledger | the file is missing | `openspec/oscal-departures.yaml is missing`. Each later check is skipped |
| Parse the ledger | YAML error or repeated key | the message of `yaml` with line and column. Each later check is skipped |
| Validate the ledger | schema error | `D-NNN: <instancePath> <message>` for each error. The `id` comes from the entry at the index of the path, or `entries/<n>` when the entry has no valid `id`. The rules outside the schema are skipped |
| Resolve a source | 0 or 2 or more matches | `D-NNN: nist-source[<n>] <form> <value> identifies <count> ...` |
| Check constraint items | identity or duplicate failure | the messages of `checkItems`, with the list name and the item |
| Read the classification | missing file, YAML error, wrong type | the file and the message. The Source line and ratchet checks are skipped |
| Build the index | failure of `buildIndex` | its failures. The classification checks are skipped |
| Read the base ref | the ref does not resolve | `[base] SPEC_IDS_BASE "<ref>" does not name a commit` |
| Compare the report | file missing or different | the file, and "Run `npm run departures:write`" |
| Write the report | a check fails | the failures. No file is written |
| Write the notes | shallow clone, git error, or bad ledger at a tag | the message. No file is written, so the `package` job fails and the release has no candidate artifact |
| Generate the manifest | a failure of `constraintExclusions` or `checkItems` | `constraints:write` and `constraints:check` fail with the message, as for an exclusion list failure today |

## Testability

1. Unit self-tests in `scripts/departures.ts`, on in-memory ledgers, classification files, spec
   texts and a fake `Git`: each scenario of STO-092 to STO-106 that items 2 to 4 do not name, and
   STO-008.02 and STO-008.03 (the schema rule of decision 5). Each name starts with the scenario
   identifier and `:`.
2. `scripts/check-constraint-exclusions.ts`: the self-tests of STO-008 and STO-090 move to the
   merged `Exclusions` value, the schema self-tests change to format 2, and STO-098.01 and
   STO-098.02 are new.
3. `scripts/constraints.ts`: new self-tests STO-009.03 (a `retired` entry has no effect) and
   STO-011.03 (the URI constraints are not reportable). STO-097.01 and STO-097.02 check that the
   two kinds of `cannot-fail` items are in their places.
4. `scripts/build-archive.ts`: the self-test of STO-104.03 (decision 12).
5. Integration: `npm run constraints:check`, `corpus:check` and `evaluator:corpus:check` pass with
   no change to `manifest/1.2.3/constraints.json` or `corpus/`. That shows that the ledger gives
   the generator the same input as the exclusion list of format 1.
6. The two workflow steps of decision 13 run only on `main`. The self-test of `--notes` covers the
   script. A person checks the first draft release after the merge (workflow follow-up of
   `tasks.md`).

## Risks / Trade-offs

1. [The 189 classifications are judgments, and a wrong `false` hides a requirement from the
   Source line check.] → The rule of [STO-100] sets `true` for a silence too, so a doubt resolves
   to `true`. The pull request lists the `false` requirements for review.
2. [The exclude pathspec form is new in `CONTENTS`.] → The self-test of decision 12 runs `git
   archive` with `CONTENTS`, and `verify-release.sh` uses the same strings at each tag.
3. [The `promote` job depends on a second artifact.] → The step fails with a clear message, and
   the remedy is the same as for a missing `spec-artifact`: merge a new commit.
4. [A person adds a constraint departure to the exclusion list out of habit.] → Format 2 has no
   list for it, so `exclusions:check` fails.

## Migration Plan

1. One pull request carries the ledger, the format 2 exclusion list, the classification file, the
   report and the documents. `constraints:check` shows that the manifest does not change.
2. Rollback: revert the pull request. No release ships the report, and the archive changes only in
   the exclusion list, its schema and the two shipped documents.

[STO-008]: specs/contract-store/spec.md#requirement-sto-008-the-departure-ledger-names-each-defective-constraint-with-its-issue
[STO-090]: specs/contract-store/spec.md#requirement-sto-090-the-departure-ledger-names-each-corrected-constraint-with-its-issue
[STO-093]: specs/contract-store/spec.md#requirement-sto-093-the-kind-of-an-entry-says-how-the-contract-departs
[STO-096]: specs/contract-store/spec.md#requirement-sto-096-the-identifier-of-a-ledger-entry-is-permanent
[STO-097]: specs/contract-store/spec.md#requirement-sto-097-a-constraint-item-states-the-effect-of-a-departure-on-one-constraint
[STO-098]: specs/contract-store/spec.md#requirement-sto-098-no-two-constraint-items-name-the-same-constraint
[STO-099]: specs/contract-store/spec.md#requirement-sto-099-each-source-of-a-ledger-entry-that-the-store-holds-resolves
[STO-100]: specs/contract-store/spec.md#requirement-sto-100-each-requirement-of-the-index-has-a-classification
[STO-103]: specs/contract-store/spec.md#requirement-sto-103-an-open-ledger-entry-names-only-requirements-that-oscal-defines
[STO-106]: specs/contract-store/spec.md#requirement-sto-106-the-draft-release-notes-list-the-changed-departures
[STO-007]: ../../specs/contract-store/spec.md#requirement-sto-007-a-constraint-that-cannot-work-as-written-is-defective
[STO-089]: ../../specs/contract-store/spec.md#requirement-sto-089-an-index-has-key-constraint-whose-key-keeps-the-fragment-prefix-is-defective
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
