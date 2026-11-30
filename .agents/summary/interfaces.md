# Interfaces

The store has no runtime API. Its interfaces are files that bindings read, tools that bindings run, and workflows that
bindings call.

## Files a binding reads (in the archive)

| File | Consumer use |
|---|---|
| `openspec/specs/*/spec.md` | The requirements a binding implements and cites. Only the capabilities that a binding implements |
| `openspec/requirements.json` | The requirements that a binding implements. Resolves contract identifiers in the record and lists the statuses it needs (SRF-004, SRF-016) |
| `openspec/spec-ids.yaml` | Lets the binding checker reject a binding-local prefix that collides with a store prefix (SRF-010) |
| `openspec/traceability.schema.json` | The format of the binding's record |
| `manifest/<release>/names.json` | Canonical type names, kinds and schema pointers for generated models |
| `manifest/<release>/constraints.json` | Constraints as RFC 9535 queries that a binding runs |
| `schemas/<release>/*.json` | The validation schema |
| `metaschema/<release>/` | Source of the constraint manifest. A binding does not need to read it |
| `corpus/<release>/` | Cases, inputs and expected outputs for the conformance run |
| `docs/*.md` | Canonical JSON, back-matter keys, and the README sticker (one badge) |
| `templates/binding/` | Install script, hook, checker, config, empty ledger and record, agent guide |
| `VERSION`, `LICENSE` | Version and license |

A binding can rely only on these paths. Tooling, changes, CI config and generated coverage stay out of the archive.

## Tools a binding runs

```mermaid
sequenceDiagram
    participant Dev as Binding developer
    participant Inst as install.sh
    participant Hook as pre-commit hook
    participant Chk as check-binding.mjs
    participant OS as openspec CLI
    Dev->>Inst: sh install.sh --archive a.tar.gz --sha256 HEX (first install) or no argument (pin move)
    Inst->>Inst: read pin from record, verify sha256, write config, hook, AGENTS.md, refresh badge
    Dev->>Hook: git commit
    Hook->>Hook: read pin from staged record, verify archive sha256, extract to temp dir
    Hook->>Chk: node check-binding.mjs --contract-store dir [--record path] [--write [--results file]]
    Chk-->>Hook: 0 pass, 1 rule failure, 2 usage error
    Hook->>OS: openspec validate --all --strict
```

1. `install.sh [--archive <tar.gz> --sha256 <hex>] [--record <path>] [--hooks-dir <dir>]`. The pin is in `pin` of the
   record. `--archive` and `--sha256` apply only when the record does not exist, and the script then writes the record.
   Writes `openspec/config.yaml` and the hook every time. Writes the ledger only when absent. Writes `AGENTS.md` and
   keeps its "Binding notes" section. Sets `core.hooksPath` only when unset. Runs the checker with `--write`, which
   refreshes `badge`.
2. `hooks/pre-commit` reads `pin.archive` and `pin.sha256` from the staged record. `OSCAL_SPECS_RECORD` sets the path
   of the record.
3. `check-binding.mjs` needs Node and git only. `SPEC_IDS_BASE` sets the vanished-scenario base (default `HEAD`).
   `--write` rewrites `badge`, and `--write --results <file>` also rewrites `corpus`.

## Reusable workflow

`pin-move-check.yml` (`workflow_call`) reads `pin.sha256` of the caller's record (input `record`) through the contents
API, with no checkout, and compares it with the `SHA256SUMS` of the latest release. The release whose `SHA256SUMS` lists
the hash gives the pinned version. The optional input `pinned-version` replaces the read for a record of format 1. It
opens one issue in the caller's repository when they differ and no issue with that title exists. It needs
`contents: read` and `issues: write`, and no secret. The caller pins the workflow by commit SHA.

## Store-internal interfaces

1. `npm run <script>`: see [components.md](components.md). `npm run check` is the serial gate.
   `npm run check:parallel` runs the same steps and is what CI runs.
2. `SPEC_IDS_BASE`: base ref for the vanished-scenario check, the coverage base rule, and the name diff.
3. `scripts/verify-release.sh v<version>`: needs `gh` signed in and a clone with tags.
4. `CONTENTS` in `build-archive.ts`: a literal array of double-quoted strings ending with `];`, parsed as text by
   `verify-release.sh`.

## Gotchas

1. `releases:check` needs full history, tags and `origin/main`. It fails in a shallow clone.
2. `schemas:verify` and `metaschema:verify` hard-code `1.2.3` in `package.json`.
3. `templates:check` fails after a change to `openspec/config.yaml` or to the identifier checks until
   `templates:write` runs (STO-058).
4. `coverage:check` fails when a new scenario has no corpus case, no self-test name, and no `by-design` entry.
