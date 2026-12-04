# Design

## Context

1. `formal/` holds the pilot of #142: a Dafny specification (`Spec.dfy`), a checker proved equal to
   it (`Impl.dfy`, `Api.dfy`), a query parser (`Parser.dfy`) and two harnesses. The theorem is
   `Api.Check(entries, doc) == Spec.Failures(entries, doc)`. The parser is outside the theorem.
2. #142 makes the specification normative and keeps the checker as store tooling. #143 pins Dafny,
   Z3 and .NET, verifies all files in `npm run check`, and runs the checker on the corpus. This
   change needs the pins of #143. It does not need #142.
3. The spike of #152 measured the pilot checker in Go and Python. It agrees with the corpus. Its
   time grows about as the square of the document size. Go took 14 s for 0.69 MB and gave no result
   for 10.4 MB after 9 minutes. The spike names two causes. The checker is superlinear in each
   language, and Python grows the same way with hash maps. The Dafny runtime of Go also stores `map`
   and `set` as lists, and the checker uses `set<Path>` and `map<Path, seq<nat>>`.
4. The pilot covers `allowed-values` in document mode only. The kinds of #144 to #147 and element
   mode are not in the pilot.

## Goals / Non-Goals

**Goals:**

1. A checker that is linear in the document size and has the same proof against the same
   specification.
2. One directory for each language that a binding copies without change.
3. A check in `npm run check` that fails for a checker that is much worse than linear.

**Non-Goals:**

1. The other kinds, and element mode. Each kind issue adds its kind to the evaluator.
2. A JSON adapter for each language. See decision 5.
3. A change to the Dafny specification. The rewrite changes the implementation only.

## Decisions

### 1. The archive holds translated output for each language

The archive holds `evaluator/<language>/` for `javascript`, `python` and `go`. These are the
languages of the bindings in the README. The alternative is the Dafny source, which each binding
translates with a pinned Dafny. That alternative gives every binding the same translation faults and
a Dafny install. The contract store fixes the faults once. A binding then needs no Dafny.

### 2. A directory is self-contained, and each language has a fixed layout

The generation edits the translation so that a copy needs no edit. `docs/evaluator.md` states the
layout. A spike for each language tests it.

1. JavaScript: one directory of CommonJS files. The output runs nothing when it loads. The directory
   holds a copy of `bignumber.js` at the version that `formal/package.json` pins, with its MIT
   notice, so that a binding needs no other package. The files load each other by relative paths, so
   the directory works at any path.
2. Python: one package. The generation rewrites each import, the `_dafny` runtime included, to a
   relative import. It checks that no file imports a top-level module of the translation. The
   directory works at any path.
3. Go: Go ignores a `replace` directive in a dependency, so a library cannot use a nested module of
   the store. The directory is therefore a package tree, with no `go.mod`, inside the module of the
   Go binding. The generation sets the import paths to
   `github.com/cairn-proofs/oscal-bindings-go/internal/evaluator`, including the runtime import in
   `System_` that `--go-module-name` does not change. The Go binding copies the directory to
   `internal/evaluator`. The generation runs `goimports` and removes the code that `go vet` reports.

Alternative 1 for Go: a nested module with a `replace` directive. It breaks for a user of the Go
binding. Alternative 2: a module that the store publishes with a tag for each release. It needs a
second release step, and the binding then holds no copy that the binding checker can compare.

### 3. The checker is rewritten, and the specification stays

1. Growable arrays collect the results. A hash table with a fixed number of buckets, keyed by location,
   holds the seen-set and the applicable set. The checker uses no Dafny `set` or `map` keyed by
   location and no sequence join in a loop that grows with the document. The proof holds for every
   hash function, so a document with duplicate member names still gives the failures of the
   specification.
2. A descendant segment applies its selector while it walks, and builds no list of descendants. A
   context query that starts with `..['k']` reads its first segment from an index of member names.
   One walk of the document builds the index, for the names that the queries start with. The
   manifest has about 90 such queries, and each one walked the whole document before. The context
   nodes of equal lists of queries are computed once.
3. `Spec.dfy` does not change. The theorem of `Api.Check` does not change.
4. The pilot found friction in the proof where the implementation differs from the specification.
   The rewrite is such a place. It is the main risk (see Risks).

Alternative 1: call the host `HashMap` through `{:extern}`. That puts a host library in the trusted
base and gives a different code path in each language. The proof would not cover it.
Alternative 2: give each node an index in document order, and address arrays by it. The index equals
the location only for a document without duplicate member names. The theorem would then need that
as a condition. Hash tables keep the theorem for every document.
Alternative 3: walk the document once for each query, as the specification does. The measured time
for 10 MB was about 21 million node visits, and the generated Python needs about 6 microseconds
for one visit (`formal/REPORT.md`, section 9).

### 4. A binding shows an unchanged copy with a record member and a byte comparison

The record member `evaluator` holds `language` and `path`. The path is relative to the root of the
binding repository. The binding checker compares the files of `path` with `evaluator/<language>/` of
the pinned archive. It fails on a different, missing or extra file. The pin already fixes the
archive by its hash. A second hash list adds nothing.

