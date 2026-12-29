# Feasibility pilot: verified Dafny evaluator for the `allowed-values`, `has-cardinality`, `is-unique`, `index`, `index-has-key`, `expect` and `matches` kinds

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


> **Update, after the `is-unique` kind (add-is-unique-to-verified-checker).** The checker has a
> third entry point, `Api.CheckIsUnique`, for the `is-unique` kind. Section 11 gives the design, the
> size, the proof effort, the verification time, the checks and the time of the shipped evaluators.
> The key of [CNS-012] is defined once, so the `index` and `index-has-key` kinds can use it.
> Sections 1 to 10 keep their numbers.

> **Update, after the `index` and `index-has-key` kinds (add-index-kinds-to-verified-checker).** The
> checker has a fourth entry point, `Api.CheckIndexes`, for the two kinds together. Section 12 gives
> the design, the choices of the specification, the meaning of two filter tests that the parser
> gives, the size, the proof effort, the verification time and the checks. Sections 1 to 11 keep
> their numbers.

> **Update, after the `expect` kind (add-expect-to-verified-checker).** The checker has a fifth
> entry point, `Api.CheckExpect`, for the `expect` kind. The filter language gets the member-child
> test `@['name'][?filter]`. Section 13 gives the design, the choices of the specification, the
> trusted base, the size, the proof effort, the verification time and the checks. Sections 1 to 12
> keep their numbers.

> **Update, after the `matches` kind (add-matches-to-verified-checker).** The checker has a sixth
> entry point, `Api.CheckMatches`, for the `matches` kind. It accepts ten of the 15 patterns of
> release 1.2.3, which 18 of the 24 `matches` entries use. The builder rejects each other pattern.
> Section 14 gives the design, the trusted base, the rejected entries, the size, the proof effort,
> the verification time and the checks. Sections 1 to 13 keep their numbers.
Checks run on this report's claims:

1. `build.sh` gives 89 verified and 6 verified, with 0 errors.
2. Both harnesses agree on all 261 runs.
3. The JS and Python results are identical.
4. A grep of `dafny/` finds no `assume`, `{:axiom}`, `{:verify false}` or `{:extern}`.

Scope: CNS-006, CNS-007, CNS-008 and CNS-017 (restricted to `allowed-values`) were specified.
CNS-021 was read only, to see which entries take part. Document mode only. Since the update above,
CNS-011 and CNS-017 are also specified for `has-cardinality` (section 10). CNS-012, CNS-013, CNS-017
and CNS-026 are also specified for `is-unique` (section 11). CNS-014, CNS-015, CNS-017, CNS-024 and
CNS-026 are also specified for `index` and `index-has-key` (section 12). CNS-016 and CNS-017 are also specified for
`expect` (section 13). CNS-010 and CNS-017 are also specified for `matches`, for the supported patterns (section 14).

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
| `dafny/SpecProps.dfy` | Lemmas that the spec meets CNS-017 "at most one failure for one location", the scenarios of CNS-012, CNS-013 and CNS-026, and the meaning of the pattern shapes of section 14 |
| `dafny/Impl.dfy` | Compiled implementation and its proofs |
| `dafny/Data.dfy` | Growable array and hash table that Impl.dfy uses (section 9) |
| `dafny/Parser.dfy` | Query parser, pattern parser and entry builder. **Outside the claim.** |
| `dafny/Api.dfy` | Entry points: `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches`, plus an empty `Main` |
| `harness/run.js`, `harness/run.py` | Harnesses |
| `harness/extra-cases.json` | The 31 directed cases (13 of the pilot, 4 for `has-cardinality`, 6 for `is-unique`, 4 for `index` and `index-has-key`, 4 for `expect`) |
| `harness/pattern-cases.json` | The 10 pattern cases of section 14.6, one for each supported pattern |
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
13. **CNS-012: a key field value that is not a string** (added with the `is-unique` kind, section 11).
    1. Choice: the value counts as null. In the OSCAL 1.2.3 schema, each key field of each `is-unique`, `index` and
       `index-has-key` entry is a JSON string, so no entry of the manifest reaches this.
14. **CNS-013: a target node with several keys** (section 11).
    1. Prose: a key field of an `is-unique` entry selects one value or none (STO-068), so a node has at most one key.
    2. Choice: a node fails when one of its keys is a key of an earlier node. For a node with one key this is the rule
       of CNS-013.
15. **CNS-012, CNS-015: several key fields that select several values** (section 11).
    1. Prose: CNS-015 states the keys of one key field that selects several values.
    2. Choice: the keys are the combinations of one value of each key field, in the order of the key fields. No manifest
       entry has two key fields that select several values.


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
      is `Api.CheckCardinality(entries, doc) == CardFailures(entries, doc)`. For `is-unique`, it is
      `Api.CheckIsUnique(entries, doc) == UniqFailures(entries, doc)`. For `index` and `index-has-key`, it is
      `Api.CheckIndexes(indexEntries, hasKeyEntries, doc) == IndexFailures(indexEntries, hasKeyEntries, doc)`.
      For `expect`, it is `Api.CheckExpect(entries, doc) == ExpectFailures(entries, doc)`. For `matches`, it is
      `Api.CheckMatches(entries, doc) == MatchesFailures(entries, doc)`.
   2. That `Failures` means what CNS-006, 007, 008 and 017 say rests on one reading of the prose (section 4), the
      corpus (5.1), the TS cross-check (5.3) and one spec lemma.
   3. The TS code and the spec were written by readers of the same prose, and they agree on every ambiguity TS decides,
      so they could share a misreading.
2. **Scope cuts, so the spec is defined and claimed only for this subset.**
   1. One selector per segment.
   2. Filter queries only `@['k']`, `@['k'][*]` and `@['k'][?filter]` (no other nested queries, `$`, or functions, except the one `match()` form of section 12.3).
   3. Comparison only `==`.
   4. No slices, negative indexes, `<` or `!=`.
   5. String literals single-quoted, with `\'` and `\\` escapes only.
   6. Numbers are kept as their lexeme, so `1` and `1.0` are not equated.
   7. Deep equality of arrays and objects is not modeled and gives false.
   8. Items 6 and 7 are unreachable by `@['k'] == 'literal'`, but a later kind would need them.
3. **The parser** (`Parser.dfy`, 228 lines at the pilot, 238 with `BuildCardEntry`, 316 with the `index` and `index-has-key` builders and the two filter tests of section 12.3, 337 with `BuildExpectEntry` and the member-child filter of section 13.3, 466 with `BuildMatchesEntry` and the pattern parser of section 14.3).
   1. No postcondition relates a string to its AST. Dafny checked only termination and index safety.
   2. It is compiled to both languages from one source. It parses all 494 queries of the
      `allowed-values` entries, the 18 queries of the 7 `has-cardinality` entries, and the 151 queries of
      the 47 `is-unique` entries and their key fields, and the 62 queries of the 20 `index` entries and the
      73 queries of the 22 `index-has-key` entries, with their key fields, and the queries of the 5 `expect` entries.
      It parses the queries and the patterns of the 18 `matches` entries that section 14 covers.
   3. A parser bug would make the theorem about the wrong query. Corpus agreement is evidence for it, not proof.
4. **The adapters** (33 lines JS, 39 lines Python) and the host JSON parsers. Number lexemes are lost, JS reorders
   integer-like keys (order only), and duplicate keys keep the last member.
5. **The compilers and runtimes.** That is the Dafny 4.11.0 JS and Python back ends, the `_dafny` runtimes,
   `bignumber.js`, Node and CPython. Verification covers termination and Dafny run-time errors, not stack depth or
   memory.
6. **The verifier and harness.** Dafny 4.11.0 with the Z3 4.14.1 build that `scripts/formal-check.ts`
   pins, and the harness logic itself (id restriction, multiset comparison).
7. **Left out by choice:** the six `matches` entries of section 14.4, element mode, a regular-expression engine for
   I-Regexp, YAML inputs, and `reportable` as an input.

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
4. **Location:** `formal:self-test` has the self-test
   `a has-cardinality failure at a target node fails the harness and names the case`. A stub moves
   the failure of a `has-cardinality` entry from the context node to a target node of it. The
   harness then exits with 1 and names the case.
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

