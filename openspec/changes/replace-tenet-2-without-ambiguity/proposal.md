# Proposal

## Why

[Issue #240](https://github.com/cairn-proofs/oscal-bindings-specs/issues/240) states that tenet 2
of the contract tenets has three phrases with two possible meanings:

1. "Observable results" does not say who observes them.
2. "Leaves the means to the binding" does not say if the shape of an operation is a means.
3. "Forces no structure on a binding" conflicts with [SRF-003], [SRF-015] and [SRF-021], which
   require one traceability record with a fixed schema in each binding.

The audit of the requirements in
[issue #238](https://github.com/cairn-proofs/oscal-bindings-specs/issues/238) applies tenet 2. Thus
this change must merge before the change for #238.

## What Changes

1. Tenet 2 in `README.md` gets the proposed text of issue #240. The other four tenets do not
   change.
2. Tenet 2 in the `context` of `openspec/config.yaml` gets the same text. `npm run tenets:check`
   fails when the two lists differ.
3. The tenets section of `README.md` gets the heading `## Tenets` in place of
   `## Contract tenets`, and the intro sentence "The project has five tenets. They state the
   purpose of the contract and act as tie-breakers and decision aids." Source: the user's uncommitted
   edit of `README.md` and the user's answer "2" in the workflow of this change, which chose the
   rename and the edit of [STO-088] (item 5). The working tree of `README.md` holds these edits already, together with a move of
   the section `## Formally verified constraints`. The change keeps all of these edits.
4. The heading rename is in scope because the repository is not correct without the work that
   follows it. The section in `openspec/config.yaml`, `scripts/check-tenets.ts`, `AGENTS.md` and
   `DEVELOPING.md` get the new heading, anchor or intro sentence.
5. [STO-088] names the heading of the section. Issue #240 excludes changes to requirements (Scope,
   item 2). This change makes one requirement edit, because the user chose the heading
   `## Tenets`: [STO-088] and the body of [STO-088.03] name `## Tenets`. The rule and the scenario
   headings do not change.
6. No other requirement changes. The audit of the requirements stays in issue #238.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: [STO-088] and [STO-088.03] name the heading `## Tenets`.

## Impact

1. `README.md`: the text of tenet 2. The user's edits of the heading, the intro sentence and the
   section order stay.
2. `openspec/config.yaml`: the heading, the intro sentence and the text of tenet 2 in `context`.
3. `scripts/check-tenets.ts`: the heading that the check finds, and its doc comment.
4. `AGENTS.md`: the link to the tenets uses the anchor `#tenets`.
5. `DEVELOPING.md`: the item "Tenets." names the heading `## Tenets`.
6. `openspec/specs/contract-store/spec.md`: [STO-088], at the sync.
7. Release archive and bindings: none change. `CONTENTS` in `scripts/build-archive.ts` holds none
   of these files, and the change adds no identifier to `openspec/spec-ids.yaml`. `VERSION` stays
   the same, and no pin-move issue follows.

[SRF-003]: ../../specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[SRF-015]: ../../specs/binding-surface/spec.md#requirement-srf-015-the-traceability-record-holds-the-pin-the-statuses-the-badge-and-a-corpus-result
[SRF-021]: ../../specs/binding-surface/spec.md#requirement-srf-021-the-pin-names-the-archive-by-the-url-of-its-release-asset
[STO-088]: specs/contract-store/spec.md#requirement-sto-088-the-contract-store-publishes-its-tenets-in-the-readme-and-in-the-openspec-config
[STO-088.03]: specs/contract-store/spec.md#scenario-sto-08803-missing-section-fails
