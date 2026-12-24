# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. schema-versioning, binding-surface and backmatter-builders have `implemented-by` `binding` in
   `openspec/spec-ids.yaml`. contract-store has `implemented-by` `contract-store`. `next` is 10 for
   `VER`, 25 for `SRF`, 6 for `BMB` and 125 for `STO`. The ledger retires no scenario of VER-001 to
   VER-007, SRF-004, SRF-015, SRF-016, SRF-021 or BMB-001 to BMB-005.
2. OpenSpec rejects a MODIFIED block that omits a scenario of the main spec. `openspec validate
   tenet-audit-t6 --strict` reports the error for a VER-002 block without VER-002.01. A rule of
   `openspec/config.yaml` says that a scenario of a kept requirement is removed by hand in a step
   after the archive. The archived change `2026-12-23-tenet-audit-t4` removed GEN-005.02 to
   GEN-005.04 in such a step.
3. `openspec validate --strict` fails for a requirement description longer than 500 characters.
   Today STO-003 has 495 characters, SRF-016 has 492, STO-057 has 498 and BMB-003 has 488.
4. Two rules of `openspec/config.yaml` apply to a binding spec: it does not cite a requirement of
   a contract-store capability, and it does not use a term that only such a requirement defines.
   `npm run shipped:check` enforces the first rule on the files of the spec archive (STO-067).
5. `openspec/traceability.schema.json` requires `format`, `pin`, `operations`, `requirements` and
   `badge`, gives `format` the value 2, and requires `pin.archive` to match `^https://`. It allows
   no other member of `pin`.
6. The `promote` job of `.github/workflows/build.yml` runs for a `v*` tag. It fails when the tag
   is not `v` followed by `VERSION`, and it attaches the archive
   `oscal-bindings-specs-<VERSION>.tar.gz` and `SHA256SUMS` to a draft release. No script in
   `scripts/` runs that job.
7. SRF-004 is the only requirement of binding-surface that defines the requirement index, with the
   path `openspec/requirements.json`. SRF-016 and its scenarios use "the index".
8. The NIST statement `versioning-and-branching.md` at the tag `v1.2.3` of `usnistgov/OSCAL` says:
   "increment the: MAJOR version when an incompatible model change is made". It also says that in
   rare cases a PATCH release can contain an incompatible model change.
9. These files cite an identifier that this change retires or whose rule moves:
   1. `scripts/traceability.ts`: the comment `(SRF-004)` and the self-tests that start with
      `SRF-004.01`, `SRF-004.02` and `SRF-004.03`. `templates/binding/bin/check-binding.mjs` is the
      bundle of these tests.
   2. `scripts/requirements.ts`: the self-tests that start with `SRF-021.01:` and `SRF-021.02:`.
   3. `scripts/check-corpus.ts`: a comment that cites BMB-005.
   4. `scripts/reference-resolver.ts`: a comment that cites VER-007 for one result for every
      binding.
   5. `corpus/1.2.3/cases.json`: `build-hash/wrong-length` cites BMB-005.01, and
      `build-resource/duplicate-rlink-href` cites BMB-005.02. The notes of
      `resolve-import/hash-algorithm-unsupported` and `resolve-import/hash-matches-and-unsupported`
      cite VER-007.
   6. `CONTRIBUTING.md`, `openspec/config.yaml`, `templates/binding/AGENTS.md` and STO-057 cite
      SRF-004. `templates/binding/AGENTS.md` also cites SRF-021.
   7. `AGENTS.md` links VER-005 by the anchor of its title. STO-004 cites VER-005 for the release
      tag.
