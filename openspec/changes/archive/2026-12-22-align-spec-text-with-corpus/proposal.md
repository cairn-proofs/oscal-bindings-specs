# Proposal

## Why

The spec text of three requirements does not say what the corpus and the other requirements
already expect ([#307]). The text of SER-005 and PRS-008 contradicts itself for a trailing zero of
the fractional seconds ([#294]). No scenario states that the validity check returns true for a
document whose `oscal-version` has no major number ([#295]). No scenario states the result when a
binding that does not offer a feature gives its conditional requirement `not-implemented`
([#297]). No corpus result changes.

## What Changes

1. PRS-008 keeps each significant fraction digit of a datetime, and states that a trailing zero of
   the fractional seconds is not significant. Source: [#307], item 1.
2. SER-005 states again, with a SHALL, that serialization does not convert the offset of a
   datetime and does not remove or round a significant fraction digit. The equivalent forms of
   its MAY sentence stay. Source: [#307], item 1, and the disposition of [#294].
3. PRS-026 gets the scenario PRS-026.07: the validity check of a valid catalog whose
   `oscal-version` is `abc` returns true. The corpus case `round-trip/oscal-version-no-major`
   cites it. Source: [#307], item 2.
4. SRF-016 gets the scenario SRF-016.07: a binding that does not offer a resolver and gives
   REF-012 the status `not-implemented` does not conform. `openspec/scenario-checks.yaml` gives it
   a `by-design` reason. SRF-016 keeps its SHALL. Source: [#307], item 3, and the disposition of
   [#297].
5. The body of the GitHub release `v0.13.0+oscal.1.2.3` gets the corrections that [#307] lists in
   "Workflow follow-up". The body is not a file of this repository, so this is a follow-up step of
   the workflow and not a task.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-parsing`: the text of PRS-008, and the new scenario PRS-026.07.
2. `serialization`: the text of SER-005.
3. `binding-surface`: the new scenario SRF-016.07.

## Impact

1. Specs: `openspec/specs/document-parsing/spec.md`, `openspec/specs/serialization/spec.md` and
   `openspec/specs/binding-surface/spec.md`.
2. Generated records: `openspec/requirements.json` and `openspec/coverage.json`.
3. Corpus: the `requirements` of one case in `corpus/1.2.3/cases.json`. No input, expected output
   or result changes.
4. `openspec/scenario-checks.yaml`: one `by-design` entry.
5. Bindings: no binding result changes. FAC-007 returns a datetime "as PRS-008 keeps it" and
   compares by instant, so it does not change. `VERSION` stays `0.14.0+oscal.1.2.3`.

[#294]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/294
[#295]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/295
[#297]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/297
[#307]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/307