## 11. The `is-unique` kind

The change `add-is-unique-to-verified-checker` adds the kind. `Data.dfy` did not change, and no
method that existed changed. A lemma that `PathLess` needs is in `Spec.dfy`, because `Impl.dfy`
uses it and `SpecProps.dfy` must not reach the shipped evaluator (11.1, item 6).

### 11.1 Design

1. **Own entry type and own entry point,** as decision 1 of section 10 states.
   1. `Spec.KeyField(target, prefix)` and `Spec.UniqEntry(id, docContext, target, keyFields)` are the
      values. `KeyField` is a separate type because the `index` and `index-has-key` entries hold the
      same key fields.
   2. `Spec.UniqFailures(entries, doc)` defines the failures. `Api.CheckIsUnique` returns them, and
      its `ensures` line says `out == Spec.UniqFailures(entries, doc)`. `Parser.BuildKeyField` and
      `Parser.BuildUniqEntry` build the values.
   3. `Spec.UniqAsEntry` and `Spec.KeyFieldAsEntry` are compiled functions that give the queries of
      an entry, and of a key field, to the code that finds the context nodes and the target nodes.
      The key field runs on an array that holds only the target node, as `TargetsOf` does for a
      context node.
2. **The key is a list of optional strings,** `Spec.Key = seq<Option<string>>`.
   1. The values of a key field are the values of its nodes, or `[None]` when it selects none. A node
      that is not a string, or a string without the prefix, gives `None`.
   2. The keys of a node are the combinations of one value of each key field. A key whose values are
      all `None` is no key.
   3. Rejected: a key as one string, as `scripts/constraints-manifest.ts` builds it with
      `JSON.stringify`. It needs an encoding and a proof that the encoding is one-to-one.
3. **A node fails when one of its keys is a key of an earlier node** (`Spec.UniqFails`).
   1. The failing nodes of the context nodes are joined in order, and `Dedup` removes the repeats
      across context nodes, so a target node of two context nodes gives at most one failure.
   2. `PathLess` is the order of [CNS-026]. A `char` is a code point (`--unicode-char=true`), so the
      order of names is the order of code points. An index step comes before a name step. The
      steps of two locations of one document never differ in kind, so no failure depends on this.
4. **The checker keeps the least location of each key.** `Impl.CheckIsUnique` calls
   `BuildQIndexI`, `ContextNodesI` and `TargetsOfI`, and for each context node it makes two passes.
   1. The first pass keeps, in an `HTable`, the least location of each key (`LeastLocationsI`).
   2. The second pass lets a node fail when, for one of its keys, the table holds another location
      (`NodeFailsI`). The proof (`UniqFailsIff`) uses the fact that `PathLess` is a strict total
      order. The time for one context node grows with its number of target nodes and keys.
   3. Rejected: compare each pair of target nodes. It is the simplest proof, and its time grows with
      the square of the number of target nodes. The metadata of a large document can hold many props.
5. **`SpecProps.dfy` proves the scenarios that the corpus cannot test.** No `is-unique` entry of the
   manifest has a prefix or a key field that selects several values.
   1. `UniqAtMostOneFailurePerLocation` ([CNS-017]).
   2. `KeyFieldThatSelectsNothing` ([CNS-012.01]) and `KeyFieldWithAPrefix` ([CNS-012.02]).
   3. `ThreeNodesWithTheSameKey` ([CNS-013.01]).
   4. `TwoIndexSegments`, `TwoNames`, `TwoNamesOutsideTheBasicMultilingualPlane` and
      `ALocationThatIsAPrefix` ([CNS-026.01] to [CNS-026.04]).
6. **The order lemmas are in `Spec.dfy`.** `NameLessTrans`, `PathLessTrans`, `PathLessTotal` and the
   lemmas next to them prove that `PathLess` is a strict total order. `Impl.dfy` needs them. An
   `include` of `SpecProps.dfy` in `Impl.dfy` made `evaluator:write` translate `SpecProps` into a
   Go package and a Python module of the shipped evaluator, so the lemmas moved to `Spec.dfy`. A
   lemma is not compiled, so `Spec.dfy` gains no code.

### 11.2 Choices that the specification makes and the prose does not

Items 13 to 15 of section 4 list them. In short:

1. A key field value that is not a string counts as null.
2. A node with several keys fails when one of its keys is a key of an earlier node.
3. Several key fields that select several values give the combinations of one value of each, in the
   order of the key fields.

No entry of release 1.2.3 reaches them. A contract operation applies constraints only to a document
that conforms to the schema, and each key field of each `is-unique`, `index` and `index-has-key`
entry is a JSON string.

### 11.3 Size

The lines are those of `formal/count-lines.py` (`count_plain`): blank lines and comment-only lines
are dropped. Each number is the count of the file now minus the count of the file at the commit
before the change.

| File | Lines added |
|---|---|
| `Spec.dfy` | 178 |
| `SpecProps.dfy` | 134 |
| `Impl.dfy` | 401 |
| `Parser.dfy` | 16 |
| `Api.dfy` | 5 |
| `Data.dfy` | 0 |
| Total | 734 |

1. **Against the estimate of section 8:** the estimate was "the three key kinds about +300 to +400
   Dafny lines", not measured. The `is-unique` kind alone takes 734 lines, which is 334 lines (84
   percent) above the top of that range. The `index` and `index-has-key` kinds are still to come.
2. **Where the lines are:** 312 lines are the specification and its properties (`Spec.dfy` and
   `SpecProps.dfy`, of which 87 lines are the proof that `PathLess` is a strict total order),
   and 422 lines are the checker, the parser and the entry point. Of the 401 lines of `Impl.dfy`,
   165 are proof by the classes of `count-lines.py` (`LeastHeld` and its lemmas, the invariants and the asserts).
3. **What `count-lines.py` prints,** before and after:

| Class | Before | After |
|---|---|---|
| Spec, ghost functions and predicates | 122 | 185 |
| Spec, datatypes | 27 | 30 |
| `Impl.dfy`, code | 634 | 823 |
| `Impl.dfy`, contracts | 79 | 101 |
| `Impl.dfy`, proof | 364 | 529 |
| `SpecProps.dfy` | 107 | 241 |
| `Parser.dfy` | 238 | 254 |
| `Api.dfy` | 18 | 23 |

### 11.4 Proof effort and verification time

1. **Proofs:** three groups of new items needed work.
   1. `LeastHeld`, the invariant of the first pass, has three quantifiers over the keys of the nodes.
      `LeastHeldStep` and `UniqFailsIff` timed out at 30 s. `KeysAt` and `LeastHeld` are
      `{:opaque}`, and small lemmas (`LeastHeldBefore`, `LeastHeldHolder`, `LeastHeldNoKeys`) read
      one part of the invariant each. The proofs then closed in a few seconds.
   2. `UniqContextFailingI` with both passes in one method timed out. The passes are now the methods
      `LeastLocationsI` and `NodeFailsI`, and the work of one node is `AddNodeKeysI`.
   3. `ThreeNodesWithTheSameKey` and `FirstNodeDoesNotFail` (`SpecProps.dfy`) timed out until the
      case of the first node was split into its own lemma with an explicit case analysis.
   The new methods carry `{:isolate_assertions}`, as the existing methods do. The grep of section 3,
   item 1 finds no `assume`, `{:axiom}`, `{:verify false}` or `{:extern`.
2. **Verification time:** `dafny verify --verify-included-files Api.dfy`, Z3 4.14.1, one machine.
   The per-item figures come from `--log-format csv`.

| | Before | After |
|---|---|---|
| Items verified (`Api.dfy`) | 1997 | 2925 |
| Items verified (`SpecProps.dfy`) | 10 | 28 |
| Wall time of `build.sh` (both verify commands) | 46.2 s | 58.9 s |
| Solver resource count of the 1997 existing items | 512,129,127 | 512,129,127 |
| Summed time of the 1997 existing items | 202.9 s | 202.0 s |

3. **Existing methods:** their solver resource count is the same before and after, and their summed
   time is within the variation between runs. They did not grow.
