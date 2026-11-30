# Tasks

## 1. Ledger and index

- [x] 1.1 In `scripts/check-spec-ids.ts`, require `implemented-by` in each prefix entry of the contract store ledger, and
  read it. A binding ledger needs no `implemented-by`. Add `implemented-by` to each prefix entry of
  `openspec/spec-ids.yaml`: `contract-store` for `STO`, `MDL` and `NAM` (their capabilities have no spec, and their requirements are retired into
  `STO` and `GEN`), `binding` for each other prefix. Verify: self-tests `STO-061.01` and `STO-061.02` pass.
- [x] 1.2 In `scripts/requirements.ts`, list only the requirements of the capabilities that the ledger gives
  `implemented-by` `binding` ([STO-053]). Check each other reader of the index (`scripts/templates.ts`,
  `scripts/traceability.ts`, `scripts/build-archive.ts`) for a use of a contract-store entry. Verify: self-tests
  `STO-053.05` and `STO-053.06` pass.
- [x] 1.3 Rewrite `openspec/traceability.schema.json` for format 2 ([SRF-015]). Verify: the self-test of
  `scripts/requirements.ts` covers `SRF-015.01` and `SRF-015.02`.

## 2. Binding checker

- [x] 2.1 In `scripts/traceability.ts`, add the rules of [SRF-016], [SRF-017], [SRF-019] and [STO-064]. The implemented
  share is 0 for a record with no status. `SRF-004.03` follows from the index of task 1.2. Verify: self-tests
  `SRF-016.01` to `SRF-016.03`, `SRF-017.01` to `SRF-017.05`, `SRF-019.01` to `SRF-019.03`, `SRF-004.03` and
  `STO-064.01` to `STO-064.04` pass.
- [x] 2.2 In `scripts/binding-check.ts`, add `--write` and `--results <file>` ([STO-063]). Verify: self-tests
  `STO-063.01` to `STO-063.03` pass.

## 3. Templates

- [x] 3.1 Change `templates/binding/hooks/pre-commit` and `templates/binding/bin/install.sh` to read `pin` from the
  record ([STO-065]). Change the empty record and the template README text in `scripts/templates.ts`, and change
  `templates/binding/AGENTS.md`. Run `npm run templates:write`. Verify: `npm run templates:check` and the template
  self-tests for `STO-065.01` to `STO-065.03` pass.
- [x] 3.2 In `scripts/templates.ts`, let the contract store mark an entry of its `openspec/config.yaml` as its own, and
  leave a marked entry out of the template config ([STO-058]). Fail when a mark matches no entry. Verify: self-tests
  `STO-058.04` and `STO-058.05` pass, and `STO-058.01` to `STO-058.03` still pass.
- [x] 3.3 In `openspec/config.yaml`, add a rule next to the rule for a new capability: a new capability sets
  `implemented-by` in `openspec/spec-ids.yaml` ([STO-061]). `binding` makes each binding give each requirement of the
  capability a status, and counts the requirements in the badge ([SRF-016], [SRF-017]). `contract-store` keeps them
  out of binding records ([SRF-004]). Mark the rule as an entry of the contract store, add `implemented-by` to the
  ledger header comment. Add a shared rule, not marked: a spec of a capability that a binding implements does not
  depend on a requirement of a capability that the contract store implements. It does not cite one, and it does not use
  a term or a rule that only such a requirement defines. It states the rule, or it names the shipped file that holds
  the data. Run `npm run templates:write`. Verify: the template
  config has the shared rule and no `implemented-by`, and `npm run templates:check` passes.

## 4. Sticker

- [x] 4.1 Rewrite `docs/sticker.md` for one badge that reads `$.badge`. Remove the `spec-pin.json` steps and the
  workflow steps. Verify: the badge URL renders with a placeholder repository.
- [x] 4.2 In `scripts/build-archive.ts`, replace the self-tests of [SRF-008] with `STO-062.01` and `STO-062.02`.
  Verify: `npm run archive:self-test` passes.
- [x] 4.3 Update the sticker text in `README.md`. Verify: `npm run binding-links:check` passes.

## 5. Contract boundary

- [x] 5.1 In `scripts/build-archive.ts`, put the spec of each capability that the ledger gives `implemented-by`
  `binding` in the archive, and no other spec ([STO-066]). Keep `CONTENTS` a literal array of double-quoted strings
  that ends with `];`, because `scripts/verify-release.sh` reads it as text. Make the build fail when the spec paths in
  `CONTENTS` differ from the capabilities that the ledger marks `binding`. Verify: self-tests `STO-066.01` to
  `STO-066.03` pass.
- [x] 5.2 Add a check that no Markdown or JSON file of the archive cites a requirement or a scenario of a capability
  that the contract store implements, or links to its spec ([STO-067]). The check also fails for the path of such a spec in a JSON string or in prose. Run it in `npm run check`. Verify:
  self-tests `STO-067.01` to `STO-067.04` pass.
- [x] 5.3 In the binding checker, fail a citation of a requirement of a capability that the contract store implements
  ([STO-056]). Change `checkGuideCitations` and `ADDED_RULES[1]` (the citation rule of the template config) in
  `scripts/templates.ts` to the new wording of [STO-056] item 2. Run `npm run templates:write`. Verify: self-test
  `STO-056.05` passes, and `npm run templates:check` passes.
