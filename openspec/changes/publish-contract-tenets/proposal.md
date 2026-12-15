# Proposal

## Why

[Issue #176](https://github.com/cairn-proofs/oscal-bindings-specs/issues/176) asks for the tenets
of the contract in writing. The tenets state the purpose of the contract, and they are the
tie-breakers when a decision is unclear. No file of the store holds them. The
[decision comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/176#issuecomment-7719514160)
gives the five tenets and the two places where they go. The
[scope comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/176#issuecomment-7720072694)
limits this change to their publication. The audit of the specs against the tenets moves to
[issue #238](https://github.com/cairn-proofs/oscal-bindings-specs/issues/238).

## What Changes

1. `README.md` gets the section `## Contract tenets`. It holds the five tenets as the decision
   comment words them, with its two sentences about their purpose and their order. The section
   is for the community.
2. The `context` of `openspec/config.yaml` gets the same section, with the same heading and the
   same text, so that each authoring agent reads the tenets.
3. [STO-088] is a new requirement in `contract-store`. The contract store checks fail when the two
   sections differ, or when one of the two files has no such section.
4. The new script `scripts/check-tenets.ts` applies [STO-088]. `npm run tenets:check` and
   `npm run tenets:self-test` run it, and both are steps of `npm run check`.
5. `AGENTS.md` gets one line that links to the section in `README.md`. It does not copy the
   tenets, and the check of [STO-088] does not read `AGENTS.md`. It is a
   convention, not a requirement. Source: the user decision for this change. `AGENTS.md` points
   to rule sources and does not copy them.
6. No requirement is audited or rewritten. `VERSION` stays the same (`0.13.0` is not yet
   released). The sync changes `openspec/spec-ids.yaml`, which the release archive holds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: [STO-088] is new, with three scenarios. The requirement does not cover `AGENTS.md`.

## Impact

1. `README.md`: the new section.
2. `openspec/config.yaml`: the new section at the end of `context`. The other lines of `context`
   stay as they are.
3. `scripts/check-tenets.ts`: a new check with a self-test.
4. `package.json`: the scripts `tenets:check` and `tenets:self-test`, and both in `check:serial`.
5. `DEVELOPING.md`: the new check in the list of checks.
6. `AGENTS.md`: one line that links to the tenets.
7. `openspec/specs/contract-store/spec.md`, `openspec/spec-ids.yaml` and `openspec/coverage.json`:
   [STO-088] and its scenarios, at the sync.
8. Bindings: none change. The archive holds `openspec/spec-ids.yaml`, so the release that carries
   this change gets the normal pin-move issues. This change does not open them.

[STO-088]: specs/contract-store/spec.md#requirement-sto-088-the-contract-store-publishes-its-tenets-in-the-readme-and-in-the-openspec-config
