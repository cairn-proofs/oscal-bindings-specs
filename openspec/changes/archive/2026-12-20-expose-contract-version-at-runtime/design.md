# Design

## Context

See [proposal.md](proposal.md#why) for the motivation. The change adds one requirement,
[VER-009], to the schema-versioning capability. The change touches no script, no schema and no
template. These facts of the repository shape the design:

1. `openspec/specs/schema-versioning/spec.md` holds [VER-001], [VER-002], [VER-005] and
   [VER-007], in that order. `openspec/spec-ids.yaml` gives `VER` the `next` number 9, and
   `implemented-by` `binding`.
2. [VER-005] defines the artifact version and the tag `v` followed by the artifact version.
   [SRF-015] states that `pin` of the traceability record holds `archive` and `sha256` only, and
   that `VERSION` of the archive that `sha256` fixes gives the version.
3. `VERSION` of the contract store is one line, `0.14.0+oscal.1.2.3`, and a line feed. The archive
   holds it (`CONTENTS` of `scripts/build-archive.ts`).
4. `openspec/scenario-checks.yaml` gives a `by-design` reason to each scenario of [VER-002],
   [VER-005] and [VER-007], because no contract store script can run a binding.
5. `openspec/oscal-classification.yaml` gives `false` to each `VER` requirement.
6. `VERSION` is `0.14.0+oscal.1.2.3`. The latest release is `v0.13.0+oscal.1.2.3`.
7. No script and no document holds a count of the requirements or of the scenarios. The
   self-tests of `scripts/templates.ts` and `scripts/build-archive.ts` read
   `openspec/requirements.json` at run time.

## Goals / Non-Goals

**Goals:**

1. A consumer of each binding reads the contract version of the binding at runtime, from the same
   place as the OSCAL release.
2. The value is the same text for each binding that pins the same archive.

**Non-Goals:**

1. The contract does not name the identifier of the value in a language. Names are
   language-specific, and each binding uses the idiom of its language (tenet 2). For example, a
   Python binding can put an attribute next to its attribute for the OSCAL release. That choice
   belongs to the binding.
2. The contract store does not check the value of a binding. No contract store script can run a
   binding ([STO-003]).
3. The value does not hold the archive hash. The version is enough to find the archive, and
   [VER-005] verifies the hash before use.

## Decisions

1. **The identifier is `VER-009`.** Source: `next` of `VER` in `openspec/spec-ids.yaml` is 9.
2. **[VER-009] is a new requirement, and [VER-002] does not change.** Source: the decision comment
   of [issue #282](https://github.com/cairn-proofs/oscal-bindings-specs/issues/282#issuecomment-7893269107).
   [Issue #253](https://github.com/cairn-proofs/oscal-bindings-specs/issues/253) rewrites
   [VER-002], and a separate requirement does not conflict with that rewrite.
3. **The sync places [VER-009] directly below [VER-005], above [VER-007].** Source: the rules of
   `openspec/config.yaml` that a requirement cites only requirements above it, and uses a term
   only below the requirement that defines it. [VER-009] cites [VER-002] and [VER-005], and uses
   the term "artifact version" of [VER-005]. [VER-005] directly follows [VER-002], so this is the
   position nearest to [VER-002] that the rules allow. The sync is by hand, so that it controls the
   position, as decision 14 of the archived change `link-badge-to-conformance-report` did. The archive step then runs `openspec archive`
   with `--skip-specs`. The sync commit sets `next` of `VER` to 10.
4. **The value is the text of `VERSION` of the pinned archive, without the line end, with no `v`
   prefix and no archive hash.** Source: the issue, and [SRF-015]. The pin holds no version, so
   `VERSION` of the archive that `pin.sha256` fixes is the only source of the version. The text
   without the line end is the artifact version of [VER-005], for example `0.14.0+oscal.1.2.3`.
   The tag `v0.14.0+oscal.1.2.3` is not the value.
5. **[VER-009] states the result, not a build step.** Source: the decision comment of issue #282.
   Issue #253 removes mechanisms from [VER-002], and [VER-009] follows the same rule. A binding
   can read `VERSION` from the pinned archive at build time, or in another way that gives the same
   text. Each way that gives that text conforms.
6. **The requirement names the place by the module, type or namespace and the form of the OSCAL
   release.** Source: the issue states "the same place and with the same discoverability as the
   OSCAL release", and names are language-specific (Non-Goal 1). [VER-002] names no place, so
   [VER-009] states the rule itself: the same module, type or namespace, the same form, and no
   second import, metadata lookup, network request or resource read. The requirement says the value is exposed through the public API, so a binding that
   exposes the release at runtime nowhere still exposes the value. [VER-009.02] states
   the rule as an observable result.
7. **The exposed value is a contract operation, and [VER-009] makes it a public operation for
   [SRF-003].** Source: [SRF-001] and condition 2 of [SRF-002]. The value is new output, so it is
   not binding-local. The definition of a public operation in binding-surface lists a function, a
   type and a member of a type, so a bare constant or attribute is not one. [VER-009] states that
   the value is a public operation for [SRF-003] and that its entry cites [VER-009]
   ([VER-009.04]). This is the smallest fix: it leaves binding-surface unchanged and leaves the
   shape of the value to the binding (Non-Goal 1).
8. **[VER-009] is not conditional.** Source: [SRF-016] and `openspec/conditional-requirements.yaml`.
   A conditional requirement states a property of a feature that a binding can omit. Each binding
   has a pin, so each binding can expose the value. The file does not list [VER-009].
9. **Each of the four scenarios of [VER-009] gets a `by-design` reason.** Source: [STO-003], and the
   `by-design` reasons of [VER-002] and [VER-005] for the same cause. The reason is "The rule
   applies to the runtime value of a binding, which no store script can observe." The check of
   [VER-009.03] is a test in each binding: it compares the exposed value with `VERSION` of the
   archive that its `pin.sha256` fixes.
10. **`openspec/oscal-classification.yaml` gives `VER-009: false`, and [VER-009] has no `Source:`
    line.** Source: the definition at the top of that file. The contract version is the
    contract's own behavior, and OSCAL defines no such value. The change adds no departure, so
    `openspec/oscal-departures.yaml` and the report in `docs/` do not change.
11. **`templates/binding/AGENTS.md` does not change.** Source: tenet 3. Step 4 of the pin move in
    that file already covers [VER-009]. It tells the binding to give a status to each new
    requirement, and to apply the requirements of the new release. The agent of a binding reads [VER-009] in the pinned spec.
    The block lists the rules of how a binding reads the contract store, and [VER-009] does not
    change how a binding reads the store.
12. **`VERSION` stays `0.14.0+oscal.1.2.3`.** Source: [STO-001] and [STO-004]. The change is an
    addition. `0.14.0` is one minor step above the latest release `v0.13.0+oscal.1.2.3`, so it
    already covers an addition.

### Error handling

The change adds no runtime code. The contract store checks fail in these cases, and each failure
is fatal for the commit until the author fixes the input:

| Check | Failure condition | Fix |
|---|---|---|
| `npm run spec-ids` | `next` of `VER` is not above 9, or [VER-009] cites a requirement below it | Set `next` to 10. Keep [VER-009] below [VER-005] |
| `npm run requirements:check` | `openspec/requirements.json` does not hold [VER-009] | Run `npm run requirements:write` |
| `npm run departures:check` | `openspec/oscal-classification.yaml` has no value for [VER-009] | Add `VER-009: false` |
| `npm run coverage:check` | A scenario of [VER-009] has no check, or `openspec/coverage.json` is stale | Add the `by-design` reasons, then run `npm run coverage:write` |
| `npm run validate` | The main spec does not parse, or the description of [VER-009] is above 500 characters (a warning) | Fix the sync |

### Testability

No contract store test can observe the value of a binding. The contract store checks above verify
the identifier, the index, the classification and the coverage of [VER-009]. [VER-009.04] has a `by-design` reason too. Each binding tests
[VER-009.01] and [VER-009.03] with a unit test that reads `VERSION` of its pinned archive and
compares it with the exposed value.

## Risks / Trade-offs

1. [A binding hard-codes the value, and a pin move leaves it stale] → [VER-009.03] makes the
   binding non-conformant, and the test of the binding fails at the pin move.
2. [Issue #253 rewrites [VER-002], and the reference of [VER-009] to [VER-002] then names other
   text] → [VER-009] cites the requirement, not a scenario or a mechanism of it. A rewrite that
   keeps a recorded OSCAL release keeps the reference valid.

## Migration Plan

1. The sync and the generated files land in one pull request with the archive of the change.
2. After the release, each binding gets a pin-move issue. At the new pin, each binding exposes the
   value, adds a traceability entry with [VER-009], adds its test, and gives [VER-009] a status.

[VER-001]: ../../specs/schema-versioning/spec.md#requirement-ver-001-bindings-are-namespaced-by-oscal-major-version
[VER-002]: ../../specs/schema-versioning/spec.md#requirement-ver-002-a-binding-is-generated-from-exactly-one-active-oscal-release
[VER-005]: ../../specs/schema-versioning/spec.md#requirement-ver-005-spec-artifacts-are-distributed-pinned-and-hash-verified
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[VER-009]: specs/schema-versioning/spec.md#requirement-ver-009-a-binding-exposes-the-spec-artifact-version-that-it-pins
[VER-009.02]: specs/schema-versioning/spec.md#scenario-ver-00902-contract-version-is-next-to-the-oscal-release
[VER-009.01]: specs/schema-versioning/spec.md#scenario-ver-00901-exposed-value-is-the-version-of-the-pinned-archive
[VER-009.03]: specs/schema-versioning/spec.md#scenario-ver-00903-value-that-differs-from-the-pin
[VER-009.04]: specs/schema-versioning/spec.md#scenario-ver-00904-exposed-value-is-recorded
[SRF-001]: ../../specs/binding-surface/spec.md#requirement-srf-001-a-binding-exposes-only-operations-that-a-requirement-defines
[SRF-002]: ../../specs/binding-surface/spec.md#requirement-srf-002-a-binding-local-operation-adds-no-contract-behavior
[SRF-003]: ../../specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[SRF-015]: ../../specs/binding-surface/spec.md#requirement-srf-015-the-traceability-record-holds-the-pin-the-statuses-the-badge-and-a-corpus-result
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-003]: ../../specs/contract-store/spec.md#requirement-sto-003-dependencies-run-from-bindings-to-the-contract-store-never-back
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
