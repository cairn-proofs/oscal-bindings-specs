# Tasks

## 1. Specs

- [x] 1.1 Sync the delta specs into the main specs, add [SRF-024] to
  `openspec/conditional-requirements.yaml` and `openspec/oscal-classification.yaml` (`false`), set
  `next` of `SRF` to 25 and of `STO` to 117, and run `npm run requirements:write`. Verify that
  `npm run spec-ids` passes.

## 2. Checker

- [x] 2.1 Make `checkGoEvaluator` of `scripts/binding-check.ts` fail on `go.work` and on
  `vendor/<module path>`, with self-tests for `SRF-024.01`, `SRF-024.02` and `STO-116.01` to
  `STO-116.03` in `scripts/templates.ts`. Run `npm run templates:write`. Verify that the self-tests
  pass.
- [x] 2.2 Add the `not-offered` rule of [SRF-024] to `scripts/traceability.ts` with a self-test.
  Verify that it passes.
- [x] 2.3 State the rule in `docs/evaluator.md` and `templates/binding/AGENTS.md`. Verify that
  `npm run check` passes.

## 3. Integration

- [x] 3.1 Run `npm run coverage:write` and `npm run check`. Verify that both pass.

## Workflow follow-up

- Archive the change with `openspec archive evaluator-go-build-overrides --skip-specs`, because task
  1.1 syncs the specs by hand.
- At the next release, each binding gets a pin-move issue and gives [SRF-024] a status.

[SRF-024]: specs/binding-surface/spec.md#requirement-srf-024-a-go-binding-keeps-no-other-source-of-the-evaluator-module
