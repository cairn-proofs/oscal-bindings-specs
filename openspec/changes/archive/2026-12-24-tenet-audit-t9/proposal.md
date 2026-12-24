# Proposal

## Why

The tenet audit (#238, theme T9) found seven contract-store requirements that enumerate, restate
or duplicate other text (#256). Tenet 1 says that the contract does not restate a standard, and
tenet 3 asks for the smallest durable change. This change removes the copies and keeps each rule
in one place.

## What Changes

1. STO-001 names "the files of the release archive" in place of three parts of the artifact. The
   release archive also holds the constraint manifest, the evaluator, the templates and the
   schemas, so these files become part of the public API of the version.
2. STO-002 loses the two sentences that restate the precedence rule of Semantic Versioning. The
   scenario STO-002.04 stays, because a release check tests it.
3. STO-032 loses the sentence on generator ordinals. Its scenario tests the order rule, which
   stays.
4. STO-054 loses the list of the JSON Schema rules and the sentence "The record SHALL conform to
   it". SRF-015 already requires a binding record to conform. The scenarios of STO-054 stay,
   because they test the JSON Schema.
5. STO-055 item 3 keeps "An install script" and loses the sentence on `--openspec`, which
   STO-085 states.
6. STO-060 retires into STO-068. STO-068 gets the rules of STO-060, the title of STO-060 and its
   five scenarios as STO-068.02 to STO-068.06.
7. STO-070 loses item 3 and the sentence that runs the compiled checker on the corpus, and gets
   a title that names only the Dafny files. Its scenarios STO-070.03 to STO-070.09 retire. The
   contract-store checks still compare the failures of the Dafny translation with the corpus,
   and their self-tests get names without a scenario identifier. STO-074 still checks the
   failures of each shipped evaluator.

No check changes what it checks. No binding changes, because the requirement index holds no
contract-store requirement and no binding traceability record can cite one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: STO-060 is removed. STO-001, STO-002, STO-032, STO-054, STO-055, STO-068 and
  STO-070 change. STO-068 and STO-070 get new titles.

## Impact

1. Specs: `openspec/specs/contract-store/spec.md`. It then holds 106 requirements in place of 107,
   and 368 scenarios in place of 375.
2. Ledger: `openspec/spec-ids.yaml` gets 1 retired requirement and 12 retired scenarios. The
   `replaced_by` of CNS-007.01 changes from STO-060.02 to STO-068.03. `next` of `STO` stays 126.
3. Scripts: the self-test names and comments that cite STO-060 cite STO-068. The self-tests of
   STO-070.03 to STO-070.09 in `scripts/formal-check.ts` lose their scenario identifier.
4. `formal/REPORT.md` names the renamed self-tests and STO-068.
5. Coverage: `openspec/coverage.json` is regenerated and counts 944 scenarios in place of 951.
6. No change to `openspec/requirements.json`, the corpus, the manifests, the evaluator, the
   templates, the departure record or `VERSION`, which stays `0.14.0+oscal.1.2.3`.
