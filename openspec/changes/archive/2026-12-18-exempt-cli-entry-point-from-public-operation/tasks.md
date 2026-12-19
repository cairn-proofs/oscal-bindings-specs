# Tasks

## 1. Spec

- [x] 1.1 Sync by hand. In the Purpose of `openspec/specs/binding-surface/spec.md`, after the
  sentence that defines a public operation, add: "The entry-point function of a command-line
  validator is not a public operation ([CLI-002])." Verify that `npm run spec-ids`, `npm run validate` and `npm run requirements:check`
  pass.

## Workflow follow-up

- Archive the change with `openspec archive exempt-cli-entry-point-from-public-operation
  --skip-specs`, because task 1.1 syncs the Purpose by hand.
