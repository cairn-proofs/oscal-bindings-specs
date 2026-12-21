# Benchmark of the generated evaluators

This document belongs to issue #187. It describes `scripts/bench-evaluator.ts`, which measures the
runtime of the generated JavaScript, Python and Go copies of `evaluator/`: the six entry points
`Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and
`Api.CheckMatches`. Dafny proof time and verification time are out of scope.

The benchmark now times six calls. Some measured values in this document are older, and come from
a benchmark with two or three calls. Each section that holds measured values states the benchmark
and the machine that gave them. Section 7.3 holds the only values of the six-call benchmark.

The benchmark is store tooling. It is not part of `npm run check`, it does not run Dafny, it has no
time limit and it gates nothing. A benchmark reports measurements. It never fails because a
measurement is slow. It fails only when an evaluator gives a wrong result or a program does not run.
The files are in `scripts/` and in `scripts/evaluator-bench/`, so they are not in the release
archive. This document and the baseline are in `formal/`, so they are not in the archive either.

## 1. Commands

| Command | Use | Time on the baseline machine |
|---|---|---|
| `npm run evaluator:bench` | The quick tier. Run it with each change of the evaluator. | about 70 s |
| `npm run evaluator:bench -- --against origin/main` | The quick tier on a git ref and on the working tree, with the ratios. | about 3.5 minutes |
| `npm run evaluator:bench -- --tier full` | The full tier: documents of 5 MB and 10 MB. For a release, or on demand. | see section 8 |
| `npm run evaluator:bench -- --profile` | CPU and allocation profiles. Never a baseline. | about 35 s |
| `npm run evaluator:bench -- --interference` | The interference test of section 6. | about 1.5 minutes |
| `npm run evaluator:bench:self-test` | The self-test of the benchmark. | about 6 s |

The times of this table are those of the three-call benchmark on the baseline machine of section 7.
The six-call benchmark takes longer. On the machine of section 7.3, the quick tier takes about 2
minutes, and the self-test takes about 23 s.

The quick tier is the default. Each run writes its JSON to `tmp/evaluator-bench/` (`--output FILE`
changes it). `tmp/` is ignored by git.

Flags:

| Flag | Meaning | Default |
|---|---|---|
| `--tier quick\|full` | The tier. | `quick` |
| `--sizes N,N\|none` | The sizes of the generated documents, in MB. | `1` (quick), `5,10` (full) |
| `--samples N` | Samples of each entry point for a generated document. | 3 (2 with `--against`) |
| `--repeats N` | Repeats of the corpus loop. | 3 |
| `--languages L,L` | `javascript`, `python`, `go`. | all three |
| `--jobs N` | Languages that run at the same time. | 1 (section 6) |
| `--corpus all\|none\|PART,PART` | The corpus documents. A part selects the case identifiers that contain it. | `all` |
| `--no-phases` | Skip the phase timings. | phases on |
| `--no-memory` | Skip the memory processes. | memory on (off with `--against`) |
| `--against REF` | Compare the working tree with the evaluator of a git ref. | off |
| `--rounds N` | Pairs of runs of `--against`. | 2 |
| `--root DIR` | Read `DIR/javascript`, `DIR/python` and `DIR/go` instead of `evaluator/`. | `evaluator` |
| `--output FILE` | The JSON file. | `tmp/evaluator-bench/results.json` |

The tools are the ones of `mise.toml`: Node, Python and Go. `--against` needs `git` and `tar`, and a
clone that holds REF.

## 2. What is measured

The input is deterministic. The generated document is the catalog of
`scripts/evaluator-large-document.ts` (STO-075) at the requested size. The corpus documents are the
inputs of `inputSet()` in `scripts/check-evaluator-corpus.ts`: 263 documents of
`corpus/1.2.3/`, with the expected failures of the corpus.

For each language and each generated document there is one process, which loads the document and the
manifest once and converts them to Dafny values once. Then it:

1. **Verifies.** It runs `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`,
   `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` once and compares the failures with
   the expected ones, as pairs of identifier and location. The expected failures are split by the
   kind of the manifest entry: allowed-values, has-cardinality, is-unique, index and index-has-key
   (together), expect, and matches. The programs leave out a `matches` entry that the builder
   rejects, and the expected failures hold no failure of the entries of `UNSUPPORTED_MATCHES`. A
   difference in any of the six stops the benchmark of that language and document.
   The output names the language, the document, the kind and the difference, and reports no time for
   it. The time of this first run of all six calls is kept in the JSON as `coldRunMs`. It is the
   time that a fresh process needs for its first call.
2. **Times seven entry points**, `--samples` times each, in turn: `Api.Check` (allowed-values,
   key `check`), `Api.CheckCardinality` (has-cardinality, key `cardinality`), `Api.CheckIsUnique`
   (is-unique, key `unique`), `Api.CheckIndexes` (index and index-has-key, key `indexes`),
   `Api.CheckExpect` (expect, key `expect`), `Api.CheckMatches` (matches, key `matches`), and the
   six calls together as a run of its own (`combined`, key `all`), not as the sum of the six
   others. A timed call that gives another number of failures than the verified run stops the
   benchmark.
3. **Times the phases once**, after the samples. A phase is a generated internal step that the
   program calls directly: for `Api.Check` the index build (`BuildQIndexI`), the target evaluation
   (`TargetsAllI`), the table build (`BuildTableI`) and the failures of the entries
   (`EntryFailuresI`); for `Api.CheckCardinality` the index build (`BuildQIndexI` on the entries that
   `AsEntry` maps, phase `card-index`) and the failures (`CardEntryFailuresI`, `card-failures`); for
   `Api.CheckIsUnique` the index build (`BuildQIndexI` on the entries that `UniqAsEntry` maps,
   `unique-index`) and the failures (`UniqEntryFailuresI`, `unique-failures`); for `Api.CheckIndexes`
   the index build (`indexes-index`) and `ProcessAllNamesI` (`indexes-names`); for `Api.CheckExpect`
   the index build (`BuildQIndexI` on the entries that `ExpectAsEntry` maps, `expect-index`) and the
   failures (`ExpectEntryFailuresI`, `expect-failures`); for `Api.CheckMatches` the index build
   (`BuildQIndexI` on the entries that `MatchesAsEntry` maps, `matches-index`) and the failures
   (`MatchesEntryFailuresI`, `matches-failures`). The sum of the phases
   is close to the median of the entry point and not equal to it. A missing or renamed step stops
   the language with an error that names it, for example
   `python: the internal step Impl.BuildTableI is missing`.
   (`--against` is the one exception: section 5.)

One more fresh process for each language, document and entry point reports the memory (section 3.2).

The corpus documents run in one process for each language. It verifies every document, then times a
loop that runs all six calls on each document, `--repeats` times. The row of the table is the
time of the loop. The JSON holds the time of each document: the median over the repeats.

### 2.1 The timed region

The time holds the calls of `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`,
`Api.CheckIndexes`, `Api.CheckExpect` and/or `Api.CheckMatches` on a document that is already
converted to Dafny values, with the manifest entries already built. These
are outside it: reading and parsing the JSON document, parsing the manifest, building the entries,
converting the document to Dafny values, comparing the failures with the expected ones, and starting
the process. The output and the JSON state this boundary (`timedRegion`).

### 2.2 Memory

The memory process loads the document, collects garbage, records the resident memory, calls the
entry point once, and records the peak. The table gives the peak, the memory before the call and the
growth (peak minus before).

The peak RSS is the high-water mark of the whole process (`getrusage` `maxrss`; the program converts
macOS bytes and Linux kilobytes). It includes the parsing and the conversion, which come before the
timed call. When the call did not raise the mark, the peak is from before the call, and the table
shows the growth with a leading `<=`: an upper bound.

## 3. Reading the output

The table has one row for each language, input and entry point. The columns are the median, the
minimum and the maximum of the samples, then every sample in the order of the runs, then the memory.
The summary statistic is the median.

1. A `*` after the first sample marks a first sample that differs from the median of the other
   samples by more than 20% (`FIRST_SAMPLE_GAP`). It needs at least 3 samples. The first run of all
   six calls is the verification, so the warm-up is already done, and a flag points at a noisy run
   or a real slow start. The ratio is in the JSON (`firstSample`).
2. The corpus row has the entry point "combined" and the input `corpus (263 documents, whole loop)`.
   Its samples are the repeats of the loop.
3. The phase table gives each phase in ms, the sum, and the median of the entry point.
4. The header names the commit (and whether a tracked file differs from it), the versions of Node,
   Python and Go, the host (operating system, CPU model, the number of cores, and the performance
   and efficiency cores on macOS), the concurrency, and the load average at the start and at the end
   of the run. A load average that is high or that changes during the run says that the run is noisy.

The JSON (`schema` 6, `kind` `benchmark`) holds the same data: the tier, the options, the
environment, the concurrency (`jobs`, `loadAverageStart`, `loadAverageEnd`, `seconds`), the inputs
with their size in bytes, and for each result the language, the input, the entry point (`check`,
`cardinality`, `unique`, `indexes`, `expect`, `matches` or `all`), all samples,
the median, the minimum, the maximum, the first-sample ratio, the memory, the phases and, for the
corpus, `perDocumentMedianMs`. It also holds the problems.

## 4. Concurrency

`--jobs N` runs at most N languages at the same time. The work of one language is always serial: a
timed call never runs beside another timed call of the same language. `--jobs 1` is the fully serial
mode. The default is decided by the interference test (section 6).

## 5. Comparison with a git ref

`npm run evaluator:bench -- --against REF` extracts `evaluator/` of REF with `git archive` into a
scratch directory, and runs the quick tier on the evaluator of REF and on the evaluator of the
working tree. The order, for each language, is reference, current, reference, current (`--rounds`
pairs). It prints the ratio current / reference for each language, entry point and phase. When the
`evaluator/go/` of REF has no `go.mod`, the run builds a scratch copy of it as a Go module.

1. The ratio is the median of all samples of the current tree over the median of all samples of the
   reference, over all rounds. Below 1.0, the current tree is faster.
2. The spread of a side is (max - min) / median of the medians of its rounds. A ratio is marked `!`
   when a spread is above 10% (`SPREAD_THRESHOLD`) or unknown (one round). Then the noise of the run
   is as large as a difference that the ratio could show. The footer of the output counts the marked
   ratios. The threshold is a choice, not a law; the noise floor of section 7 is the measured basis.
3. The comparison runs without the memory processes, with 2 samples of each entry point in each
   round, so that the samples of 2 rounds make 4 samples of a side, and finishes in under 4 minutes.
4. If the evaluator of REF lacks an internal step that the phases use, the phase comparison of that
   language is skipped with a note, and the totals are still compared. The current tree must have
   every step.
5. The evaluator of REF can lack `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` or
   `Api.CheckMatches`. For example, the evaluator of `origin/main` has no `Api.CheckMatches` until
   the `matches` kind is merged. The reference side cannot run an entry point that it lacks. The
   run then leaves that entry point out on both sides, so that the sides stay equal. It has no row
   and no phases of that entry point, no `combined` row and no corpus loop, because the combined
   call and the loop hold a call that the reference lacks. The output says so in a `note:` line for
   each language and each missing entry point. Totals and phases of the other entry points are
   compared as before.
6. It gates nothing. It exits with 0 unless a result is wrong or a program does not run. Absolute
   times are not compared across machines. Compare only the ratio of one run.

`.github/workflows/evaluator-bench.yml` runs `--against origin/main` when a person starts it
(`workflow_dispatch`), and keeps the JSON as an artifact. It is not part of `build.yml`.

## 6. Interference test and the default of `--jobs`

The question is whether languages can run at the same time without a change of the result. The test
(`npm run evaluator:bench -- --interference --samples 5 --rounds 3`) times the JavaScript combined
call on the 1 MB document alone, and then while the Python and Go programs time the same document in
a loop at the same time. It alternates alone and concurrent 3 times, with 5 samples each. The
background programs start 8 seconds before JavaScript, so that their timed calls overlap. The rule
was: when the concurrent median is within 3% of the solo median, `--jobs 3` is the default.
Otherwise `--jobs 1` is.

Result on the baseline machine (JavaScript combined call, ms; the machine ran other work with a load
average of 4 to 6 during the test):

| Round | Alone | With Python and Go |
|---|---|---|
| 1 | 1729 / 1734 / 1741 / 1745 / 1726 | 1769 / 1778 / 1772 / 1776 / 1841 |
| 2 | 1737 / 1743 / 1743 / 1741 / 1744 | 1878 / 1879 / 1833 / 1878 / 1874 |
| 3 | 1740 / 1744 / 1724 / 1750 / 1745 | 1820 / 1866 / 1865 / 1800 / 1826 |

The median alone is 1741 ms. The median with the others is 1833 ms, 5.3% more. That is outside 3%,
so the default is **`--jobs 1`**. Concurrent runs are still available with `--jobs 3`: the quick
tier then takes about as long as the slowest language, and a number from such a run carries the
extra 5% or more, so it is not comparable with a serial number. In `--against` the two sides run
under the same concurrency, so a ratio is less affected, but a serial run is the reference.

## 7. Measured values on the baseline machine

The tables of sections 7.1 and 7.2 come from runs of the two-call benchmark (schema 2, before the
is-unique entry point). Their `combined` column times `Api.Check` and `Api.CheckCardinality`, so it
does not compare with the `combined` rows of a later run, which hold more calls. Section 7.3 holds
one run of the six-call benchmark (schema 6), on another machine.

Baseline machine: Apple M4 Max (12 performance and 4 efficiency cores), 64 GB, macOS (Darwin
25.6.0), Node v26.13.0, Python 3.14.8, Go 1.27.4. Other sessions ran on it during every measurement;
the load average was 4 to 6 (about 10 at one point), as the output of each run records.

### 7.1 Quick tier

Median of 3 samples (ms) of one `npm run evaluator:bench` on the generated document of 1.01 MB.
The whole run took 67 s.

| Language | allowed-values | has-cardinality | combined | Corpus loop (263 documents) |
|---|---|---|---|---|
| JavaScript | 1567 | 172 | 1755 | 2729 |
| Python | 1989 | 113 | 2072 | 2640 |
| Go | 236 | 16 | 252 | 469 |

The samples of one entry point agree within a few percent in this run. Peak RSS: JavaScript 185 to
198 MB, Python 193 to 199 MB, Go 52 to 75 MB (memory before the call: 171, 193 and 34 MB).

The first estimates of the plan were 1.5 s, 2 s and 0.3 s for the combined call. The measured
values fit them.

Phases (median, ms):

| Language | Index | Targets | Table | Failures | Cardinality index | Cardinality failures |
|---|---|---|---|---|---|---|
| JavaScript | 182 | 1018 | 190 | 178 | 167 | 5.1 |
| Python | 111 | 1684 | 94 | 95 | 99 | 12.8 |
| Go | 15.5 | 173 | 21 | 24 | 13.9 | 1.1 |

The target evaluation (`TargetsAllI`) takes 65% (JavaScript), 85% (Python) and 73% (Go) of `Api.Check`.

### 7.2 Noise floor

`npm run evaluator:bench -- --against HEAD` compares an evaluator with itself, so every ratio
should be 1.0 and the distance from 1.0 is the noise of the method on that machine. One run on the
baseline machine, with `--root` on a copy of the evaluator of HEAD so that another session's
generation of `evaluator/` could not change the current side (196 s, 2 rounds, 2 samples; load
average 5.5 to 5.9, from other work):

| What | Ratios (current / reference) |
|---|---|
| Totals of the 12 total rows (entry points and the corpus loop, 3 languages) | 0.964 to 1.020. JavaScript 0.964 to 0.990, Python 1.000 to 1.020, Go 1.008 to 1.011. |
| Phases of 10 ms or more | 0.936 to 1.075 |
| Phases of about 1 to 5 ms (`card-failures`) | 0.911 to 0.981 |

Two of the 30 ratios were marked `!` (a spread above 10%): the Go `failures` phase (24 ms) and the Go
`card-failures` phase (1 ms). JavaScript was 0.6% to 6% faster in the second position of each pair in
every row, so a position effect of a few percent exists even when the programs are equal.

Read this as: a difference of the total of an entry point below about 4%, or of a phase of 10 ms or
more below about 8%, cannot be told from noise on this machine at this load. The threshold of 10%
for the spread marks single measurements. A change that has to be shown below these bounds needs
more rounds (`--rounds 4`), more samples (`--samples 5`) and a quiet machine.

### 7.3 Quick tier of the six-call benchmark, on another machine

One `npm run evaluator:bench` of the six-call benchmark (schema 6), with the evaluator that holds
`Api.CheckMatches`. The run took 122 s. The working tree held the change that adds the `matches`
kind, so the JSON says `dirty: true`, and the run is not a baseline.

Machine: Intel Core Ultra 7 165H (22 logical cores), 16 GB, Linux 6.18 in WSL2 (x64), Node
v26.13.0, Python 3.14.8, Go 1.27.4. The load average was 0.97 at the start and 1.12 at the end. Do
not compare these times with the times of the baseline machine.

Median of 3 samples (ms) on the generated document of 1.07 MB, and the corpus loop (263 documents,
six calls on each, median of 3 repeats):

| Language | allowed-values | has-cardinality | is-unique | index and index-has-key | expect | matches | combined | Corpus loop |
|---|---|---|---|---|---|---|---|---|
| JavaScript | 1121 | 81.2 | 105.5 | 921.9 | 179.0 | 108.7 | 2449 | 3099 |
| Python | 1805 | 112.7 | 154.2 | 1413 | 275.1 | 156.9 | 3939 | 5048 |
| Go | 307.3 | 17.9 | 26.2 | 254.6 | 38.9 | 25.2 | 673.0 | 1071 |

One row has a `*`: the first sample of the Python `expect` entry point. Peak RSS of the combined
call: JavaScript 205 MB, Python 192 MB, Go 73 MB.

The allowed-values call and the index call together take 83% (JavaScript), 82% (Python) and 83%
(Go) of the combined call. The matches call takes 4% in each language.

Phases (ms, once). Each index phase is `BuildQIndexI` on the entries of the entry point:

| Language | `index` | `targets` | `table` | `failures` | `indexes-index` | `indexes-names` |
|---|---|---|---|---|---|---|
| JavaScript | 98.1 | 827.7 | 110.8 | 84.6 | 72.2 | 826.5 |
| Python | 124.5 | 1326 | 104.1 | 118.1 | 101.0 | 1510 |
| Go | 19.8 | 238.7 | 31.0 | 26.1 | 16.8 | 244.5 |

| Language | `card-index` | `card-failures` | `unique-index` | `unique-failures` | `expect-index` | `expect-failures` | `matches-index` | `matches-failures` |
|---|---|---|---|---|---|---|---|---|
| JavaScript | 82.9 | 4.1 | 82.2 | 25.6 | 85.7 | 78.8 | 71.6 | 24.1 |
| Python | 97.0 | 13.1 | 103.0 | 53.6 | 104.9 | 127.1 | 113.1 | 51.2 |
| Go | 16.7 | 0.8 | 17.8 | 5.7 | 20.3 | 26.1 | 20.2 | 8.0 |

The index build is most of the has-cardinality, is-unique and matches calls in all three
languages. The pattern tests themselves (`matches-failures`) take 24, 51 and 8 ms for the document.
`ProcessAllNamesI` (`indexes-names`) is nearly all of the index call.

## 8. Baseline of the full tier

`formal/benchmark-baseline.json` is the JSON of one full tier run (schema 3). It is documentation of
one machine. It is not a limit, and no check reads it. Do not compare its absolute times with a run
on another machine; compare ratios of a `--against` run.

The baseline is older than the benchmark. It comes from the three-call benchmark, before the entry
points of index, expect and matches. The benchmark now writes schema 6, with seven entry points. A
full tier run of today has rows that the baseline lacks, and its `combined` rows and its corpus loop
time six calls. They do not compare with the `combined` rows and the corpus loop of the baseline.
The rows of `check`, `cardinality` and `unique` time the same calls as before, but the generated
document has more members now (STO-075), so these rows do not compare exactly either. No baseline
of the six-call benchmark exists. To make one, run the command below from a clean checkout of a
commit that holds the `matches` kind, and replace the file and the tables of this section.

Command:

```sh
npm run evaluator:bench -- --tier full --output formal/benchmark-baseline.json
```

The run used the evaluator of the working tree, from a clean checkout of the commit below. The JSON
says `dirty: false`. A baseline for a release should come from a clean checkout in the same way.

The baseline has three entry points and the combined call (`all`). Its combined rows time three
calls on a generated document that holds the metadata props of STO-075. An earlier baseline, of
schema 2, held two entry points and the key `both`. Its rows do not compare with this one.

| Item | Value |
|---|---|
| Date | 2026-12-05 (the run ended at 18:11 UTC) |
| Commit | `fa235b1` (the commit that adds the `is-unique` entry point to the benchmark), dirty flag `false` |
| Run time | 735 s (12.2 minutes), `--jobs 1`, 3 samples, 3 corpus repeats |
| Load average (1, 5, 15 min) | at the start 4.16, 2.21, 1.76; at the end 4.26, 2.44, 2.08 |
| Host | Darwin 25.6.0 arm64 (macOS), Apple M4 Max, 16 cores (12 performance, 4 efficiency), 64 GB memory |
| Toolchain | node v26.13.0, Python 3.14.8, go1.27.4 darwin/arm64 |

Medians of 3 samples at 10 MB (10.63 MB of compact JSON), in ms. Peak RSS is from a separate fresh
process for each entry point.

| Language | allowed-values (`Api.Check`) | has-cardinality (`Api.CheckCardinality`) | is-unique (`Api.CheckIsUnique`) | combined | Peak RSS of the combined call |
|---|---|---|---|---|---|
| JavaScript | 15005 | 1658 | 1954 | 18587 | 792.8 MB |
| Python | 19962 | 1107 | 1534 | 22698 | 1667.0 MB |
| Go | 2375 | 146.0 | 183.0 | 2701 | 582.8 MB |

Medians at 5 MB (5.31 MB), in ms:

| Language | allowed-values | has-cardinality | is-unique | combined | Peak RSS of the combined call |
|---|---|---|---|---|---|
| JavaScript | 8026 | 891.0 | 1028 | 9996 | 460.9 MB |
| Python | 10033 | 561.5 | 773.1 | 11368 | 851.4 MB |
| Go | 1166 | 72.8 | 90.5 | 1334 | 300.0 MB |

Corpus loop (263 documents, three calls on each, median of 3 repeats): JavaScript 3361 ms, Python
3286 ms, Go 531.5 ms.

Phases at 10 MB (ms, once): the target evaluation dominates the allowed-values call in JavaScript
(9786 of 15005), in Python (16910 of 19962) and in Go (1742 of 2375). The index build is most of
the has-cardinality call and of the is-unique call in all three languages: the has-cardinality
index is 1629, 991 and 131 ms, and the is-unique index is 1636, 1006 and 132 ms. The
failures phase of `is-unique` takes 302, 525 and 48 ms.

The ratio of the 10 MB median to the 5 MB median of the combined call is 1.86 in JavaScript, 2.00
in Python and 2.03 in Go. No row has a `*`: no first sample differs from the median of the others
by more than 20%. The machine ran other work at the start of the run (load average 4.16), so read
the figures as one sample of one machine.

## 9. Profile mode

`npm run evaluator:bench -- --profile` writes a CPU profile and an allocation profile of all six
calls for each language, on the largest generated document of the selected sizes (1 MB by default,
10 MB with `--tier full`). It prints the top rows by self time and by allocated bytes for each
language (`--top N`, default 10), and writes the raw files under `tmp/evaluator-bench/profiles/`
(`--profile-dir`).

| Language | CPU | Allocations |
|---|---|---|
| JavaScript | V8 profiler of the inspector: `.cpuprofile`, for Chrome DevTools | sampling heap profile: `.heapprofile`, and V8 heap statistics |
| Python | `cProfile`: `.prof`, for `pstats` | `tracemalloc` after each step and the live memory after the table build: `.tracemalloc.json` |
| Go | `runtime/pprof`: `.cpu.pprof`, for `go tool pprof` | the allocs profile, with a base profile that the summary subtracts, and `runtime.MemStats` totals |

A profile run is slower than a benchmark run, and it never feeds a comparison or a baseline. Each
profile process verifies the result first, so a wrong result writes no profile.

## 10. Rules for a change of the benchmark

1. The programs in `scripts/evaluator-bench/` call the generated internal steps by name. A change of
   the generated code that renames a step fails the benchmark with the name of the step. Change the
   lists `STEPS`, `UNIQUE_STEPS`, `INDEXES_STEPS`, `EXPECT_STEPS` and `MATCHES_STEPS` in
   `scripts/bench-evaluator.ts` and the three programs together.
   The Go program keeps its is-unique calls in `run-unique.go` and `run-phases-unique.go`, with
   stubs in `run-nounique.go` and `run-phases-nounique.go`, so that it still builds against an
   evaluator without `Api.CheckIsUnique` (`--against`). The calls and phases of index, expect and
   matches follow the same pattern: `run-indexes.go`, `run-phases-indexes.go` and their `-noindexes`
   stubs, `run-expect.go`, `run-phases-expect.go` and their `-noexpect` stubs, and `run-matches.go`,
   `run-phases-matches.go` and their `-nomatches` stubs.
2. A rule change needs a case in `npm run evaluator:bench:self-test`. The self-test is not part of
   `npm run check`.
3. The committed `formal/benchmark-baseline.json` is documentation of one machine. Do not compare
   its absolute times with a run on another machine.
4. A change that adds an entry point raises `schema`, and makes the baseline older than the
   benchmark. Section 8 must then say which calls the baseline holds.
