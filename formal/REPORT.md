# Feasibility pilot: verified Dafny evaluator for the `allowed-values` and `has-cardinality` kinds

> **Update, after the linear-time rewrite (ship-verified-constraint-evaluator).** `Impl.dfy` was rewritten so that its time
> grows with the size of the document. Section 9 gives the changes and the measured times. Sections 1 to 8 describe the
> pilot as it was, and their line counts and times are those of the first `Impl.dfy`.

> **Update, after the corpus recorded the location of each constraint failure (#140).** The harnesses now compare each
> failure as an `id` and a location, the RFC 9535 Normalized Path of [CNS-024], and no longer as an `id` alone. On the
> merged corpus they run 278 documents (20 valid, 239 failing, 6 other valid documents, 13 directed cases) and compare
> 207 expected failures as pairs. The proofs still verify (89 and 6 symbols, 0 errors), and the compiled checker agrees
> on every run in JavaScript and Python, with identical results. A copy of the checker that reports the right `id` at
> a wrong location is caught: 132 runs disagree, and in each of them the ids are identical and only the location
> differs. The sections below describe the corpus as it was when the report was written. Gaps 1 and 3 of section 5.4
> are closed since then (#68 and #140), and the run counts are those of that corpus.

> **Update, after the `has-cardinality` kind (add-has-cardinality-to-verified-checker).** The
> checker has a second entry point, `Api.CheckCardinality`, for the `has-cardinality` kind. Section
> 10 gives the design, the size, the proof effort, the verification time and the checks. Sections 1
> to 9 keep their numbers, which are those of the `allowed-values` checker alone.

Checks run on this report's claims:

1. `build.sh` gives 89 verified and 6 verified, with 0 errors.
2. Both harnesses agree on all 261 runs.
3. The JS and Python results are identical.
4. A grep of `dafny/` finds no `assume`, `{:axiom}`, `{:verify false}` or `{:extern}`.

Scope: CNS-006, CNS-007, CNS-008 and CNS-017 (restricted to `allowed-values`) were specified.
CNS-021 was read only, to see which entries take part. Document mode only. Since the update above,
CNS-011 and CNS-017 are also specified for `has-cardinality` (section 10).

## Bottom line

The verified implementation exists and compiles to JS and Python. It agrees with every document-level corpus case in
both languages, with identical failure multisets on all 261 runs. The proof was cheaper than expected. The more useful
result is that writing the spec forced 12 decisions the prose does not make (section 4), and the corpus does not test
some of them (5.4). Go/no-go is in section 8.

## 0. Layout and reproduction

All paths are relative to `formal/` (this directory was `pilot/` when the report was written).

| Path | What |
|---|---|
| `dafny/Spec.dfy` | Ghost spec, plus the datatypes (these are compiled) |
| `dafny/SpecProps.dfy` | Lemma that the spec meets CNS-017 "at most one failure for one location" |
| `dafny/Impl.dfy` | Compiled implementation and its proofs |
| `dafny/Data.dfy` | Growable array and hash table that Impl.dfy uses (section 9) |
| `dafny/Parser.dfy` | Query parser and entry builder. **Outside the claim.** |
| `dafny/Api.dfy` | Entry points: `Api.Check` and `Api.CheckCardinality`, plus an empty `Main` |
| `harness/run.js`, `harness/run.py` | Harnesses |
| `harness/extra-cases.json` | The 17 directed cases (13 of the pilot, 4 for `has-cardinality`) |
| `harness/xcheck-ts.ts` | Cross-check against the store's TS manifest evaluator |
| `build.sh` | Verify everything, then translate to JS and Python |
| `mutants.sh` | Mutation experiments (5.2) |
| `count-lines.py` | Line counts (section 2) |

```
./build.sh                                       # verify + compile, about 12 s
node harness/run.js --out build/results-js.json
python3 -I harness/run.py --out build/results-py.json
```

## 1. Setup

Everything worked first time. The table is the setup of the pilot. `mise.toml` and `mise install` replace it: they
install Dafny 4.11.0, which holds its own .NET runtime and its Z3 builds.

| Tool | Version | Command |
|---|---|---|
| .NET SDK | 8.0.134 (`8.0.134-0ubuntu1~24.04.1`) | `apt-get install -y dotnet-sdk-8.0` |
| Dafny | 4.11.0 | `dotnet tool install --global dafny --version 4.11.0`; `export PATH=$PATH:~/.dotnet/tools` |
| Z3 | 4.12.1, 64 bit | `python3 -m venv formal/.venv-z3 && formal/.venv-z3/bin/pip install z3-solver==4.12.1.0` |
| Node | v22.23.4 (preinstalled) | none |
| `bignumber.js` | 9.1.2 | `npm install bignumber.js@9.1.2` (in `formal/`) |
| Python | 3.13.18 (preinstalled) | none |

1. **Z3 location:** the pip binary is `.venv-z3/bin/z3`, not `site-packages/z3/bin`. It is passed to Dafny with
   `--solver-path`.
2. **Verify:** `dafny verify --solver-path $Z3 --verify-included-files dafny/Api.dfy`, then the same without the flag on
   `dafny/SpecProps.dfy`. `dafny translate` and `dafny verify` verify only the root file unless
   `--verify-included-files` is given. A translate-only run prints "1 verified", which is misleading.
3. **Translate:** `dafny translate js|py --no-verify --include-runtime -o build/js/formal dafny/Api.dfy`. With
   `--include-runtime` each output stands alone, so the Python runtime is the `_dafny/` copy Dafny emits. The
   `DafnyRuntimePython` 4.11.0 wheel downloads from PyPI but was not needed.
4. **Strings:** the Dafny 4 default `--unicode-char` was not overridden.
5. **TS tooling:** the repo's own TS tooling pins Node 26.13.0, and `npm ci` refuses Node 22. It was used only
   in a scratch copy of the repo, with `npm ci --engine-strict=false --ignore-scripts`, for the cross-check in 5.3.

## 2. Size

**Counting method** (`count-lines.py`):

1. Physical lines, with blank lines and comment-only lines dropped.
2. Dafny lines are classified by regex, so boundaries are about plus or minus 10 lines.
3. **Spec:** `ghost function`/`ghost predicate` and `datatype`/`type` declarations of `Spec.dfy`.
4. **Contract:** `requires`/`ensures` lines of compiled methods in `Impl.dfy`.
5. **Proof:** all lines of lemmas and ghost predicates, plus in compiled methods the lines starting `invariant`,
   `decreases`, `assert`, `reveal` or a lemma call, plus `assert ... by {}` and `forall ... ensures {}` bodies.
6. **Code:** the rest of `Impl.dfy`, with signatures and closing braces included.

| Part | Lines |
|---|---|
| Ghost spec (`Spec.dfy`): ghost functions and predicates | 108 |
| Spec datatypes (compiled: JSON, AST, Entry, Failure) | 25 |
| Lemmas about the spec (`SpecProps.dfy`) | 65 |
| `Impl.dfy`: code | 272 |
| `Impl.dfy`: contracts | 24 |
| `Impl.dfy`: proof (lemmas, ghost predicates, invariants, asserts) | 169 |
| Parser and entry builder (`Parser.dfy`) | 228 |
| `Api.dfy` | 13 |
| Harness, JS (33 of them adapters) | 88 |
| Harness, Python (39 of them adapters) | 95 |
| Directed cases (`extra-cases.json`, data) | 364 |

1. **Dafny total:** 933 lines.
2. **Proof to code in `Impl.dfy`:** 169 : 272, about 0.6.
3. **Spec to implementation (code plus contracts):** 133 : 296.
4. **Generated JS:** `formal.js` is 2,976 lines and 88 KB. The runtime is the first 1,188 lines and the generated
   modules about 1,788.
5. **Generated Python:** `Spec.py` 396, `Impl.py` 527, `Parser.py` 460, `Api.py` 31, glue 31, which is 1,445 lines.
   With the `_dafny/` runtime (589) and `System_` (20), the total is 2,054 lines and 72 KB.

## 3. Proof effort

**Result:** 89 verified symbols in the main run, plus 6 in `SpecProps.dfy`, 0 errors.

1. There is no `assume`, no `{:axiom}`, no `{:verify false}` and no `{:extern}` (checked by grep).
2. The only attribute is `{:opaque}` on two ghost predicates.

**Verification time:**

1. `--verify-included-files dafny/Api.dfy` takes 8.0 to 8.9 s wall (user 11.8 s).
2. The per-symbol times sum to 3.65 s. The slowest is `Impl.CheckAllowedValues` at 0.53 s.
3. `SpecProps` takes 2.4 s.
4. No resource-limit tuning and no `--verification-time-limit` change.
5. The default 30 s limit was hit once, in an intermediate version (item 4 below).
6. 12 values of `--boogie -randomSeed:N` (0 to 11) all pass, at 7.8 to 8.4 s each.

What was hard and what was not, in the order trouble was expected:

1. **`..` traversal order: easy.**
   1. The spec defines the visit as snoc recursion over the children (`VisitJ`, `VisitArr` and `VisitObj`, mutually
      recursive). Termination was accepted with no help.
   2. The implementation uses an accumulator (`VisitAcc(p,j,acc) ensures out == acc + VisitJ(p,j)`) and needed only
      loop invariants. Dafny proved associativity of `+` itself. No lemma.
2. **Filter semantics: easy, and the proof is thin.**
   1. `EvalLogI` has the same recursion structure as `EvalLog`, so the proof is a lockstep.
   2. `Nothing == Nothing` is true in the spec, as in RFC 9535. No manifest query can reach it, because all comparisons
      are `@['k'] == 'lit'`.
3. **Union and dedup: one lemma.**
   1. The spec keeps a list and tests membership in the prefix paths. The implementation keeps a `set<Path>`.
   2. It needed `PathsOfSnoc` (16 lines, set extensionality by hand) and the invariants `out == Dedup(ns[..i])` and
      `seen == PathsOf(out)`.
4. **The applicable set: the one place with real friction.**
   1. The spec recomputes `Targets` per entry per node. The implementation computes targets once, builds a
      `map<Path, seq<nat>>`, and reads the applicable set from it.
   2. The proof is two `{:opaque}` ghost predicates, six lemmas (about 70 lines), and `AppIsApplicable`.
   3. History: the first version had the quantified invariant inline, and 2 of 4 random seeds failed one assertion.
      Restructuring it into lemmas made `CheckAllowedValues` time out at 30 s (a quantifier instantiation loop: user
      CPU stayed near 10 s while wall time reached 37 to 45 s). Marking the predicates `{:opaque}` and instantiating
      by explicit lemma calls fixed it, and it has been stable since.
5. **Boilerplate.**
   1. Forward loops against a spec in snoc form need `assert ns[..i+1][..i] == ns[..i]` and
      `assert ns[..i+1][i] == ns[i]` before each step. That occurs about 14 times, about 28 lines, roughly a third of
      the assert lines.
   2. Quantifiers over `j` needed an explicit `j: nat`. Otherwise `int` brings an index-out-of-range obligation.
6. **Iterations:** the spec verified at the first attempt. `Impl.dfy` took about 6 verify runs. `SpecProps.dfy`
   verified at the first attempt.

**Where the proof carries information:** only where the implementation differs from the spec (accumulator traversal,
set-based dedup, the table). The rest is lockstep. If the implementation were written like the spec, the proof would
be near zero and so would its value. The three differences were chosen on purpose.

## 4. Prose ambiguities (a choice the prose does not make)

"TS" means `scripts/constraints-manifest.ts` and `scripts/jsonpath.ts`, consulted after the spec was written.

1. **CNS-007, CNS-008, CNS-017: when two selections are "the same node".**
   1. Choice: the same location, meaning the same Normalized Path in the document.
   2. Told by: TS, where the `applicable` map is keyed by path string.
2. **CNS-007: mapping a node of the one-element array back to the document.**
   1. Choice: `$[0]` is the context node, so `[0] ++ rest` becomes `ctxPath ++ rest`. Anything else is dropped
      (`Rebase`).
   2. Told by: TS, `ctx.path + h.path.slice(4)`.
3. **CNS-006: whether the union rule applies to a single query.**
   1. Prose: "when several queries ... union ... each node once". RFC 9535 nodelists can hold a node twice, and one
      query can do that.
   2. Choice: dedup in every case.
   3. Told by: CNS-017 and TS (`run` dedups by path). The corpus does not decide it (5.2, 5.4).
4. **CNS-006, CNS-007: which sets are the "same purpose" sets.**
   1. Choice: union of context queries per entry; union of target queries per context node; then union over context
      nodes.
   2. The prose never says targets of different context nodes merge. It follows only indirectly from CNS-017.03.
   3. Told by: TS.
5. **CNS-008: the value of a target node that holds no string.**
   1. Prose: "the string at the node", which is undefined for number, boolean, null, array or object.
   2. Choice: such a node is listed by no entry, so a closed entry fails.
   3. Told by: TS, which uses `String(value)` (`5` becomes `"5"`, an object becomes `"[object Object]"`). The two
      differ only if an entry lists such a string. The corpus does not test it.
6. **CNS-008: selected from which context.**
   1. Choice: from some context node of that entry.
   2. An entry with no context node (one entry has an empty `document` list) never applies.
   3. Told by: TS.
7. **CNS-008 and CNS-021: whether non-reportable entries take part.**
   1. Choice: all 194 entries take part, including the 58 open ones (needed for CNS-008.01) and the 21 closed
      non-reportable ones.
   2. Closed non-reportable entries could fail on a document that does not conform to the schema.
   3. CNS-021 therefore plays no role in evaluation. It matters only for corpus coverage (CNS-020).
   4. The corpus never exercises this, because its documents conform.
8. **CNS-008 and CNS-017: entries that share an id.**
   1. Four ids belong to two entries each. Choice: one failure per entry, so the id repeats.
   2. Told by: the corpus, which lists such ids twice in `expected-constraints`.
   3. Nine entries have a null id. Their failures would have a null id, which the corpus cannot express.
9. **CNS-017: what "at most one failure for one location" ranges over.**
   1. Choice: per entry and location, so two entries can fail the same location (this follows from CNS-008.02).
   2. Proved as a spec property: `AtMostOneFailurePerLocation`.
10. **CNS-008: how a value is compared with a listed value.**
    1. CNS-012 says "character for character" only for keys.
    2. Choice: code-point equality with no normalization.
11. **CNS-006 and RFC 9535: order.**
    1. The prose requires "each node once", not an order. RFC 9535 does not fix object member order.
    2. Choice: members in parse order, first occurrence kept, failures ordered by entry then target node. The corpus
       compares multisets, so no test depends on it.
12. **CNS-006: which syntax a manifest uses.**
    1. All 288 document-context and 206 target queries of the 194 entries were checked (63 distinct shapes).
    2. Constructs found: `['k']`, `[*]`, `[0]`, `..`, filters with `!`, `||`, `&&`, parentheses, `@['k']` existence and
       `@['k'] == 'lit'`.
    3. Not found: `$` inside a filter, comma lists, escapes or non-ASCII in literals, double quotes, functions,
       `match()`. The 13 `match()` calls are in other kinds.
    4. All 194 entries parse.

Other notes:

1. The document root passed to a query is the whole document object (the `catalog` key is part of the path). The
   manifest makes this clear and the prose does not.
2. Duplicate JSON object keys are assumed absent (I-JSON). With duplicates the spec takes the first member.

## 5. Corpus agreement

### 5.1 Results

**What was run:**

1. The 233 `parse` cases with `expected-constraints` (all JSON, under `documents/invalid/constraints/`).
2. The 12 `round-trip` cases on valid JSON documents (expected valid, so no failures).
3. The 3 other JSON documents in `documents/valid/` (not corpus cases).
4. 13 directed cases written for the pilot.

**What was not run:**

1. YAML inputs.
2. `parse` cases with only `expected-category` (they do not conform to the schema).
3. Element cases.

Expected ids are restricted to `allowed-values` entry ids, compared with multiplicity.

| Group | Runs | Agree |
|---|---|---|
| Corpus `parse` with `expected-constraints` | 233 | 233 |
| Corpus `round-trip` (valid) | 12 | 12 |
| Other valid JSON documents | 3 | 3 |
| Directed cases | 13 | 13 |

**Disagreements: none**, in either language. JS and Python give identical failure multisets on all 261 runs.

**Non-vacuity:**

1. 122 of the 233 failing cases have a non-empty restricted expectation: 188 expected failures across 112 distinct ids.
2. The other 111 test only that no spurious `allowed-values` failure appears.
3. Every reportable `allowed-values` id appears in some expected list (0 uncovered).
4. The corpus lists ids only, so failure **locations** are not tested by it.

### 5.2 Mutation tests: what the corpus can distinguish

These are deliberately broken, unverified copies of the implementation, run with the JS harness (`mutants.sh`).

| Mutant | Corpus cases that differ | Directed cases that differ |
|---|---|---|
| A: applicable set = the entry itself only (CNS-008.01/02) | 47 (5 valid, 42 failing) | not run |
| D: `..` treated as `.` | 117 | not run |
| B: no dedup anywhere (CNS-006.01, CNS-017.03) | **0** | 2 |
| I: a non-string target never fails | **0** | 1 |
| B2: print each time dedup removes a duplicate | **0 duplicates in any corpus run** | n/a |

### 5.3 Independent cross-check

1. The store's TS manifest evaluator (`evaluateManifest`, json-p3) was run on the `allowed-values` entries over all 261
   inputs, in a scratch copy.
2. Its failure multisets equal the Dafny ones on all 261, over all `allowed-values` ids rather than only the
   restricted ones.
3. It also matches the hand-written expectations on all 13 directed cases.
4. Caveat: for the three dedup cases the expectations were written after seeing the Dafny output. They follow from
   CNS-008.02 and CNS-017.03, and the independent TS code agrees.

### 5.4 Corpus gaps found (store findings, not acted on)

1. No document makes an `allowed-values` query select the same node twice. The union rule (CNS-006.01, CNS-017.03) is
   untested for this kind: an implementation without dedup passes the whole corpus. A catalog with a control inside a
   control and a bad part name in the inner one catches it (directed case `nested-controls-union`).
2. No document has a non-string target node.
3. Failure locations are never compared.
4. Documents that do not conform to the schema are never run through the entries, so non-reportable entries are never
   tested.

## 6. Compiled output usability

| | JavaScript | Python |
|---|---|---|
| Generated size | 2,976 lines, 88 KB (1,188 runtime) | 2,054 lines, 72 KB (609 runtime) |
| Runtime dependency | `bignumber.js` (the runtime itself is included) | none (the runtime is emitted as `_dafny/`) |
| Wall time, whole corpus (261 runs) | 14.0 s, about 54 ms per run | 19.7 s, about 75 ms per run |
| Setup (load manifest, build entries) | 0.1 s | 0.12 s |
| Slowest run | `system-security-plan.json` (22 KB), 1.9 s | similar |
| Adapter code in the harness | 33 lines | 39 lines |

Awkward parts of the generated API:

1. **JS output is not a module.** It runs `Main` on load and exports nothing, so `build.sh` cuts the last line and
   appends `module.exports`.
2. **Python output is a directory of top-level modules.** The names are `Spec`, `Impl`, `Parser`, `Api`, `module_`,
   `System_` and `_dafny`. It needs a `sys.path` entry and could collide with other packages. The entry points are
   `Api.default__.Check` in Python and `Api.__default.Check` in JS.
3. **Datatypes.**
   1. JS uses `Spec.Json.create_JStr(seq)` and `dtor_` accessors.
   2. Python uses `NamedTuple` subclasses `Spec.Json_JStr(s=...)`, with `id` renamed `id_`.
   3. Every value goes through an adapter.
4. **Sequences and strings.**
   1. All sequences are immutable `_dafny.Seq`, and a `string` is a sequence of code points.
   2. JS uses `UnicodeFromString` and `toVerbatimString(false)`.
   3. Python uses `SeqWithoutIsStrInference(map(CodePoint, s))` and `"".join(seq)`.
   4. Concatenation copies. A CPU profile of the JS run puts 54% of the time in `Concat` and 9% in `Seq`.
5. **Big integers.**
   1. In JS every `int` and `nat`, loop counters included, is a `BigNumber`. The profile shows about 8% in
      `bignumber.js`.
   2. Python uses native `int`.
6. **Not tested:** documents larger than 22 KB, and deep recursion. The Python harness raises the recursion limit to
   10,000 as a precaution; it was not shown to be needed.

Usability verdict: fine as a conformance oracle in a test suite, not for production use inside a binding (1.9 s for a
22 KB document).

## 7. Trusted base: what is not proved

1. **The gap between prose and spec.**
   1. The theorem is `Api.Check(entries, doc) == Failures(entries, doc)`. For `has-cardinality`, it
      is `Api.CheckCardinality(entries, doc) == CardFailures(entries, doc)`.
   2. That `Failures` means what CNS-006, 007, 008 and 017 say rests on one reading of the prose (section 4), the
      corpus (5.1), the TS cross-check (5.3) and one spec lemma.
   3. The TS code and the spec were written by readers of the same prose, and they agree on every ambiguity TS decides,
      so they could share a misreading.
2. **Scope cuts, so the spec is defined and claimed only for this subset.**
   1. One selector per segment.
   2. Filter queries only `@['k']` (no nested queries, `$`, or functions).
   3. Comparison only `==`.
   4. No slices, negative indexes, `<` or `!=`.
   5. String literals single-quoted, with `\'` and `\\` escapes only.
   6. Numbers are kept as their lexeme, so `1` and `1.0` are not equated.
   7. Deep equality of arrays and objects is not modeled and gives false.
   8. Items 6 and 7 are unreachable by `@['k'] == 'literal'`, but a later kind would need them.
3. **The parser** (`Parser.dfy`, 228 lines at the pilot, 238 with `BuildCardEntry`).
   1. No postcondition relates a string to its AST. Dafny checked only termination and index safety.
   2. It is compiled to both languages from one source. It parses all 494 queries of the
      `allowed-values` entries and the 18 queries of the 7 `has-cardinality` entries.
   3. A parser bug would make the theorem about the wrong query. Corpus agreement is evidence for it, not proof.
4. **The adapters** (33 lines JS, 39 lines Python) and the host JSON parsers. Number lexemes are lost, JS reorders
   integer-like keys (order only), and duplicate keys keep the last member.
5. **The compilers and runtimes.** That is the Dafny 4.11.0 JS and Python back ends, the `_dafny` runtimes,
   `bignumber.js`, Node and CPython. Verification covers termination and Dafny run-time errors, not stack depth or
   memory.
6. **The verifier and harness.** Dafny 4.11.0 with Z3 4.12.1, and the harness logic itself (id restriction, multiset
   comparison).
7. **Left out by choice:** the other five kinds (`is-unique`, `index`, `index-has-key`, `matches`
   and `expect`), element mode, I-Regexp, YAML inputs, and `reportable` as an input.

## 8. Go/no-go for the other kinds

**Conditional go** for the document-mode kinds that need no regex and no RFC 9535 function: `has-cardinality`,
`is-unique`, `index`, `index-has-key`. **No-go for now** on `matches` and `expect`.

Reasons for go:

1. **The infrastructure carries over.** That covers the JSON datatype, query semantics (`..`, filters, union), context
   and target selection, dedup and the failure type. The part expected to be hard (traversal order) was easy.
2. **The cost was small.** 933 Dafny lines, about 6 implementation iterations, 8 s of verification, and seed-stable
   after one refactor.
3. **It found 12 prose decisions and 4 corpus gaps** for one kind. That is the main return, and writing a spec made it
   systematic.
4. **One compiled source** gave identical results in two languages, including the parser.

Reasons for caution:

1. **The residual risk is spec fidelity, not the proof.**
   1. The proof removes implementation bugs relative to the spec. Differential testing against the TS evaluator would
      largely have caught those too, since there were zero disagreements.
   2. Its marginal assurance is moderate, and a shared misreading is invisible to both.
2. **Friction appeared only where the implementation differs from the spec.** That was the table, with quantifier
   instability that needed `{:opaque}`. `is-unique` and `index` have more such places, because of null-bearing key
   lists, prefixes, cross-entry indexes, cartesian key products and partial indexes. Rough line-count guess, not
   measured: has-cardinality about +100 Dafny lines, the three key kinds about +300 to +400.
3. **`matches` and `expect` are a different size.**
   1. `matches` needs I-Regexp (RFC 9485) matching. Dafny has no regex library, and an extern call to a host engine
      would put that engine in the trusted base.
   2. `expect` needs the full RFC 9535 filter language: `<` comparisons, `count`, `length`, `match`, `search`, `value`,
      and function typing.
   3. Expect a multiple of this pilot rather than a fraction, and an I-Regexp decision comes first.
4. **Output performance and ergonomics** (section 6) rule out production use without changing the data structures.
   That does not matter for a conformance oracle.
5. **The corpus gaps (5.4) limit what agreement shows.** An implementation without dedup passes the corpus, so "agrees
   with the corpus" is weak evidence for the union rule in every kind. The store should add the missing cases first. A
   nested-control document is enough.

Suggested order: close the corpus gaps, do `has-cardinality`, then the key kinds together, and decide about I-Regexp
before touching `matches` or `expect`.

## 9. Linear-time rewrite

`Impl.dfy` was rewritten so that the time of a check grows with the size of the document. `Spec.dfy`, the `ensures`
of `Api.Check` and `SpecProps.dfy` did not change. `Data.dfy` is new.

### 9.1 What was slow

A profile of the first `Impl.dfy` on documents of 23 KB to 69 KB (Python) showed three causes:

1. **Quadratic appends.** Dafny sequences are immutable. Every `out + [x]` in a loop copies `out`, in each target
   language. The first `VisitAcc` copied its accumulator for every node.
2. **A set and a map keyed by location.** `set<Path>` and `map<Path, seq<nat>>` copy on update, and the Go runtime
   keeps both as lists.
3. **One walk of the document for each query.** The manifest has 92 distinct context queries that start with `..['k']`.
   Each one visited every node of the document, which is 21 million visits for a 10 MB document. The generated
   Python needed about 6 microseconds for one visit. A minimal hand-written Python walk needed about 0.1 microsecond.

### 9.2 What changed

| Change | Where |
|---|---|
| Growable arrays (`Buf`) replace `out + [x]` in loops | `Data.dfy`, `Impl.dfy` |
| A hash table with a fixed number of buckets (`HTable`) replaces `set<Path>` and `map<Path, seq<nat>>` | `Data.dfy`, `DedupI`, `AddEntryI` |
| `DescSelInto` applies a selector while it walks, and builds no list of descendants | `Impl.dfy` |
| `QIndex` walks the document once and keeps the nodes of each member name that a context query starts with | `Impl.dfy` |
| `QIndex` keeps the nodes of one name in a linked list, so that adding a node copies no sequence | `Chain`, `ChainSeqI`, `IndexMember` |
| The context nodes of equal lists of queries are computed once | `TargetsAllI` |
| A list of at most one node skips the hash table | `DedupI` |

The theorem is unchanged: `Api.Check(entries, doc) == Spec.Failures(entries, doc)`, for every document. `HTable` does not
depend on the hash function (`HashPath`, `HashStr`). A poor function makes a lookup slower and cannot change a result.
A document with duplicate member names, which I-JSON forbids, still gives the failures of the spec.

### 9.3 Measured times

The document is the catalog of `scripts/evaluator-large-document.ts`: nested controls, and planted failures of two
kinds. The time is that of `Api.Check` only, on one machine (Apple silicon, Node 26, Python 3.14), from
`harness/run.js --doc` and `harness/run.py --doc`. Both harnesses report exactly the planted failures.

| Size | JavaScript before | JavaScript after | Python before | Python after |
|---|---|---|---|---|
| 69 KB | 7.9 s | 0.12 s | 1.65 s | 0.13 s |
| 1 MB | not run | 1.5 s | not run | 1.8 s |
| 5 MB | not run | 8.4 s | not run | 9.9 s |
| 10 MB | not run | 18.1 s | not run | 20.0 s |

The time at 10 MB is 2.14 times (JavaScript) and 2.01 times (Python) the time at 5 MB. The first `Impl.dfy` took 25 ms per
KB in Python on small documents. That is about 255 s for 10 MB if it had stayed linear. Its time grew faster than
linear above those sizes.

Time follows the number of values in a document, not its size in bytes. A document with many small objects takes longer
for each megabyte than the document above, which holds long prose. The table gives the time of `Api.Check` in Python
for a catalog of one group, in which each control has an identifier, a title and one prop (Python 3.14, one machine):

| Controls | Size of the compact JSON | Python |
|---|---|---|
| 10,000 | 0.8 MB | 5.5 s |
| 20,000 | 1.6 MB | 11.6 s |
| 40,000 | 3.3 MB | 23.5 s |
| 80,000 | 6.7 MB | 47.6 s |

### 9.4 Proof stability

The proofs verify with the Z3 of the Dafny release (4.12.1) and with the pinned 4.14.1, in about 28 s. Three rules kept
them stable:

1. A step that joins sequences, `(a + b) + c == a + (b + c)`, needs the lemma `AppendAssoc` in the loops of
   `IndexMembers`, `IndexArrKids`, `IndexObjKids` and `EntryFailuresI`. Without it, those loops timed out.
2. `Delta` is `ApplySelAll(SelName(k), ns)` with `{:opaque}`. Without it, the solver unfolded `ApplySelAll` for every key.
3. Methods with several loops carry `{:isolate_assertions}`. A fact stated inline for a trivial case (a list of one node)
   made `DedupI` time out under Z3 4.14.1. The same fact as a lemma did not.

## 10. The `has-cardinality` kind

The change `add-has-cardinality-to-verified-checker` adds the kind. `Data.dfy` and the proofs of
`allowed-values` did not change, and no method that existed changed.

### 10.1 Design

1. **Own entry type and own entry point.**
   1. `Spec.CardEntry(id, docContext, target, min, max)` is the entry. `min` and `max` have the type
      `Option<nat>`, and a bound that the manifest omits is `None` ([CNS-011]).
   2. `Spec.CardFailures(entries, doc)` defines the failures. `Api.CheckCardinality` returns them,
      and its `ensures` line says `out == Spec.CardFailures(entries, doc)`. `Parser.BuildCardEntry`
      builds an entry.
   3. A binding calls `Api.Check` for the `allowed-values` entries and `Api.CheckCardinality` for
      the `has-cardinality` entries. The two kinds do not interact, because the applicable set of
      [CNS-008] holds `allowed-values` entries only. Two entry points therefore give the same
      results as one.
2. **Rejected: one `Entry` datatype with a constructor for each kind.** It changes every access to
   an `Entry` field in `Impl.dfy` and in its proofs. That is more than this kind needs. A single
   entry point stays a separate change if the number of kinds makes two calls heavy.
3. **Rejected: bounds in `Entry`.** It keeps one entry point. It also makes entries that have no
   meaning possible, such as `allowOther` on a cardinality entry.
4. **Reuse of the query rules.** `Spec.AsEntry` keeps `id`, `docContext` and `target` of a
   `CardEntry`. The count of a context node is `|TargetsOf(AsEntry(e), c)|`.
   `Impl.CheckHasCardinality` calls `BuildQIndexI`, `ContextNodesI` and `TargetsOfI` on `AsEntry`,
   so the walk of the document is the one of `allowed-values`. The proof needs no new fact about
   queries. Two helpers are new: `Impl.OutOfBoundsI` (a compiled predicate that Dafny proves equal
   to the ghost `OutOfBounds`) and `Impl.CardEntryFailuresI` (the failures of one entry).
5. **At most one failure for one location.** `SpecProps.dfy` has a lemma for this, as [CNS-017]
   requires. It holds because the context nodes have different locations, and each gives at most one
   failure.

### 10.2 Size

The lines are those of `formal/count-lines.py` (`count_plain`): blank lines and comment-only lines
are dropped. Each number is the count of the file now minus the count of the file at the commit
before the change.

| File | Lines added |
|---|---|
| `Spec.dfy` | 24 |
| `SpecProps.dfy` | 42 |
| `Impl.dfy` | 40 |
| `Parser.dfy` | 10 |
| `Api.dfy` | 5 |
| `Data.dfy` | 0 |
| Total | 121 |

1. **Against the estimate of section 8:** the estimate was "has-cardinality about +100 Dafny lines",
   not measured. The measured 121 lines are 21 lines (21 percent) above it.
2. **Where the lines are:** 66 lines are the specification and its property (`Spec.dfy` and
   `SpecProps.dfy`), and 55 lines are the checker, the parser and the entry point.
3. **What `count-lines.py` prints.** It runs as section 2 describes. Its classes add up to less than
   the per-file difference above. It counts a `Spec.dfy` line only inside a `datatype`, a `type` or
   a ghost function. The compiled `AsEntry` is therefore outside its classes. Its classes changed as
   follows.

| Class | Before | After |
|---|---|---|
| Spec, ghost functions and predicates | 108 | 122 |
| Spec, datatypes | 25 | 27 |
| `Impl.dfy`, code | 609 | 634 |
| `Impl.dfy`, contracts | 76 | 79 |
| `Impl.dfy`, proof | 354 | 364 |
| `SpecProps.dfy` | 65 | 107 |
| `Parser.dfy` | 228 | 238 |
| `Api.dfy` | 13 | 18 |

The counts of `Impl.dfy` before the change are those of the rewrite of section 9, not those of
section 2.

### 10.3 Proof effort and verification time

1. **Proofs:** every proof closed at the first run. The new methods `CardEntryFailuresI` and
   `CheckHasCardinality` carry `{:isolate_assertions}`, as the existing methods of `Impl.dfy` do.
   No proof needed `{:opaque}`, a new lemma or other tuning. The grep of section 3, item 1 finds no
   `assume`, `{:axiom}`, `{:verify false}` or `{:extern`.
2. **Verification time:** `dafny verify --verify-included-files Api.dfy`, Z3 4.14.1, wall clock, on
   one machine.

| | Before | After |
|---|---|---|
| Items verified (`Api.dfy`) | 1790 | 1997 |
| Items verified (`SpecProps.dfy`) | 6 | 10 |
| Wall time of `Api.dfy` | 45.0 s and 46.0 s | 56.6 s and 57.9 s |
| Wall time of `build.sh` (both verify commands) | not measured | 57.7 s and 57.0 s |
| Solver resource count of the existing items | 431,728,186 | 431,728,186 |

3. **Existing methods:** their solver resource count is the same before and after. Their summed time
   stays within the variation between runs, so they did not grow.
4. **New methods:** they add about 12 s. `CheckHasCardinality` takes about 37 s of summed time and
   `CardEntryFailuresI` about 20 s, in many small checks. The slowest single check takes 2.3 s.
5. **Earlier figure:** section 9.4 gives about 28 s for the proofs of the rewrite. The figure of 45
   s above is the time of the files before this change, measured on the machine of this change
   before any edit.

### 10.4 Checks against the corpus

1. **Harnesses:** `harness/run.js` and `harness/run.py` build the 7 `has-cardinality` entries of the
   manifest, call `CheckCardinality` after `Check`, and compare the failures of both kinds with
   `expected-constraints`. A bound that the manifest omits is `Option.None`.
2. **Runs:** 282 runs (20 valid, 239 failing, 6 other valid documents and 17 directed cases). Both
   harnesses report no disagreement. Both report `cardinalityExercised` 7 of 7 and
   `uncoveredReportable` 0.
3. **Directed cases:** the file has 4 new cases. A count at a bound is not a failure
   (`card-count-at-bound`). A count above the maximum fails at the context node, with the minimum
   met (`card-count-above-maximum`). A count of 0 with a minimum of 1 fails for a node that has
   other members (`card-zero-below-minimum`). An entry with 4 target queries counts the nodes of all
   of them (`card-target-queries-union`). The expected failures of each document follow from its
   counts and the bounds of its entry.
4. **Location:** `formal:self-test` has a check of [STO-070.04]. A stub moves the failure of a
   `has-cardinality` entry from the context node to a target node of it. The harness then exits with
   1 and names the case.
5. **The cross-check of section 5.3** (`harness/xcheck-ts.ts`) still runs the `allowed-values`
   entries only.

### 10.5 Time of the shipped evaluators on the large document

1. **Document:** the catalog of `scripts/evaluator-large-document.ts` (STO-075). The metadata now
   holds 3 locations for each group. Every fifth location has no `title`, `address`,
   `email-addresses` or `telephone-numbers`, so each of them fails the entry
   `oscal-metadata-location-title-address-email-address-telephone-cardinality`. The self-test
   `evaluator:document:self-test` shows that the planted failures equal the failures of the
   TypeScript manifest evaluator.
2. **Time:** the test programs of `scripts/evaluator-corpus/` time `Api.Check` and
   `Api.CheckCardinality` together. Each call walks the document once. The figures come from one run
   of `npm run evaluator:large:check` on the machine of this change (Apple silicon). The limit of
   STO-075 is 60 s. The ratio is the time at 10 MB divided by the time at 5 MB. Task 4.3 of the
   change `add-has-cardinality-to-verified-checker` accepted a ratio of at most 2.5, once. STO-075
   and `evaluator:large:check` do not check the ratio.

| Language | 5 MB | 10 MB | Ratio |
|---|---|---|---|
| JavaScript | 8.0 s | 16.1 s | 2.00 |
| Python | 10.0 s | 21.1 s | 2.11 |
| Go | 1.2 s | 2.5 s | 2.05 |

3. **Result:** each language gives the planted failures, stays below 60 s, and in this run stays
   below the ratio of 2.5. The figures of section 9.3 time `Api.Check` alone on another document, so they do
   not compare with this table.
4. **Benchmark suite (#187):** `BENCHMARK.md` describes the repeatable measurements: separate
   times for `Api.Check`, `Api.CheckCardinality` and both calls, phases, memory, a comparison with a
   git ref, and a baseline. They replace one-off figures such as the table above.

[CNS-008]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-008-an-allowed-values-entry-checks-the-value-against-its-applicable-set
[CNS-011]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-011-a-has-cardinality-entry-counts-the-target-nodes-of-each-context-node
[CNS-017]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[STO-070.04]: ../openspec/specs/contract-store/spec.md#requirement-sto-070-the-contract-store-checks-the-dafny-files-and-the-checker-on-the-corpus
