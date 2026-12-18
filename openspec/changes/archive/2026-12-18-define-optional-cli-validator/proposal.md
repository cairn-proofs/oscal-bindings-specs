# Proposal

## Why

[Issue #268](https://github.com/cairn-proofs/oscal-bindings-specs/issues/268) states the problem.
The TypeScript, Go and Python bindings each consider a command-line validator for a CI step or a
pre-commit hook. The contract does not define one. Each binding would then choose its own exit
statuses and report shape. A consumer in a CI step then sees different results for the same files.
The [decision
comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/268#issuecomment-7828691471)
answers the three questions of the issue.

## What Changes

1. **BREAKING** The new capability `command-line-validator` defines an optional command-line
   validator. Its requirements are [CLI-001] to [CLI-007]. Each binding gives each of them a
   status ([SRF-016]). A binding without a validator gives each of them `not-offered`.
2. [CLI-001]: the validator validates each file with the file-path parse operation of
   [PRS-002], or of [YML-006] for a YAML file. It adds no behavior that the parse operation does
   not define. The contract does not define how the validator recognizes a YAML file.
3. [CLI-002]: the validator and its entry-point function are not public operations of [SRF-001].
   The traceability record holds no entry for either.
4. [CLI-003]: the exit status is `0` when each file is valid, and `1` when a file is not valid. It
   is `2` for a usage error or a file that the parse operation cannot find or read. The contract
   defines no status for another outcome.
5. [CLI-004]: the option `--json` prints a JSON report of each file that is not valid. The
   contract defines no text form of the report.
6. [CLI-005]: each failure in the report has the members `location`, `message` and, for a
   constraint failure, `id`. `location` and `id` are the values of the parse error. `message` is a
   non-empty string, and the contract defines no text for it.
7. [CLI-006]: the contract defines no option other than `--json`. A binding can add options. An
   added option does not change the validity of a file, and an option that prints help or a
   version exits with `0`.
8. [CLI-007]: each file object in the report has the booleans `limit` and `incomplete`. They
   show a limit of the parse error and an incomplete list of entries.
9. `openspec/conditional-requirements.yaml` lists [CLI-001] to [CLI-007].
10. `VERSION` goes from `0.13.1+oscal.1.2.3` to `0.14.0+oscal.1.2.3`.

## Capabilities

### New Capabilities

1. `command-line-validator`: the optional executable that validates OSCAL files with the parse
   operations of a binding, its exit statuses and its JSON report. The prefix is `CLI`, and
   `implemented-by` is `binding`.

### Modified Capabilities

None.

## Impact

1. `openspec/specs/command-line-validator/spec.md`: the new spec, at the sync.
2. `openspec/spec-ids.yaml`: the new prefix `CLI` with `next` 8, in the sync commit.
3. `openspec/conditional-requirements.yaml`: seven new identifiers.
4. `openspec/oscal-classification.yaml`: the value `false` for each new requirement.
5. `openspec/scenario-checks.yaml`: a `by-design` reason for each new scenario.
6. `openspec/requirements.json` and `openspec/coverage.json`: regenerated.
7. `scripts/build-archive.ts`: `CONTENTS` gets the new spec directory.
8. `VERSION`: the minor step.
9. Bindings: each binding gives the new requirements a status at its next pin. A binding that
   ships a validator conforms to them. This work goes to the tracker of each binding with the
   pin-move issue.

[CLI-001]: specs/command-line-validator/spec.md#requirement-cli-001-a-command-line-validator-validates-each-file-with-a-parse-operation
[CLI-002]: specs/command-line-validator/spec.md#requirement-cli-002-the-command-line-validator-is-not-a-public-operation
[CLI-003]: specs/command-line-validator/spec.md#requirement-cli-003-the-exit-status-of-the-command-line-validator
[CLI-004]: specs/command-line-validator/spec.md#requirement-cli-004-the-option---json-prints-a-report-of-the-files-that-are-not-valid
[CLI-005]: specs/command-line-validator/spec.md#requirement-cli-005-each-failure-of-the-report-holds-one-structured-entry
[CLI-006]: specs/command-line-validator/spec.md#requirement-cli-006-a-binding-can-add-options-to-the-command-line-validator
[CLI-007]: specs/command-line-validator/spec.md#requirement-cli-007-each-file-object-of-the-report-states-a-limit-and-an-incomplete-list
[PRS-002]: ../../specs/document-parsing/spec.md#requirement-prs-002-parse-an-oscal-document-from-a-file-path
[SRF-001]: ../../specs/binding-surface/spec.md#requirement-srf-001-a-binding-exposes-only-operations-that-a-requirement-defines
[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[YML-006]: ../../specs/yaml-documents/spec.md#requirement-yml-006-parse-an-oscal-document-from-a-yaml-file-path
