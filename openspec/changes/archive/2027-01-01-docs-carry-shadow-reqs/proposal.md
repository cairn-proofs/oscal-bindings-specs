# Proposal

Source: [issue #331](https://github.com/cairn-proofs/oscal-bindings-specs/issues/331), its
[analysis](https://github.com/cairn-proofs/oscal-bindings-specs/issues/331#issuecomment-8262839135),
its four decision comments and the
[answer](https://github.com/cairn-proofs/oscal-bindings-specs/issues/331#issuecomment-8289517670)
to them.

## Why

A binding plans a pin move from the requirement index (`openspec/requirements.json`) and the release
notes. Release 0.14.0 gave the README badge a new link target, and only `docs/sticker.md` and a
scenario of a `contract-store` requirement stated it. The index holds no `contract-store`
requirement, so the pin-move plan of a binding missed the duty. The same is true for the name and
the path of the conformance report. The binding checker does not read the README, so no binding
failed.

## What Changes

1. A new `contract-store` requirement defines a binding duty: a statement that changes a result of
   the binding, or its traceability record, conformance report, evaluator copy or README sticker. A
   step that tells a person how to run a tool is not a duty. Each duty that a file of `docs/` or
   `templates/binding/` states must have a requirement, with a scenario, in a capability that a
   binding implements.
2. A second new `contract-store` requirement states that a requirement of a capability that the
   contract store implements states no binding duty. It states only what the contract store builds,
   publishes and checks, and what its tools do.
3. A new `binding-surface` requirement states where a binding keeps its conformance report: at the
   path in `report` of the record, or at `docs/conformance.md`. The file equals the report that the
   binding checker writes. Only `STO-108` and `STO-064` state this duty now.
4. `SRF-018` gets a third condition: each sticker reads `badge` from the record, and links to the
   conformance report at the report path, in the URL forms of `docs/sticker.md`.
5. `STO-108` no longer states a binding duty. It states the rule of the record JSON Schema for
   `report`, and where the binding checker reads and writes the report.
6. A new `contract-store` requirement makes the binding checker read `README.md` at the root of the
   binding repository. The checker fails for a sticker that does not read the record or does not
   link to the report path. It reports no failure when the file does not exist or has no sticker.
   **BREAKING** for a binding whose README shows a sticker that links to another target, such as
   the contract store.
7. A review of `docs/` and `templates/binding/` found no other binding duty that no requirement of
   a binding capability states. The design records the result.
8. `docs/sticker.md`, `templates/binding/AGENTS.md`, `templates/binding/README.md` and
   `CONTRIBUTING.md` cite the new requirements and describe the new check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `binding-surface`: a new requirement for the conformance report of a binding, and a new
   condition of `SRF-018` for the image and the link of the sticker.
2. `contract-store`: two new requirements for the place of a binding duty, a new requirement for
   the README check of the binding checker, and `STO-108` without the binding duty.

## Impact

1. `scripts/traceability.ts` and `scripts/binding-check.ts`: the README sticker check.
   `templates/binding/bin/check-binding.mjs` is generated again from them.
2. `scripts/templates.ts`: new self-tests of the checker bundle, and a new item in the generated
   `templates/binding/README.md`.
3. `openspec/requirements.json` gets one entry more: 180 entries from 14 capabilities.
   `openspec/oscal-classification.yaml`, `openspec/scenario-checks.yaml` and
   `openspec/coverage.json` change with it.
4. Each binding that shows the sticker must meet the new condition of `SRF-018` at its next pin
   move. The pin-move issue of each binding names the change.
5. The change does not require a binding to run the binding checker in its CI. Step 3 of
   `docs/sticker.md` stays guide text.
