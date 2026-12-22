# Proposal

## Why

A binding author reads the corpus to learn what a document tests and why it exists. Today the
corpus does not say that for most documents ([#206]). 402 of the 485 documents that a case names
as its `input` have no case with `notes`, and 62 documents are only in a `resolver` table. A reader
cannot tell a copy of a NIST example from an extract or from a document written for the corpus.
The author also cannot tell what the corpus does not cover, for example a large document.

## What Changes

1. A new hand-written register, `corpus/<release>/document-register.yaml`, holds one entry for
   each document that a person writes: its use, its origin and, for an invalid document, its
   fault. `notes` stays optional. Source: the decision on [#206] chose a register with one entry
   for each document, and kept `notes` optional.
2. The register also holds the limits of the corpus: what the corpus does not cover, and why.
   Source: the decision on [#206] chose a hand-written section with each known limit and its
   reason.
3. `npm run corpus:write` generates a `README.md` in each directory of `documents/` and
   `elements/`. Each file is the index of its directory. It lists each document with its use,
   its origin, its fault, the cases that use it (also through a `resolver` table) and the
   requirements of those cases. Source: the decision on [#206] chose the generated index as the
   README of each directory.
4. The generator also writes the entries of the 234 documents in `documents/invalid/constraints/`
   from their cases, because `npm run corpus:cases` writes those documents and people do not edit
   them. Source: the analysis on [#206].
5. `npm run corpus:check` fails in these conditions: a document has no register entry, an entry
   names a file that is not a document, an entry breaks a rule of its origin or fault, or a
   committed `README.md` differs from the generator output. Source: the analysis on [#206].
6. A `README.md` under `documents/` or `elements/` is not a document. The corpus check needs no
   case for it, and the shipped-file check reads it as text of the contract store.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contract-store`: new requirements for the document register, the rules of its entries, the
  generated corpus index and the limits section of the index. The rule is a contract store
  requirement because no binding reads this text (the analysis on [#206]).

## Impact

1. New file `corpus/1.2.3/document-register.yaml` with 313 document entries and the limits.
2. New generated files: `README.md` in `documents/`, `documents/valid/`, `documents/invalid/`,
   `documents/invalid/constraints/`, `documents/resolution/` and `elements/` of `corpus/1.2.3/`.
   The release archive holds them, because `CONTENTS` in `scripts/build-archive.ts` lists
   `corpus`.
3. New module `scripts/corpus-index.ts`. Changes to `scripts/check-corpus.ts` (the file list, the
   new checks, `--write`, the self-tests) and to `scripts/check-shipped.ts` (it reads the new
   `README.md` files).
4. Documentation: `corpus/1.2.3/README.md`, `AGENTS.md` and `DEVELOPING.md`.
5. A binding that reads every file of a corpus directory, and does not read `cases.json`, sees a
   new `README.md` file. The corpus runner of a binding reads the inputs that `cases.json` names.

[#206]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/206
