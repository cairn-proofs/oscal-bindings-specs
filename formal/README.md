# Formal verification

Testing shows that a program gives the right answer for the inputs you tried. [Formal verification][fver] mathematically
proves that it gives the right answer for every input: a verifier checks the code against a precise specification 
and rejects it if any case can go wrong. The technique is used where a hidden bug is costly, for example in the
[seL4 microkernel](https://sel4.systems/Verification/), the [CompCert C compiler](https://compcert.org) and the
[Cedar authorization engine][cedar] at AWS, which was built with [Dafny](https://dafny.org), the tool used here. 
It matters for OSCAL because every library must enforce the same constraints, and a bug that silently
accepts a bad compliance document or rejects a good one, leads to bad outcomes: burned trust, at best. 
Here the proof covers every possible document, and every binding gets the same checked behavior.

[fver]: https://en.wikipedia.org/wiki/Formal_verification
[cedar]: https://www.amazon.science/blog/how-we-built-cedar-with-automated-reasoning-and-differential-testing

The constraint checker in `dafny/` is verified in this way. `npm run formal:check` verifies the proofs and runs the
compiled checker on the corpus. [REPORT.md](REPORT.md) is the full account: design, proof effort, mutation tests and
measured times.

## The theorem

Each entry point has an `ensures` clause that Dafny proves for every input:

```dafny
method Check(entries: seq<Spec.Entry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.Failures(entries, doc)
```

`Spec.Failures` is a short specification written for readers. `Impl.dfy` is the fast implementation (time grows with
the size of the document, using hash tables and a single traversal). The proof ties the two together. The same holds for
`CheckCardinality`, `CheckIsUnique`, `CheckIndexes`, `CheckExpect` and `CheckMatches`. `SpecProps.dfy` also proves properties of the
specification itself, such as "at most one failure for one location" (CNS-017).

## Where the entries come from

No person writes the entries that the checker runs. A generator reads the NIST Metaschema, which the repo vendors
byte-for-byte, and translates each constraint into queries and patterns. The only hand-written input is the exclusion
list. It names each defective constraint that is left out, with the NIST issue that reports the defect, and each
constraint that no document can fail, with the reason. If the generator cannot translate a constraint exactly,
generation fails instead of dropping it.

So the chain from NIST to a verdict has three links. The generator turns the NIST source into the manifest. The proof
shows that the checker does what its specification says with the manifest. The corpus and an independent Metapath
evaluator check the first link, because the generator is tested and not proved. [How the manifest is
produced](../docs/constraint-manifest.md) gives the steps.

## Coverage

For OSCAL 1.2.3 the constraint manifest holds 319 entries. The proof takes them as given. The kinds:

| Kind | Entries | Verified |
|---|---|---|
| `allowed-values` | 194 | yes |
| `is-unique` | 47 | yes |
| `index-has-key` | 22 | yes |
| `index` | 20 | yes |
| `has-cardinality` | 7 | yes |
| `expect` | 5 | yes |
| `matches` | 24 | 18 yes, 6 not supported |

The checker accepts a `matches` entry only when its pattern is a sequence of character tests with counts, or one of two
fixed patterns. It rejects each other pattern. For release 1.2.3, it rejects the patterns of 6 entries: the date
patterns, the date-time patterns, the IPv4 pattern and the IPv6 pattern.
[docs/evaluator.md](../docs/evaluator.md#the-matches-entries-that-the-evaluator-does-not-check) names these entries, and
`formal:check` fails when the rejected entries are not exactly those entries.

Element mode (checking one element rather than a whole document) is not covered. Bindings check the 6 `matches` entries
and elements with their own code.

## What the proof does not cover

1. **The prose-to-spec step.** `Spec` is one reading of the requirements CNS-006 to CNS-017. The corpus and an
   independent TypeScript evaluator test that reading. Neither proves it.
2. **The parser** (`dafny/Parser.dfy`). It turns query text and pattern text into the structures that the proof is
   about. Dafny checks that it terminates and stays in bounds, not that it parses correctly. The corpus runs every query
   of the manifest through it. The harnesses compare the parsed form of each supported pattern with an expected form,
   and run each pattern on values that match and on values that do not match.
3. **The Dafny compilers and runtimes**, the verifier and its Z3 build, and the host JSON parsers.
4. **Resources.** Verification covers termination and run-time errors, not stack depth or memory.

## How it is kept honest

1. `formal:check` fails on `assume`, `{:axiom}`, `{:verify false}` and `{:extern` in `dafny/`.
2. The compiled checker runs on the whole corpus and must agree on every `id` and location.
3. `mutants.sh` runs deliberately broken copies against the corpus to show which faults the corpus can detect.
4. `npm run evaluator:check` fails when `../evaluator/` differs from a fresh translation of `dafny/`. Each translated
   copy (JavaScript, Python, Go) runs on the corpus and on a large document against a time limit in CI.

## Layout

| Path | What |
|---|---|
| `dafny/Spec.dfy`, `SpecProps.dfy` | The specification and proofs about it |
| `dafny/Impl.dfy`, `Data.dfy` | The implementation, its proofs, and the data structures it uses |
| `dafny/Parser.dfy` | The query parser and the pattern parser. Outside the proved claim |
| `dafny/Api.dfy` | The six entry points |
| `harness/` | JavaScript and Python harnesses, directed cases and pattern cases |
| `build.sh`, `mutants.sh` | Verify and translate; mutation experiments |
| `BENCHMARK.md` | Runtime benchmark notes |
