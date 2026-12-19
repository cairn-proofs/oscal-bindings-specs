# Tasks

## 1. The correction function

- [x] 1.1 In `scripts/datatype-rules.ts`, add `LEAP_YEAR_BRANCH`, `correctLeapYears` and
      `correctDatePatterns` as [D3] states, with the corrected branch of [D1]. Add the self-test
      cases of item 1 of [D6] to the `--self-test` mode. Update the header comment of the script so
      that it names PRS-028. Verify `npm run datatype-rules:self-test` and `npm run typecheck` pass.

## 2. The store applies the correction

- [x] 2.1 Call `correctDatePatterns` on the parsed schema before `addSchema` in `loadSchema` of
      `scripts/check-corpus.ts`, `schemaValidator` of `scripts/constraints-docs.ts`,
      `documentValidator` of `scripts/yaml-reader.ts` and the validator of
      `scripts/profile-resolver.ts`. Build `DATE_TIME_WITH_TIMEZONE` of `scripts/check-corpus.ts`
      with `correctLeapYears`, and keep its comment for PRR-001. Verify
      `grep -n "correctDatePatterns\|correctLeapYears" scripts/*.ts` lists the five call sites, and
      verify `npm run corpus:self-test`, `npm run yaml-reader:self-test`,
      `npm run profile-resolver:self-test` and `npm run corpus:check` pass.
- [x] 2.2 In `datatypePattern` of `scripts/metaschema.ts`, return `correctLeapYears(pattern)` for
      the datatypes `date`, `date-time` and `date-time-with-timezone` ([D3]). Run
      `npm run constraints:write`, then `npm run corpus:cases`. Verify
      `git diff manifest/1.2.3/constraints.json` changes only the `pattern` of the four entries of
      item 3 of [Context], and verify `npm run corpus:cases` changes no file.
- [x] 2.3 Add the self-tests `STO-107.01` and `STO-107.02` of item 2 of [D6] to
      `scripts/constraints.ts`. Verify `npm run constraints:self-test`,
      `npm run reference:self-test` and `npm run constraints:check` pass.
- [x] 2.4 Verify `npm run formal:self-test` passes and `docs/evaluator.md` needs no change, because
      the verified evaluator still rejects the four entries ([D3]).

## 3. Sync the specs and record the departure

- [x] 3.1 Sync the delta specs into the main specs. Put PRS-028 directly below PRS-005 and above
      PRS-007 in `openspec/specs/document-parsing/spec.md`. Put STO-107 directly below STO-013 in
      `openspec/specs/contract-store/spec.md`. In `openspec/spec-ids.yaml`, set `next` of `PRS` to
      29 and `next` of `STO` to 108. Run `npm run requirements:write`. Verify `npm run spec-ids`,
      `npm run requirements:check` and `npm run validate` pass.
- [x] 3.2 Give `PRS-028` the value `true` in `openspec/oscal-classification.yaml`. Add the entry
      `D-012` to `openspec/oscal-departures.yaml` as [D4] states. Run `npm run departures:write`.
      Verify `npm run departures:check` and `npm run departures:self-test` pass, and verify
      `docs/oscal-departures.md` lists `D-012`.

## 4. Corpus cases

- [x] 4.1 Add the three inputs and the three cases of [D5] to `corpus/1.2.3/`. Put the parse case
      directly after `parse/datetime-two-digit-year` in `cases.json`. Run `npm run corpus:write`.
      Verify `corpus/1.2.3/expected/` holds the two canonical forms with the values `1996-02-29`
      and `1996-02-29T00:00:00Z` unchanged, and verify `npm run corpus:check` and
      `npm run constraints:check` pass.
- [x] 4.2 Run `npm run coverage:write`. Verify `npm run coverage:check` passes, and verify
      `openspec/coverage.json` lists a check for each scenario of PRS-028 and STO-107.
- [x] 4.3 Verify `npm run evaluator:corpus:check` passes with the new cases.

## Workflow follow-up

1. Close #243 with the pull request.
2. Report the conflict of the email sources of [D7] to `usnistgov/metaschema`, and report the
   defects of the `URIDatatype` pattern for `a:b` and `http:`, as #243 states.
3. The next release holds this change. `VERSION` stays `0.14.0+oscal.1.2.3`. After the release,
   each binding gets a pin-move issue.

[D1]: design.md#d1-the-corrected-branch-keeps-19-as-a-year
[D3]: design.md#d3-one-correction-function-in-the-store
[D4]: design.md#d4-the-ledger-entry
[D5]: design.md#d5-corpus-cases
[D6]: design.md#d6-the-tests-of-the-store
[D7]: design.md#d7-the-conflict-of-the-email-sources
[Context]: design.md#context