10. Today `npm run requirements:check` prints `185 requirements`, `npm run coverage:check` prints
    `960 scenarios: 866 checked, 94 by-design, 0 gap`, and `npm run corpus:check` prints
    `598 cases`. `VERSION` is `0.14.0+oscal.1.2.3`, and the latest release tag is
    `v0.13.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Each rule of the four capabilities has one statement, in the capability that implements it.
2. Each retired identifier has a ledger entry that a binding can follow.
3. No tracked file outside the ledger and `openspec/changes/` names an identifier that this change
   retires.

**Non-Goals:**

1. No check changes what it checks. No expected output, input document, schema, manifest,
   evaluator file or workflow changes.
2. PRS-004 and PRS-026 keep their text. PRS-026 cites the active release of VER-002. PRS-004 cites
   the vendored schema release of VER-002. VER-002 no longer says "vendored", and its active
   release is still the release whose schema PRS-004 means.
3. STO-002 keeps its rules on compatible and new major OSCAL releases.

## Decisions

### D1: STO-125 holds the archive and tag rule

Decision: the new requirement "STO-125 Each release of the spec artifact is a tagged archive"
says that the contract store distributes each release as a tagged archive. The tag is `v`
followed by the artifact version. Source: #253, item 1, and the analysis on #253. The analysis
makes the rule a new contract-store requirement, because no contract-store requirement states the
tag form.

1. STO-125.01 states the tag of a release and the archive that the release holds. STO-125.02
   states that a tag that differs from the version makes no release. Both have the `by-design`
   reason "The release job of `.github/workflows/build.yml` checks the tag, and no store script
   runs that job." Source: Context item 6, and the rule of `openspec/scenario-checks.yaml` that a
   new scenario needs a corpus case, a self-test or a `by-design` reason.
2. The sync puts STO-125 between STO-003 and STO-004, because STO-004 cites it. Source: the rule of
   `openspec/config.yaml` that a requirement cites only requirements above it.
3. STO-004 cites STO-125 in place of VER-005 for the release tag.

### D2: VER-005 keeps the pin rule

Decision: VER-005 says that a binding pins the archive by a recorded content hash and verifies the
hash before use. Its title becomes "A binding pins the spec artifact by its content hash". Its two
scenarios stay without a change. Source: the analysis on #253, which keeps this rule in VER-005.
The old title names distribution, which is the rule of STO-125. VER-005 does not cite STO-125
(Context item 4).

### D3: VER-002 keeps one active release, and VER-002.01 leaves after the archive

Decision: VER-002 says that a binding has exactly one active OSCAL release at a time, records it
and lets a consumer read it. Its title becomes "A binding has exactly one active OSCAL release".
The sentences on generation from a vendored release, on the explicit identifier and on "the
vendored release and earlier" leave. Source: #253, item 2, and the analysis on #253, which keeps
the recorded release for PRS-004 and drops "the vendored release and earlier".

1. VER-002.01 tests the explicit identifier, which is the build mechanism. The delta keeps it
   without a change, and it leaves the main spec after the archive, in the same pull request.
   Source: Context item 2.
2. VER-002.02 stays without a change.

### D4: The corpus rule of VER-007 moves to STO-003

Decision: STO-003 gets the sentence "The corpus states one expected result for every binding."
VER-007 loses that sentence and keeps its other rules and its scenario. Source: the analysis on
#253, which moves only this rule.

1. STO-003 loses the sentence "A binding MAY pin a spec artifact of the contract store." With the
   new sentence, the description would have 552 characters (Context item 3). The removed sentence
   grants a binding a permission in a requirement that applies to the contract store, and VER-005
   already requires a binding to pin. So no rule changes. Source: the 500-character rule and
   VER-005.
2. The notes of the two `resolve-import` cases of Context item 9.5 lose the citation
   "(VER-007)". A shipped file cannot cite STO-003 (Context item 4), and VER-007 no longer states
   the rule. The comment in `scripts/reference-resolver.ts` cites STO-003, because a script is not
   in the archive.

### D5: VER-001 keeps the namespace rule and points to NIST

Decision: VER-001 loses the sentence "OSCAL is backward-compatible within a major version, so one
binding set covers every producer of that major line." It gets the sentence "OSCAL increments the
MAJOR version for an incompatible model change", with a link to
`https://github.com/usnistgov/OSCAL/blob/v1.2.3/versioning-and-branching.md`. Its title and its two
scenarios stay. Source: the decision on #253, which keeps the rule without its claim and points to
the NIST statement (Context item 8).

1. The link names the tag `v1.2.3`, not `main`. Source: CONTRIBUTING.md, "Find OSCAL facts", which
   says to read and cite a NIST source at the release that the store vendors.
2. The text has no `Source:` line, and VER-001 keeps the value `false`. The rule of one namespace
   for each major version is a rule of the contract, not of OSCAL. Source: STO-100 and STO-101.

### D6: SRF-015 points to the schema and holds the scenarios of SRF-021

Decision: SRF-015 says that the record conforms to `openspec/traceability.schema.json` of the
pinned version. It keeps two facts: `VERSION` of the archive that `pin.sha256` fixes gives the
version, and `pin.sha256`, not the URL in `pin.archive`, fixes the content. The sentences that list
the members and their content leave, because the schema states them (Context item 5). The title
becomes "The traceability record conforms to the traceability schema". Source: #253, item 4, and
the analysis on #253.

