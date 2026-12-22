# Tasks

## 1. The register rules, the index generator and the checks

- [x] 1.1 Add `scripts/corpus-index.ts` with `parseRegister` and `checkRegister` of [D3], with the
      terms of [D2] and the validation rules of [D1]. Run `npm run headers:fix`. Add to the
      `selfTest` list of `scripts/check-corpus.ts` one test for each scenario of STO-117 and
      STO-118, named with the scenario identifier and `:`, and one test each for a YAML error, an
      unknown member and an empty `use`. Verify `npm run corpus:self-test`, `npm run typecheck`,
      `npm run lint` and `npm run headers:check` pass, and verify that the self-test output holds
      `STO-117.01:` to `STO-117.04:` and `STO-118.01:` to `STO-118.06:`, each with `PASS`.
- [x] 1.2 Add `renderIndex` of [D3] to `scripts/corpus-index.ts`, with the format of [D4] and the
      limits section of [D5]. Add one self-test for each scenario of STO-119 and STO-120 that
      checks the rendered text, named with the scenario identifier and `:`. Verify
      `npm run corpus:self-test`, `npm run typecheck` and `npm run lint` pass, and verify that the
      output holds `STO-119.01:` to `STO-119.05:`, `STO-120.01:` and `STO-120.02:`, each with
      `PASS`.
- [x] 1.3 In `scripts/check-corpus.ts`, make `corpusFiles` leave out each file named `README.md`
      ([D2] item 1), and add check 25 of [D3] to `main` and to the numbered list of the file
      comment. Verify `npm run corpus:self-test` and `npm run typecheck` pass, and verify that
      `npm run corpus:check` exits with code 1 and that each failure it prints names
      `document-register.yaml`, because the register does not exist yet.
- [x] 1.4 Change `NOT_STORE_TEXT` in `scripts/check-shipped.ts` as [D6] states, and add the
      self-test of [D6]. Verify `npm run shipped:self-test` and `npm run shipped:check` pass.

## 2. The register entries

- [x] 2.1 Add `corpus/1.2.3/document-register.yaml` with the header comment and `limits` of [D1]
      and [D5], and the entries of the 13 documents of `elements/`. Write each entry from the
      document and the cases that use it. Verify that `npm run corpus:check` reports no failure
      that names a path under `elements/`, and no failure of the file, of `limits` or of a member
      type.
- [x] 2.2 Add the entries of the 44 documents of `documents/valid/`. Verify that
      `npm run corpus:check` reports no failure that names a path under `documents/valid/`, and
      that the `copy` entries are
      the 14 documents of `documents/valid/` that are the `input` of a case with `source`, and
      no others.
- [x] 2.3 Add the entries of the 63 documents directly in `documents/invalid/`, each with
      `fault`. Verify that `npm run corpus:check` reports no failure that names a document
      directly in `documents/invalid/`.
- [x] 2.4 Add the entries of the 22 documents of `documents/resolution/` whose name does not start
      with `rp-`. Verify that `npm run corpus:check` reports no failure that names one of them,
      and that `documents/resolution/profile-nist-sp800-53-rev5-low-baseline.json`, the 15th
      document with a `source`, is the only `copy` entry there.
- [x] 2.5 Add the entries of the 48 documents of `documents/resolution/` whose name starts with
      `rp-` and not with `rp-p`. Verify that `npm run corpus:check` reports no failure that names
      one of them.
- [x] 2.6 Add the entries of the 123 documents of `documents/resolution/` whose name starts with
      `rp-p`. Verify that `npm run corpus:check` reports no failure that names a document, and
      that the register holds 313 entries under `documents`.

## 3. The generated index

- [x] 3.1 Run `npm run corpus:write`. Verify that it writes `README.md` in `documents/`,
      `documents/valid/`, `documents/invalid/`, `documents/invalid/constraints/`,
      `documents/resolution/` and `elements/` of `corpus/1.2.3/`, that `npm run corpus:check`
      and `npm run shipped:check` pass, and that a second `npm run corpus:write` followed by
      `git diff --exit-code -- corpus` exits with code 0. Verify that `documents/README.md`
      names `documents/valid/system-security-plan.json` with 22092 bytes, unless a larger
      document exists then.
- [x] 3.2 Run `npm run corpus:cases`, then `npm run corpus:write`. Verify that
      `git status --short -- corpus` shows no change, so the regeneration order of
      `DEVELOPING.md` restores `documents/invalid/constraints/README.md`.

## 4. Documentation

- [ ] 4.1 In `corpus/1.2.3/README.md`, "Layout", add an item for `document-register.yaml` and
      state that each directory of `documents/` and `elements/` holds a generated `README.md`
      with the index of its documents, and that `documents/README.md` states the limits of the
      corpus. Verify `npm run shipped:check` and `npm run binding-links:check` pass.
- [ ] 4.2 In `AGENTS.md`, "Find your way", add a row for `corpus/<release>/document-register.yaml`
      (edit by hand: yes) and a row for the `README.md` files of `corpus/<release>/documents/`
      and `elements/` (edit by hand: no, run `npm run corpus:write`). In `DEVELOPING.md`,
      "Generated files", change the row "Corpus inputs or cases" so that it names
      `document-register.yaml` too. Verify `npm run binding-links:check` and
      `npm run tenets:check` pass.

## 5. Sync the spec

- [ ] 5.1 Sync the delta spec into `openspec/specs/contract-store/spec.md` at the place of [D7],
      and set `next` of `STO` in `openspec/spec-ids.yaml` to 121. Verify `npm run spec-ids`,
      `npm run requirements:check`, `npm run shipped:check` and `npm run validate` pass, and
      verify that `git diff --quiet -- openspec/requirements.json` exits with code 0.
- [ ] 5.2 Run `npm run coverage:write`. Verify `npm run coverage:check` passes, and verify that
      `openspec/coverage.json` lists a self-test for each scenario of STO-117 to STO-120 and that
      `openspec/scenario-checks.yaml` has no entry for them.

## Workflow follow-up

- In the pin-move issue of each binding after the release, name the new `README.md` files of
  `documents/` and `elements/`, so that a binding that reads every file of a corpus directory can
  skip them.
- Regenerate `.agents/summary/` with the codebase-summary workflow, so that it names the document
  register and the corpus index.
- Close #206 with the pull request.

[D1]: design.md#d1-the-register-is-one-yaml-file-in-the-corpus-of-the-release
[D2]: design.md#d2-the-terms-of-the-rules
[D3]: design.md#d3-the-checks-run-in-the-corpus-check-and-the-index-is-written-by-corpuswrite
[D4]: design.md#d4-the-format-of-a-directory-index
[D5]: design.md#d5-the-limits-section
[D6]: design.md#d6-the-shipped-file-check-reads-the-index
[D7]: design.md#d7-the-place-of-the-requirements-in-the-main-spec
