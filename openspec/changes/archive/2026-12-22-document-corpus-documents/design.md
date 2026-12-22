# Design

## Context

See [proposal.md, "Why"](proposal.md#why). These facts of the repository shape the design. Each
count is from `corpus/1.2.3/` when this design was written:

1. `documents/` and `elements/` hold 547 files: 44 in `documents/valid/`, 63 in
   `documents/invalid/`, 234 in `documents/invalid/constraints/`, 193 in `documents/resolution/`
   and 13 in `elements/`. `documents/` itself holds no file. The 547 files are the 485 files that
   a case names as `input` and the 62 files that only a `resolver` table names.
2. `cases.json` holds 585 cases. 143 cases have `notes`. 17 cases have `source`, on 15 documents.
   Each `source` has the members `repository`, `commit`, `path` and `sha256`.
3. Three `input` values are not files: `documents/does-not-exist.json`,
   `documents/does-not-exist.yaml` and the directory `documents/valid`.
4. 8 elements are the `input` of a case with `expected-valid` `false`. The largest document is
   `documents/valid/system-security-plan.json`, with 22092 bytes.
5. `scripts/check-corpus.ts` check 3 fails for each file under `documents/` and `elements/` that no
   case uses (`corpusFiles`). Its `--write` mode writes the files of `expected/` and continues the
   checks. Its self-tests are the list in `selfTest`, and a name that starts with a scenario
   identifier and `:` counts as the check of that scenario.
6. `scripts/corpus-constraint-cases.ts` (`npm run corpus:cases`) deletes and writes the whole
   directory `documents/invalid/constraints/`. Its file names are the manifest `id`, with a suffix
   when two entries have the same `id`.
7. `scripts/check-shipped.ts` skips each file under `corpus/<release>/documents/`,
   `corpus/<release>/elements/` and `corpus/<release>/expected/` (`NOT_STORE_TEXT`), because those
   files are OSCAL data.
8. `scripts/headers.ts` puts `corpus/` in `THIRD_PARTY_PATHS`. A file there needs no license
   header and must not hold the owner line.
9. The archive holds all of `corpus` (`CONTENTS` in `scripts/build-archive.ts`).
10. The departure ledger is the precedent for a hand-written YAML register with a generated
    Markdown report (`scripts/departures.ts`, [STO-104]). The project uses the `yaml` package.
11. The scripts that walk `documents/valid/` outside `check-corpus.ts` read only `.json` files:
    `scripts/check-evaluator-corpus.ts`, `formal/harness/run.js` and `formal/harness/run.py`.

## Goals / Non-Goals

**Goals:**

1. The rules of [specs/contract-store/spec.md](specs/contract-store/spec.md).
2. One place for each piece of text: people write the use, the origin text, the fault and the
   limits in the register, and the generator takes every other fact from `cases.json` and the
   files.
3. Pure functions for each rule, so that the self-tests of `npm run corpus:self-test` cover each
   scenario on in-memory data.

**Non-Goals:**

1. A change to the `notes` field or to any case.
2. A change to `npm run corpus:cases` or to the documents that it writes.
3. A JSON form of the index. Its reader is a person (the analysis on [#206]).

## Decisions

### D1. The register is one YAML file in the corpus of the release

The register is `corpus/<release>/document-register.yaml`. Source: the documents are files of one
release, so their register is in the directory of that release, next to `cases.json` and
`required-keys.json`. The format is YAML because the entries are prose. Source: the departure
ledger, the hand-written register of the same kind, is YAML. The archive holds the file, because
`CONTENTS` lists `corpus`. No `CONTENTS` change is necessary.

The file has two top-level members, and no other member:

```yaml
# Purpose and origin of each corpus document. `npm run corpus:write` writes the README.md files
# of documents/ and elements/ from this file and cases.json.
limits:
  - limit: >-
      No document is larger than the NIST examples that the corpus copies.
    reason: >-
      ...
documents:
  documents/valid/catalog.json:
    use: >-
      ...
    origin: copy
  documents/invalid/nested-control-part-name.json:
    use: >-
      ...
    origin: extract
    removed: >-
      ...
    fault: >-
      ...
```

The validation rules of the register:

| Item | Rule | On failure |
|---|---|---|
| The file | Required. It parses as YAML with no duplicate key (`YAML.parse` with `uniqueKeys` on, the default). Its root is a mapping with `limits` and `documents`, and no other key. | One failure that names `document-register.yaml` and gives the parser message or the bad key. The checker runs no other register check and writes no index. |
| `limits` | Required. A list. Each item is a mapping with `limit` and `reason`, and no other key. Each value is a string that is not empty after trim. | One failure for each bad item, with its position. |
| `documents` | Required. A mapping. Each key is a document path relative to `corpus/<release>/`, as the `input` of a case. | One failure for each bad key (STO-117). |
| `use` | Required. A string that is not empty after trim. | One failure that names the path. |
| `origin` | Required. One of `copy`, `extract`, `written`. | One failure that names the path and the value. |
| `removed` | Required when `origin` is `extract`. Absent otherwise. A string that is not empty after trim. It names the upstream document, what was removed and why. | One failure that names the path (STO-118.03). |
| `fault` | Required when the document is invalid (D2 item 3). Allowed for a document of `documents/resolution/` whose fault is on purpose. Absent for a document of `documents/valid/` that is not invalid. A string that is not empty after trim. It states the fault, and why the other parts are valid. | One failure that names the path (STO-118.04 to STO-118.06). |
| Other member | Not allowed. | One failure that names the path and the member. |

The checker cannot test what the text says. A reviewer checks it, as for `notes`.

### D2. The terms of the rules

1. A document is a file under `documents/` or `elements/` of `corpus/<release>/` whose name is
   not `README.md`. `corpusFiles` in `scripts/check-corpus.ts` leaves out the `README.md` files,
   so check 3 needs no case for them (STO-117.04). Each other use of `corpusFiles` (check 19)
   reads `.json` files only, so it does not change.
2. A generated document is a document under `documents/invalid/constraints/`.
3. An invalid document is a document under `documents/invalid/`, or the `input` of a case with
   `expected-valid` `false`. The rule of `fault` applies to register entries, so it does not apply
   to the generated documents. A document of `documents/resolution/` that only a `resolver` table
   names, such as `rp-v200-field.json`, is not invalid by this term, and its entry MAY state a
   fault, so that the index shows a **Fault** section for it.
4. A case uses a document as `input` when its `input` is the path. A case uses a document through
   a resolver table when a value of its `resolver` has that `input`. A case that does both uses it
   as `input`.

### D3. The checks run in the corpus check, and the index is written by `corpus:write`

The rules go in a new module `scripts/corpus-index.ts`, with pure functions:

1. `parseRegister(text: string): { register?: Register; failures: string[] }` applies the rules of
   the file, `limits` and member types of D1.
2. `checkRegister(register, documents: string[], cases: Case[]): string[]` applies STO-117 and
   STO-118: a missing entry, an entry of a path that is not a document or is a generated document,
   the rules of `copy`, `removed` and `fault`. Each failure names the path.
3. `renderIndex(register, documents: { path: string; size: number }[], cases: Case[]):
   Map<string, string>` returns the text of each `README.md`, by its path relative to
   `corpus/<release>/` (D4, D5).

`scripts/check-corpus.ts` calls them in `main` as check 25. It reads the register, and gives each
failure to `fail` with the `id` `document-register.yaml` or the document path. It compares each
rendered file with the committed file, and fails for a file that differs or is missing, with the
`id` of its path (STO-119). When the register has a failure, the checker does not render or
compare the index. Then the register failures are the only failures of check 25. With
`--write`, it writes each rendered file instead, when the register has no failure. When the register has a failure, `--write` writes no
`README.md`, and the failures make the run exit with code 1.

Alternative: a script of its own with `corpus:index:write` and `corpus:index:check`, as
`scripts/departures.ts` has. Rejected, because a new case changes the index. The author already
runs `npm run corpus:write` after a change to the cases or the inputs (`DEVELOPING.md`,
"Generated files"). A second command adds one more step to remember, and the order of
regeneration does not change. After `npm run corpus:cases` deletes
`documents/invalid/constraints/README.md`, the next `npm run corpus:write` writes it again. That
order already holds (`AGENTS.md`, note 8).

### D4. The format of a directory index

Each directory `<dir>` from `documents/` and `elements/` down gets `<dir>/README.md`. The text is:

```markdown
# Documents in `documents/valid/`

<!-- Generated by `npm run corpus:write` from document-register.yaml and cases.json. -->
<!-- Do not edit. -->

This file describes each document in this directory. [The corpus index](../README.md) states the
limits of the corpus.

## `catalog.json`

**Use.** <use of the register entry>

**Origin.** A copy of `examples/catalog/json/basic_catalog.json` in
https://github.com/usnistgov/oscal-content at commit `78650f02…`. The SHA-256 of the file is `2b74b563…`.

**Cases.** `resolve-import/nist-rev5-low-baseline` (resolver), `round-trip/catalog`

**Requirements.** `REF-001.01`, `REF-005.01`, ...
```

The rules of the text:

0. The commit and the SHA-256 in the example are shortened. The generator writes the full values of `source`.
1. The link line points to `documents/README.md` with a relative path. `elements/README.md` and
   `documents/README.md` have no link line.
2. A directory with subdirectories has a section `## Directories` before the documents, with a
   link to the `README.md` of each subdirectory. `documents/README.md` also links
   `../elements/README.md`.
3. The documents are in code-point order of the file name. The cases are in code-point order of
   their `id`, each case once, with ` (resolver)` after a case that uses the document only
   through a resolver table. The requirements are the identifiers of `requirements` of those
   cases, each once, in code-point order. A document with no case has no such section: by check 3
   that cannot occur.
4. **Origin.** `copy`: one sentence for each distinct `source` of its cases, as above. `extract`:
   "An extract of an upstream document." and the text of `removed`. `written`: "Written for the
   corpus." A generated document: "Written by `npm run corpus:cases` for the manifest entry in
   its file name."
5. **Fault.** Present for an entry with `fault`, and for each generated document. For a generated
   document it is a numbered list of each item of `expected-constraints` of its case, as `` `id` ``
   at `` `location` ``, in the order of the case.
6. **Use.** For a generated document: "The document conforms to the schema and fails the
   constraint manifest entries that its fault lists."
7. The register text goes into the Markdown as it is, with surrounding white space trimmed.
   The register is a file of this repository that code owners review, so the text is trusted.
8. Each file ends with one line feed. The generator does not wrap lines. The 100-column rule
   applies to hand-written Markdown, and the register holds the hand-written text.

Source of the fields: the four items of the request of [#206] (use, origin, fault, cases). The
requirements come from the cases and the resolver tables (the analysis on [#206]).

### D5. The limits section

`documents/README.md` holds `## Limits of the corpus` after `## Directories`. The first item is
generated: "The largest document is `<path>`, with `<n>` bytes." The size is the byte length of
the file. A tie goes to the first path in code-point order. Each limit of the register follows,
as a numbered item: the `limit` text, then the `reason` text. Source of the generated item: the
issue gives the size of the largest document as the need for the section. A size in the
hand-written text goes stale when a document changes, and the generated item cannot.

The register starts with these limits, which the repository states:

1. The size: no document is much larger than the NIST examples that the corpus copies. The
   reason is in the origin of the documents: each other document holds only what its rule needs.
2. The `limit-exceeded` category has no case. The `categories` list of `cases.json` does not hold
   it, because only a documented limit of a binding reaches it (`corpus/1.2.3/README.md`, the
   field `expected-category` in "Cases").

The author adds each other limit that the work on the entries shows.

### D6. The shipped-file check reads the index

`NOT_STORE_TEXT` in `scripts/check-shipped.ts` changes so that it does not match a path that
ends in `/README.md`. Then [STO-067] applies to the index, which holds register text. The
register is YAML, which the check does not read. Its text reaches the archive only through the
index, so the check of the index covers it. A new self-test case of `npm run shipped:self-test`
shows a failure for `corpus/1.2.3/documents/valid/README.md` that cites a requirement of the
contract store.

### D7. The place of the requirements in the main spec

The sync puts STO-117 to STO-120 after STO-112, the last requirement of the corpus group, in this
order. STO-118 uses the term of STO-117, and STO-120 uses the index of STO-119.

### D8. The tests

1. Unit tests, in the `selfTest` list of `scripts/check-corpus.ts`, on in-memory registers, cases
   and documents: one test for each scenario of the spec, named with the scenario identifier and
   `:`. Also one test for each rule of D1 that no scenario names: a YAML error, an unknown
   member, an empty `use`.
2. One self-test of `scripts/check-shipped.ts` (D6).
3. Integration: `npm run corpus:check` on the committed corpus, and `npm run corpus:write`
   followed by `git diff --exit-code -- corpus` to prove that the committed index is the
   generator output.

## Risks / Trade-offs

1. [313 entries are written by hand, and the check cannot test what they say] → The tasks group
   the entries by directory. The author writes each entry from the document and its cases. The review of
   the pull request reads them.
2. [A binding that reads every file of a corpus directory now finds a `README.md`] → The corpus
   README states that a binding runs the cases of `cases.json`. The inputs are the files that the
   cases name. The pin-move issue of the release names the new files (tasks.md, "Workflow
   follow-up").
3. [An index that changes with every new case makes larger diffs] → The diff of the index is in
   the same commit as the case, so the reviewer sees what the case adds.

[#206]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/206
[STO-067]: ../../specs/contract-store/spec.md#requirement-sto-067-no-file-of-the-spec-artifact-cites-a-requirement-that-the-contract-store-implements
[STO-104]: ../../specs/contract-store/spec.md#requirement-sto-104-the-contract-store-generates-the-departure-report-from-the-ledger