- [x] 5.4 In `scripts/names.ts`, move the self-tests of the consumer checks to the requirements that replace them:
  `STO-019.01` to `STO-019.04` become `GEN-004.01` to `GEN-004.04`, and the consumer test of `STO-020.01` becomes
  `GEN-004.05`. Add `GEN-001.03`. Make `STO-016.03` and `STO-020.01` test the contract store checks. Move the
  self-tests of `STO-047` to `STO-048.04`, or remove them where `STO-048.04` already covers them. Verify:
  `npm run names:self-test` passes.
- [x] 5.5 In `scripts/constraints.ts`, rename the self-test `CNS-009.01` to `STO-068.01`, and change the `CNS-009`
  comments in `scripts/constraints.ts`, `scripts/constraints-lib.ts` and `scripts/constraints-check.ts` to `STO-068`.
  In `corpus/1.2.3/cases.json`, make the case `element/property-name-of-parent-entry` cite `CNS-018.03`. Verify:
  the self-test of `scripts/constraints.ts` and `npm run corpus:check` pass.
- [x] 5.6 Replace the citations of contract-store requirements in `corpus/1.2.3/README.md` (`STO-005`, `STO-014`),
  `templates/binding/AGENTS.md` (`STO-003`, `STO-056`, `STO-057`) and the template README text in
  `scripts/templates.ts` (`STO-055` to `STO-058`) with a statement of the rule. Replace "See openspec/specs/contract-store." in the `description` of
  `manifest/names.schema.json` and `manifest/overrides.schema.json`, and the first paragraph of
  `manifest/1.2.3/README.md`, with a statement of what the file holds and who reads it. Update the description of the
  index and of the archive contents in `README.md`, `CONTRIBUTING.md`, `.agents/summary/data_models.md` and
  `.agents/summary/interfaces.md`. Run `npm run templates:write`. Verify: `npm run templates:check` passes, and the
  check of task 5.2 reports no failure in these files.

## 6. Sync, archive and integration

- [x] 6.1 Sync the deltas into the main specs. Put [SRF-015] to [SRF-019] below [SRF-004] and [SRF-010], whichever is
  later, in the order of the delta, because [SRF-016] and [SRF-018] use the terms of [SRF-003] and [SRF-004]. Put
  [STO-061] directly above [STO-053], which cites it. Put [STO-062] to [STO-067] below [STO-060], in the
  order of the delta. Put [STO-068] directly above [STO-060], which cites it. Put [GEN-004] above [GEN-001], which cites
  it, and [GEN-005] and [GEN-006] below [GEN-003]. A delta cannot remove a scenario, so remove the scenario
  `STO-038.02` from the main spec by hand. Verify: each requirement has 500 characters or fewer, and
  `npm run spec-ids` reports no citation of a requirement below it.
- [x] 6.2 Update `openspec/spec-ids.yaml`. Set `SRF` `next: 20`, `STO` `next: 70` and `GEN` `next: 7`. Retire `SRF-008`
  and `SRF-009` with `replaced_by` `STO-062` and `SRF-018`. Retire `STO-019`, `STO-042` and `STO-047` with
  `replaced_by` `GEN-004`, `GEN-005` and `GEN-006`, and point the older entries that name them at the same targets:
  `NAM-003` at `GEN-004`, `MDL-009` at `GEN-005` and `MDL-003` at `GEN-006`. Retire `CNS-009` with `replaced_by`
  `CNS-018`. Retire the scenario `STO-038.02` with `replaced_by` `GEN-005.01`. In `openspec/scenario-checks.yaml`,
  move the `by-design` reasons of `STO-042.01` and `STO-042.02` to `GEN-005.01` and `GEN-005.02`, and remove the
  entries of `STO-038.02` and of `SRF-009.01` to `SRF-009.04`, whose scenarios are retired. Add `by-design` reasons
  for `GEN-005.03`, `GEN-005.04`, `GEN-006.01`, `GEN-006.02`, `SRF-018.01` to `SRF-018.04` and `STO-065.01` to `STO-065.03` where no
  script can observe them. Run `npm run requirements:write` and `npm run coverage:write`. Verify: `npm run spec-ids`,
  `npm run coverage:check` and the check of task 5.2 pass.
- [x] 6.3 Set `VERSION` to `0.11.0+oscal.1.2.3`, a breaking increment for a record format and identifiers that older
  bindings cannot read. Verify: `npm run version:check` and `npm run releases:check` pass.
- [x] 6.4 Archive the change. Verify: `openspec list --json` shows no active change with this name.
- [x] 6.5 Run `npm run check`. If `npm run templates:check` fails, run `npm run templates:write` and run
  `npm run check` again. Verify: `npm run check` passes.

## Workflow follow-up

- After the contract store release, open a pin-move issue in each binding tracker that does not call
  `pin-move-check.yml`.
- Open an issue in each binding tracker to move its record to format 2, give a status to each requirement in the
  index, remove `spec-pin.json` and the workflow badge, and add the sticker. The issue also says to cite `GEN-004`,
  `GEN-005` and `GEN-006` in place of the retired `STO-019`, `STO-042` and `STO-047`, and to remove each citation of
  a contract-store requirement from the specs of the binding.
- Open an issue in the contract store for the requirements that have no corpus case, starting with the generated
  names, so that a binding can check them.
