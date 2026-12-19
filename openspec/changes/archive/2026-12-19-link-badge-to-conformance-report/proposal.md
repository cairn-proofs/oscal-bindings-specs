# Proposal

## Why

[Issue #263](https://github.com/cairn-proofs/oscal-bindings-specs/issues/263) states the problem.
The README badge of a binding states two claims: the implemented share and the pass share
([SRF-017]). The badge links to the contract store, so a reader cannot see the requirements and the
cases that give the two shares. The traceability record holds the data, but the record is JSON, and
the contract store cannot hold a report of a binding ([STO-003]). The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/263#issuecomment-7872704424)
decides the options that the issue leaves open.

## What Changes

1. The new requirement [STO-108] places the conformance report of a binding. The report is the
   Markdown file `conformance.md` in the repository of the binding. The traceability record gets
   one optional member, `report`, the path of the report. Without the member, the path is
   `docs/conformance.md`. The record JSON Schema `openspec/traceability.schema.json` defines the
   member. The record keeps `format` 2.
2. The new requirement [STO-109] states the content of the report:
   1. The pin: the spec artifact version and the archive `sha256`.
   2. Each requirement of the record with its status, grouped by status. Each requirement links to
      its text in the contract store at the tag of the pinned version.
   3. The corpus result: the number of cases, each failed case and each expected failure.
   4. That the report restates the record and does not prove that the binding ran the corpus.
   5. A link to the contract store.
3. [STO-063]: the binding checker with `--write` also writes the report. The checker takes no new
   option, so the pre-commit hook and the CI of a binding need no change.
4. **BREAKING** [STO-064]: the binding checker fails when the report does not exist, or when the
   committed report differs from the report that the record and the pinned archive give. A binding
   at the new pin runs the checker with `--write` once to create its report.
5. [STO-062]: the badge of `docs/sticker.md` links to the report of the binding, with the
   placeholders `<owner>`, `<repo>` and `<branch>`. The sticker names the default report path and
   says how to name another.
6. The generated binding checker, the binding README, the binding agent guide and the install
   script state the report.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: the new requirements [STO-108] and [STO-109], and changes to [STO-062],
   [STO-063] and [STO-064].

## Impact

1. `openspec/specs/contract-store/spec.md`: [STO-108], [STO-109], [STO-062], [STO-063] and
   [STO-064], at the sync. `openspec/spec-ids.yaml`: `next` of `STO` goes from 108 to 110, in the
   sync commit.
2. `openspec/traceability.schema.json`: the optional member `report`.
3. `scripts/traceability.ts`, `scripts/binding-check.ts` and `scripts/templates.ts`: the report
   text, the write, the check and their self-tests. `templates/binding/bin/check-binding.mjs` and
   `templates/binding/README.md`: regenerated with `npm run templates:write`.
4. `templates/binding/AGENTS.md` and `templates/binding/bin/install.sh`: the text about the report.
5. `docs/sticker.md` and the self-test of the sticker in `scripts/build-archive.ts`.
6. `openspec/coverage.json`: regenerated for the new scenarios.
7. `VERSION` stays `0.14.0+oscal.1.2.3`. That version is one minor step above the latest release
   `v0.13.0+oscal.1.2.3`, so it already marks a breaking change.
8. Bindings: at the next pin move, each binding runs the binding checker with `--write` once, and
   commits its report. This work goes to the tracker of each binding with the pin-move issue.

[STO-003]: ../../specs/contract-store/spec.md#requirement-sto-003-dependencies-run-from-bindings-to-the-contract-store-never-back
[STO-062]: ../../specs/contract-store/spec.md#requirement-sto-062-the-contract-store-publishes-one-readme-sticker-for-bindings
[STO-063]: ../../specs/contract-store/spec.md#requirement-sto-063-the-binding-checker-writes-the-derived-members-of-the-record
[STO-064]: ../../specs/contract-store/spec.md#requirement-sto-064-the-binding-checker-checks-the-derived-members-of-the-record
[STO-108]: specs/contract-store/spec.md#requirement-sto-108-the-traceability-record-names-the-path-of-the-conformance-report
[STO-109]: specs/contract-store/spec.md#requirement-sto-109-the-conformance-report-restates-the-claims-of-the-record
[SRF-017]: ../../specs/binding-surface/spec.md#requirement-srf-017-the-badge-text-states-the-version-the-implemented-share-and-the-pass-share