4. **New methods:** the 928 new items add 114 s of summed time and about 12.7 s of wall time.
   `CheckIsUnique` takes 24 s of summed time, `AddNodeKeysI` 17 s and `UniqContextFailingI` 15 s,
   in many small checks. The slowest single new item takes 0.4 s.

### 11.5 Checks against the corpus

1. **Harnesses:** `harness/run.js` and `harness/run.py` build the 47 `is-unique` entries of the
   manifest with their key fields, call `CheckIsUnique` after `CheckCardinality`, and compare the
   failures of the three kinds with `expected-constraints`. A prefix that the manifest omits is
   `Option.None`.
2. **Runs:** 288 runs (20 valid, 239 failing, 6 other valid documents and 23 directed cases). Both
   harnesses report no disagreement. Both report `uniqueExercised` 46 of 47, which are the 46
   reportable entries, and `uncoveredReportable` 0.
3. **Directed cases:** the file has 6 new cases. Three responsible roles of one step with the same
   `role-id` give two failures, at the second and the third role. Two steps that each hold one role
   with the same `role-id` give no failure. Two `role-id` values that differ only in case give no
   failure. Two metadata props with the same `name` and `value`, and no `ns`, `class` or `group`,
   give one failure, and two props that differ only in `ns` give none. Two document identifiers
   with the same `identifier`, one with a `scheme` and one without, give no failure. Each document
   conforms to the schema, and the expected failures follow from [CNS-013] and the key fields of its
   entry.
4. **Location:** `formal:self-test` has the self-test
   `an is-unique failure at the first node with a key fails the harness and names the case`. A stub
   moves the failure of an `is-unique` entry from the second node of a list to the first. The
   harness then exits with 1 and names the case.
5. **The shipped evaluator:** the test programs of `scripts/evaluator-corpus/` build the same entries
   and call the three functions in JavaScript, Python and Go. `npm run evaluator:corpus:check` gives
   the expected failures for 263 inputs in the three languages. `evaluator:corpus:self-test` has a
   check of [STO-074.05].
6. **The cross-check of section 5.3** (`harness/xcheck-ts.ts`) still runs the `allowed-values`
   entries only.

### 11.6 Time of the shipped evaluators on the large document

1. **Document:** the catalog of `scripts/evaluator-large-document.ts` (STO-075). The metadata now
   also holds 3 props for each group. The third prop repeats the `name` and the `value` of the
   first, so each group plants one failure of the entry `oscal-unique-metadata-property`. The
   metadata is one context node, and its number of target nodes grows with the size. The self-test
   `evaluator:document:self-test` shows that the planted failures equal the failures of the
   TypeScript manifest evaluator.
2. **Time:** the test programs time `Api.Check`, `Api.CheckCardinality` and `Api.CheckIsUnique`
   together. Each call walks the document once. The figures come from one run of
   `npm run evaluator:large:check` on the machine of this change (Apple silicon). The limit of
   STO-075 is 60 s. The ratio is the time at 10 MB divided by the time at 5 MB. Task 4.3 of the
   change `add-is-unique-to-verified-checker` required a ratio of at most 2.5, once. STO-075 and
   `evaluator:large:check` do not check the ratio.

| Language | 5 MB | 10 MB | Ratio |
|---|---|---|---|
| JavaScript | 9.7 s | 19.5 s | 2.00 |
| Python | 11.1 s | 22.4 s | 2.02 |
| Go | 1.4 s | 2.8 s | 2.00 |

3. **Result:** each language gives the planted failures, stays below 60 s, and stays below the ratio
   of 2.5. Section 10.5 gives 8.0 s, 10.0 s and 1.2 s at 5 MB for `Api.Check` and
   `Api.CheckCardinality` alone, on the document without the new props. The third call and the new
   props add about 1.7 s in JavaScript, 1.1 s in Python and 0.2 s in Go at 5 MB.

## 12. The `index` and `index-has-key` kinds

The change `add-index-kinds-to-verified-checker` adds the two kinds. `Data.dfy` changes the initial
capacity of `Buf` from 8 to 2. The index build makes many small buffers, and the capacity doubles as a buffer
grows.
The two kinds share one entry point, because an `index-has-key` entry reads the index that the
`index` entries of its name define ([CNS-014], [CNS-015]).

### 12.1 Design

1. **One entry point.**
   1. `Spec.IndexEntry(id, name, docContext, target, keyFields, partial)` and
      `Spec.HasKeyEntry(id, name, docContext, target, keyFields)` are the entries. An `index-has-key`
      entry has no `partial` flag, because the flag of the index decides.
   2. `Spec.IndexFailures(ixs, hks, doc)` defines the failures of both kinds: the failures of the
      `index` entries, then those of the `index-has-key` entries. `Api.CheckIndexes` returns them, and
      its `ensures` line says `out == Spec.IndexFailures(ixs, hks, doc)`. `Parser.BuildIndexEntry` and
      `Parser.BuildHasKeyEntry` build the entries.
   3. **Rejected: two entry points.** `CheckIndexHasKey` would also take the `index` entries. It builds
      each index two times, and a binding must give the `index` entries to both calls.
2. **The index of a name is a list of members.**
   1. A member holds the position in `ixs` of the entry that selected a target node, the node, and its
      keys. The members of a name are the target nodes of each `index` entry with that name, in the
      order of the entries, the context nodes and the target nodes. A node whose location is already a
      member keeps the first selection ([CNS-024]). A member without a key is not in the index.
   2. A member fails when an earlier member in the order of locations ([CNS-026]) has one of its
      keys. A failure has the `id` of the entry of the member.
   3. **The member holds a position, not the entry.** A member that holds the entry makes
      `MembersOfEntry` compare two entries, each with its queries, for each member of the index. The
      position is one number. This was a design choice for speed, and the report has no measurement of
      the other design. The only difference in result is for two entries in `ixs` with the same
      value: the first one takes the members.
3. **An `index-has-key` target node fails once for each missing key.** A pair of a location and a key
   gives at most one failure, also when two context nodes select the node or when the node gives the
   key twice ([CNS-017]). An entry whose index is partial gives no failure.
4. **Two filter tests.** The `index-has-key` entries need `match(@['href'], '#(.|\n|\r)*')` and
   `@['party-uuids'][*]` as tests.
   1. `Spec.Form` has the values `Present` (the test `@['name']`), `StartsWith(lit)` and `HasItem`.
      The leaf `LExists(name, form)` of `LogExpr` holds one, and `Spec.MemberTest` gives the meaning.
   2. **Rejected: two new constructors of `LogExpr`.** The first attempt added `LStartsWith` and
      `LHasItem` to the recursive type. Each version of that change made the solver time out in
      methods that do not evaluate filters (`ApplySelAllConcat`, `IndexWalk`, `AddNodeKeysI`,
      `NodeFailsI`). A constructor with no use (`LDummy`) did the same, and an unused type did not.
      A new value of the non-recursive `Form` leaves `LogExpr` with its five constructors.
5. **The checker builds the index of a name once.** `Impl.ProcessNameI` builds the members of a name
   and a hash table of the least location of each key, as the first pass of `is-unique` does. It then
   gives the failures of each `index` entry and each `index-has-key` entry with that name from the
   same table. A key is in the index when the table holds it. The time grows with the number of target
   nodes and keys, not with its square. The table of locations for the members is sized from the
   target nodes of all the `index` entries of the name.

### 12.2 Choices that the specification makes and the prose does not

No entry of release 1.2.3 reaches the first two choices. `SpecProps.dfy` proves them.

1. **A target node of two `index` entries with the same name is in the index once.** Its keys come
   from the first of these entries in the manifest, and its failure has the `id` of that entry
   (`FirstEntryWins`).
2. **A member with several keys that earlier members hold gives one failure.** The TypeScript
   manifest evaluator gives one failure for each such key (`OneFailureForSeveralKeys`). In release
   1.2.3, each key field of an `index` entry selects one value or none.

The definition also follows two rules that the prose states and that the TypeScript manifest
evaluator does not follow in the same way:

