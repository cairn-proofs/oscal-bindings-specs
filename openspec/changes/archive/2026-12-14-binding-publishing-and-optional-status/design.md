# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#235](https://github.com/cairn-proofs/oscal-bindings-specs/issues/235). The [decision comment of
issue #151](https://github.com/cairn-proofs/oscal-bindings-specs/issues/151#issuecomment-7714197011)
and the [decision comment of issue
#218](https://github.com/cairn-proofs/oscal-bindings-specs/issues/218#issuecomment-7713725826)
state the rules. This design records the points that the two comments leave for the design, and
how the store states and checks the rules.

1. The change is a contract change. It changes spec text, one record schema, the index generator,
   the record checks, the generated binding checker, one rule document and generated indexes. It
   changes no corpus case, no Dafny source, no evaluator and no manifest. Issue #235 states this.
2. `scripts/requirements.ts` (`buildIndex`) writes `openspec/requirements.json`. Each entry has
   `id`, `capability` and `title`. The index has `format` 1.
3. `scripts/traceability.ts` holds `checkRecord` and `badgeText`. `scripts/binding-check.ts`
   calls both, and `npm run templates:write` bundles them into
   `templates/binding/bin/check-binding.mjs`. The rule `record-requirements` fails for a cited
   requirement only when its status is the string `not-implemented`.
4. `openspec/traceability.schema.json` allows the statuses `implemented` and `not-implemented`.
   The record has `format` 2.
5. The binding capabilities hold these optional features:
   1. [REF-012]: "A binding can offer a public operation that gives a resolver."
   2. [SRF-020]: "A binding MAY check a document with the evaluator".
   3. [YML-001]: "This capability is optional." It governs [YML-002] to [YML-010].
   4. [YML-007]: "A binding that offers YAML can also offer typed YAML parse operations."
6. `VERSION` is `0.13.0+oscal.1.2.3`. The latest release is `v0.12.0+oscal.1.2.3`.
7. Before this change, [SRF-016] has 273 characters and [SRF-017] has 410. After it, they have
   about 495 and 464. [SRF-022] has about 484, [STO-087] has 441. [STO-053] has 456, so it cannot take the
   marker rule and stay at 500 or less.

## Goals / Non-Goals

**Goals:**

1. A binding has a contract rule for what it publishes, and a consumer can check a published
   artifact.
2. Two bindings with the same behavior at the same pin give the same statuses and the same
   implemented share.
3. The binding checker rejects `not-offered` for a requirement that is not conditional.

**Non-Goals:**

1. A rule about the build host, the signing tool or the registry of a binding (issue #151, default
   4).
2. A member of the record for [SRF-022] (issue #151, default 3).
3. A change to a binding. Each binding change goes to the tracker of that binding.
4. The knowledge base in `.agents/summary/`. Its own workflow regenerates it.

## Decisions

1. **[SRF-022] goes in `binding-surface`.** Source: issue #151, default 1.
2. **"Passes" means no failed case other than an expected failure.** Source: [VER-007] lets a
   binding keep expected failures, and [SRF-017] counts a run with only expected failures as
   `100% pass`. A rule that needs zero expected failures would stop each binding with an expected
   failure from publishing. The run must have the same source as the artifact (the tagged commit)
   and must have run each case of the pinned corpus that applies to the binding, because the corpus
   README makes a binding skip the cases of a YAML feature that it does not match. A run that executed no case, or that
   crashed before the corpus ran, does not count, and a result for another commit does not
   authorize the artifact. Source: review finding that "fails no case" holds with no run.
   Alternative: a signature that attests the result for the digest of the artifact. Rejected. It
   goes beyond issue #151, decision 3 (no pipeline step named), and does not fit in 500
   characters. [SRF-022.05] states the case of a run that did not cover the corpus.
3. **The verification property states what a consumer can check.** It is: with the documented
   mechanism, a consumer can check that nobody changed the artifact, and can read the repository
   of the binding and the tagged commit. Source: issue #151, "Left for the design" 1, which asks
   for a property that a consumer can observe and that names no pipeline step.
4. **[SRF-022] gives no example of the store's own release.** Source: `openspec/config.yaml`
   says that a spec of a binding capability does not use a rule of a contract-store requirement,
   and issue #151, decision 3, says that the contract names no tool. The release of the store is
   such a rule and uses named tools.
5. **Each scenario of [SRF-022] is `by-design`.** Source: issue #151, default 2. The reason in
   `openspec/scenario-checks.yaml` is "The rule applies to the release pipeline of a binding,
   which no store script can observe."
6. **[SRF-022.04] states the case of a registry without signatures.** Source: issue #151,
   decision 3.
7. **[SRF-016] makes `not-offered` mandatory for a feature that a binding does not offer.** The
   text is "A binding SHALL give `not-offered` to each conditional requirement whose feature it
   does not offer, and to no other requirement." Source: issue #218 states that two bindings with
   the same behavior give different statuses. Its default 5 moves the statuses of both bindings
   to `not-offered`. A permission would keep the two readings.
8. **[SRF-016] defines a conditional requirement by the index.** A requirement is conditional
   when its index entry has `conditional` `true`. Source: `openspec/config.yaml` says that a
   binding capability names the shipped file that holds the data, and does not cite a
   contract-store requirement. The index is a shipped file ([SRF-004] names it).
9. **The text "a cited requirement MUST be `implemented`" stays.** It already makes a cited
   `not-offered` invalid. Source: issue #218, default 1. The rule `record-requirements` changes
   from "status is `not-implemented`" to "status is not `implemented`" (decision 14).
10. **The store keeps the list in `openspec/conditional-requirements.yaml`.** The file is a YAML
    sequence of requirement identifiers, with a comment header that states the rule of [SRF-016]
    and of [STO-087]. Source: issue #218, "Left for the design" 1.
    1. Alternative: a fixed sentence at the start of each conditional requirement, which the
       generator detects. Rejected. [YML-002] to [YML-010] would each repeat the condition of
       [YML-001], and `openspec/config.yaml` prefers references to copies. A typo in the
       sentence would remove the marker with no failure.
    2. Alternative: a list in `openspec/spec-ids.yaml`. Rejected. The binding checker parses the
       ledger of each binding with the same parser, so a new key changes the ledger rules of
       bindings. `openspec/config.yaml` also limits ledger edits to the sync commit.
11. **The list holds [REF-012], [SRF-020] and [YML-002] to [YML-010].** Source: issue #218,
    decision 2 marks "each conditional requirement". Context item 5 lists the features that the
    text of a binding capability makes optional. [YML-001] makes each other YAML requirement
    conditional. Decision 4 of issue #218 needs a binding without YAML to reach 100%.
    1. [YML-001] is not in the list. Its scenario [YML-001.01] applies to a binding without YAML,
       so it applies to each binding.
    2. [SRF-018] is not in the list. Its text forbids the sticker unless the conditions hold, and
       it makes no feature optional. A binding without the sticker meets it.
    3. [REF-006] and [REF-009] are not in the list. Each one states a result for a binding
       without YAML.
    4. [PRS-010], [PRS-011] and [ELV-004] are not in the list. Each one governs a limit that a
       binding documents when it applies one, and a binding that applies none meets it with
       nothing to document, so it needs no status of its own. [REF-012] differs: it states
       properties of an operation, and no operation exists in a binding that offers no resolver.
       Criterion: a requirement is listed when it states a property of a feature that a binding
       can omit as a whole, and a binding that omits the feature has nothing to which the
       requirement applies. Issue #218 names REF-012, SRF-020 and YML-007 as such features.
12. **The index entry of a listed requirement gets `"conditional": true` after `title`.** Other
    entries get no member, so their bytes do not change. The index keeps `format` 1. Reason: a
    reader of format 1 that ignores an unknown member reads the new index. [STO-053] still holds,
    because each entry still holds the identifier, the capability and the title. Source: issue
    #218, "Left for the design" 2.
13. **The record keeps `format` 2.** The schema adds `not-offered` to the `enum` of a status. Each
    record that passes the checker today still passes. A record with `not-offered` pins an
    archive whose checker reads it. Source: issue #218, "Left for the design" 2. Issue #151 adds
    no member (decision 5 and Non-goal 2), so the schema edit is this one value. That answers
    "Left for the design" 3 of issue #218.
14. **`traceability.ts` applies the new rules.**
    1. `RequirementIndex` becomes `{ requirements: Array<{ id: string; conditional?: boolean }> }`.
    2. In `record-requirements`, a status `not-offered` for an identifier whose index entry has no
       `conditional: true` gives the failure
       `[record-requirements] <id> has the status not-offered, and the requirement index does not mark it conditional.`
    3. The cited-requirement rule fails for each status other than `implemented`. The message is
       `[record-requirements] <name> cites <id>, and its status is <status>.`
    4. `badgeText` counts the statuses that are not `not-offered` as the whole of the implemented
       share. `share` already gives 0 when the whole is 0.
15. **`requirements.ts` reads the list and writes the marker.** `buildIndex` reads
    `openspec/conditional-requirements.yaml` from `files`. `main` passes the path in the `extra`
    argument of `readRepository`. The validation rules are in [Error handling and
    validation](#error-handling-and-validation). The constant `CONDITIONAL` holds the path.
16. **[STO-087] is a new requirement.** Context item 7 shows that [STO-053] cannot hold the rule.
    [STO-087] goes after [STO-053] in the contract-store spec, because it uses the index.
17. **[STO-064] gets the scenario [STO-064.05].** Source: issue #218, decision 3 names the binding
    checker. Item 3 of [STO-064] already covers the rule. The scenario adds the check. The
    checker enforces only the half "and to no other requirement" of [SRF-016]. It cannot see the
    features of a binding, so the half "each conditional requirement whose feature it does not
    offer" has the scenario [SRF-016.06], which is `by-design` like the scenarios of [SRF-022].
    Two features show in the record: the member `evaluator` ([SRF-020]) and a cited YAML
    requirement ([YML-001]). The checker fails `not-offered` for the requirements of such a feature.
18. **`docs/sticker.md` states the new share.** The sentence "The first share counts the
    requirements that the record marks `implemented`." becomes "The first share counts the
    requirements that the record marks `implemented`, over the requirements that the record does
    not mark `not-offered`." Reason: the document describes the share, and the old text gives a
    wrong value for a record with `not-offered`.
19. **`AGENTS.md` gets one row for the new file.** In "Find your way", the row is
    `openspec/conditional-requirements.yaml` | Conditional requirements ([STO-087]) | Yes. Reason:
    a contributor who adds an optional feature must find the list.
20. **The main specs are synced by hand first.** The self-tests and `coverage.json` cite the new
    scenarios, so the main specs must hold them. Source: the previous change did the same. The
    sync commit sets `next` for `SRF` to 23 and for `STO` to 88 in `openspec/spec-ids.yaml`. The
    archive then uses `openspec archive --skip-specs`.
21. **`VERSION` stays `0.13.0+oscal.1.2.3`.** Source: CONTRIBUTING.md (Version) and [STO-004].
    `0.13.0` is not released, and it is the minor step above `v0.12.0`. With major 0, a minor
    step is a breaking increment ([STO-029]), so it covers the break of [SRF-016] and [SRF-022].
22. **The tasks run no binding change.** Source: AGENTS.md, "Where a change goes". The pin-move
    follow-up goes in `## Workflow follow-up` of `tasks.md` (issue #151, default 5; issue #218,
    default 5).

## Error handling and validation

The change adds one hand-edited input, `openspec/conditional-requirements.yaml`, and one record
status. These failures can occur:

1. The list file does not exist. `buildIndex` gives no output and the failure
   `[conditional] openspec/conditional-requirements.yaml does not exist.`
   `requirements:write` and `requirements:check` print it on standard error and exit 1. This is
   fatal for the run. [STO-087] says that the store keeps the file, so a missing file is an error,
   not an empty list.
2. The file is not valid YAML, or its top level is not a sequence of strings. `buildIndex` gives
   no output and the failure `[conditional] <path> is not a YAML sequence of requirement
   identifiers: <detail>.` Exit 1.
3. An element does not match `^[A-Z]{2,5}-[0-9]{3}$`, or the index does not hold it. Examples are
   a scenario identifier, a retired identifier and a contract-store identifier. The failure is
   `[conditional] <id> is not in the requirement index.` Exit 1. Scenario [STO-087.03].
4. An element is in the list more than once. The failure is `[conditional] <id> is in the list
   more than once.` Exit 1.
5. The committed index lacks a marker that the list gives. `requirements:check` fails with the
   existing `[index] ... differs from the generator output` failure. The fix is
   `npm run requirements:write`.
6. A record gives `not-offered` to a requirement that is not conditional. The binding checker
   prints the failure of decision 14, item 2, and exits 1. The binding fixes the status.
7. A record gives a status other than the three. The JSON Schema fails, and the checker prints
   `[record-schema] ...` and exits 1, as today.
8. An operation entry cites a requirement with `not-offered`. The checker prints the failure of
   decision 14, item 3, and exits 1.
9. A record of a binding at an older pin uses `not-offered`. The checker of that older archive
   rejects the status by the JSON Schema. This is correct, because the older contract has no such
   status.
10. A requirement over 500 characters, or a new scenario with no check: `npm run validate` or
    `npm run coverage:check` fails. The fix is the text or the check.

Each rule has one owner. The list file owns the set of conditional requirements, because it is
the one place that a reviewer edits. `buildIndex` owns the check of the list, because it is the
one reader of the file. `checkRecord` owns the status rules, because each binding runs it on its
record.

## Testability

Each test is a self-test with no network. The names start with the scenario identifier, so the
coverage report counts them (AGENTS.md, note 9).

1. `scripts/requirements.ts`, on in-memory fixtures:
   1. `STO-087.01: a listed requirement has the marker`.
   2. `STO-087.02: a requirement that is not listed has no marker`. It also checks that the
      entry bytes of an unlisted requirement are the same as without the list.
   3. `STO-087.03: a listed identifier that the index does not hold fails`, with `CST-001` of the
      contract-store fixture capability.
   4. Tests for a missing file, a file that is not a sequence and a repeated identifier, as error
      items 1, 2 and 4 state.
2. `scripts/traceability.ts`, on the committed index:
   1. `SRF-016.04 a conditional requirement with the status not-offered passes`, with `REF-012`.
   2. `SRF-016.05 a requirement that is not conditional with the status not-offered fails`, with
      `PRS-001`.
   3. `STO-064.05 the status not-offered of PRS-001 fails and names PRS-001`.
   4. A test that a cited requirement with `not-offered` fails, with the message of decision 14,
      item 3. The existing test of [SRF-016.03] keeps its name.
   5. `SRF-017.06 not-offered statuses leave the implemented share`: 95, 3 and 2 give
      `97% implemented`.
   6. `SRF-017.07 a binding that offers no optional feature shows 100%`.
   7. A test that a record with only `not-offered` statuses gives `0% implemented`.
3. `scripts/requirements.ts`, record schema cases: `not-offered` conforms, and another status
   still does not.
4. `npm run templates:check` fails until `npm run templates:write` regenerates the bundle. The
   bundle tests of `scripts/templates.ts` run the new checker against the store.
5. The scenarios of [SRF-022] are `by-design` (decision 5). No store script can check them.

## Risks / Trade-offs

1. [A later change adds an optional feature and does not list its requirement] → A binding that
   does not offer the feature gives `not-implemented`, and its badge drops below 100%. The binding
   can then ask for the marker. The review of a change that adds an optional feature
   applies the criterion of decision 11.
2. [A binding gives `not-offered` to a feature that it does offer] → The checker cannot see the
   features of a binding. The record is a claim of the binding, as each status is today.
3. [A binding with an older pin reads a newer index] → The new member is optional, and the index
   keeps `format` 1 (decision 12).

## Migration Plan

Each binding moves its pin in its own repository. At the new pin, it gives [SRF-022] a status and
adopts the rule. It moves each conditional requirement whose feature it does not offer to
`not-offered`, and runs the binding checker with `--write`. Each binding gets the pin-move issue
after the release.

[SRF-004]: ../../specs/binding-surface/spec.md#requirement-srf-004-contract-identifiers-in-a-traceability-record-resolve-in-the-requirement-index
[SRF-016]: specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[SRF-016.03]: specs/binding-surface/spec.md#scenario-srf-01603-cited-requirement-is-implemented
[SRF-017]: specs/binding-surface/spec.md#requirement-srf-017-the-badge-text-states-the-version-the-implemented-share-and-the-pass-share
[SRF-018]: ../../specs/binding-surface/spec.md#requirement-srf-018-a-binding-shows-the-sticker-only-when-it-meets-the-sticker-conditions
[SRF-020]: ../../specs/binding-surface/spec.md#requirement-srf-020-a-binding-that-runs-the-shipped-evaluator-keeps-its-files-unchanged-and-records-them
[SRF-022]: specs/binding-surface/spec.md#requirement-srf-022-a-binding-publishes-only-artifacts-that-its-own-release-pipeline-built-and-checked
[SRF-022.04]: specs/binding-surface/spec.md#scenario-srf-02204-registry-without-signatures
[SRF-022.05]: specs/binding-surface/spec.md#scenario-srf-02205-run-that-did-not-cover-the-corpus
[SRF-016.06]: specs/binding-surface/spec.md#scenario-srf-01606-binding-that-offers-a-feature-gives-its-requirements-a-status-of-use
[PRS-010]: ../../specs/document-parsing/spec.md#requirement-prs-010-a-binding-can-limit-the-resources-that-a-parse-uses
[PRS-011]: ../../specs/document-parsing/spec.md#requirement-prs-011-a-binding-can-limit-the-structured-entries-of-a-parse-error
[ELV-004]: ../../specs/element-validation/spec.md#requirement-elv-004-a-binding-can-limit-the-resources-that-element-validation-uses
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-029]: ../../specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment
[STO-053]: ../../specs/contract-store/spec.md#requirement-sto-053-the-contract-store-publishes-a-requirement-index
[STO-064]: specs/contract-store/spec.md#requirement-sto-064-the-binding-checker-checks-the-derived-members-of-the-record
[STO-064.05]: specs/contract-store/spec.md#scenario-sto-06405-not-offered-status-of-a-requirement-that-is-not-conditional-fails
[STO-087]: specs/contract-store/spec.md#requirement-sto-087-the-requirement-index-marks-each-conditional-requirement
[STO-087.03]: specs/contract-store/spec.md#scenario-sto-08703-listed-identifier-that-the-index-does-not-hold-fails
[VER-007]: ../../specs/schema-versioning/spec.md#requirement-ver-007-each-binding-keeps-its-own-expected-conformance-failures
[REF-006]: ../../specs/reference-resolution/spec.md#requirement-ref-006-the-binding-reads-the-first-candidate-of-a-resource
[REF-009]: ../../specs/reference-resolution/spec.md#requirement-ref-009-the-first-byte-selects-json-or-yaml
[REF-012]: ../../specs/reference-resolution/spec.md#requirement-ref-012-a-resolver-that-a-binding-offers-reports-a-refused-uri-as-a-read-error
[YML-001]: ../../specs/yaml-documents/spec.md#requirement-yml-001-yaml-support-is-optional-and-a-binding-that-offers-it-conforms-in-full
[YML-001.01]: ../../specs/yaml-documents/spec.md#scenario-yml-00101-binding-without-yaml
[YML-002]: ../../specs/yaml-documents/spec.md#requirement-yml-002-a-yaml-input-is-one-yaml-12-document-in-utf-8
[YML-007]: ../../specs/yaml-documents/spec.md#requirement-yml-007-a-typed-yaml-parser-behaves-as-a-typed-json-parser
[YML-010]: ../../specs/yaml-documents/spec.md#requirement-yml-010-a-grammar-error-of-a-scalar-carries-the-location-of-the-scalar
