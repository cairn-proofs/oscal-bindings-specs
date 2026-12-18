# Design

## Context

See [proposal.md](proposal.md#why). The term "public operation" has one definition, in the Purpose
of `binding-surface`. [SRF-001] and [SRF-003] each state one exception, for a generated model type.
Neither names the entry-point function of a command-line validator.

## Decisions

1. **Change the definition, not the two requirements.** Both rules use the term. One sentence in
   the definition covers both. [SRF-003] has 494 of the 500 characters that
   `openspec/config.yaml` allows, so a new sentence there does not fit.
2. **Keep [CLI-002] as it is.** Its text already says that the function is not a public operation.
   After this change, the definition agrees with it.
3. **No new scenario.** [CLI-002.02] already tests the case: an exported entry-point function with
   no entry in the record meets [SRF-003].
4. **The sync is by hand.** A delta spec holds requirements, not a Purpose. Archive the change with
   `--skip-specs`, as the archive of `define-optional-cli-validator` did.

[CLI-002]: ../../specs/command-line-validator/spec.md#requirement-cli-002-the-command-line-validator-is-not-a-public-operation
[CLI-002.02]: ../../specs/command-line-validator/spec.md#scenario-cli-00202-exported-entry-point-function
[SRF-001]: ../../specs/binding-surface/spec.md#requirement-srf-001-a-binding-exposes-only-operations-that-a-requirement-defines
[SRF-003]: ../../specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