1. **The partial flag of the index decides.** The index of a name is partial when an `index` entry of
   that name states it, and an entry whose index is partial gives no failure ([CNS-014], [CNS-015]).
   The manifest also gives each `index-has-key` entry its own flag, and the TypeScript manifest
   evaluator reads that flag. The definition ignores it. In release 1.2.3 the two flags agree.
2. **A key that a target node gives twice gives one failure.** [CNS-015] and [CNS-017] state it.
   Valid documents of release 1.2.3 reach this rule, because a list of `party-uuids` can hold one
   value twice. The directed case `index-party-uuid-given-twice` has two items with one value. The
   entry of the action gives one failure at the responsible party, and the entry of the items gives
   one failure at each of the two items.

### 12.3 Trusted base: the meaning of two filter tests

The parser is not proved. It gives `match(@['name'], 'lit(.|\n|\r)*')` the meaning "the member is a
string that starts with `lit`", and it rejects each other use of `match()`. It gives
`@['name'][*]` the meaning "the member is an array with one item or more, or an object with one
member or more". RFC 9535 gives this result for the second form, because `[*]` selects the items of
an array and the member values of an object.

1. **No failure of release 1.2.3 can show a wrong meaning.** When a test is false, the key field of
   its entry gives no key. A target node without a key gives no failure ([CNS-015]). The corpus shows
   a test that is too strict only.
2. **The harnesses check the parsed form.** `run.js` and `run.py` parse each query of the five kinds
   with `match()` or with `@['party-uuids'][*]` as a test. Each query must hold exactly one test
   other than `@['name']`, with no `!` above it: `StartsWith("#")` on `href`, or `HasItem` on
   `party-uuids`. Release 1.2.3 has 4 and 3 such queries. A harness that finds another value exits
   with 1 and names the entry and the query. The self-test "a parser that reads match() as the plain
   test" in `scripts/formal-check.ts` shows it.
3. **A later manifest with another pattern cannot pass silently.** The parser gives an error for
   another pattern, and the harness fails when an entry does not parse.

### 12.4 Size

The lines are those of `formal/count-lines.py` (`count_plain`): blank lines and comment-only lines
are dropped. Each number is the count of the file now minus the count of the file at the commit
before the change.

| File | Lines added |
|---|---|
| `Spec.dfy` | 133 |
| `SpecProps.dfy` | 529 |
| `Impl.dfy` | 761 |
| `Parser.dfy` | 62 |
| `Api.dfy` | 6 |
| `Data.dfy` | 0 |
| Total | 1491 |

1. **Against the estimate of section 8:** the estimate was "the three key kinds about +300 to +400
   Dafny lines", not measured. `is-unique` took 734 lines (section 11.3), and these two kinds take
   1491. The three kinds take 2225 lines, which is 1825 lines above the top of that range (5.6
   times the top).
2. **Where the lines are:** 662 lines are the specification and its properties (`Spec.dfy` and
   `SpecProps.dfy`), and 829 lines are the checker, the parser and the entry point. `SpecProps.dfy`
   now has 372 lines of helper lemmas about the members of an index (they prove that an index entry
   gives at most one failure for one location, [CNS-017]) and 157 lines for the scenarios that no
   manifest entry reaches.
3. **What `count-lines.py` prints,** before and after:

| Class | Before | After |
|---|---|---|
| Spec, ghost functions and predicates | 185 | 262 |
| Spec, datatypes | 30 | 37 |
| `Impl.dfy`, code | 823 | 1160 |
| `Impl.dfy`, contracts | 101 | 160 |
| `Impl.dfy`, proof | 529 | 851 |
| `SpecProps.dfy` | 241 | 770 |
| `Parser.dfy` | 254 | 316 |
| `Api.dfy` | 23 | 29 |

### 12.5 Proof effort and verification time

1. **Existing code that changed.** The new methods are separate. These existing definitions changed,
   with no change to the theorem or the contract of any method:
   1. `Spec.LExists` has a second member, `form`, and `Impl.EvalLogI` calls the new `Impl.MemberTestI`.
   2. `Spec.ApplySel` and `Spec.KeysOf` are `{:opaque}`. `Impl.ApplySelI`, `Impl.ApplySelIsPart`,
      `Impl.KeysI` and the lemma `SpecProps.KeyFieldThatSelectsNothing` reveal them. Without this,
      `DescSelInto` took 14.9 s in one batch, against 0.6 s before.
   3. The key step of the loop in `AddNodeKeysI` is the new method `AddNodeKeyI`, and the loop of
      `NodeFailsI` is the new method `AnyOtherLocationI`. A loop invariant that reads `tbl.m` after a
      call of `tbl.Get` timed out at 30 s in both methods. The new loop of `AnyOtherLocationI` keeps
      the map in a ghost variable.
2. **Proofs of the new methods.** `LeastHeldM` is the invariant of the first pass on members, and
   copies `LeastHeld`. `Named` is `{:opaque}`, with lemmas for the three facts that the loops need. A
   loop invariant that mixed two `Named` quantifiers took 29 s in one batch. One list of the names of
   both kinds gives one loop, and the slowest batch of the new code is 0.8 s (`ProcessNameI`).
   The grep of section 3, item 1 finds no `assume`, `{:axiom}`, `{:verify false}` or `{:extern`.
3. **Verification time:** `dafny verify --verify-included-files Api.dfy`, Z3 4.14.1, one machine. The
   per-item figures come from `--log-format csv`.

| | Before | After |
|---|---|---|
| Items verified (`Api.dfy`) | 2925 | 4835 |
| Items verified (`SpecProps.dfy`) | 28 | 68 |
| Wall time of `dafny verify --verify-included-files Api.dfy` | 1 min 44 s | 3 min 3 s |
| Summed time of the 2925 existing items | 453 s | 350 s |
| Solver resource count of the 2925 existing items | 685,487,752 | 486,563,581 |
| Slowest single batch | 5.5 s (`DedupI`) | 5.1 s (`DedupI`) |

4. **Existing methods:** their summed time and their solver resource count fell. No method of
   `HEAD` has a resource count that grew by half and has more than 5 million. The wall times come
   from a machine that was also in use, and only the order of magnitude is reliable.
5. **New methods:** the 76 new methods give 1948 items and 311 s of summed time. They raise the wall
   time of the verification by 79 s, from 1 min 44 s to 3 min 3 s. `ProcessNameI` takes
   57 s, `ProcessAllNamesI` 55 s, `IndexMembersI` 34 s and `CheckIndexes` 29 s, each in many small
   batches. The slowest single batch of the new code is 0.8 s.

### 12.6 Checks against the corpus

1. **Harnesses:** `harness/run.js` and `harness/run.py` build the 20 `index` entries and the 22
   `index-has-key` entries of the manifest with their key fields, call `CheckIndexes` after
   `CheckIsUnique`, and compare the failures of the four entry points with `expected-constraints`. The
   name of an entry is its `index-name`. The flag `partial` comes from the `index` entries only.
2. **Runs:** 292 runs (20 valid, 239 failing, 6 other valid documents and 27 directed cases). Both
   harnesses report no disagreement. Both report `indexExercised` 20 of 20 and `hasKeyExercised` 21
   of 22, which are the 20 and 21 reportable entries, and `uncoveredReportable` 0. The counts are
   over the positions of the manifest, because entries share an `id`. For example, one `index` entry
   and two `index-has-key` entries have the `id` `oscal-index-metadata-location-uuid`.
3. **Directed cases:** the file has 4 new cases. Each document conforms to the schema, and the
   TypeScript manifest evaluator gives the same failures.
   1. `index-party-uuid-given-twice`: one `uuid` twice in one responsible party, and no party has it.
   2. `index-link-href-prefix`: three reference links. One names a resource, one names none, and the
      `href` of the third does not start with `#`. Only the second link gives a failure.
   3. `index-responsible-role-party-uuids`: two responsible roles of an implemented requirement. Only
      the role with a `party-uuids` item that no party has gives a failure.
   4. `index-partial-by-component`: a `provided-by` link that names no by-component. The index
      `by-component-uuid` is partial, so the entry gives no failure ([CNS-015.02]). A harness that
      passes the flag of the `index-has-key` entry gives a failure here.
