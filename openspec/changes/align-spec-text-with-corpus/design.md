# Design

## Context

See [proposal.md, "Why"](proposal.md#why). These facts of the repository shape the design. Each
count is from `main` at commit `6e294e7`:

1. PRS-008 says "each fraction digit" (`openspec/specs/document-parsing/spec.md`, line 231).
   SER-005 says "SHALL write the value that [PRS-008] keeps", and then "MAY add or remove trailing
   zeros of the fractional seconds" (`openspec/specs/serialization/spec.md`, lines 81 and 82).
2. `docs/canonical-json.md`, "Datetimes", bases the datetime types of OSCAL on `xs:dateTime`. Its
   normalization removes the trailing zeros of the fractional seconds, and keeps each other
   fraction digit and the offset.
3. FAC-007 returns a datetime "as [PRS-008] keeps it" and orders the values by instant. The
   `assessment-period` runner of `corpus/1.2.3/README.md` normalizes each bound by the canonical
   form before it compares the bound with `expected-period`.
4. `corpus/1.2.3/README.md` (line 359) requires that the validity check returns true for each
   `round-trip` input. The case `round-trip/oscal-version-no-major` is a `round-trip` case, and
   its `requirements` are `["PRS-026.04"]`. PRS-026 has the scenarios PRS-026.01 to PRS-026.06.
5. SRF-016 has the scenarios SRF-016.01 to SRF-016.06. `openspec/scenario-checks.yaml` gives
   SRF-016.06 the `by-design` reason "The rule applies to the features of a binding, which no store
   script can observe."
6. `openspec/spec-ids.yaml` retires no scenario of PRS-026 or SRF-016. It retires PRS-008.01 only.
7. `openspec/requirements.json` holds the `id`, the `capability` and the `title` of each
   requirement. This change keeps each title.
8. `npm run coverage:check` prints `955 scenarios: 856 checked, 99 by-design, 0 gap`. No tracked
   file outside `openspec/changes/archive/` and `.agents/tasks/` holds one of these counts.
9. `VERSION` is `0.14.0+oscal.1.2.3`, and the latest release tag is `v0.13.0+oscal.1.2.3`.
10. The body of the GitHub release `v0.13.0+oscal.1.2.3` still holds the three errors that
    [#307] lists in "Workflow follow-up". The follow-up of the archived change
    `2026-12-22-prr-041-prs-027-edges` edits the same body for [#298], which is open.

## Goals / Non-Goals

**Goals:**

1. The rules of the three delta specs: [document-parsing](specs/document-parsing/spec.md),
   [serialization](specs/serialization/spec.md) and [binding-surface](specs/binding-surface/spec.md).
2. A check for each new scenario, so that `npm run coverage:check` passes with 0 gap.

**Non-Goals:**

1. A change to a corpus input, an expected output or a store oracle. No result changes.
2. A change to FAC-007 (D1).
3. The release notes of `v0.13.0+oscal.1.2.3`. They are the body of a GitHub release, not a file
   of this repository. They go in `## Workflow follow-up` of `tasks.md`.

## Decisions

### D1. PRS-008 and SER-005 both change

PRS-008 keeps "each significant fraction digit", and defines the term. A fraction digit is
significant when it or a later fraction digit is not zero. SER-005 keeps "SHALL write the value
that [PRS-008] keeps", and adds "It SHALL NOT convert the datetime to another offset, and SHALL NOT
remove or round a significant fraction digit." Source: [#307], item 1, which takes both fixes of
[#294]. The disposition of [#294] recommends the SER-005 fix and accepts the PRS-008 fix, so the
two sources agree.

With both fixes, the trailing zero of `.120` is not a digit that PRS-008 keeps, so the MAY of
SER-005 is no exception to a SHALL. The new SER-005 sentence is the SHALL that SER-005.01 and
SER-005.03 test. The title of PRS-008 stays, so its anchor and its entry in
`openspec/requirements.json` stay (Context item 7).

The term "significant" adds no departure from OSCAL. In `xs:dateTime`, a trailing zero of the
fractional seconds does not change the value (Context item 2), so
`openspec/oscal-departures.yaml` and `openspec/oscal-classification.yaml` do not change.

FAC-007 does not change. A trailing zero does not change an instant, and the corpus runner
normalizes each bound before the comparison (Context item 3).

The description of SER-005 is 446 characters, and the one of PRS-008 is 266. Both are under the
limit of 500 of `openspec validate --strict`.

### D2. The validity check of `abc` is scenario PRS-026.07

The new scenario goes in PRS-026, after PRS-026.05, which states the validity check of another
major version. Source: [#307], item 2, allows PRS-026 or ERR-002, and PRS-026 already holds the
other validity check scenario of the version rule.

The case `round-trip/oscal-version-no-major` cites PRS-026.07 next to PRS-026.04. A binding runner
already runs the validity check on it and requires true (Context item 4). `npm run corpus:check`
already proves that its input passes the schema validator and the constraint manifest. So the case
is the check of the scenario, and no new case is necessary. `npm run corpus:write` then writes `PRS-026.07` in
the "Requirements" line of `oscal-version-no-major.json` in `corpus/1.2.3/documents/valid/README.md`.

### D3. SRF-016.07 states that the binding does not conform, with a `by-design` reason

SRF-016.07: the binding offers no resolver, the index entry of REF-012 has `conditional` `true`, and
the record gives REF-012 `not-implemented`. Then the binding does not conform. Source: [#307], item
3, allows "not valid" or a reason why no store script can observe the rule, and the disposition of
[#297] asks for a `by-design` reason. The disposition of a sub-issue wins over [#307].

The THEN step says "the binding does not conform", as SRF-016.06 does, and not "the record is
invalid". The record schema and the generated checker cannot know which features a binding offers,
so no check of the record can find this fault. `openspec/scenario-checks.yaml` gives SRF-016.07
the reason of SRF-016.06. SRF-016 keeps its text.

### D4. The sync, the ledger, the coverage and the version

1. The sync replaces the blocks of PRS-008 and PRS-026 in `openspec/specs/document-parsing/spec.md`,
   of SER-005 in `openspec/specs/serialization/spec.md` and of SRF-016 in
   `openspec/specs/binding-surface/spec.md` with the delta blocks. No requirement is new, so
   `next` of `PRS`, `SER` and `SRF` stays. PRS-026.07 and SRF-016.07 take the number after the
   highest live scenario, and the ledger retires no scenario (Context item 6). So
   `openspec/spec-ids.yaml` does not change.
2. `npm run requirements:write` runs after the sync and changes no file (Context item 7).
3. `npm run coverage:write` runs after the case and the `by-design` entry. Then
   `npm run coverage:check` prints `957 scenarios: 857 checked, 100 by-design, 0 gap`. No other
   file holds the counts (Context item 8).
4. `VERSION` stays `0.14.0+oscal.1.2.3` (Context item 9). Source: CONTRIBUTING.md, "Version",
   item 2: changes between two releases share one increment, and this change adds scenarios with
   no break.

### D5. The release notes of `v0.13.0+oscal.1.2.3`

The follow-up makes the three corrections of [#307], "Workflow follow-up". The disposition of
[#295], item 2, also names upgrade note 3.1 for the conditions of PRS-027, and the sub-issue wins,
so the follow-up corrects that note too. The edit is one edit of the body, with the open follow-up
of [#298] (Context item 10). Source: the dispositions of [#295] and [#297] ask for one edit with
[#298].

## Risks / Trade-offs

1. [A reader of PRS-008 thinks that a kept trailing zero is a fault] → PRS-008 requires the
   significant digits only. SER-005 permits trailing zeros. A binding that keeps them conforms,
   and the canonical form removes them before each comparison.
2. [No store check finds a `not-implemented` status for a feature that the binding does not
   offer] → SRF-016.07 states the fault. The `by-design` reason records that no store script can
   observe it. The same holds for SRF-016.06.

## Testability

1. Integration: `npm run corpus:check` proves that the input of `round-trip/oscal-version-no-major`
   passes the schema validator, which adds the fault of PRS-026, and the constraint manifest. So
   the input is conformant, and the validity check of ERR-002 returns true. A binding runner runs
   the validity check on the case and requires true (Context item 4).
2. Coverage: `npm run coverage:check` proves that PRS-026.07 has a corpus case and that SRF-016.07
   has a `by-design` reason.
3. Text: `npm run spec-ids` and `npm run validate` check the identifiers, the citations and the
   length of each description in the main specs after the sync.

[#294]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/294
[#295]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/295
[#297]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/297
[#298]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/298
[#307]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/307