1. SRF-021 retires with `replaced_by` SRF-015. SRF-021.01 moves to SRF-015.03 and SRF-021.02 moves
   to SRF-015.04, each with its text.
2. The self-tests in `scripts/requirements.ts` that start with `SRF-021.01:` and `SRF-021.02:`
   start with `SRF-015.03:` and `SRF-015.04:`.

### D7: SRF-004 folds into SRF-016

Decision: SRF-004 retires with `replaced_by` SRF-016. SRF-016 states the rule of SRF-004 in one
edit: "An identifier that an operation entry cites MUST name a requirement in the index and MUST
have the status `implemented`." replaces "A requirement that an operation entry cites MUST be
`implemented`.", and the sentence "A status is `implemented`, `not-implemented` or `not-offered`."
leaves, because the traceability schema states the values. The description then stays under 500
characters (Context item 3). SRF-004.02 moves to SRF-016.08 with the title "Retired requirement is
not in the index" and its text. SRF-004.01 and SRF-004.03 retire with SRF-004 on purpose, because
SRF-016.02 and SRF-016.08 hold the same rule. Source: #253, item 5, and the analysis on #253, which
folds SRF-004 into SRF-016 and moves the retired-identifier scenario.

1. The Purpose of binding-surface gets the sentence "The requirement index is the file
   `openspec/requirements.json` of a spec artifact version." SRF-016 needs the term (Context item
   7), and its description has no room for it (Context item 3). The Purpose already defines the
   other terms of the capability.
2. STO-057 item 2 becomes "A contract requirement identifier is not in the index of [SRF-016]."
   The description then has 493 characters.
3. In `scripts/traceability.ts`, the self-test `SRF-004.02 …` starts with `SRF-016.08`. The
   self-tests `SRF-004.01 …` and `SRF-004.03 …` start with `record-contract:` in place of the
   identifier, as the self-test `record-local: …` does. The comment `(SRF-004)` becomes
   `(SRF-016)`. `npm run templates:write` regenerates the bundle.
4. `CONTRIBUTING.md`, `openspec/config.yaml` and `templates/binding/AGENTS.md` cite SRF-016 in
   place of SRF-004. `CONTRIBUTING.md` replaces the link definition of SRF-004 with
   `[SRF-016]: openspec/specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record`.
   The edit of `openspec/config.yaml` changes only that citation.

### D8: Each builder states the constraint manifest rule

Decision: BMB-001, BMB-002 and BMB-003 each say that input is invalid when the element that the
builder gives does not meet the constraint manifest of [CNS-018]. BMB-005 retires without
`replaced_by`, because three requirements hold its rule. BMB-005.01 moves to BMB-001.05 and
BMB-005.02 moves to BMB-003.04, each with its text. Source: the decision on #253, which gives each
builder requirement the rule for its own element.

1. BMB-001 loses the sentence "The algorithm MAY be given as the named algorithm or as its string
   form". The builder accepts "each algorithm that the schema accepts, also one that OSCAL does not
   name". Source: #253, item 6, which makes the form of the argument the idiom of the binding.
   BMB-001.02 and BMB-001.04 stay, because each binding accepts an algorithm string that the schema
   accepts.
2. BMB-003 loses "for inclusion in a back-matter resource list", and "an invalid item where a list
   is given" becomes "an invalid list item". With the new rule, the description then has 495
   characters (Context item 3). Neither edit changes a rule. Source: the 500-character rule.
3. In `corpus/1.2.3/cases.json`, `build-hash/wrong-length` cites BMB-001.05 and
   `build-resource/duplicate-rlink-href` cites BMB-003.04. The comment in `scripts/check-corpus.ts`
   cites BMB-001, BMB-002 and BMB-003.

### D9: Ledger entries

The sync commit appends these `retired` entries to `openspec/spec-ids.yaml`, and sets `next` of
`STO` to 126. The other `next` numbers do not change. SRF-004.01 and SRF-004.03 need no entry,
because `scripts/check-spec-ids.ts` treats a scenario of a retired requirement as retired.

| Identifier | `replaced_by` | Reason |
|---|---|---|
| SRF-004 | SRF-016 | SRF-016 requires an identifier that an operation entry cites to name a requirement in the index, so it holds the rule. |
| SRF-004.02 | SRF-016.08 | The scenario moved to SRF-016. |
| SRF-021 | SRF-015 | The traceability schema requires an https URL, and SRF-015 states that the hash fixes the content. |
| SRF-021.01 | SRF-015.03 | The scenario moved to SRF-015. |
| SRF-021.02 | SRF-015.04 | The scenario moved to SRF-015. |
| BMB-005 | None | BMB-001, BMB-002 and BMB-003 each state the rule for their own builder. |
| BMB-005.01 | BMB-001.05 | The scenario moved to BMB-001. |
| BMB-005.02 | BMB-003.04 | The scenario moved to BMB-003. |