4. **Self-tests:** `scripts/formal-check.ts` has the self-tests
   `an index failure at the first node with a key fails the harness and names the case` and
   `an index-has-key failure that the checker does not give fails the harness and names the case`.
   The first moves the `index` failure of `parse/index-parts-in-two-members` to the part in
   `controls`. The second drops the `index-has-key` failure of
   `parse/constraint/oscal-metadata-link-reference-index-back-matter-resource`. In each, the harness
   exits with 1 and names the case.

### 12.7 Time of the shipped evaluators on the large document

1. **Document:** the catalog of `scripts/evaluator-large-document.ts` (STO-075). It also plants
   failures of the two new kinds, in proportion to its size:
   1. The first control of the groups 1, 4, 7 and so on repeats the `id` of the first control of the
      group before it. Each such control fails the `index` entries `oscal-catalog-controls` and
      `oscal-catalog-groups-controls-parts`.
   2. The back matter has one resource for each group, and the first control of each group has a
      `reference` link to the resource of its group. In the groups 1, 5, 9 and so on, the third
      control has a link to a uuid that no resource has. Each such link fails the `index-has-key`
      entry `oscal-metadata-link-reference-index-back-matter-resource`.
   The self-test `evaluator:document:self-test` shows that the planted failures equal the failures of
   the TypeScript manifest evaluator.
2. **Time:** the test programs time `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique` and
   `Api.CheckIndexes` together. Each call walks the document at least once. The figures come from one
   run of `npm run evaluator:large:check` on the machine of this change (Apple silicon). The limit of
   STO-075 is 60 s. The ratio is the time at 10 MB divided by the time at 5 MB. Task 4.3 of the
   change `add-index-kinds-to-verified-checker` required a ratio of at most 2.5, once. STO-075 and
   `evaluator:large:check` do not check the ratio.

| Language | 5 MB | 10 MB | Ratio |
|---|---|---|---|
| JavaScript | 16.8 s | 33.4 s | 1.99 |
| Python | 21.3 s | 44.2 s | 2.07 |
| Go | 2.5 s | 5.1 s | 2.04 |

3. **Result:** each language gives the planted failures, stays below 60 s, and stays below the ratio
   of 2.5. Section 11.6 gives 9.7 s, 11.1 s and 1.4 s at 5 MB, and 19.5 s, 22.4 s and 2.8 s at 10 MB,
   for the first three entry points. That document had no back matter and no planted index
   failure, and the figures come from two runs, so they give only the order of magnitude of the
   change: the fourth call and the new content raise the time at 10 MB by a factor of
   1.7 in JavaScript, 2.0 in Python and 1.8 in Go.
4. **Margin:** Python takes 44.2 s of the 60 s of the limit at 10 MB. A slower or loaded machine can
   take more than 60 s. The check of the limit is a check of time, and it needs an idle machine.

## 13. The `expect` kind
The change `add-expect-to-verified-checker` adds the kind. It also adds one filter form, the
member-child test `@['name'][?filter]`, because the test of one of the five `expect` entries of
release 1.2.3 needs it ([CNS-016], [CNS-017]).
### 13.1 Design
1. **One entry point.** `Spec.ExpectEntry(id, docContext, target, test)` is the entry.
   `Spec.ExpectFailures(es, doc)` defines the failures. `Api.CheckExpect` returns them, and its
   `ensures` line says `out == Spec.ExpectFailures(es, doc)`. `Parser.BuildExpectEntry` parses the
   two lists of queries and the test query, and an error names the test query.
2. **The failure rule.** The context nodes and the target nodes are those of
   `ExpectAsEntry(e)`, so the kind reuses `ContextNodesI` and `TargetsFromI`. The test query runs on
   an array that holds only the target node (`RunQueryI`). The target gives one failure, at its own
   location, when the result is empty ([CNS-016]). `Targets` gives each location once, so a target
   that two context nodes select gives at most one failure ([CNS-017]).
3. **Rejected: the test as a target query of `TargetsOf`.** `TargetsOf` rebases its results, and it
   drops a result at the root of the input array. A test that selects the input array itself would
   then fail. `RunQuery` on the singleton array has no such case.
4. **The member-child test is a value of `Form`.** `Spec.Form` has the new value `HasChild(f)`, where
   `f` is a `LogExpr`. `MemberTest(v, HasChild(f))` holds when the member exists and at least one
   child of its value satisfies `EvalLog(f)`. `EvalLog` and `MemberTest` call each other and descend
   into `f`, so Dafny accepts their termination with no extra measure. `LogExpr` keeps its five
   constructors (section 12.1, item 4).
5. **`MemberTestI` is a method.** The `HasChild` case calls `EvalLogI` for each child, and stops at
   the first child that passes. No proof of an existing method changed.
### 13.2 Choices that the specification makes and the prose does not
[CNS-016] defines the result of a test directly, so this kind needed no new choice. The path of a
target node has no effect on its test, because the test runs on an array with only the node value.
### 13.3 Trusted base: the member-child filter
The parser is not proved. It reads `@['name'][?filter]`, with no blank space between `]` and `[?`, as
"the member `name` has a child that passes the filter", and it reads the filter with the grammar of
a whole filter. It gives an error for each other form that follows `@['name']`.
1. **One test of release 1.2.3 uses the form:** the test of
   `oscal-catalog-control-require-statement-when-appropriate`. It holds two member-child filters, on
   `props` and on `parts`. The first filter has an `&&` and three `||`.
2. **The harnesses check the complete parsed filter.** A list of leaves cannot show the grouping,
   because it stops at `HasChild`. `run.js` and `run.py` print the parsed filter as text, with each
   constructor, and compare it with the expected text (`EXPECTED_STATEMENT_TEST`). The `&&` groups
   the first two comparisons, and the `||` group to the left. A harness that finds another tree exits
   with 1 and names the entry. The self-test "a parser that gives the member-child filters a wrong
   grouping" in `scripts/formal-check.ts` shows it.
3. **The check of `match()` includes the `expect` target.** The target query of
   `oscal-metadata-link-uri-reference-no-media-type` uses `match(@['href'], '#(.|\n|\r)*')`. The
   harnesses now report 5 queries with `StartsWith("#")` (4 for `index-has-key`, 1 for `expect`) and 3
   with `HasItem`.
4. **Four directed documents check the meaning in both directions** (13.6).
### 13.4 The entry that no harness input can fail
`oscal-profile-req-merge-combine` is not reportable. Its test is `$[?!((@['method'] == 'merge'))]`
on each `combine` node. The profile JSON Schema gives `combine` no member: its definition is an
object with `additionalProperties: false` and no `properties`. A `combine` of a schema-conforming
document has no `method`, so the comparison is false, the negation is true, and the test selects the
node. The harness inputs have no `combine` node. The entry builds and parses in each harness, and it
gives no failure. No corpus case expects it.
### 13.5 Size and proof effort
The lines are those of `formal/count-lines.py`: blank lines and comment-only lines are dropped. Each
number is the count of the file now minus the count at the commit before the change.
| File | Lines added |
|---|---|
| `Spec.dfy` | 12 |
| `SpecProps.dfy` | 55 |
| `Impl.dfy` | 57 |
| `Parser.dfy` | 21 |
| `Api.dfy` | 5 |
| `Data.dfy` | 0 |
| Total | 150 |
1. **Against section 12:** the two index kinds took 1491 lines. This kind takes 150, because it reuses
   the context, target and query machinery, and has no index or key.
2. **`count-lines.py`, before and after:**
| Class | Before | After |
|---|---|---|
| Spec, ghost functions and predicates | 262 | 272 |
| Spec, datatypes | 37 | 39 |
| `Impl.dfy`, code | 1223 | 1264 |
| `Impl.dfy`, contracts | 170 | 173 |
| `Impl.dfy`, proof | 874 | 885 |
| `SpecProps.dfy` | 770 | 825 |
| `Parser.dfy` | 316 | 337 |
| `Api.dfy` | 29 | 34 |
3. **Lemmas of `SpecProps.dfy`:** `ExpectNodeFailuresDistinct` and `ExpectAtMostOneFailurePerLocation`
   prove that an entry gives at most one failure for one location ([CNS-017]).
   `ExpectTargetThatPasses` and `ExpectTargetThatFails` prove the two results of [CNS-016].
