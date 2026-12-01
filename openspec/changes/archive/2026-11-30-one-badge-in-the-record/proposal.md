# Proposal

## Why

The sticker of [SRF-008] has two badges. One shows the pinned version. The other shows the status of a workflow. A
reader cannot see how much of the contract a binding implements, or how much of that implementation is conformant. The
workflow badge also forces a binding to name a CI workflow, and it turns red for any failing step of that workflow.

A binding already keeps a traceability record ([SRF-003]) and a file `spec-pin.json`. A binding must keep the two in step
on each pin move, and neither says which requirements the binding implements.

The spec artifact holds every spec, also the contract-store spec, which states what the contract store does. A binding
needs only the specs that it meets. Twelve requirements of binding specs cite contract-store requirements, and the contract-store
spec holds binding rules that the move of the store requirements into it left behind. A badge that counts the
requirements of a binding needs a clean line between the two.

## What Changes

1. The sticker is one badge. It shows the pinned version, the share of requirements that the binding implements, and
   the share of corpus cases that the binding passes. The badge reads one member of the traceability record.
2. The record moves to format 2. It holds the pin, the operations, a status for each requirement that applies to a
   binding, the badge text, and an optional corpus result with the failed cases and the expected failures.
   `spec-pin.json` and the workflow badge are removed.
3. The ledger says who implements each capability: a binding or the contract store. The requirement index lists only
   the requirements that a binding implements, and the spec artifact holds only their specs. A record cannot cite or
   give a status to a requirement that the contract store implements, because the index has no entry for it.
4. The binding checker computes the badge text and fails when the committed text differs. It can write the derived
   members of the record.
5. The pre-commit hook and the install script read the pin from the record. A pin move edits one file, then runs the
   install script from the new archive.
6. The authoring rules in `openspec/config.yaml` say how to choose `implemented-by` and what it changes. The contract
   store can mark an entry of its config as its own, and the template config leaves that entry out, so the two configs
   can differ.
7. No file of the spec artifact cites a contract-store requirement. The binding rules in the contract-store spec move
   to `generated-models`: the validity of the naming manifest, the rule that a binding takes each name from it, and
   the form of a scalar type. Each other citation of a contract-store requirement in a binding spec, the corpus README
   and the binding templates names the file that a binding reads, or states the rule. A binding spec also does not use
   a term or a rule that only a contract-store requirement defines. A binding spec states each fact that a binding needs from
   the manifest, once, and the contract-store requirement cites it.
   [CNS-009], a rule about what the manifest holds, moves the other way, to the contract store. Its ledger entry
   points at [CNS-018], which a binding cites.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: the index, the ledger flag, the sticker, the binding checker, the hook and the template config
   change. The archive holds no contract-store spec, and no shipped file cites or names one. [STO-019], [STO-042] and
   [STO-047] are retired and move to `generated-models`. [CNS-009] moves in as [STO-068].
2. `binding-surface`: the record, the statuses, the badge text, the corpus rules and the sticker conditions change.
   [SRF-008] and [SRF-009] are retired and replaced.
3. `generated-models`: the validity of the naming manifest, the names and the scalar types move in from
   `contract-store`. A consumer takes field names and enum values from the schema.
4. `document-parsing`, `element-validation` and `constraint-validation`: the requirements that cited a contract-store
   requirement cite the naming manifest, or state the rule. [CNS-009] is retired, and [CNS-018] gains its observable
   result.

## Impact

1. `openspec/specs/`, `openspec/config.yaml`, `openspec/spec-ids.yaml`, `openspec/scenario-checks.yaml`, `openspec/requirements.json`,
   `openspec/traceability.schema.json` and `openspec/coverage.json`. `manifest/names.schema.json`, `manifest/overrides.schema.json` and `manifest/1.2.3/README.md` change in prose
   only.
2. `scripts/requirements.ts`, `scripts/check-spec-ids.ts`, `scripts/traceability.ts`, `scripts/binding-check.ts`,
   `scripts/templates.ts`, `scripts/names.ts` and `scripts/build-archive.ts`, and a check for the citations of
   shipped files.
3. `templates/binding/`: the hook, the install script, the empty record and the generated files.
4. `docs/sticker.md`, `README.md`, `CONTRIBUTING.md`, `corpus/1.2.3/README.md` and `templates/binding/AGENTS.md`.
5. A binding moves its record to format 2 when it moves its pin. It gives a status to each requirement in the index.
   A binding that cites [STO-019], [STO-042] or [STO-047] cites the `generated-models` requirement that replaces it.
   A binding that keeps a list of scenarios that do not apply can derive most statuses from that list.
   Each binding does this through its own issue tracker. That work is outside this change.
