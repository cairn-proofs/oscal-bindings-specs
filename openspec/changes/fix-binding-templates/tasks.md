# Tasks

## 1. Binding checker

- [x] 1.1 In `main` of `scripts/binding-check.ts`, run `checkSpecIds` only when the binding has
  `openspec/spec-ids.yaml`, as [design.md, decision 9](design.md#9-the-binding-checker) states.
  Update the header comment. Add a self-test in `scripts/templates.ts` whose name starts with
  `STO-056.06`: the bundle passes a fixture with no ledger and a valid record. Run
  `npm run templates:write`, then verify that `npm run templates:self-test` and
  `npm run templates:check` pass.

## 2. Pre-commit hook

- [x] 2.1 Change `templates/binding/hooks/pre-commit` as
  [design.md, decision 6](design.md#6-the-hook) states: the `openspec` check and
  `openspec validate` run only when the staged files hold `openspec/spec-ids.yaml`, and the hash
  failure holds the `pin.archive` URL and the sentence that the file is not the pinned archive.
  Update its header comment. Add self-tests whose names start with `STO-055.06`, `STO-055.07` and
  `STO-081.01`, with the `PATH` that
  [design.md, Testability](design.md#testability) item 2 gives. Verify that
  `npm run templates:self-test` passes.

## 3. Install script: default files and the AGENTS.md block

- [x] 3.1 Rewrite `templates/binding/AGENTS.md` as the contract store block of
  [design.md, decision 5](design.md#5-the-contract-store-block-of-agentsmd): the two marker lines,
  the heading `## OSCAL bindings contract store`, the sections in that order, no link
  definitions, and no section "Binding notes". The pin-move item and the reading section state no
  clone and no checkout. Verify that
  `awk 'length($0) > 120' templates/binding/AGENTS.md` prints nothing, and that the
  `STO-055.05` self-test and the guide citation self-test pass.
- [x] 3.2 Change `templates/binding/bin/install.sh` for the default run: no copy of
  `openspec/config.yaml`, no ledger write without `--openspec`, the order of
  [design.md, decision 3](design.md#3-order-of-the-install-script), and the `AGENTS.md` cases of
  decision 5 with their messages. Remove `openspec/config.yaml` from the list of required template
  files. Update the header comment, the usage text and the closing message: no tag to check out,
  and notes go outside the contract store block. Verify with task 3.3. The template config stays until task 5.1.
- [x] 3.3 Change the install self-tests in `scripts/templates.ts`. The list `installed` holds the
  default files only. Remove the test that the install prints a tag to check out. Add self-tests
  whose names start with `STO-082.01` to `STO-082.04`, `STO-083.01`, `STO-083.02`, `STO-084.01` and
  `STO-084.02`. A failure test checks with `snapshot` that no file changed. Verify that
  `npm run templates:self-test` passes.

## 4. Install script: the option --openspec

- [x] 4.1 Add `--openspec` and `--store-dir <dir>` to `templates/binding/bin/install.sh`, as
  [design.md, decisions 2, 4, 7 and 8](design.md#2-options-of-the-install-script) state: the ledger
  and the scaffold config when each does not exist, the store id, the directory and registry checks
  before any write, the extraction, `schema: spec-driven`, the registration, the removal of a
  directory that the run created when the registration fails, and the check of the `references`
  entry. `--store-dir` without `--openspec` is a usage error. The `again` command holds both options
  when they were given. Change the header of `templates/binding/openspec/spec-ids.yaml` to say that
  the rules are in the contract store block of `AGENTS.md`. Verify with task 4.2.
- [x] 4.2 Add install self-tests whose names start with `STO-085.01` to `STO-085.03` and
  `STO-086.01` to `STO-086.04`. `STO-085.03` also covers a comment line and an unrelated `id:` key.
  `STO-086.02` also covers a registered id with a deleted directory, and `STO-086.03` also covers a
  `store.yaml` with the id and no `version: 1`, with `snapshot`. Each sets `XDG_CONFIG_HOME`, `XDG_DATA_HOME` and `HOME` below the
  test directory, and uses a `--store-dir` below it. Add a test that `--store-dir` without
  `--openspec` exits with 2. Verify that `npm run templates:self-test` passes, and that
  `openspec store list --json` outside the tests shows no store that a test registered.

## 5. Generator and documentation

- [x] 5.1 Delete `templates/binding/openspec/config.yaml` and remove the config generator and its self-tests from `scripts/templates.ts`, as
  [design.md, decision 10](design.md#10-generator-and-generated-text) item 1 states. Remove `CONFIG` from the `fixture()`
  helper. Change the template README text in `generateReadme` as item 2 states. Run `npm run templates:write`. Verify
  that `npm run templates:check`, `npm run templates:self-test` and `npm run typecheck` pass, and
  that `templates/binding/README.md` holds no "check out" and no "Binding notes".
- [x] 5.2 Rewrite `README.md` "Use the contract store", and change the contract store `AGENTS.md`
  and `CONTRIBUTING.md`, as decision 10 items 3 to 5 state. In `DEVELOPING.md`
  line 108, name only the identifier checks as the reason for `npm run templates:write`, and remove
  "config" from the file list of `templates/binding/` in `README.md`. Verify that
  `git grep -n "STO-058\|template config\|check out the new tag" -- README.md AGENTS.md CONTRIBUTING.md DEVELOPING.md`
  prints nothing, and that `npm run binding-links:check` and `npm run shipped:check` pass.
- [x] 5.3 In `.github/workflows/pin-move-check.yml`, change the issue text that tells a binding to
  check out the tag in a contract store clone, as item 7 of "What Changes" in
  [proposal.md](proposal.md) states. The text then follows the `--openspec` flow: the binding runs
  the install script of the new archive, and no text tells it to check out a tag. Verify that
  `grep -n "check out" .github/workflows/pin-move-check.yml` prints nothing, and that
  `actionlint .github/workflows/pin-move-check.yml` and `npm run binding-links:check` pass.

## 6. Specs, ledger and checks

- [x] 6.1 Sync the delta specs into `openspec/specs/contract-store/spec.md`: change STO-055 and
  STO-056, add STO-081 to STO-086 below STO-080 in the order of the delta, and remove STO-058. In
  `openspec/spec-ids.yaml`, apply [design.md, decision 11](design.md#11-ledger-and-version) item 1.
  Run `npm run requirements:write` and `npm run coverage:write`. Verify that `npm run spec-ids`,
  `npm run requirements:check` and `npm run coverage:check` pass.
- [x] 6.2 Keep `VERSION` at `0.13.0+oscal.1.2.3`, as decision 11 item 2 states. Verify that
  `npm run version:check` and `npm run releases:check` pass.
- [ ] 6.3 Run `npm run check` with the pinned tools on an idle machine, because one test measures
  time. It must pass.

## Workflow follow-up

- Archive the change in the same pull request with `openspec archive --skip-specs`, because task 6.1
  syncs the specs by hand.
- After the merge, push the tag `v0.13.0+oscal.1.2.3` and publish the release. In the release
  notes, state that the install script no longer writes `openspec/config.yaml`, that `--openspec`
  registers the pinned archive as an OpenSpec store, and that `AGENTS.md` has a marked contract
  store block. Record the archive `sha256`.
- Each binding gets a pin-move issue. A binding that uses OpenSpec runs the install script of the
  new archive with `--openspec`, and sets its `references` entry to the printed store id. Its
  `openspec/config.yaml` is its own from now on.
- Close #219, #220, #209 and #222, and then #225.