Alternative 1: a hash list in the archive. It is a second source of truth for the same fact.
Alternative 2: a test that each binding writes. The contract store cannot enforce it for all
bindings.

### 5. The shipped API is `Api.Check`, and the adapters stay in the binding

`Api.Check` takes `Spec.Entry` and `Spec.Json` values. A binding converts its own JSON type to
`Spec.Json` and reads the failures back. Dafny datatypes differ in each language. A shipped adapter
would be hand-written code in the archive that Dafny does not prove. `docs/evaluator.md` lists what
the proof does not cover. The list is:

1. The adapters of the binding. For the TypeScript binding, the adapter holds the type declarations
   of the JavaScript output, because Dafny has no TypeScript target.
2. The parser (`Parser.dfy`). It ships because a binding needs it to build entries from the
   manifest. The host JSON parser and the number lexemes that it loses belong to item 1.
3. The edits to the translation that decision 2 lists.
4. The Dafny compilers and the runtimes, stack depth and memory. A deep document can raise
   `RecursionError` in the Python evaluator.

### 6. Generation and checks

1. `npm run evaluator:write` proves the source, translates it with `--unicode-char=true` and
   `--include-runtime`, applies the edits of decision 2, and writes `evaluator/`.
   `npm run evaluator:check` does the same in a scratch directory and compares. Both fail when the
   output is not the same on a second run, so the output has no date or path.
2. The tools that edit the translation use the versions that `mise.toml` and `mise.lock` pin: Go,
   `goimports` from `golang.org/x/tools`, and Python. Go and Python are the versions that the Go and
   Python bindings use. The checks of STO-074 and STO-075 run the Python evaluator on that
   interpreter. A different version can change the output. This change does not choose the Dafny and
   Z3 versions. #143 pins them. A change of either version needs a new `evaluator:write`. It also
   needs a new run of the proofs, because a proof can depend on the solver version.
3. The corpus check runs each language through a small test program in that language. The program is
   store tooling and is not in the archive.
4. A check that cannot start a toolchain fails.

### 7. The check generates the large document, and the limit is 60 seconds

1. The check builds a catalog of at least 10 MB. It repeats the controls and groups of a corpus
   catalog, nests controls, and plants known failures. No large file enters the repository. The
   generator takes the size as a parameter, so that a run can use 5 MB and 10 MB.
2. The limit is 60 seconds for each language. The numbers behind it: the pilot checker needed 14 s
   for 0.69 MB in Go and did not finish 10.4 MB in 9 minutes. A linear checker finishes far under
   the limit. Python is the slowest language. The limit is a recorded policy. It does not prove
   linearity. It fails a checker that is much worse than linear.
3. The limit stays 60 seconds. Tasks 1.5 and 3.2 also check one rule for each language. Its time at
   10 MB is at most 2.5 times its time at 5 MB. A language that does not meet the rule has a checker
   that is still superlinear (see Risks). STO-075 does not check the rule. It checks the limit only.

### 8. Other files

1. AGENTS.md says that the contract store ships one implementation, the verified constraint
   evaluator, and no implementation of the other operations. #142 also rewords the "no runtime code"
   rule. The change that lands second edits the text of the first.
2. `VERSION` gets a minor increment at the release. The archive gains files and the record gains an
   optional member. At the pin move, each binding adds a status for SRF-020 to its record, as
   [SRF-016] states for each requirement.

## Risks / Trade-offs

1. [The linear rewrite does not prove, or the proof becomes unstable] → The pilot used `{:opaque}`
   predicates and explicit lemma calls to fix a similar loop. If the proof does not close, stop the
   change and report. Do not weaken the theorem.
2. [The rewrite is still superlinear in one language] → The cause can be the translation, not the
   algorithm. Examples are `Concat` in JavaScript and boxed integers. Stop and report. Do not raise
   the limit. Either fix the cause, or leave that language out of the archive and say so in the
   proposal.
3. [A larger archive and a larger CI job] → Each language is about 2 to 3 thousand lines of
   translated output, from the pilot. The checks run in parallel (`check:parallel`).
4. [A time limit that is too tight makes CI fail by noise] → The limit is far above the measured
   time of a linear checker. Tasks 1.5 and 3.2 record the times.
5. [The binding checker, a bundle, grows] → The comparison is a byte comparison of two directories.
   It needs no new package.
6. [The Go directory fixes the module path of the Go binding] → The module path is the identity of
   the binding. It resembles the repository link that the README holds. It is not state of the
   binding in the sense of [STO-003]. State means a defect, a supported version or an issue link. A
   new module path, for example a `/v2` major version, changes the generation. It needs a new
   release. The `internal/` directory stops any other Go module from importing the files. This is
   the intent.

[SRF-016]: ../../specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record

[STO-003]: ../../specs/contract-store/spec.md#requirement-sto-003-dependencies-run-from-bindings-to-the-contract-store-never-back