4. **Existing code that changed:** `Spec.Form` has a fourth value, `Spec.MemberTest` has a
   `decreases` clause and a `HasChild` case, and `Impl.MemberTestI` is a method with the same
   contract. No theorem and no contract of another method changed. The grep of section 3, item 1
   finds no `assume`, `{:axiom}`, `{:verify false}` or `{:extern`.
5. **Verification time.** `dafny verify --verify-included-files Api.dfy` with Z3 4.14.1, on one
   machine that was also in use. The per-item figures come from `--log-format csv`, with the state
   before the change and the state after it run at the same time.
| | Before | After |
|---|---|---|
| Items verified (`Api.dfy`) | 5021 | 5258 |
| Items verified (`SpecProps.dfy`) | 68 | 74 |
| Solver resource count of the existing methods | 864,517,894 | 912,317,276 |
| Slowest single batch | 6.3 s (`DedupI`) | 6.1 s (`DedupI`) |
| Wall time of `dafny verify --verify-included-files Api.dfy`, after the change to `MemberTestI` only | 3 min 12 s | 3 min 18 s |
6. **Existing methods:** their summed solver resource count grows by 5.5 percent. No existing method
   has a resource count that grew by half and has more than 5 million. The largest growths are
   `IndexMembersI` (35.4 to 47.7 million) and `BuildQIndexI` (31.7 to 39.3 million), which call
   `EvalLogI`. The wall times come from a machine that was also in use, and only the order of
   magnitude is reliable. The first idle run of `npm run formal:check` before the change took 1 min
   35 s for the two verify commands, and the last run, on a machine in use, took 3 min 35 s. These two
   figures are not comparable, and the resource counts are the fair comparison.
7. **New methods:** `CheckExpectI` takes 33 s of summed time and `ExpectEntryFailuresI` 16 s, each in
   many small batches. The slowest single batch of the new code is 0.5 s. `MemberTestI` takes 1.1 s.
### 13.6 Checks against the corpus
1. **Harnesses:** `harness/run.js` and `harness/run.py` build the 5 `expect` entries of the manifest,
   call `CheckExpect` after `CheckIndexes`, and compare the failures of the five entry points with
   `expected-constraints`. The `expect` identifiers are in `kindIds`, so each corpus expectation of
   these entries takes part.
2. **Runs:** 296 runs (20 valid, 239 failing, 6 other valid documents and 31 directed cases). Both
   harnesses report no disagreement. Both report `expectEntries` 5, `expectExercised` 4 and
   `expectReportable` 4, so the 4 reportable entries are exercised, and `uncoveredReportable` 0.
3. **Directed cases:** the file has 4 new cases, and the TypeScript manifest evaluator gives the same
   failures for each.
   1. `expect-withdrawn-status`: a control with a `props` item with `name` `status` and `value`
      `withdrawn`. The first member-child filter selects it, and the entry gives no failure.
   2. `expect-statement-part`: a control with a `parts` item with `name` `statement`. The second
      member-child filter selects it. A parser that makes each child filter false gives a failure.
   3. `expect-no-statement`: a control with no `props` and a `parts` item with `name` `overview`.
      Neither filter selects a node, and the entry gives one failure at the control. A parser that
      reads the `parts` filter as `HasItem` gives no failure.
   4. `expect-non-status-reserved`: a control with a `props` item with `name` `label` and `value`
      `reserved`. The comparison with `reserved` selects the item. A parser that groups it with the
      `status` comparison gives a failure.
4. **Ten existing directed cases gain `expect` failures** when `CheckExpect` joins the comparison.
   Their documents did not change. The failures are those of the TypeScript manifest evaluator:
   `nested-controls-union` (2), `triple-nested-controls-union` (3), and one each in `flat-bad-part`,
   `foreign-namespace`, `oscal-namespace`, `ns-null`, `ns-empty-string`, `parts-as-object`,
   `non-string-name` and `unicode-name`. The case `parts-as-object` also gives the `HasChild` test an
   object value.
5. **Self-tests:** `scripts/formal-check.ts` has the self-test
   `an expect failure that the checker does not give fails the harness and names the case`, which
   drops the `expect` failure of
   `parse/constraint/oscal-catalog-control-require-statement-when-appropriate`. The harness exits
   with 1 and names the case. A second self-test gives the complex test a tree with no `&&` group,
   and the harness exits with 1 and names the entry.
### 13.7 Time of the shipped evaluators on the large document
1. **Document:** the catalog of `scripts/evaluator-large-document.ts` (STO-075). It also plants
   `expect` failures. The first reference link of each group has a `media-type` member of
   `application/json`. Its `href` starts with `#`, so it is a target node of
   `oscal-metadata-link-uri-reference-no-media-type`, and the test of that entry selects no node of
   it. The 10 MB document holds 450 such links. The other links have no `media-type`. The self-test
   `evaluator:document:self-test` shows that the planted failures equal the failures of the
   TypeScript manifest evaluator.
2. **Time:** the test programs time `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`,
   `Api.CheckIndexes` and `Api.CheckExpect` together. The figures come from one run of
   `npm run evaluator:large:check` on a machine that was also in use (Apple silicon). The limit of
   STO-075 is 60 s. The ratio is the time at 10 MB divided by the time at 5 MB. Task 4.3 of the
   change `add-expect-to-verified-checker` required a limit of 60 s and a ratio of at most 2.5, once.
   STO-075 and `evaluator:large:check` do not check the ratio.
| Language | 5 MB | 10 MB | Ratio |
|---|---|---|---|
| JavaScript | 6.9 s | 13.9 s | 2.03 |
| Python | 13.0 s | 27.2 s | 2.09 |
| Go | 1.8 s | 3.7 s | 2.03 |
3. **Result:** each language gives the planted failures, stays below 60 s, and stays below the ratio
   of 2.5. A run of the Python program alone on the 10 MB document before the full run took 26.8 s.
4. **Comparison with section 12.7:** the figures of that section were 16.8 s, 21.3 s and 2.5 s at
   5 MB. These are lower in all three languages (Python 21.3 s to 13.0 s), and they are not a measure of the cost of the fifth
   call, because the two runs were on machines in different states. The cost of the fifth call is
   the single walk of one query on each of the 450 target nodes, plus the context and target
   queries of five entries. It is small against the four other calls.
5. **Margin:** Python takes 27.2 s of the 60 s of the limit at 10 MB.
## 14. The `matches` kind
The change `add-matches-to-verified-checker` adds the kind for ten of the 15 patterns of release
1.2.3 ([CNS-010], [CNS-017]). It adds no regular-expression engine.
### 14.1 Design
1. **One entry point.** `Spec.MatchesEntry(id, docContext, target, pattern)` is the entry.
   `Spec.MatchesFailures(es, doc)` defines the failures. `Api.CheckMatches` returns them, and its
   `ensures` line says `out == Spec.MatchesFailures(entries, doc)`. `Parser.BuildMatchesEntry`
   parses the two lists of queries and the pattern text, and an error names the pattern.
2. **The failure rule.** The context nodes and the target nodes are those of `MatchesAsEntry(e)`,
   so the kind reuses `ContextNodesI` and `TargetsFromI`. A target node passes when its value is
   `JStr(s)` and `s` matches the pattern. Each other target node gives one failure at its own
   location ([CNS-010]). `Targets` gives each location once, so a target that two context nodes
   select gives at most one failure ([CNS-017]).
3. **The pattern types.** `Spec.Pattern` is `PItems(items)`, `PTrimmedLine` or `PFragment`.
   1. `PItems` is a class sequence. An `Item` is a `CharClass`, a minimum count and an optional
      maximum count. A `CharClass` is a list of `Range(lo, hi)` and the flag `negated`.
   2. `ItemsMatch(items, s)` holds when `s` divides into one part for each item, in order, and
      each part holds only characters of its class and has a permitted length. The definition has
      an `exists` over the length of the first part. It permits each division, so it is the
      full-string rule of [CNS-010] and does not depend on a greedy or a lazy reading of a count.
   3. `PTrimmedLine` is the pattern `[^ \t\n\r](.*[^ \t\n\r])?`. Its definition is `ItemsMatch`
      for the one item `[^ \t\n\r]`, or for the three items `[^ \t\n\r]`, `.*` and `[^ \t\n\r]`.
   4. `PFragment` is the pattern of `oscal-metadata-link-resource-fragment-datatype`. A string
      matches when it divides into one token or more. A token is one character of the class, or
      `%` and two characters of `[0-9A-F]`.
