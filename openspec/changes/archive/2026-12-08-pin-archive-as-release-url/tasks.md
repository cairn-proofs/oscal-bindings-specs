# Tasks

## 1. Record schema

- [x] 1.1 Add the pattern `^https://` to `pin.archive` in `openspec/traceability.schema.json`.
  Change the example records in `scripts/requirements.ts` and `scripts/traceability.ts`, and the pin
  in `fixture()` of `scripts/templates.ts`, to hold a release asset URL. Add self-tests whose names
  start with `SRF-021.01` and `SRF-021.02`. Verify that `npm run requirements:self-test`, `npm run
  traceability:self-test` and `npm run templates:self-test` pass.

## 2. Install script

- [x] 2.1 Change `templates/binding/bin/install.sh`. It reads the archive file from `--archive`,
  which has precedence, or from `OSCAL_SPECS_ARCHIVE`. It accepts `--archive` when the record
  exists. It fails for `--sha256` when the record holds a pin, and changes no file. It sets no rule
  on where the file is, and it does not rewrite the path. On each run it writes `pin.archive` as the
  release asset URL for `VERSION` of the archive, with `+` written as `%2B`. It also does this for
  an existing record. Update its header comment, its usage text and its closing "Next:" message. The
  message names `--archive <file>` or `OSCAL_SPECS_ARCHIVE` in the command that refreshes `badge`.
  Verify with the tests in task 2.2.
- [x] 2.2 Change the install tests in `scripts/templates.ts`. The helper stops copying the archive
  into `vendor/`. Rename the tests `STO-065.01` to `STO-065.04` to `STO-078.04`, `STO-080.01`,
  `STO-080.02` and `STO-080.03`. Remove the test `STO-065.05`. Add tests for `STO-078.03`,
  `STO-079.01`, `STO-079.02`, `STO-079.03`, `STO-080.04` and `STO-080.05`. Add a case with an
  archive outside the repository. Add a case where an existing record holds a path. Verify that `npm
  run templates:self-test` passes.

## 3. Pre-commit hook

- [x] 3.1 Change `templates/binding/hooks/pre-commit`. It reads the archive file from
  `OSCAL_SPECS_ARCHIVE` and sets no default. When the variable is not set, or names no file, the
  hook fails with a message that holds the value of `pin.archive` and the name
  `OSCAL_SPECS_ARCHIVE`. It reads `pin.sha256` as before. Update its header comment. Change the hook
  tests in `scripts/templates.ts` to set the variable. Add tests for `STO-078.01` and `STO-078.02`.
  The test for `STO-078.02` asserts that the message holds the URL from the staged record. The test
  for `STO-078.01` uses a minimal store archive outside the repository, as the install tests do.
  Verify that `npm run templates:self-test` passes.

## 4. Generated text

- [x] 4.1 Change the text in `scripts/templates.ts` that generates `templates/binding/README.md`,
  including the sentence that tells the binding to run the install script again to refresh `badge`.
  Change `templates/binding/AGENTS.md` and step 5 of `docs/sticker.md` in the same way. They state
  that the archive can be at any path. They state that `OSCAL_SPECS_ARCHIVE` and `--archive` give
  its location, and that `pin.archive` is a URL. They state that a pin move edits `pin.sha256` and
  then runs the install script with the new archive file. Run `npm run templates:write`, which also
  regenerates the binding checker. Verify that `npm run templates:check` passes and that no template
  text says that the archive must be in the repository.

## 5. Specs and version

- [x] 5.1 Sync the delta specs into the main specs. Add `SRF-021` to `binding-surface`. Add
  `STO-078`, `STO-079` and `STO-080` to `contract-store`, and remove `STO-065`. Place each
  requirement in reading order. In `openspec/spec-ids.yaml`, set `next` of `SRF` to 22 and of `STO`
  to 81. Add a `retired` entry for `STO-065` with `replaced_by: STO-078`. Run `npm run
  requirements:write` and `npm run coverage:write`. Verify that `npm run spec-ids` and `npm run
  coverage:check` pass.
- [x] 5.2 Set `VERSION` to `0.12.0+oscal.1.2.3`, a breaking increment. Verify that `npm run
  version:check` passes.
- [x] 5.3 Run `npm run check` with the pinned `openspec` binary. It must pass. Run it on an idle
  machine, because one test measures time.

## Workflow follow-up

- Archive the change in the same pull request with `openspec archive --skip-specs`, because task 5.1
  syncs the specs by hand.
- After the merge, push the tag `v0.12.0+oscal.1.2.3` and publish the release. In the release notes,
  state three facts. `pin.archive` is now a URL. `OSCAL_SPECS_ARCHIVE` names the archive file for
  the hook. A binding does not need to commit the archive. Record the archive `sha256`.
- Each binding gets a pin-move issue. A binding runs the install script of the new archive with
  `--archive <file>` once, and sets `OSCAL_SPECS_ARCHIVE` for its hook.