The step after the archive adds VER-002.01 without `replaced_by`, with the reason "The scenario
tested how a binding selects its release when it builds, which no consumer of a binding can
observe."

### D10: Index, classification, scenario checks, corpus and coverage

1. `openspec/oscal-classification.yaml` loses SRF-004, SRF-021 and BMB-005. Each has the value
   `false`, so `missing-source` and the departure report do not change.
2. `npm run requirements:write` removes SRF-004, SRF-021 and BMB-005 and writes the new titles of
   VER-002, VER-005 and SRF-015. STO-125 is not in the index, because contract-store has
   `implemented-by` `contract-store`. `npm run requirements:check` then prints `182 requirements`.
3. `openspec/scenario-checks.yaml` gets the `by-design` entries of D1 item 1.
4. The change removes 7 scenarios and adds 7. BMB-001.05 and BMB-003.04 keep the corpus cases, and
   SRF-015.03, SRF-015.04 and SRF-016.08 keep the self-tests, of the scenarios that they replace.
   The self-tests of SRF-004.01 and SRF-004.03 stay and check no scenario. After the sync,
   `npm run coverage:check` prints `960 scenarios: 864 checked, 96 by-design, 0 gap`. After the
   step after the archive, it prints `959 scenarios: 864 checked, 95 by-design, 0 gap`.
5. The corpus inputs do not change, and the generated corpus indexes do not list the cited
   scenarios of the changed cases. So `npm run corpus:write` changes no file.

### D11: The Purpose of schema-versioning

Decision: in the Purpose of `openspec/specs/schema-versioning/spec.md`, "records the exact vendored
release" becomes "records its one active OSCAL release". Source: the OpenSpec instructions, which
say that a delta cannot change a Purpose, and D3, which removes the vendored release from VER-002.

### D12: The sync is by hand

Decision: the build copies each block of the delta specs into the main specs by hand. A dry run of
the archive in a scratch copy then reports that the specs are in sync. Source: the precedent of the
archived changes `2026-12-23-tenet-audit-t4` and `2026-12-23-tenet-audit-t5`. The ledger, index,
classification, scenario checks, corpus, scripts, documents and coverage edits go in the same
commit, because each check fails on a state between them.

### D13: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2, and
#253, which puts the change in the same release as the other tenet audit changes. The latest
release is `v0.13.0+oscal.1.2.3`, so `VERSION` already holds the minor increment, a break under
major version zero.

## Risks / Trade-offs

1. [Risk] A binding traceability record cites SRF-004, SRF-021 or BMB-005. → The ledger gives a
   reason, and a `replaced_by` where one requirement holds the rule (D9). The pin-move issue of the
   next release lists them.
2. [Trade-off] VER-002.01 stays in the main spec between the archive and the step after it. → The
   step is in the same pull request, so no release holds it.
3. [Trade-off] SRF-015 no longer lists the members of the record. → The schema is in the archive,
   and a binding validates its record against it.

## Migration Plan

A binding needs no code change. A binding traceability record that cites SRF-004 cites SRF-016,
and a record that cites SRF-021 cites SRF-015. A record that cites BMB-005 cites BMB-001, BMB-002
or BMB-003. The pin-move issue of the next release names these items:

1. The retired requirements, the moved scenarios and the retired scenario VER-002.01.
2. The new titles of VER-002, VER-005 and SRF-015.
3. The new text of VER-001, VER-002, VER-005, VER-007, SRF-015, SRF-016, BMB-001, BMB-002 and BMB-003.

## Error handling and testability

The change edits specs, the ledger, generated indexes, corpus citations and notes, self-test names,
comments and documents. No operation of a script gets a new failure condition. The checks that the
tasks run are the existing checks: `openspec validate`, `npm run validate`, `npm run spec-ids`,
`npm run requirements:check`, `npm run requirements:self-test`, `npm run traceability:self-test`,
`npm run templates:check`, `npm run departures:check`, `npm run corpus:check`,
`npm run coverage:check`, `npm run shipped:check`, `npm run typecheck`, `npm run lint`,
`npm run version:check` and `npm run releases:check`.