4. **`ItemsMatch` calls itself, and a lemma gives the division.** `SplitOk(items, s, k)` states
   that `k` is a permitted length of the first part and that the other items match the other
   characters. The lemma `ItemsMatchSplit` proves that `ItemsMatch` holds exactly when some `k`
   meets `SplitOk`. A proof calls the lemma before it takes a witness. A first form, in which
   `ItemsMatch` and `SplitOk` called each other, did not let Dafny find the witness.
5. **`ItemsMatchI` uses positions.** `ItemsMatchI(items, ii, s, pos)` returns
   `ItemsMatch(items[ii..], s[pos..])`. It finds the longest run of class characters from `pos`,
   limited by the maximum count. It then tries each count from the minimum to that run, and calls
   itself for the other items. It stops at the first count that succeeds. It makes no copy of a
   part of the string, and its recursion depth is the number of items.
6. **`FragmentI` is one loop over the string.** The lemma `PercentNotFragmentChar` proves that `%`
   is not in the class, so each position has at most one token that starts there. `PTrimmedLine`
   needs no code of its own: `ValueMatchesI` calls `ItemsMatchI` for each of its two item lists.
7. **Constants in a local.** The translation builds a Dafny `const` again at each access.
   `FragmentI` reads `FragmentChar` and `UpperHex` into locals before its loop.
8. **Cost limit of `ItemsMatchI`.** The cost depends on the pattern. For each supported pattern
   of release 1.2.3, at most one count of an item lets the next item start, or the next item is
   the last one and has a fixed count. Thus the cost is linear in the length of the value. A
   later pattern with two adjacent items of variable count and classes that overlap, such as
   `a*a*b`, can cost the square of the length. The parser accepts such a pattern, and no proof
   limits the cost. Check the cost before a release adds such a pattern.
### 14.2 Choices that the specification makes and the prose does not
[CNS-010] gives the full-string rule and the result of a target node that holds no string, so this
kind needed no new choice. A character is one Unicode scalar value, as section 13 of `Spec.dfy`
states for each string.
### 14.3 Trusted base: the pattern parser and two exact texts
The parser is not proved. `Parser.ParsePattern` gives the meaning of a pattern text.
1. **Two exact texts.** The constant `TrimmedLineText` holds the text of `PTrimmedLine`, and the
   constant `FragmentText` holds the text of `PFragment`. The parser gives the fixed pattern only
   for a text that is equal to the constant. It tries the two texts first, because the
   class-sequence rules reject them.
2. **The class-sequence subset of I-Regexp (RFC 9485).** Each other text must be a sequence of
   items. A character test is a normal character, a single-character escape, `.` or a class
   expression. A count is `?`, `*`, `+`, `{n}`, `{n,}` or `{n,m}`. A text with `(`, `|` or a
   category escape gives `Err`, and the message names the pattern.
3. **The harnesses check each parsed pattern.** `run.js` and `run.py` print the parsed form of the
   pattern of each built entry as text, and compare it with the expected form of the entry
   (`EXPECTED_PATTERNS`). A harness that finds another form exits with 1 and names the entry.
4. **The pattern cases check the meaning in both directions** (14.6).
5. **The check of `match()` covers the `matches` targets, with the polarity.** Eight target
   queries of `matches` entries use `match(@['href'], '#(.|\n|\r)*')`, four of them with `!`. The
   harnesses now report 13 queries with `StartsWith("#")` and 3 with `HasItem`, and they compare
   the negation of each one. The self-test "a parser that gives the target query no `!`" in
   `scripts/formal-check.ts` shows it.
6. **`PatternLiteral` and `ParseMatch` did not change.**
### 14.4 The entries that the checker rejects, and the entries that cannot fail
1. **Six entries are rejected.** Their patterns have groups or alternation: the date pattern (two
   entries with the identifier `oscal-component-release-date-value-datatype`), the two date-time
   patterns (`oscal-component-prop-isa-date-value-datatype` and
   `oscal-back-matter-resource-prop-published-datatype`), the IPv4 pattern
   (`oscal-component-prop-ipv4address-value-datatype`) and the IPv6 pattern
   (`oscal-component-prop-ipv6address-value-datatype`). `BuildMatchesEntry` returns `Err` for each.
   A binding checks them with its own code.
2. **One list.** `UNSUPPORTED_MATCHES` in `scripts/formal-check.ts` holds the five identifiers.
   The harnesses hold no list. They report the identifiers that the builder rejects
   (`matchesRejected`). `npm run formal:check` fails when the reported identifiers are not exactly
   the list, and when the section of `docs/evaluator.md` does not name exactly the list (STO-077).
   The harnesses compare the corpus expectations of the built entries only, so an expected failure
   of a rejected entry does not take part.
3. **Four entries cannot fail.** The four entries with the pattern of `PTrimmedLine` have the
   effect `cannot-fail`: `oscal-metadata-link-reference-href-datatype-uri-reference` and three
   others. When this section was written, they were in the list `cannot-fail` of
   `manifest/1.2.3/constraint-exclusions.json`. Since #267 they are constraint items of the
   departure D-008 in `openspec/oscal-departures.yaml`, because a contract rule, not the JSON
   Schema, makes them unable to fail (STO-097). The pattern
   rejects only a value with white space at an end or with a line break. PRS-017 requires that
   such a value matches the production `URI-reference` of RFC 3986, which allows no white space.
   Thus no schema-conforming harness input fails them, and no corpus case expects them. The
   entries build and parse in each harness. The pattern case `uri-reference` checks their pattern on values
   that do not conform to the schema (14.6).
### 14.5 Size and proof effort
The lines are those of `formal/count-lines.py`: blank lines and comment-only lines are dropped. Each
number is the count of the file now minus the count at the commit before the change.
| File | Lines added |
|---|---|
| `Spec.dfy` | 92 |
| `SpecProps.dfy` | 142 |
| `Impl.dfy` | 172 |
| `Parser.dfy` | 129 |
| `Api.dfy` | 5 |
| `Data.dfy` | 0 |
| Total | 540 |
1. **Against section 13:** the `expect` kind took 150 lines. This kind takes 540. The pattern
   types, the matcher and its proof, and the pattern parser are new. The context and target
   machinery is reused.
2. **`count-lines.py`, before and after:**
| Class | Before | After |
|---|---|---|
| Spec, ghost functions and predicates | 272 | 312 |
| Spec, datatypes | 39 | 45 |
| `Impl.dfy`, code | 1264 | 1370 |
| `Impl.dfy`, contracts | 173 | 181 |
| `Impl.dfy`, proof | 885 | 936 |
| `SpecProps.dfy` | 825 | 967 |
| `Parser.dfy` | 337 | 466 |
| `Api.dfy` | 34 | 39 |
   `Spec.dfy` also gets 46 lines that the script puts in neither class of `Spec.dfy`: the compiled
   constants of the two fixed patterns, the compiled function `MatchesAsEntry`, and the lemma
   `ItemsMatchSplit`.
3. **Lemmas of `SpecProps.dfy`:**
   1. `MatchesNodeFailuresDistinct` and `MatchesAtMostOneFailurePerLocation`: an entry gives at
      most one failure for one location ([CNS-017]).
   2. `MatchesNonString`: a target node that holds no string gives one failure ([CNS-010]).
   3. `SingleItemExact`: a string matches one item with the minimum and the maximum `n` exactly
      when its length is `n` and each character is in the class. This is the plain meaning of the
      hash patterns and the country pattern.
   4. `ItemsMatchAppend`: a string matches `a + b` exactly when it divides into a part that
      matches `a` and a part that matches `b`. Thus the definition does not depend on the grouping
      of the items.
   5. `FragmentNeverEmpty` and `FragmentAppend`: the empty string does not match `PFragment`, and
      two strings that match it give a string that matches it.
