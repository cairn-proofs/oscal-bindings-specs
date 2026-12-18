# Design

## Context

See [proposal.md](proposal.md#why) and [issue
#268](https://github.com/cairn-proofs/oscal-bindings-specs/issues/268). The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/268#issuecomment-7828691471)
gives two decisions, three proposed defaults and three points for the design. This design records
the answers to those points and how the store adds the new capability.

1. The change is a contract change. It adds one spec and edits hand-edited lists, one script
   constant and `VERSION`. It changes no corpus case, no Dafny source, no evaluator, no manifest,
   no record schema and no binding checker rule.
2. The parse-from-file operations exist: [PRS-002] for JSON and [YML-006] for YAML. Their errors
   are a parse error ([ERR-004]), a not-found error ([ERR-006]) or a read error ([ERR-012]).
3. A structured entry of a parse error identifies its location ([PRS-006], [PRS-021]). A
   constraint failure entry also carries the `id` of its manifest entry ([PRS-015]). The corpus
   names the same two values `id` and `location` in `expected-constraints`
   (`corpus/1.2.3/README.md`).
4. Some parse errors carry no structured entry: input that is not valid JSON or not UTF-8, input
   that names no document type ([PRS-013]), and input over a limit ([PRS-012]). The error still
   has a category, and it can carry the limit property ([ERR-010]). The contract defines no text
   for the message of a parse error: [PRS-006] and [ERR-003] require only that an entry identifies
   its location.
5. `openspec/conditional-requirements.yaml` lists the conditional requirements of [SRF-016]. A
   binding gives `not-offered` to a conditional requirement for a feature that the text of the
   requirement names, when the binding does not offer the feature.
6. `scripts/build-archive.ts` (`CONTENTS`) lists each spec directory by name. The archive check of
   [STO-066] fails when a capability with `implemented-by` `binding` has no `CONTENTS` entry.
7. `openspec/oscal-classification.yaml` needs a value for each requirement of the index
   ([STO-100]). `openspec/scenario-checks.yaml` needs a check or a reason for each scenario.
8. `VERSION` is `0.13.1+oscal.1.2.3`. The latest release is `v0.13.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Two bindings that ship a validator give the same exit status and the same JSON report value for
   the same files. The exceptions are the choices that the contract leaves to the binding
   (decisions 3, 8 and 9).
2. A binding without a validator reaches `100% implemented` ([SRF-017]).

**Non-Goals:**

1. A corpus run of the validators (issue #268, decision 3, and decision comment, default 2).
2. A JSON Schema for the report. The issue does not ask for one.
3. A change to a binding. Each binding change goes to the tracker of that binding.
4. The knowledge base in `.agents/summary/`. Its own workflow regenerates it.

## Decisions

1. **The requirements go in a new capability `command-line-validator` with the prefix `CLI`.**
   Source: `openspec/config.yaml` (place requirements to minimize inter-spec dependencies) and the
   precedent of `yaml-documents`, an optional feature with its own capability. The validator is not
   a public operation (decision 4), so it does not fit `binding-surface`, which defines public
   operations. `implemented-by` is `binding`, so the index holds the requirements and each binding
   gives them a status (issue #268, proposal).
2. **Each requirement is conditional and names the validator in its text.** [CLI-005] says "the
   command-line validator writes", and [CLI-006] says "the command-line validator", so [SRF-016]
   applies to each. Source: issue #268,
   proposal ("A binding that does not ship one gives them the status `not-offered`"), and
   [SRF-016], which allows `not-offered` only for a feature that the text of the requirement names.
   So no requirement of the capability applies to a binding without a validator, and the
   capability has no requirement like [YML-001]. The optional status is in the first sentence of
   [CLI-001] ("A binding MAY offer").
3. **The validator selects the YAML operation for a file that it recognizes as YAML, and the
   contract does not define how.** Source: decision comment, decided 1. A binding without YAML
   recognizes no file as YAML. So it parses each file with [PRS-002], and a YAML file is not valid
   ([CLI-001.02]). Source: issue #268, proposal item 1 (the validator uses the parse operations
   that the binding offers) and decided 1 (no input that a parse operation does not accept). An
   exit status `2` for a YAML file would be behavior that no parse operation defines.
4. **The validator is not a public operation, and the record holds no entry for it or for its
   entry-point function ([CLI-002]).** Source: decision comment, default 1. Issue #268, decision
   2, asks the contract to state it. The Purpose of `binding-surface` defines a public operation
   as an export of the public API. A binding can export the function that its executable calls, so
   [CLI-002] names that function too. The binding checker cannot see an executable, so it gets no
   new rule.
5. **The exit statuses have an order, and `2` comes first ([CLI-003]).** Source: issue #268,
   proposal item 2. The item defines `1` for "at least one file is not valid" and `2` for a file
   that cannot be found or read. Both can apply to one run. A consumer reads `1` as "each file was
   checked". With a missing file, that is false, so `2` wins.
6. **A not-found or read error does not stop the other files.** Source: issue #268, proposal item
   1 ("validates each file that it receives"). A usage error stops all files, because the
   validator cannot know what the caller asked for.
7. **No file argument is a usage error.** Source: issue #268, proposal item 2 defines a usage error
   and its status. A run with no file checks nothing, and a status `0` would pass a CI step whose
   file list is empty by mistake. A required operand that is absent is a usage error in the
   argument parsers of each binding language (for example, `argparse` exits with `2`).
8. **The report is one JSON array of one object for each file with a parse error ([CLI-004]).**
   This answers point 1 of "Left for the design". An object holds `path`, `message`, `failures`, `limit` and `incomplete`.
   1. Alternative: an object with one member for each path. Rejected. Two arguments can be the same
      path, and JSON object members have no order. An array keeps the order of the arguments.
   2. Alternative: a top-level object that holds the array. Rejected. No second member exists, and
      issue #268 asks only for "the failures of each invalid file".
   3. Valid files and files with a not-found or read error are not in the array. Source: issue #268,
      proposal item 3 ("the failures of each invalid file"), and [ERR-006] and [ERR-012], which
      say that these errors are not parse errors. The exit status `2` shows them
      ([CLI-004.04]). The text on standard error is the choice of the binding.
   4. `path` is the file argument as the caller gave it. Source: issue #268, proposal item 3 ("The
      CLI changes none of these values"). A consumer can then match an object to its own argument.
   5. The contract defines the JSON value, not its bytes. Whitespace and member order are free,
      because RFC 8259 gives object members no order. Source: tenet 2 (govern only what a
      consumer can observe). A consumer of a machine-readable report observes the parsed value.
9. **Each file object has a `message`, one non-empty string that the validator produces.** This
   answers point 2 of "Left for the design". Context item 4 shows that the contract defines no
   text for the message of a parse error, so the validator cannot copy it. Source: decision
   comment, default 3.3 ("The contract defines that the member exists and defines no wording").
   For a file with no entries, `failures` is `[]` ([CLI-004.03]). A
   failure object with no `location` is rejected. [PRS-006] says that each entry identifies its
   location, and the validator would add an entry that the parse error does not hold. The report
   shows a limit and an incomplete list in the members `limit` and `incomplete` ([CLI-007]). They
   are booleans that read the limit property of [ERR-010] and the statement of [PRS-012]. Source:
   issue #268, "Left for the design" item 2. A consumer then tells a truncated report from a
   complete one, and a file over a byte limit from malformed JSON.
10. **The member for a constraint failure is `id` ([CLI-005]).** This answers point 3 of "Left
    for the design". Source: decision comment, default 3.2 ("Use one name"), [PRS-015], the
    manifest member `id`, and context item 3. The issue body name `constraint` is a fourth name
    for the same value. `openspec/config.yaml` puts consistency first where interpretation is
    needed.
11. **Each failure has one non-empty `message` string, not a list `messages`.** Source: decision
    comment, default 3.3. The validator produces it, and the contract defines no text for it.
12. **The contract defines the option `--json` and no other option ([CLI-004], [CLI-006]).**
    Source: issue #268, proposal item 5. Without `--json`, the output is not defined (proposal
    item 4). An option of a binding cannot change the validity of a file, because [CLI-001] adds no
    behavior to the parse operation. `--json` can come before or after a file argument, so the
    position does not differ by binding. An option that prints help or a version is not a usage
    error and gives `0`, as the argument parsers of the binding languages do. The status of
    [CLI-003] needs a document for each file for `0`, so the contract defines no status for an
    outcome that it does not name, such as an internal fault (issue #268, proposal item 2: `0`
    "when every file is valid"). [CLI-006] holds these rules in a requirement of its own, because [CLI-003] and [CLI-004] reach the limit of 500
    characters.
13. **Each scenario is `by-design`.** The reason in `openspec/scenario-checks.yaml` is "The rule
    applies to the command-line validator of a binding, which no store script can observe."
    Source: decision comment, default 2 (no corpus check in this change), and the precedent of
    [SRF-022].
14. **The classification of each new requirement is `false`.** Source: `openspec/oscal-classification.yaml`
    gives `false` to "the contract's own (an API, a taxonomy of errors, a process ...)". OSCAL
    defines no command-line validator. The change has no departure from OSCAL.
15. **The main spec is synced by hand first.** The index, the conditional list and the coverage
    report read the main specs. The sync commit adds `CLI` to `openspec/spec-ids.yaml` with
    `capability: command-line-validator`, `next: 8` and `implemented-by: binding`. Source: the
    precedent of the change `binding-publishing-and-optional-status` (decision 20). The archive
    step then uses `openspec archive --skip-specs`.
16. **`VERSION` goes to `0.14.0+oscal.1.2.3`.** Source: [SRF-016] and the precedent of [SRF-022].
    Each record must hold a status for each requirement of the index. A record of the old pin
    then fails the checker at the new pin, until the binding adds seven statuses. With major 0, a minor
    step is a breaking increment ([STO-029]). `0.14.0` is one minor step above `v0.13.0`
    ([STO-004]), and it covers the patch of `0.13.1`.
17. **The tasks run no binding change.** Source: AGENTS.md, "Where a change goes". The pin-move
    follow-up goes in `## Workflow follow-up` of `tasks.md`.

## Error handling and validation

### Behavior of the validator

This table restates the spec for a binding author. The spec is normative.

| Condition | Kind | Exit status | `--json` output | Other files |
|---|---|---|---|---|
| An option that the binding adds to print help or a version | None | `0` | Nothing | Not validated |
| No file argument, or an option that the validator does not accept | Usage error, fatal | `2` | Nothing | Not validated |
| Path does not exist ([ERR-006]) | Recoverable, one file | `2` | No object | Validated |
| Path is a directory, has no read permission, or has a link loop ([ERR-012]) | Recoverable, one file | `2` | No object | Validated |
| Schema or constraint failure ([ERR-004]) | Recoverable, one file | `1`, unless a `2` applies | Object with the failures | Validated |
| Not valid JSON or UTF-8, no document type, over a limit | Recoverable, one file | `1`, unless a `2` applies | Object with `message`, `limit`, `incomplete` and `failures` `[]` or the entries | Validated |
| Each file valid | None | `0` | `[]` | Validated |

Text on standard error, and the output without `--json`, are the choice of the binding. The
contract defines no log.

### Input validation

1. File arguments: required, one or more. Each is a path string as the operating system gives it.
   The validator does not normalize it. A path that is not valid Unicode is converted by the
   language of the binding, so two bindings can differ for it. The decision comment accepts this
   kind of difference (decided 1).
2. `--json`: optional, no value, before or after a file argument. Each other option is the choice
   of the binding ([CLI-006]), and an option that the binding does not accept is a usage error.
3. The same path given twice is two file arguments. It gives two objects when it is not valid.

### Invariants and their owners

1. The validity of a file and the values of each failure: the parse operation of the binding
   owns them. The validator copies them ([CLI-001], [CLI-005]). This keeps one definition of
   validity in each binding.
2. The exit status and the report shape: the validator owns them ([CLI-003], [CLI-004]).
3. The set of conditional requirements: `openspec/conditional-requirements.yaml`, as today.

### Failures of the store checks

These failures can occur during the tasks. Each is fatal for its check, which prints the failure
and exits 1.

1. The conditional list names `CLI-001` before the main spec holds it:
   `[conditional] CLI-001 is not in the requirement index.` The fix is the order of the tasks.
2. A new requirement has no classification: `npm run departures:check` fails ([STO-100]).
3. A new scenario has no check: `npm run coverage:check` fails.
4. `CONTENTS` has no entry for the new spec: `npm run archive:self-test` fails ([STO-066]).
5. A requirement is over 500 characters: `npm run validate` fails.
6. The committed index differs from the generator output: `npm run requirements:check` fails.
   The fix is `npm run requirements:write`.

## Testability

1. No store script can run the validator of a binding. Each scenario is `by-design` (decision 13).
   Each binding tests its own validator against the scenarios.
2. The store checks cover the store files: `npm run spec-ids`, `npm run validate`,
   `npm run requirements:check`, `npm run departures:check`, `npm run coverage:check`,
   `npm run archive:self-test`, `npm run version:check` and `npm run releases:check`.

## Risks / Trade-offs

1. [Two bindings recognize YAML by different rules] → The report of a file can differ by binding.
   The decision comment accepts this (decided 1). A caller who needs the same result gives each
   file the extension that each binding recognizes.
2. [The message texts differ by binding] → The decision comment accepts this (default 3.3). A
   consumer compares `location` and `id`, which the contract defines.
3. [A binding ships a validator before it pins this version] → [SRF-005] applies only to a public
   operation, and the validator is not one. At the pin that holds [CLI-001] to [CLI-007], the
   binding conforms to them, because [SRF-016] allows no `not-offered` for a feature that the
   binding offers.
4. [No check enforces [SRF-016] for the validator] → The binding checker cannot see an executable,
   and [CLI-002] forbids a record entry for it, so the record holds no signal for it. A binding
   that ships a validator and gives `CLI-001` to `CLI-007` the status `not-offered` passes the
   checker. Review of the binding enforces the rule. A record member for the feature would need a
   change to `openspec/traceability.schema.json`, `scripts/traceability.ts` and the templates, and
   the decision comment does not ask for it.

## Migration Plan

Each binding moves its pin in its own repository. At the new pin, it gives `CLI-001` to `CLI-007`
the status `not-offered`, or conforms to them if it ships a validator. It runs the binding
checker with `--write`. Each binding gets the pin-move issue after the release.

[CLI-001]: specs/command-line-validator/spec.md#requirement-cli-001-a-command-line-validator-validates-each-file-with-a-parse-operation
[CLI-001.02]: specs/command-line-validator/spec.md#scenario-cli-00102-yaml-file-in-a-binding-without-yaml
[CLI-002]: specs/command-line-validator/spec.md#requirement-cli-002-the-command-line-validator-is-not-a-public-operation
[CLI-003]: specs/command-line-validator/spec.md#requirement-cli-003-the-exit-status-of-the-command-line-validator
[CLI-004]: specs/command-line-validator/spec.md#requirement-cli-004-the-option---json-prints-a-report-of-the-files-that-are-not-valid
[CLI-004.03]: specs/command-line-validator/spec.md#scenario-cli-00403-parse-error-without-structured-entries
[CLI-004.04]: specs/command-line-validator/spec.md#scenario-cli-00404-missing-file
[CLI-005]: specs/command-line-validator/spec.md#requirement-cli-005-each-failure-of-the-report-holds-one-structured-entry
[CLI-006]: specs/command-line-validator/spec.md#requirement-cli-006-a-binding-can-add-options-to-the-command-line-validator
[CLI-007]: specs/command-line-validator/spec.md#requirement-cli-007-each-file-object-of-the-report-states-a-limit-and-an-incomplete-list
[ERR-003]: ../../specs/error-model/spec.md#requirement-err-003-parse-errors-expose-structured-validation-detail
[ERR-004]: ../../specs/error-model/spec.md#requirement-err-004-inputs-that-are-not-a-valid-document-are-a-parse-error
[ERR-006]: ../../specs/error-model/spec.md#requirement-err-006-a-missing-file-is-a-not-found-error
[ERR-010]: ../../specs/error-model/spec.md#requirement-err-010-an-error-can-carry-portable-properties
[ERR-012]: ../../specs/error-model/spec.md#requirement-err-012-a-path-that-cannot-be-read-is-a-read-error
[PRS-002]: ../../specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path
[PRS-006]: ../../specs/document-parsing/spec.md#requirement-prs-006-schema-validation-failures-carry-structured-error-detail
[PRS-012]: ../../specs/document-parsing/spec.md#requirement-prs-012-a-parse-error-carries-each-entry-or-100-entries-or-more
[PRS-013]: ../../specs/document-parsing/spec.md#requirement-prs-013-the-root-key-selects-the-document-type-of-the-parse-failures
[PRS-015]: ../../specs/document-parsing/spec.md#requirement-prs-015-a-constraint-failure-is-a-parse-failure-that-names-its-constraint
[PRS-021]: ../../specs/document-parsing/spec.md#requirement-prs-021-a-fault-of-the-schema-has-the-location-of-its-failing-node
[SRF-005]: ../../specs/binding-surface/spec.md#requirement-srf-005-a-binding-local-operation-that-the-contract-defines-conforms-or-is-deprecated
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[SRF-017]: ../../specs/binding-surface/spec.md#requirement-srf-017-the-badge-text-states-the-version-the-implemented-share-and-the-pass-share
[SRF-022]: ../../specs/binding-surface/spec.md#requirement-srf-022-a-binding-publishes-only-artifacts-that-its-own-release-pipeline-built-and-checked
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-029]: ../../specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment
[STO-066]: ../../specs/contract-store/spec.md#requirement-sto-066-the-spec-artifact-holds-the-specs-of-the-capabilities-that-a-binding-implements
[STO-100]: ../../specs/contract-store/spec.md#requirement-sto-100-each-requirement-of-the-index-has-a-classification
[YML-001]: ../../specs/yaml-documents/spec.md#requirement-yml-001-yaml-support-is-optional-and-a-binding-that-offers-it-conforms-in-full
[YML-006]: ../../specs/yaml-documents/spec.md#requirement-yml-006-parse-an-oscal-document-from-a-yaml-file-path