4. **Existing code that changed:** none. No theorem, no contract and no body of an existing
   definition changed. `Data.dfy` did not change. The grep of section 3, item 1 finds no
   `assume`, `{:axiom}`, `{:verify false}` or `{:extern`.
5. **Verification time.** `dafny verify --verify-included-files Api.dfy` with Z3 4.14.1, on one
   machine that was also in use. The per-item figures come from `--log-format csv`. The state
   before the change ran first, and the state after it ran second.
| | Before | After |
|---|---|---|
| Items verified (`Api.dfy`) | 5258 | 5595 |
| Items verified (`SpecProps.dfy`) | 74 | 85 |
| Solver resource count of the existing methods | 935,307,460 | 935,307,460 |
| Slowest single batch | 3.7 s (`IndexWalk`) | 4.7 s (`BuildQIndexI`) |
| Wall time of `formal/build.sh` | 3 min 33 s | 3 min 54 s |
6. **Existing methods:** the solver resource count of each of the 294 existing items is the same
   before and after. The change appends its definitions and edits no existing one. The summed time
   of the existing items was 619 s before and 665 s after. The machine was in use, so this
   difference is noise.
7. **New methods:** the 28 new items have a summed resource count of 73.7 million and a summed
   time of 48 s. `CheckMatchesI` takes 28 s and `MatchesEntryFailuresI` 16 s, each in many small
   batches. `ItemsMatchI` takes 2.4 s and `FragmentI` 0.7 s. The slowest single batch of the new
   code is 1.8 s. No new method needed a mitigation beyond `{:isolate_assertions}`.
### 14.6 Checks against the corpus
1. **Harnesses:** `harness/run.js` and `harness/run.py` build the `matches` entries of the
   manifest, call `CheckMatches` after `CheckExpect`, and compare the failures of the six entry
   points with `expected-constraints`. The identifiers of the built entries are in `kindIds`.
2. **Entries:** both harnesses report `matchesEntries` 18, `matchesExercised` 14 and
   `matchesReportable` 14, so the 14 reportable entries with a supported pattern are exercised.
   Both report six rejected entries with the five identifiers of 14.4, and `uncoveredReportable`
   0.
3. **Runs:** 306 runs (20 valid, 239 failing, 6 other valid documents, 31 directed cases and 10
   pattern cases). Both harnesses report no disagreement.
4. **Pattern cases:** `harness/pattern-cases.json` has one case for each of the ten supported
   patterns, with 78 values in total. Each value states whether the pattern matches it. A harness
   builds one entry for the case and one document that holds the values, calls `CheckMatches`
   only, and expects one failure for each value that does not match. The values include a string
   that is one character too short or too long, a character outside a class, the empty string, a
   line break inside a value, white space at each end, and a `%` with one or no hexadecimal digit.
   The expected results are those of the TypeScript manifest evaluator on the same pattern, and
   they agree with the table of decision 6 of the design.
5. **Directed cases:** the 31 existing cases give no `matches` failure in the TypeScript manifest
   evaluator, so the file did not change, and the checker gives none.
6. **Self-tests:** `scripts/formal-check.ts` has these self-tests.
   1. `a matches failure that the checker does not give fails the harness and names the case`: the
      stub drops the `matches` failure of
      `parse/constraint/oscal-check-hash-length-SHA2-3-224`. The harness exits with 1 and names
      the case.
   2. `STO-077.01`: the stub builder rejects the pattern of `oscal-check-hash-length-SHA2-3-224`.
      The check fails and names the entry.
   3. `STO-077.02`, two self-tests: the stub builder rejects no pattern, and a copy of
      `docs/evaluator.md` lacks one identifier. Each check fails and names the entry.
   4. The stub parser gives the target query of `oscal-diagram-datatype-uri` no `!`. The harness
      exits with 1 and names the entry.
### 14.7 Time of the shipped evaluators on the large document
1. **Document:** the catalog of `scripts/evaluator-large-document.ts` (STO-075). Each back-matter
   resource now has one `rlinks` item with one hash of the algorithm `SHA-256`. The value has 64
   hexadecimal digits. In every fourth group the value has 63 digits, and the document records one
   failure of `oscal-check-hash-length-SHA2-3-256` for it. The 10 MB document holds 111 such
   failures in 1986 planted failures. The second control of each group has a reference link whose
   `href` has a scheme, so the entry `oscal-metadata-link-reference-href-datatype-uri` tests one
   value for each group with the URI pattern, and gives no failure. The self-test
   `evaluator:document:self-test` shows that the planted failures equal the failures of the
   TypeScript manifest evaluator.
2. **Time:** the test programs time `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`,
   `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` together. The figures come from one
   run of `npm run evaluator:large:check` on an idle machine (x86-64, Linux in WSL2). The limit of
   STO-075 is 60 s. The ratio is the time at 10 MB divided by the time at 5 MB. Task 4.3 of the
   change `add-matches-to-verified-checker` required a limit of 60 s and a ratio of at most 2.5,
   once. STO-075 and `evaluator:large:check` do not check the ratio.
| Language | 5 MB | 10 MB | Ratio |
|---|---|---|---|
| JavaScript | 12.1 s | 25.5 s | 2.10 |
| Python | 20.2 s | 43.9 s | 2.18 |
| Go | 3.7 s | 7.8 s | 2.13 |
3. **Result:** each language gives the planted failures, stays below 60 s, and stays below the ratio
   of 2.5. A run of the Python program alone on the 10 MB document before the full run took 43.1 s.
4. **Comparison with section 13.7:** the figures of that section come from another machine, and
   they are not comparable with these. On the machine of this section, the Python evaluator of the
   commit before the change took 45.1 s for its five calls on the same 10 MB document. The six
   calls took 43.1 s and 43.9 s. Thus the cost of the sixth call is below the noise of the
   measurement. The call tests one hash value and two `href` values for each group.
5. **Margin:** Python takes 43.9 s of the 60 s of the limit at 10 MB on this machine. The margin
   depends on the machine: section 13.7 gives 27.2 s for five calls on another machine.
[CNS-010]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-010-a-matches-entry-checks-the-full-value-against-its-pattern
[CNS-016]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-016-an-expect-entry-fails-for-a-target-node-that-its-test-does-not-select
[CNS-014]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-014-an-index-holds-the-keys-of-each-index-entry-with-the-same-name
[CNS-015]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-015-an-index-has-key-entry-fails-for-a-key-that-is-not-in-the-index
[CNS-015.02]: ../openspec/specs/constraint-validation/spec.md#scenario-cns-01502-a-reference-into-a-leveraged-system
[CNS-024]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-024-the-location-of-a-node-says-when-two-selections-are-the-same-node
[CNS-008]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-008-an-allowed-values-entry-checks-the-value-against-its-applicable-set
[CNS-011]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-011-a-has-cardinality-entry-counts-the-target-nodes-of-each-context-node
[CNS-017]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-017-a-document-meets-the-manifest-when-no-entry-fails-for-it
[CNS-012]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-012-a-key-is-the-list-of-the-values-of-the-key-fields
[CNS-012.01]: ../openspec/specs/constraint-validation/spec.md#scenario-cns-01201-a-key-field-that-selects-nothing
[CNS-012.02]: ../openspec/specs/constraint-validation/spec.md#scenario-cns-01202-a-key-field-with-a-prefix
[CNS-013]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-013-an-is-unique-entry-fails-for-target-nodes-with-the-same-key
[CNS-013.01]: ../openspec/specs/constraint-validation/spec.md#scenario-cns-01301-three-nodes-with-the-same-key
[CNS-026]: ../openspec/specs/constraint-validation/spec.md#requirement-cns-026-locations-are-in-a-fixed-order
[CNS-026.01]: ../openspec/specs/constraint-validation/spec.md#scenario-cns-02601-two-index-segments
[CNS-026.04]: ../openspec/specs/constraint-validation/spec.md#scenario-cns-02604-a-location-that-is-a-prefix
[STO-074.05]: ../openspec/specs/contract-store/spec.md#requirement-sto-074-each-shipped-evaluator-gives-the-expected-failures-of-the-corpus
