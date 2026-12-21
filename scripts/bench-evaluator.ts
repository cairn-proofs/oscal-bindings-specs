// Copyright 2026 Always August, LLC
// SPDX-License-Identifier: Apache-2.0
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * Benchmark of the generated evaluators (issue 187). It measures the runtime of the JavaScript, Python and Go copies of
 * evaluator/ on a generated large document and on the corpus documents. It is store tooling, not a check: it is not part
 * of `npm run check`, it does not run Dafny, and it gates nothing. Dafny proof time is out of scope. The documentation,
 * the measured times and the baseline are in formal/BENCHMARK.md.
 *
 * Tiers. The quick tier is for each change of the evaluator: a generated document of 1 MB and the corpus documents. The
 * full tier is for a release or on demand: the generated documents of 5 MB and 10 MB and the corpus documents.
 *
 * The measurement is in process. For a language and a generated document, one process loads the document and the
 * manifest and converts them to Dafny values once. It runs all six calls once and compares the failures with the
 * expected ones, and a wrong result stops the benchmark of that language and document with no time reported. Then it
 * times `Api.Check` (allowed-values), `Api.CheckCardinality` (has-cardinality), `Api.CheckIsUnique` (is-unique),
 * `Api.CheckIndexes` (index and index-has-key), `Api.CheckExpect` (expect), `Api.CheckMatches` (matches) and the six calls together as a run of its own, `--samples` times each,
 * and then it times the generated internal steps once (the phases: index build, target evaluation, table build, the
 * index build and failures of cardinality, is-unique, expect and matches, and the index build and the names of the index entry point). One more fresh process for each entry point reports the peak resident memory and the memory in use just
 * before the timed call. The corpus documents run in one process for each language: it verifies every document, then
 * times the loop over all documents `--repeats` times. The loop runs all six calls on each document, which is the
 * cost of a document that a binding checks.
 *
 * Timed region. The time holds the calls of `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and/or `Api.CheckMatches` on a document that is already
 * converted to Dafny values, with the manifest entries already built. The reading and parsing of the JSON document, the
 * parsing of the manifest, the construction of the entries, the conversion to Dafny values, the comparison of the
 * failures and the start of the process are outside it.
 *
 * Peak RSS is the high-water mark of the whole process. It includes the parsing and the conversion, which come before the
 * timed call, so the report also gives the memory in use just before the call and the growth.
 *
 * Concurrency. `--jobs N` runs the languages at the same time, at most N of them. The work of one language is always
 * serial. `--jobs 1` is the fully serial mode. The output and the JSON record the concurrency and the load average at the
 * start and at the end of the run, so that a noisy run shows.
 *
 * Comparison. `--against REF` extracts evaluator/ of the git ref REF, runs the quick tier on it and on the working tree
 * in the order A, B, A, B for each language (`--rounds` times), and prints the ratio current / REF for each language,
 * entry point and phase. It warns when the round medians of a side spread by more than SPREAD_THRESHOLD, because then a
 * ratio cannot be trusted. When the evaluator of REF has no `Api.CheckIsUnique`, no `Api.CheckIndexes`, no `Api.CheckExpect` or no `Api.CheckMatches`, neither side runs
 * that entry point, and neither side runs the combined call or the corpus loop, because they would hold a call that the
 * other side lacks. A note says so. It gates nothing.
 *
 *   npm run evaluator:bench                                   quick tier
 *   npm run evaluator:bench -- --tier full                    full tier (release, on demand)
 *   npm run evaluator:bench -- --against origin/main          compare the working tree with a ref
 *   npm run evaluator:bench -- --profile                      CPU and allocation profiles. They are never a baseline.
 *   npm run evaluator:bench -- --interference                 the interference test that chose the default of --jobs
 *   npm run evaluator:bench:self-test                         the self-test
 *
 * Flags:
 *   --tier quick|full   Default: quick.
 *   --sizes N,N|none    The sizes of the generated documents, in MB. Default: 1 (quick), 5,10 (full).
 *   --samples N         Samples of each entry point for a generated document. Default: 3 (2 with --against).
 *   --repeats N         Repeats of the corpus loop for each entry point. Default: 3.
 *   --languages L,L     javascript, python, go. Default: all three.
 *   --jobs N            Languages at the same time. Default: DEFAULT_JOBS.
 *   --corpus WHAT       all, none, or a list of parts of case identifiers. Default: all. With --profile: none.
 *   --no-phases         Skip the phase timings.
 *   --no-memory         Skip the memory processes. --against sets it.
 *   --output FILE       The JSON file. Default: tmp/evaluator-bench/results.json (against.json, profile.json, interference.json).
 *   --against REF       The comparison mode. --rounds N sets the number of A, B pairs (default 2).
 *   --profile           The profile mode, on the largest document of the sizes. --profile-dir DIR and --top N set the
 *                       directory of the raw profiles (default tmp/evaluator-bench/profiles) and the rows of a summary (10).
 *   --root DIR          Read DIR/javascript, DIR/python and DIR/go instead of evaluator/.
 *   --self-test         Run the self-test.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EVALUATOR_DIR, EVALUATOR_GO_MODULE, LANGUAGES, readTree, realRunner, writeGoCheckModule, writeTree, type Language, type Runner, type Result } from "./evaluator.js";
import { inputSet, type Input } from "./check-evaluator-corpus.js";
import { buildSized } from "./check-evaluator-large.js";
import { UNSUPPORTED_MATCHES } from "./formal-check.js";

const MANIFEST = "manifest/1.2.3/constraints.json";
const PROGRAMS = "scripts/evaluator-bench";
const MB = 1024 * 1024;
export const TIERS = ["quick", "full"] as const;
export type Tier = (typeof TIERS)[number];
export const TIER_SIZES: Record<Tier, number[]> = { quick: [1], full: [5, 10] };
export const DEFAULT_SAMPLES = 3;
/** The default of --samples with --against. The samples of all rounds are pooled, so 2 samples in 2 rounds are 4 samples of a side. */
export const DEFAULT_AGAINST_SAMPLES = 2;
export const DEFAULT_REPEATS = 3;
export const DEFAULT_ROUNDS = 2;
/** The default of --jobs, chosen by the interference test of formal/BENCHMARK.md. */
export const DEFAULT_JOBS = 1;
export const DEFAULT_TOP = 10;
export const DEFAULT_OUTPUT = "tmp/evaluator-bench/results.json";
export const DEFAULT_AGAINST_OUTPUT = "tmp/evaluator-bench/against.json";
export const DEFAULT_PROFILE_OUTPUT = "tmp/evaluator-bench/profile.json";
export const DEFAULT_INTERFERENCE_OUTPUT = "tmp/evaluator-bench/interference.json";
export const DEFAULT_PROFILE_DIR = "tmp/evaluator-bench/profiles";
/** The first sample is flagged when it differs from the median of the other samples by more than this share. */
export const FIRST_SAMPLE_GAP = 0.2;
/** A ratio of --against is flagged as untrustworthy when the round medians of a side spread by more than this share: (max - min) / median. */
export const SPREAD_THRESHOLD = 0.1;
/** The interference test accepts concurrent runs when the median is within this share of the solo median. */
export const INTERFERENCE_TOLERANCE = 0.03;
/** A process that runs longer than this is killed and is an error. */
const PROCESS_TIMEOUT_MS = 30 * 60_000;

export const TIMED_REGION =
  "Timed: the calls of Api.Check, Api.CheckCardinality, Api.CheckIsUnique, Api.CheckIndexes, Api.CheckExpect and/or Api.CheckMatches on a document that is already converted to Dafny values, with the manifest entries already built. " +
  "Not timed: reading and parsing the JSON document, parsing the manifest, building the entries, converting the document to Dafny values, " +
  "comparing the failures with the expected ones, and starting the process.";

export type Entry = "check" | "cardinality" | "unique" | "indexes" | "expect" | "matches" | "all";
export const ENTRIES: readonly Entry[] = ["check", "cardinality", "unique", "indexes", "expect", "matches", "all"];
/** The entry points that have phases: each call alone. */
export type PhasedEntry = "check" | "cardinality" | "unique" | "indexes" | "expect" | "matches";
/**
 * The entry points of a run. Without is-unique, index, expect or matches (`--against` a ref that lacks Api.CheckIsUnique, Api.CheckIndexes, Api.CheckExpect or Api.CheckMatches) the run
 * has the calls that the evaluator has, and no combined run: a combined run of fewer calls is not the combined run of the other side.
 */
export const entriesOf = (unique: boolean, indexes = true, expect = true, matches = true): readonly Entry[] =>
  ENTRIES.filter((e) => (e === "unique" ? unique : e === "indexes" ? indexes : e === "expect" ? expect : e === "matches" ? matches : e === "all" ? unique && indexes && expect && matches : true));
/** The name of an entry point in the output. */
export const ENTRY_NAMES: Record<Entry, string> = { check: "allowed-values", cardinality: "has-cardinality", unique: "is-unique", indexes: "index and index-has-key", expect: "expect", matches: "matches", all: "combined" };
const ENTRY_CALLS: Record<Entry, string> = {
  check: "Api.Check",
  cardinality: "Api.CheckCardinality",
  unique: "Api.CheckIsUnique",
  indexes: "Api.CheckIndexes",
  expect: "Api.CheckExpect",
  matches: "Api.CheckMatches",
  all: "Api.Check + Api.CheckCardinality + Api.CheckIsUnique + Api.CheckIndexes + Api.CheckExpect + Api.CheckMatches",
};

export type Mode = "time" | "memory" | "corpus" | "profile-cpu" | "profile-alloc";
export type PhasesMode = "require" | "optional" | "off";

export interface Memory {
  rssBeforeBytes: number;
  peakRssBeforeBytes: number;
  peakRssBytes: number;
}

export interface Top {
  name: string;
  selfMs?: number;
  selfPct?: number;
  bytes?: number;
}

export interface Phase {
  name: string;
  ms: number;
}

/** The line that a test program prints. The fields depend on the mode. */
export interface Reply {
  mode?: Mode;
  entry?: Entry;
  /** Mode time: the number of failures of the verified run. */
  counts?: Record<Entry, number>;
  /** Mode time: the time of the verified run, the first combined run of a fresh process. */
  coldRunMs?: number;
  samples?: Partial<Record<Entry, number[]>>;
  phases?: { check: Phase[]; cardinality: Phase[]; unique?: Phase[]; indexes?: Phase[]; expect?: Phase[]; matches?: Phase[] };
  phasesSkipped?: string;
  /** Modes memory and the profile modes. */
  failureCount?: number;
  memory?: Memory;
  /** Mode corpus: the time of the loop for each repeat, and the time of each document for each repeat. */
  documents?: number;
  totals?: number[];
  perDocument?: number[][];
  ms?: number;
  files?: string[];
  top?: Top[];
  [extra: string]: unknown;
}

export interface Request {
  mode: Mode;
  entry?: Entry;
  entries?: Entry[];
  samples?: number;
  repeats?: number;
  phases?: PhasesMode;
  /** false runs the program without the is-unique entries and Api.CheckIsUnique (`--unique off`). */
  unique?: boolean;
  /** false runs the program without the index and index-has-key entries and Api.CheckIndexes (`--indexes off`). */
  indexes?: boolean;
  /** false runs the program without the expect entries and Api.CheckExpect (`--expect off`). */
  expect?: boolean;
  /** false runs the program without the matches entries and Api.CheckMatches (`--matches off`). */
  matches?: boolean;
  expectedFile?: string;
  inputsFile?: string;
  outDir?: string;
  name?: string;
  top?: number;
  /** Stops the process. The run then throws. */
  signal?: AbortSignal;
}

/** Runs one fresh process of one language on one document ("-" for the corpus). It throws when the process does not run or its output is bad. */
export type ProcessRunner = (doc: string, request: Request) => Promise<Reply>;

/** A program of a language, ready to run. `skippedStep` is the internal step that the evaluator lacks when the phases are optional. */
export interface Program {
  language: Language;
  run: ProcessRunner;
  skippedStep?: string;
}

/** An internal step of the evaluator that the phase timings call is missing. It is a failure of the whole language. */
export class MissingStepError extends Error {
  constructor(
    readonly language: string,
    readonly step: string,
    detail = "",
  ) {
    super(`${language}: the internal step ${step} is missing${detail ? ` (${detail})` : ""}; the phase timings call it, so a renamed step needs a change of scripts/evaluator-bench/`);
  }
}

/** The failures of the evaluator differ from the expected ones. The program printed the differences and no time. */
export class WrongResultError extends Error {
  constructor(
    readonly language: string,
    readonly details: string[],
  ) {
    super(`${language}: wrong result: ${details.join("; ")}`);
  }
}

// ---- the statistics ---------------------------------------------------------------------------------------

export function median(xs: number[]): number {
  if (xs.length === 0) throw new Error("the median of no value");
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function summarize(xs: number[]): { median: number; min: number; max: number } {
  return { median: median(xs), min: Math.min(...xs), max: Math.max(...xs) };
}

/** The first sample against the median of the others. It is flagged when it differs by more than FIRST_SAMPLE_GAP. At least 3 samples are needed. */
export function firstSampleGap(samples: number[]): { ratio: number | null; flagged: boolean } {
  if (samples.length < 3) return { ratio: null, flagged: false };
  const ratio = samples[0] / median(samples.slice(1));
  return { ratio, flagged: Math.abs(ratio - 1) > FIRST_SAMPLE_GAP };
}

/** (max - min) / median of the round medians of one side of a comparison. null for fewer than two rounds. */
export function spread(xs: number[]): number | null {
  if (xs.length < 2) return null;
  return (Math.max(...xs) - Math.min(...xs)) / median(xs);
}

// ---- the expected failures --------------------------------------------------------------------------------

/**
 * The identifiers of the entries that the benchmark runs: the allowed-values entries (`Api.Check`), the has-cardinality
 * entries (`Api.CheckCardinality`), the is-unique entries (`Api.CheckIsUnique`), the index and index-has-key entries
 * (`Api.CheckIndexes`), the expect entries (`Api.CheckExpect`) and the matches entries with a supported pattern
 * (`Api.CheckMatches`). The entries of UNSUPPORTED_MATCHES are not in it: the programs leave out an entry that the
 * builder rejects.
 */
export interface KindIds {
  check: Set<string>;
  cardinality: Set<string>;
  unique: Set<string>;
  indexes: Set<string>;
  expect: Set<string>;
  matches: Set<string>;
}

export function kindIds(manifestFile = MANIFEST): KindIds {
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
  const of = (kind: string) => new Set(manifest.entries.filter((e) => e.kind === kind && e.id !== null).map((e) => e.id as string));
  return { check: of("allowed-values"), cardinality: of("has-cardinality"), unique: of("is-unique"), indexes: new Set([...of("index"), ...of("index-has-key")]), expect: of("expect"), matches: new Set([...of("matches")].filter((id) => !UNSUPPORTED_MATCHES.includes(id))) };
}

/**
 * The expected failures of an input, as `id TAB location`, split by the kind of the entry. A failure of an entry of
 * another kind (the corpus may list one) is not for an entry point that the benchmark runs, so it is left out.
 */
export function expectedByKind(input: Input, ids: KindIds): { check: string[]; cardinality: string[]; unique: string[]; indexes: string[]; expect: string[]; matches: string[] } {
  const pick = (set: Set<string>) => input.expected.filter((p) => set.has(p.split("\t")[0])).sort();
  return { check: pick(ids.check), cardinality: pick(ids.cardinality), unique: pick(ids.unique), indexes: pick(ids.indexes), expect: pick(ids.expect), matches: pick(ids.matches) };
}

/** The inputs of a run, with the files that the programs read. */
export interface InputSpec {
  input: Input;
  bytes: number;
  /** JSON { check, cardinality, unique, indexes, expect }: the expected failures. */
  expectedFile: string;
}

export interface CorpusSpec {
  /** JSON [{ id, input, expected: { check, cardinality, unique, indexes, expect } }] */
  inputsFile: string;
  ids: string[];
  bytes: number;
}

const safe = (id: string) => id.replace(/[^A-Za-z0-9._-]+/g, "_");

export function writeInputSpec(dir: string, input: Input, ids: KindIds): InputSpec {
  fs.mkdirSync(dir, { recursive: true });
  const expectedFile = path.join(dir, `${safe(input.id)}.expected.json`);
  fs.writeFileSync(expectedFile, JSON.stringify(expectedByKind(input, ids)));
  return { input, bytes: fs.statSync(input.input).size, expectedFile };
}

export function writeCorpusSpec(dir: string, inputs: Input[], ids: KindIds): CorpusSpec {
  fs.mkdirSync(dir, { recursive: true });
  const inputsFile = path.join(dir, "corpus.inputs.json");
  fs.writeFileSync(inputsFile, JSON.stringify(inputs.map((i) => ({ id: i.id, input: i.input, expected: expectedByKind(i, ids) }))));
  return { inputsFile, ids: inputs.map((i) => i.id), bytes: inputs.reduce((n, i) => n + fs.statSync(i.input).size, 0) };
}

// ---- the benchmark of one input ---------------------------------------------------------------------------

export interface Options {
  samples: number;
  repeats: number;
  phases: PhasesMode;
  memory: boolean;
  /** false: the evaluator has no Api.CheckIsUnique. The run has no is-unique and no combined entry point. Default: true. */
  unique?: boolean;
  /** false: the evaluator has no Api.CheckIndexes. The run has no index entry point and no combined entry point. Default: true. */
  indexes?: boolean;
  /** false: the evaluator has no Api.CheckExpect. The run has no expect entry point and no combined entry point. Default: true. */
  expect?: boolean;
  /** false: the evaluator has no Api.CheckMatches. The run has no matches entry point and no combined entry point. Default: true. */
  matches?: boolean;
}

export interface PhaseRow {
  name: string;
  samples: number[];
  median: number;
}

/** The memory of one fresh process of an entry point. */
export interface MemoryRow {
  peakRssBytes: number;
  rssBeforeBytes: number;
  /** peak minus the resident memory before the call, never below 0. */
  growthBytes: number;
  /** Whether the call raised the high-water mark. When it did not, the peak is from before the call and the growth is an upper bound. */
  peakRaisedByCall: boolean;
}

export interface Row {
  language: string;
  input: string;
  inputKind: "corpus" | "large";
  bytes: number;
  entry: Entry;
  entryName: string;
  /** The samples in the order of the runs. For the corpus, one sample is the time of the loop over all documents. */
  samples: number[];
  median: number;
  min: number;
  max: number;
  firstSample: { ratio: number | null; flagged: boolean };
  /** The time of the verified run (the first combined run of the process), on the combined row of a generated document. */
  coldRunMs?: number;
  memory?: MemoryRow;
  /** The phases of the entry point: `check`, `cardinality`, `unique`, `indexes`, `expect` and `matches` only. */
  phases?: PhaseRow[];
  phasesSumMedian?: number;
  /** The internal step that the evaluator lacks. The phases of this row are skipped. */
  phasesSkipped?: string;
  /** Corpus rows: the number of documents and the median over the repeats of the time of each document. */
  documents?: number;
  perDocumentMedianMs?: Record<string, number>;
}

export interface Problem {
  language: string;
  /** The input that failed. Absent when the whole language failed. */
  input?: string;
  message: string;
}

export interface Outcome {
  rows: Row[];
  problems: Problem[];
}

function finiteList(value: unknown, length: number, what: string): number[] {
  if (!Array.isArray(value) || value.length !== length || !value.every((x) => typeof x === "number" && Number.isFinite(x))) {
    throw new Error(`${what}: expected ${length} finite numbers, got ${JSON.stringify(value)?.slice(0, 200)}`);
  }
  return value as number[];
}

function rowOf(language: string, id: string, kind: Row["inputKind"], bytes: number, entry: Entry, samples: number[]): Row {
  return { language, input: id, inputKind: kind, bytes, entry, entryName: ENTRY_NAMES[entry], samples, ...summarize(samples), firstSample: firstSampleGap(samples) };
}

function memoryRow(reply: Reply, expectedCount: number, entry: Entry): MemoryRow {
  const m = reply.memory;
  if (m === undefined || ![m.rssBeforeBytes, m.peakRssBeforeBytes, m.peakRssBytes].every((n) => Number.isFinite(n))) throw new Error(`${ENTRY_NAMES[entry]}: the memory process gave no memory`);
  if (reply.failureCount !== expectedCount) throw new Error(`${ENTRY_NAMES[entry]}: the memory process gave ${reply.failureCount} failures and the verified run gave ${expectedCount}`);
  return { peakRssBytes: m.peakRssBytes, rssBeforeBytes: m.rssBeforeBytes, growthBytes: Math.max(0, m.peakRssBytes - m.rssBeforeBytes), peakRaisedByCall: m.peakRssBytes > m.peakRssBeforeBytes };
}

/**
 * Times one generated document. The process of mode `time` verifies the result before it times anything: a wrong result
 * is the problem and no time. Then one fresh process for each entry point reports the memory.
 */
export async function benchInput(language: string, spec: InputSpec, run: ProcessRunner, o: Options): Promise<Outcome> {
  const { input } = spec;
  let time: Reply;
  try {
    time = await run(input.input, { mode: "time", samples: o.samples, phases: o.phases, unique: o.unique === false ? false : undefined, indexes: o.indexes === false ? false : undefined, expect: o.expect === false ? false : undefined, matches: o.matches === false ? false : undefined, expectedFile: spec.expectedFile });
  } catch (error) {
    if (error instanceof WrongResultError) {
      return { rows: [], problems: error.details.map((d) => ({ language, input: input.id, message: `wrong result, no time reported: ${d}` })) };
    }
    throw error;
  }
  const counts = time.counts;
  const entries = entriesOf(o.unique !== false, o.indexes !== false, o.expect !== false, o.matches !== false);
  if (counts === undefined || !entries.every((e) => Number.isInteger(counts[e]))) throw new Error("the time process gave no failure counts");
  if (time.coldRunMs !== undefined && !Number.isFinite(time.coldRunMs)) throw new Error("the time process gave a bad time for the verified run");

  const rows = entries.map((entry): Row => {
    const row = rowOf(language, input.id, "large", spec.bytes, entry, finiteList(time.samples?.[entry], o.samples, `${ENTRY_NAMES[entry]} samples`));
    if (entry === "all" && time.coldRunMs !== undefined) row.coldRunMs = time.coldRunMs;
    if (entry !== "all" && time.phases !== undefined) {
      const list = time.phases[entry];
      if (!Array.isArray(list) || list.length === 0 || !list.every((p) => typeof p.name === "string" && Number.isFinite(p.ms))) throw new Error(`${ENTRY_NAMES[entry]}: the time process gave bad phases`);
      row.phases = list.map((p) => ({ name: p.name, samples: [p.ms], median: p.ms }));
      row.phasesSumMedian = list.reduce((a, p) => a + p.ms, 0);
    }
    if (entry !== "all" && time.phasesSkipped !== undefined) row.phasesSkipped = time.phasesSkipped;
    return row;
  });
  if (o.memory) {
    for (const row of rows) {
      const reply = await run(input.input, { mode: "memory", entry: row.entry, unique: o.unique === false ? false : undefined, indexes: o.indexes === false ? false : undefined, expect: o.expect === false ? false : undefined, matches: o.matches === false ? false : undefined });
      row.memory = memoryRow(reply, counts[row.entry], row.entry);
    }
  }
  return { rows, problems: [] };
}

/**
 * Times the loop over the corpus documents in one process: the process verifies every document and then times the loop,
 * which runs all the calls on each document. The row is the aggregate time of the loop, with the repeats as samples. The time
 * of each document, the median over the repeats, is in `perDocumentMedianMs`.
 */
export async function benchCorpus(language: string, corpus: CorpusSpec, run: ProcessRunner, o: Options): Promise<Outcome> {
  let reply: Reply;
  try {
    reply = await run("-", { mode: "corpus", repeats: o.repeats, unique: o.unique === false ? false : undefined, indexes: o.indexes === false ? false : undefined, expect: o.expect === false ? false : undefined, matches: o.matches === false ? false : undefined, inputsFile: corpus.inputsFile });
  } catch (error) {
    if (error instanceof WrongResultError) {
      return { rows: [], problems: error.details.map((d) => ({ language, input: "corpus", message: `wrong result, no time reported: ${d}` })) };
    }
    throw error;
  }
  if (reply.documents !== corpus.ids.length) throw new Error(`the corpus process ran ${reply.documents} documents and the set holds ${corpus.ids.length}`);
  const row = rowOf(language, "corpus", "corpus", corpus.bytes, "all", finiteList(reply.totals, o.repeats, "corpus loop times"));
  const per = reply.perDocument;
  if (!Array.isArray(per) || per.length !== corpus.ids.length) throw new Error(`corpus: the process gave times for ${per?.length} documents, not ${corpus.ids.length}`);
  row.documents = corpus.ids.length;
  row.perDocumentMedianMs = Object.fromEntries(corpus.ids.map((id, i) => [id, median(finiteList(per[i], o.repeats, `corpus ${id} times`))]));
  return { rows: [row], problems: [] };
}

/** One language on all inputs, serially. An input that fails gives a problem and the run goes on. A missing step stops the language. */
export async function benchLanguage(
  language: string,
  specs: InputSpec[],
  corpus: CorpusSpec | undefined,
  run: ProcessRunner,
  o: Options,
  log: (line: string) => void = () => {},
): Promise<Outcome> {
  const out: Outcome = { rows: [], problems: [] };
  const jobs: Array<[string, () => Promise<Outcome>]> = [
    ...specs.map((spec): [string, () => Promise<Outcome>] => [spec.input.id, () => benchInput(language, spec, run, o)]),
    ...(corpus ? [["corpus", () => benchCorpus(language, corpus, run, o)] as [string, () => Promise<Outcome>]] : []),
  ];
  for (const [id, job] of jobs) {
    log(`${language}: ${id}`);
    try {
      const r = await job();
      out.rows.push(...r.rows);
      out.problems.push(...r.problems);
    } catch (error) {
      if (error instanceof MissingStepError) {
        out.problems.push({ language, message: error.message });
        return out;
      }
      out.problems.push({ language, input: id, message: (error as Error).message });
    }
  }
  return out;
}

/** Runs the tasks, at most `jobs` at the same time, and gives their results in the order of the tasks. */
export async function pool<T>(tasks: Array<() => Promise<T>>, jobs: number): Promise<T[]> {
  const results: T[] = Array.from({ length: tasks.length });
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, worker));
  return results;
}

// ---- the internal steps -----------------------------------------------------------------------------------

type StepModule = "Api" | "Impl" | "Spec";

/** The internal steps that the phase timings call, and the file of each language that must define them. */
export const STEPS: ReadonlyArray<{ module: StepModule; name: string }> = [
  { module: "Impl", name: "BuildQIndexI" },
  { module: "Impl", name: "TargetsAllI" },
  { module: "Impl", name: "BuildTableI" },
  { module: "Impl", name: "EntryFailuresI" },
  { module: "Impl", name: "CardEntryFailuresI" },
  { module: "Spec", name: "AsEntry" },
];

/** The entry point of is-unique and the internal steps of its phases. An evaluator that lacks them has no is-unique entry point. */
export const UNIQUE_STEPS: ReadonlyArray<{ module: StepModule; name: string }> = [
  { module: "Api", name: "CheckIsUnique" },
  { module: "Impl", name: "UniqEntryFailuresI" },
  { module: "Spec", name: "UniqAsEntry" },
];

/** The entry point of index and index-has-key and the internal steps of its phases. An evaluator that lacks them has no index entry point. */
export const INDEXES_STEPS: ReadonlyArray<{ module: StepModule; name: string }> = [
  { module: "Api", name: "CheckIndexes" },
  { module: "Impl", name: "ProcessAllNamesI" },
  { module: "Spec", name: "IndexAsEntry" },
  { module: "Spec", name: "HasKeyAsEntry" },
];
/** The entry point of expect and the internal steps of its phases. An evaluator that lacks them has no expect entry point. */
export const EXPECT_STEPS: ReadonlyArray<{ module: StepModule; name: string }> = [
  { module: "Api", name: "CheckExpect" },
  { module: "Impl", name: "ExpectEntryFailuresI" },
  { module: "Spec", name: "ExpectAsEntry" },
];
/** The entry point of matches and the internal steps of its phases. An evaluator that lacks them has no matches entry point. */
export const MATCHES_STEPS: ReadonlyArray<{ module: StepModule; name: string }> = [
  { module: "Api", name: "CheckMatches" },
  { module: "Impl", name: "MatchesEntryFailuresI" },
  { module: "Spec", name: "MatchesAsEntry" },
];

export const STEP_FILES: Record<Language, { file: (module: StepModule) => string; definition: (name: string) => RegExp }> = {
  javascript: { file: () => "index.js", definition: (n) => new RegExp(`static ${n}\\(`) },
  python: { file: (m) => `${m}.py`, definition: (n) => new RegExp(`def ${n}\\(`) },
  go: { file: (m) => path.join(m, `${m}.go`), definition: (n) => new RegExp(`\\) ${n}\\(`) },
};

/**
 * Throws a MissingStepError that names the first internal step that the sources of the language do not define. With
 * `unique` false, the steps of is-unique are not required. With `indexes` false, the steps of index are not required. With `expect` false, the steps of expect are not required.
 * With `matches` false, the steps of matches are not required.
 */
export function checkSteps(language: Language, root: string, unique = true, indexes = true, expect = true, matches = true): void {
  checkList(language, root, [...STEPS, ...(unique ? UNIQUE_STEPS : []), ...(indexes ? INDEXES_STEPS : []), ...(expect ? EXPECT_STEPS : []), ...(matches ? MATCHES_STEPS : [])]);
}

function checkList(language: Language, root: string, list: ReadonlyArray<{ module: StepModule; name: string }>): void {
  const how = STEP_FILES[language];
  for (const { module, name } of list) {
    const file = path.join(root, language, how.file(module));
    let text: string;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      throw new MissingStepError(language, `${module}.${name}`, `${file} cannot be read`);
    }
    if (!how.definition(name).test(text)) throw new MissingStepError(language, `${module}.${name}`, `not defined in ${file}`);
  }
}

/** Whether the evaluator in `root` has `Api.CheckIsUnique` and its internal steps for the language. */
export function uniqueAvailable(language: Language, root: string): boolean {
  try {
    checkList(language, root, UNIQUE_STEPS);
    return true;
  } catch (error) {
    if (error instanceof MissingStepError) return false;
    throw error;
  }
}

/** Whether the evaluator in `root` has `Api.CheckMatches` and its internal steps for the language. */
export function matchesAvailable(language: Language, root: string): boolean {
  try {
    checkList(language, root, MATCHES_STEPS);
    return true;
  } catch (error) {
    if (error instanceof MissingStepError) return false;
    throw error;
  }
}

/** Whether the evaluator in `root` has `Api.CheckExpect` and its internal steps for the language. */
export function expectAvailable(language: Language, root: string): boolean {
  try {
    checkList(language, root, EXPECT_STEPS);
    return true;
  } catch (error) {
    if (error instanceof MissingStepError) return false;
    throw error;
  }
}

/** Whether the evaluator in `root` has `Api.CheckIndexes` and its internal steps for the language. */
export function indexesAvailable(language: Language, root: string): boolean {
  try {
    checkList(language, root, INDEXES_STEPS);
    return true;
  } catch (error) {
    if (error instanceof MissingStepError) return false;
    throw error;
  }
}

// ---- the processes ----------------------------------------------------------------------------------------

export function copyTree(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

export const flagsOf = (r: Request): string[] => [
  "--mode", r.mode,
  ...(r.entry !== undefined ? ["--entry", r.entry] : []),
  ...(r.entries !== undefined ? ["--entries", r.entries.join(",")] : []),
  ...(r.samples !== undefined ? ["--samples", String(r.samples)] : []),
  ...(r.repeats !== undefined ? ["--repeats", String(r.repeats)] : []),
  ...(r.phases !== undefined ? ["--phases", r.phases] : []),
  ...(r.unique === false ? ["--unique", "off"] : []),
  ...(r.indexes === false ? ["--indexes", "off"] : []),
  ...(r.expect === false ? ["--expect", "off"] : []),
  ...(r.matches === false ? ["--matches", "off"] : []),
  ...(r.expectedFile !== undefined ? ["--expected", r.expectedFile] : []),
  ...(r.inputsFile !== undefined ? ["--inputs", r.inputsFile] : []),
  ...(r.outDir !== undefined ? ["--out", r.outDir] : []),
  ...(r.name !== undefined ? ["--name", r.name] : []),
  ...(r.top !== undefined ? ["--top", String(r.top)] : []),
];

/** The reply of a process: the last line of its output that is a JSON object. */
export function parseReply(language: string, status: number, out: string, what: string): Reply {
  const line = out
    .split("\n")
    .filter((l) => l.startsWith("{"))
    .pop();
  let parsed: (Reply & { error?: string; step?: string; details?: string[] }) | undefined;
  if (line !== undefined) {
    try {
      parsed = JSON.parse(line);
    } catch {
      parsed = undefined;
    }
  }
  if (parsed?.error === "missing-step") throw new MissingStepError(language, String(parsed.step));
  if (parsed?.error === "wrong-result") throw new WrongResultError(language, parsed.details ?? ["no details"]);
  if (parsed?.error !== undefined) throw new Error(`${what}: ${parsed.error}: ${(parsed.details ?? []).join("; ")}`);
  if (status !== 0) throw new Error(`${what} exited with ${status}:\n${out.slice(-1000).trimEnd()}`);
  if (parsed === undefined) throw new Error(`${what} printed no JSON line:\n${out.slice(-1000).trimEnd()}`);
  return parsed;
}

/** Runs a command without blocking, so that the languages can run at the same time. A command that does not start has status 127. */
export type AsyncRunner = (command: string, args: string[], cwd?: string, env?: Record<string, string>, signal?: AbortSignal) => Promise<Result>;

export const spawnAsync: AsyncRunner = (command, args, cwd, env, signal) =>
  new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"], timeout: PROCESS_TIMEOUT_MS, signal });
    const chunks: Buffer[] = [];
    child.stdout.on("data", (c: Buffer) => chunks.push(c));
    child.stderr.on("data", (c: Buffer) => chunks.push(c));
    child.on("error", (error) => resolve({ status: 127, out: `${command}: ${error.message}` }));
    child.on("close", (code, signal) => resolve({ status: code ?? 1, out: `${Buffer.concat(chunks).toString("utf8")}${signal ? `\n${command}: ${signal}` : ""}` }));
  });

/**
 * The directory of the Go module of the evaluator in `lib`. That is `lib`, except when it has no `go.mod`, as the
 * directory of a `--against` ref from before evaluator/go/ was a module: its imports end in `internal/evaluator/<package>`.
 * Then the result is a copy in `scratch` with a `go.mod` and with imports of {@link EVALUATOR_GO_MODULE}.
 */
function goModuleDir(lib: string, scratch: string): string {
  if (fs.existsSync(path.join(lib, "go.mod"))) return lib;
  const files = readTree(lib);
  for (const [name, content] of files) {
    if (name.endsWith(".go")) files.set(name, Buffer.from(content.toString("utf8").replace(/"[^"\s]+\/internal\/evaluator\//g, `"${EVALUATOR_GO_MODULE}/`)));
  }
  files.set("go.mod", Buffer.from(`module ${EVALUATOR_GO_MODULE}\n\ngo 1.27\n`));
  const copy = path.join(scratch, "go-evaluator");
  writeTree(files, copy);
  return copy;
}

/**
 * The program of a language for the evaluator in `root`. `scratch` is a directory that the program may fill: the copy of
 * the JavaScript directory, or the Go module that is built here. With phases `require`, a missing internal step throws a
 * MissingStepError that names it. With `optional`, the program skips the phases and the step is `skippedStep`. With
 * `unique` false, the evaluator needs no is-unique step, and the Go program is built without the calls of Api.CheckIsUnique.
 * With `indexes`, `expect` or `matches` false, the same holds for Api.CheckIndexes, Api.CheckExpect or Api.CheckMatches. The caller then passes `unique: false`, `indexes: false`, `expect: false` or `matches: false` in each request.
 */
export function prepareProgram(
  language: Language,
  root: string,
  scratch: string,
  phases: PhasesMode,
  build: Runner = realRunner,
  run: AsyncRunner = spawnAsync,
  unique = true,
  indexes = true,
  expect = true,
  matches = true,
): Program {
  const manifest = path.resolve(MANIFEST);
  const programs = path.resolve(PROGRAMS);
  const lib = path.resolve(root, language);
  let skippedStep: string | undefined;
  if (phases !== "off") {
    try {
      checkSteps(language, root, unique, indexes, expect, matches);
    } catch (error) {
      if (!(error instanceof MissingStepError) || phases === "require") throw error;
      skippedStep = error.step;
    }
  }
  const launcher = (what: (doc: string, request: Request) => [string, string[], string | undefined, Record<string, string> | undefined]): ProcessRunner => async (doc, request) => {
    const [command, args, cwd, env] = what(doc, request);
    const r = await run(command, args, cwd, env, request.signal);
    const reply = parseReply(language, r.status, r.out, `${path.basename(command)} ${request.mode} ${doc === "-" ? "corpus" : path.basename(doc)}${request.entry ? ` ${request.entry}` : ""}`);
    if (skippedStep !== undefined && reply.phasesSkipped !== undefined) reply.phasesSkipped = skippedStep;
    return reply;
  };
  switch (language) {
    case "javascript": {
      // The files are CommonJS. The package.json of the store has "type": "module", so the copy goes out of the store.
      const copy = path.join(scratch, "javascript-copy");
      copyTree(lib, copy);
      return { language, skippedStep, run: launcher((doc, request) => [process.execPath, ["--expose-gc", path.join(programs, "run.cjs"), path.join(copy, "index.js"), manifest, doc, ...flagsOf(request)], scratch, undefined]) };
    }
    case "python":
      // `-B`: the import writes no `__pycache__` into the directory of the evaluator.
      return { language, skippedStep, run: launcher((doc, request) => ["python3", ["-I", "-B", path.join(programs, "run.py"), lib, manifest, doc, ...flagsOf(request)], scratch, undefined]) };
    case "go": {
      const module = path.join(scratch, "go-module");
      fs.mkdirSync(path.join(module, "cmd", "bench"), { recursive: true });
      writeGoCheckModule(module, goModuleDir(lib, scratch));
      fs.copyFileSync(path.join(programs, "run.go"), path.join(module, "cmd", "bench", "main.go"));
      const withPhases = phases !== "off" && skippedStep === undefined;
      fs.copyFileSync(path.join(programs, withPhases ? "run-phases.go" : "run-nophases.go"), path.join(module, "cmd", "bench", "phases.go"));
      // The build tags `phases` and `unique` choose between each of these files and its stub.
      fs.copyFileSync(path.join(programs, unique ? "run-unique.go" : "run-nounique.go"), path.join(module, "cmd", "bench", "uniquecalls.go"));
      if (withPhases) fs.copyFileSync(path.join(programs, unique ? "run-phases-unique.go" : "run-phases-nounique.go"), path.join(module, "cmd", "bench", "uniquephases.go"));
      const env = { GOTOOLCHAIN: "local", GOWORK: "off", GOFLAGS: "-mod=mod", GOPROXY: "off" };
      const binary = path.join(module, "bench");
      // The build tags `phases`, `unique`, `indexes`, `expect` and `matches` choose between each of these files and its stub.
      fs.copyFileSync(path.join(programs, indexes ? "run-indexes.go" : "run-noindexes.go"), path.join(module, "cmd", "bench", "indexescalls.go"));
      if (withPhases) fs.copyFileSync(path.join(programs, indexes ? "run-phases-indexes.go" : "run-phases-noindexes.go"), path.join(module, "cmd", "bench", "indexesphases.go"));
      fs.copyFileSync(path.join(programs, expect ? "run-expect.go" : "run-noexpect.go"), path.join(module, "cmd", "bench", "expectcalls.go"));
      if (withPhases) fs.copyFileSync(path.join(programs, expect ? "run-phases-expect.go" : "run-phases-noexpect.go"), path.join(module, "cmd", "bench", "expectphases.go"));
      fs.copyFileSync(path.join(programs, matches ? "run-matches.go" : "run-nomatches.go"), path.join(module, "cmd", "bench", "matchescalls.go"));
      if (withPhases) fs.copyFileSync(path.join(programs, matches ? "run-phases-matches.go" : "run-phases-nomatches.go"), path.join(module, "cmd", "bench", "matchesphases.go"));
      const tags = [...(withPhases ? ["phases"] : []), ...(unique ? ["unique"] : []), ...(indexes ? ["indexes"] : []), ...(expect ? ["expect"] : []), ...(matches ? ["matches"] : [])];
      const built = build("go", ["build", ...(tags.length > 0 ? ["-tags", tags.join(",")] : []), "-o", binary, "./cmd/bench"], module, env);
      if (built.status !== 0) throw new Error(`go build failed:\n${built.out.slice(-1500).trimEnd()}`);
      return { language, skippedStep, run: launcher((doc, request) => [binary, [...flagsOf(request), manifest, doc], module, env]) };
    }
  }
}

/** Extracts evaluator/ of a git ref into `dir`. It gives the directory that holds javascript/, python/ and go/. */
export function extractRef(ref: string, dir: string, run: Runner = realRunner): string {
  const commit = run("git", ["rev-parse", "--verify", `${ref}^{commit}`]);
  if (commit.status !== 0) throw new Error(`--against ${ref}: the ref does not name a commit:\n${commit.out.trim()}`);
  fs.mkdirSync(dir, { recursive: true });
  const tar = path.join(dir, "ref.tar");
  const archived = run("git", ["archive", "--format=tar", "-o", tar, ref, EVALUATOR_DIR]);
  if (archived.status !== 0) throw new Error(`--against ${ref}: git archive failed:\n${archived.out.trim()}`);
  const extracted = run("tar", ["-xf", tar, "-C", dir]);
  if (extracted.status !== 0) throw new Error(`--against ${ref}: tar failed:\n${extracted.out.trim()}`);
  fs.rmSync(tar);
  return path.join(dir, EVALUATOR_DIR);
}

// ---- the environment --------------------------------------------------------------------------------------

export interface Environment {
  commit: string | null;
  /** Whether a tracked file differs from the commit. Untracked files do not count. */
  dirty: boolean | null;
  toolchain: { node: string; python: string | null; go: string | null };
  host: { os: string; release: string; arch: string; cpuModel: string; cores: number; performanceCores: number | null; efficiencyCores: number | null; memoryBytes: number };
}

const text = (run: Runner, command: string, args: string[]): string | null => {
  const r = run(command, args);
  return r.status === 0 ? r.out.trim() : null;
};

export function environment(run: Runner = realRunner): Environment {
  const cpus = os.cpus();
  const status = text(run, "git", ["status", "--porcelain", "--untracked-files=no"]);
  const level = (n: number) => {
    const v = os.platform() === "darwin" ? Number(text(run, "sysctl", ["-n", `hw.perflevel${n}.logicalcpu`])) : Number.NaN;
    return Number.isInteger(v) ? v : null;
  };
  return {
    commit: text(run, "git", ["rev-parse", "HEAD"]),
    dirty: status === null ? null : status !== "",
    toolchain: { node: process.version, python: text(run, "python3", ["--version"]), go: text(run, "go", ["version"]) },
    host: { os: os.type(), release: os.release(), arch: os.arch(), cpuModel: cpus[0]?.model ?? "unknown", cores: cpus.length, performanceCores: level(0), efficiencyCores: level(1), memoryBytes: os.totalmem() },
  };
}

export interface Concurrency {
  /** The languages that run at the same time, at most. */
  jobs: number;
  /** The load average over 1, 5 and 15 minutes. */
  loadAverageStart: number[];
  loadAverageEnd: number[];
  seconds: number;
}

export function concurrencyOf(jobs: number, loadAverageStart: number[], startedAt: number, loadAverageEnd = os.loadavg(), endedAt = Date.now()): Concurrency {
  return { jobs, loadAverageStart, loadAverageEnd, seconds: (endedAt - startedAt) / 1000 };
}

// ---- the report -------------------------------------------------------------------------------------------

export interface Config {
  tier: Tier;
  languages: Language[];
  /** The sizes of the generated documents, in MB. */
  sizes: number[];
  corpus: "all" | "none" | string[];
  samples: number;
  repeats: number;
  jobs: number;
  phases: boolean;
  memory: boolean;
  against: string | undefined;
  rounds: number;
  profile: boolean;
  interference: boolean;
  profileDir: string;
  output: string;
  root: string;
  top: number;
}

const corpusText = (c: Config["corpus"]) => (Array.isArray(c) ? c.join(",") : c);

export interface Report {
  schema: 6;
  kind: "benchmark";
  tier: Tier;
  createdAt: string;
  timedRegion: string;
  statistic: "median";
  options: { samples: number; repeats: number; phases: boolean; memory: boolean; languages: string[]; sizesMb: number[]; corpus: string };
  environment: Environment;
  concurrency: Concurrency;
  inputs: Array<{ id: string; kind: "corpus" | "large"; bytes: number; documents?: number }>;
  results: Row[];
  problems: Problem[];
}

export function buildReport(
  config: Pick<Config, "tier" | "samples" | "repeats" | "phases" | "memory" | "languages" | "sizes" | "corpus">,
  environmentOf: Environment,
  concurrency: Concurrency,
  specs: InputSpec[],
  corpus: CorpusSpec | undefined,
  rows: Row[],
  problems: Problem[],
  createdAt = new Date().toISOString(),
): Report {
  return {
    schema: 6,
    kind: "benchmark",
    tier: config.tier,
    createdAt,
    timedRegion: TIMED_REGION,
    statistic: "median",
    options: { samples: config.samples, repeats: config.repeats, phases: config.phases, memory: config.memory, languages: [...config.languages], sizesMb: [...config.sizes], corpus: corpusText(config.corpus) },
    environment: environmentOf,
    concurrency,
    inputs: [
      ...specs.map((s) => ({ id: s.input.id, kind: "large" as const, bytes: s.bytes })),
      ...(corpus ? [{ id: "corpus", kind: "corpus" as const, bytes: corpus.bytes, documents: corpus.ids.length }] : []),
    ],
    results: rows,
    problems,
  };
}

const fmtMs = (ms: number) => ms.toFixed(ms < 10 ? 3 : ms < 1000 ? 1 : 0);
const fmtMb = (bytes: number) => (bytes / MB).toFixed(1);
const fmtSize = (bytes: number) => (bytes >= MB ? `${(bytes / MB).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`);
const fmtLoad = (l: number[]) => l.map((x) => x.toFixed(2)).join(" ");
const pct = (x: number | null) => (x === null ? "n/a" : `${(100 * x).toFixed(1)}%`);

export function renderTable(header: string[], rows: string[][], left: number[] = [0]): string {
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => (left.includes(i) ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join("  ").trimEnd();
  return [line(header), widths.map((w) => "-".repeat(w)).join("  "), ...rows.map(line)].join("\n");
}

function environmentLines(e: Environment, c: Concurrency): string[] {
  const cores = e.host.performanceCores !== null && e.host.efficiencyCores !== null ? `${e.host.cores} cores (${e.host.performanceCores} performance, ${e.host.efficiencyCores} efficiency)` : `${e.host.cores} cores`;
  return [
    `commit ${e.commit ?? "unknown"}${e.dirty ? " (tracked files changed)" : ""}; node ${e.toolchain.node}; ${e.toolchain.python ?? "python unknown"}; ${e.toolchain.go ?? "go unknown"}`,
    `host ${e.host.os} ${e.host.release} ${e.host.arch}; ${e.host.cpuModel}; ${cores}; ${fmtMb(e.host.memoryBytes)} MB memory`,
    `concurrency: --jobs ${c.jobs}${c.jobs === 1 ? " (serial)" : ` (up to ${c.jobs} languages at the same time)`}; load average (1, 5, 15 min) at the start ${fmtLoad(c.loadAverageStart)}, at the end ${fmtLoad(c.loadAverageEnd)}; ${c.seconds.toFixed(0)} s`,
  ];
}

const samplesText = (r: Row) => r.samples.map((s, i) => `${fmtMs(s)}${i === 0 && r.firstSample.flagged ? "*" : ""}`).join(" / ");

function rowCells(r: Row): string[] {
  const label = r.inputKind === "corpus" ? `corpus (${r.documents} documents, whole loop)` : r.input;
  return [
    label,
    fmtSize(r.bytes),
    r.language,
    `${r.entryName} (${ENTRY_CALLS[r.entry]})`,
    fmtMs(r.median),
    fmtMs(r.min),
    fmtMs(r.max),
    samplesText(r),
    r.memory ? fmtMb(r.memory.peakRssBytes) : "-",
    r.memory ? fmtMb(r.memory.rssBeforeBytes) : "-",
    r.memory ? `${r.memory.peakRaisedByCall ? "" : "<="}${fmtMb(r.memory.growthBytes)}` : "-",
  ];
}

const HEADER = ["input", "size", "language", "entry point", "median ms", "min ms", "max ms", "samples ms", "peak RSS MB", "before MB", "growth MB"];

export function renderReport(report: Report): string {
  const lines: string[] = [];
  const o = report.options;
  lines.push(`Evaluator benchmark, ${report.tier} tier: ${o.samples} samples of each entry point for a generated document, ${o.repeats} repeats of the corpus loop; the summary statistic is the median.`);
  lines.push(TIMED_REGION);
  lines.push(...environmentLines(report.environment, report.concurrency));
  lines.push("Peak RSS is the high-water mark of the whole process (it includes parsing and conversion), taken in one fresh process for each entry point. Before is the resident memory just before the timed call.");
  lines.push("Growth is peak minus before; a leading <= means that the timed call did not raise the high-water mark, so the growth is an upper bound.");
  lines.push("The corpus row times the loop over all documents with all six calls on each; its samples are the repeats. The time of each document is in the JSON. A * after the first sample marks a first sample that differs from the median of the others by more than 20%.");
  lines.push("");
  const rows = [...report.results.filter((r) => r.inputKind === "large"), ...report.results.filter((r) => r.inputKind === "corpus")];
  if (rows.length > 0) lines.push(renderTable(HEADER, rows.map(rowCells), [0, 1, 2, 3, 7]));

  const withPhases = report.results.filter((r) => r.phases !== undefined);
  if (withPhases.length > 0) {
    lines.push("", "Phases (ms, timed once after the samples). Each phase is a generated internal step; the sum is close to the entry point median and not equal to it:");
    lines.push(
      renderTable(
        ["input", "language", "entry point", "phases", "sum ms", "entry median ms"],
        withPhases.map((r) => [r.input, r.language, r.entryName, r.phases!.map((p) => `${p.name} ${fmtMs(p.median)}`).join(", "), fmtMs(r.phasesSumMedian!), fmtMs(r.median)]),
        [0, 1, 2, 3],
      ),
    );
  }
  const skipped = [...new Set(report.results.filter((r) => r.phasesSkipped !== undefined).map((r) => `${r.language}: phases skipped, ${r.phasesSkipped}`))];
  if (skipped.length > 0) lines.push("", ...skipped);
  if (report.problems.length > 0) {
    lines.push("", "Problems (no time is reported for an input with a problem):");
    for (const p of report.problems) lines.push(`  ${p.language}${p.input ? `: ${p.input}` : ""}: ${p.message}`);
  }
  return lines.join("\n");
}

// ---- the comparison ---------------------------------------------------------------------------------------

export interface RatioRow {
  language: string;
  input: string;
  kind: "entry" | "phase";
  entry: Entry;
  entryName: string;
  phase?: string;
  /** The median of all samples of the side, over all rounds. */
  refMedian: number;
  currentMedian: number;
  /** current / reference */
  ratio: number;
  /** The spread of the round medians of each side. null for fewer than two rounds. */
  refSpread: number | null;
  currentSpread: number | null;
  /** The spread is above SPREAD_THRESHOLD or unknown. The ratio cannot be trusted. */
  untrustworthy: boolean;
}

/**
 * The ratios current / reference. `ref` and `current` hold one list of rows for each round. A row is compared with the row
 * of the other side with the same language, input and entry point; its phases are compared by name.
 */
export function compareRuns(ref: Row[][], current: Row[][], threshold = SPREAD_THRESHOLD): { ratios: RatioRow[]; notes: string[] } {
  const ratios: RatioRow[] = [];
  const notes: string[] = [];
  const key = (r: Row) => `${r.language}\t${r.input}\t${r.entry}`;
  const group = (runs: Row[][]) => {
    const m = new Map<string, Row[]>();
    for (const run of runs) for (const r of run) m.set(key(r), [...(m.get(key(r)) ?? []), r]);
    return m;
  };
  const a = group(ref);
  const b = group(current);
  const side = (medians: number[], samples: number[]) => ({ median: median(samples), spread: spread(medians) });
  const add = (base: Pick<RatioRow, "language" | "input" | "kind" | "entry" | "entryName" | "phase">, x: ReturnType<typeof side>, y: ReturnType<typeof side>) => {
    const spreads = [x.spread, y.spread];
    ratios.push({
      ...base,
      refMedian: x.median,
      currentMedian: y.median,
      ratio: y.median / x.median,
      refSpread: x.spread,
      currentSpread: y.spread,
      untrustworthy: spreads.some((s) => s === null || s > threshold),
    });
  };
  for (const [k, refRows] of a) {
    const curRows = b.get(k);
    const first = refRows[0];
    if (curRows === undefined) {
      notes.push(`${first.language}: ${first.input}: ${first.entryName}: no result of the current tree, no ratio`);
      continue;
    }
    const base = { language: first.language, input: first.input, kind: "entry" as const, entry: first.entry, entryName: first.entryName };
    add(base, side(refRows.map((r) => r.median), refRows.flatMap((r) => r.samples)), side(curRows.map((r) => r.median), curRows.flatMap((r) => r.samples)));
    if (first.entry === "all") continue;
    const skippedBy = [...refRows.map((r) => ({ who: "the reference", r })), ...curRows.map((r) => ({ who: "the current tree", r }))].find((x) => x.r.phasesSkipped !== undefined);
    if (skippedBy !== undefined) {
      const note = `${first.language}: ${first.input}: ${first.entryName}: phase comparison skipped, ${skippedBy.who} lacks ${skippedBy.r.phasesSkipped}`;
      if (!notes.includes(note)) notes.push(note);
      continue;
    }
    for (const p of first.phases ?? []) {
      const pick = (rows: Row[]) => rows.map((r) => r.phases?.find((x) => x.name === p.name));
      const refPhases = pick(refRows);
      const curPhases = pick(curRows);
      if (refPhases.some((x) => x === undefined) || curPhases.some((x) => x === undefined)) {
        notes.push(`${first.language}: ${first.input}: ${first.entryName}: phase ${p.name} is missing on one side, no ratio`);
        continue;
      }
      const ps = (list: Array<PhaseRow | undefined>) => ({ medians: list.map((x) => x!.median), samples: list.flatMap((x) => x!.samples) });
      const rp = ps(refPhases);
      const cp = ps(curPhases);
      add({ ...base, kind: "phase", phase: p.name }, side(rp.medians, rp.samples), side(cp.medians, cp.samples));
    }
  }
  for (const k of b.keys()) if (!a.has(k)) notes.push(`${k.split("\t").join(": ")}: no result of the reference, no ratio`);
  return { ratios, notes };
}

export interface ComparisonReport {
  schema: 6;
  kind: "comparison";
  tier: Tier;
  createdAt: string;
  timedRegion: string;
  ref: { name: string; commit: string | null };
  rounds: number;
  spreadThreshold: number;
  options: Report["options"];
  environment: Environment;
  concurrency: Concurrency;
  ratios: RatioRow[];
  notes: string[];
  /** The rows of each round, in the order of the runs: reference, current, reference, current. */
  runs: { reference: Row[][]; current: Row[][] };
  problems: Problem[];
}

export function renderComparison(report: ComparisonReport): string {
  const lines: string[] = [];
  lines.push(`Evaluator benchmark, comparison of the working tree (current) with ${report.ref.name}${report.ref.commit ? ` (${report.ref.commit.slice(0, 12)})` : ""}: the quick tier, ${report.rounds} rounds, run in the order reference, current, reference, current for each language.`);
  lines.push(TIMED_REGION);
  lines.push(...environmentLines(report.environment, report.concurrency));
  lines.push(
    `ratio = current median / reference median, over all samples of all rounds (below 1.0: the current tree is faster). The spread of a side is (max - min) / median of its round medians; a ratio is marked ! when a spread is above ${pct(report.spreadThreshold)}` +
      " or unknown (fewer than two rounds), because the noise of the run is then as large as a difference that the ratio could show. Nothing here gates a change. Memory is not compared.",
  );
  lines.push("");
  const label = (r: RatioRow) => (r.phase !== undefined ? `phase ${r.phase}` : "total");
  lines.push(
    renderTable(
      ["language", "input", "entry point", "what", "reference ms", "current ms", "ratio", "spread ref", "spread current", ""],
      report.ratios.map((r) => [r.language, r.input, r.entryName, label(r), fmtMs(r.refMedian), fmtMs(r.currentMedian), r.ratio.toFixed(3), pct(r.refSpread), pct(r.currentSpread), r.untrustworthy ? "!" : ""]),
      [0, 1, 2, 3],
    ),
  );
  const bad = report.ratios.filter((r) => r.untrustworthy);
  if (bad.length > 0) lines.push("", `WARNING: ${bad.length} of ${report.ratios.length} ratios are marked ! (spread above ${pct(report.spreadThreshold)} or unknown). Do not read a difference from them; run again on a quieter machine, or with more --rounds.`);
  for (const n of report.notes) lines.push(`note: ${n}`);
  if (report.problems.length > 0) {
    lines.push("", "Problems:");
    for (const p of report.problems) lines.push(`  ${p.language}${p.input ? `: ${p.input}` : ""}: ${p.message}`);
  }
  return lines.join("\n");
}

// ---- the interference test --------------------------------------------------------------------------------

export function interferenceVerdict(solo: number[], concurrent: number[], tolerance = INTERFERENCE_TOLERANCE): { soloMedian: number; concurrentMedian: number; ratio: number; within: boolean } {
  const soloMedian = median(solo);
  const concurrentMedian = median(concurrent);
  const ratio = concurrentMedian / soloMedian;
  return { soloMedian, concurrentMedian, ratio, within: Math.abs(ratio - 1) <= tolerance };
}

// ---- the profile mode -------------------------------------------------------------------------------------

export interface ProfileResult {
  language: string;
  input: string;
  bytes: number;
  cpu?: { ms: number; files: string[]; top: Top[] };
  alloc?: { ms: number; files: string[]; top: Top[]; stats: Record<string, unknown> };
}

export interface ProfileReport {
  schema: 6;
  kind: "profile";
  createdAt: string;
  note: string;
  timedRegion: string;
  options: { languages: string[]; sizesMb: number[]; top: number; profileDir: string };
  environment: Environment;
  concurrency: Concurrency;
  results: ProfileResult[];
  problems: Problem[];
}

const PROFILE_NOTE =
  "Profile runs are slower than benchmark runs (a profiler is active) and are never a baseline and never feed a comparison. The ms of a profile run is the time with the profiler on.";

const UNIT: Record<string, number> = { "": 1, B: 1, kB: 1024, MB: MB, GB: MB * 1024, us: 0.001, µs: 0.001, ms: 1, s: 1000, m: 60000 };

/** The rows of `go tool pprof -top`. The CPU flat time is in ms. The allocation flat size is in bytes. */
export function parsePprofTop(output: string, kind: "cpu" | "alloc", top: number): Top[] {
  const lines = output.split("\n");
  const at = lines.findIndex((l) => /^\s*flat\s+flat%/.test(l));
  if (at < 0) return [];
  const rows: Top[] = [];
  for (const line of lines.slice(at + 1)) {
    const m = /^\s*(\S+?)([a-zA-Zµ]*)\s+([\d.]+)%\s+[\d.]+%\s+\S+\s+[\d.]+%\s+(.*)$/.exec(line);
    if (m === null) continue;
    const value = Number(m[1]) * (UNIT[m[2]] ?? Number.NaN);
    if (!Number.isFinite(value)) continue;
    const unwrapped = m[4].replace(/\s*\(inline\)$/, "");
    const name = unwrapped.startsWith(`${EVALUATOR_GO_MODULE}/`) ? unwrapped.slice(EVALUATOR_GO_MODULE.length + 1) : unwrapped;
    rows.push(kind === "cpu" ? { name, selfMs: value, selfPct: Number(m[3]) } : { name, bytes: value, selfPct: Number(m[3]) });
    if (rows.length === top) break;
  }
  return rows;
}

/** The top rows of a Go profile, by `go tool pprof`. */
function goTop(kind: "cpu" | "alloc", files: string[], top: number, run: Runner): Top[] {
  const args = kind === "cpu" ? ["tool", "pprof", "-top", `-nodecount=${top}`, files[0]] : ["tool", "pprof", "-sample_index=alloc_space", "-base", files[1], "-top", `-nodecount=${top}`, files[0]];
  const r = run("go", args, undefined, { GOTOOLCHAIN: "local", GOWORK: "off" });
  if (r.status !== 0) throw new Error(`go tool pprof failed:\n${r.out.slice(-1000).trimEnd()}`);
  return parsePprofTop(r.out, kind, top);
}

/** Writes a CPU profile and an allocation profile of all six calls. Each process verifies the result first: a wrong result writes no profile. */
export async function profileInput(
  language: Language,
  spec: InputSpec,
  run: ProcessRunner,
  outDir: string,
  top: number,
  pprof: Runner = realRunner,
): Promise<{ result?: ProfileResult; problems: Problem[] }> {
  const { input } = spec;
  // The processes run in a scratch directory, so the directory of the profiles is absolute.
  outDir = path.resolve(outDir);
  const name = `${language}-${safe(input.id)}`;
  let cpu: Reply;
  let alloc: Reply;
  try {
    fs.mkdirSync(outDir, { recursive: true });
    cpu = await run(input.input, { mode: "profile-cpu", expectedFile: spec.expectedFile, outDir, name, top });
    alloc = await run(input.input, { mode: "profile-alloc", expectedFile: spec.expectedFile, outDir, name, top });
  } catch (error) {
    if (error instanceof WrongResultError) {
      return { problems: error.details.map((d) => ({ language, input: input.id, message: `wrong result, no profile written: ${d}` })) };
    }
    throw error;
  }
  const cpuFiles = cpu.files ?? [];
  const allocFiles = alloc.files ?? [];
  const cpuTop = language === "go" ? goTop("cpu", cpuFiles, top, pprof) : (cpu.top ?? []);
  const allocTop = language === "go" ? goTop("alloc", allocFiles, top, pprof) : (alloc.top ?? []);
  const stats: Record<string, unknown> = { ...alloc };
  for (const key of ["mode", "entry", "ms", "failureCount", "files", "top"]) delete stats[key];
  return {
    result: {
      language,
      input: input.id,
      bytes: spec.bytes,
      cpu: { ms: cpu.ms ?? Number.NaN, files: cpuFiles, top: cpuTop },
      alloc: { ms: alloc.ms ?? Number.NaN, files: allocFiles, top: allocTop, stats },
    },
    problems: [],
  };
}

export function renderProfile(report: ProfileReport): string {
  const lines = [
    `Evaluator profile (not a baseline): top ${report.options.top} by self time and by allocated bytes, calls of Api.Check, Api.CheckCardinality, Api.CheckIsUnique, Api.CheckIndexes, Api.CheckExpect and Api.CheckMatches together.`,
    PROFILE_NOTE,
    ...environmentLines(report.environment, report.concurrency),
  ];
  for (const r of report.results) {
    lines.push("", `== ${r.language}: ${r.input} (${fmtSize(r.bytes)}) ==`);
    if (r.cpu) {
      lines.push(`CPU profile, self time (run with the profiler: ${fmtMs(r.cpu.ms)} ms)`);
      lines.push(renderTable(["self ms", "self %", "function"], r.cpu.top.map((t) => [fmtMs(t.selfMs ?? 0), (t.selfPct ?? 0).toFixed(1), t.name]), [2]));
      lines.push(...r.cpu.files.map((f) => `  file: ${f}`));
    }
    if (r.alloc) {
      lines.push(`Allocation profile (run with the profiler: ${fmtMs(r.alloc.ms)} ms)`);
      lines.push(`  ${allocStatsLine(r.language, r.alloc.stats)}`);
      lines.push(renderTable(["MB", "allocation site"], r.alloc.top.map((t) => [fmtMb(t.bytes ?? 0), t.name]), [1]));
      lines.push(...r.alloc.files.map((f) => `  file: ${f}`));
    }
  }
  if (report.problems.length > 0) {
    lines.push("", "Problems:");
    for (const p of report.problems) lines.push(`  ${p.language}${p.input ? `: ${p.input}` : ""}: ${p.message}`);
  }
  return lines.join("\n");
}

function allocStatsLine(language: string, stats: Record<string, unknown>): string {
  const num = (o: unknown, k: string) => ((o as Record<string, number> | undefined)?.[k] ?? Number.NaN);
  switch (language) {
    case "javascript":
      return `V8 heap in use ${fmtMb(num(stats.before, "usedHeapBytes"))} -> ${fmtMb(num(stats.after, "usedHeapBytes"))} MB, malloced peak ${fmtMb(num(stats.after, "peakMallocedBytes"))} MB, peak RSS ${fmtMb(Number(stats.peakRssBytes))} MB; sampled sites include allocations that were freed`;
    case "python": {
      const steps = (stats.steps as Array<{ name: string; tracedBytes: number; tracedPeakBytes: number }> | undefined) ?? [];
      const peak = Math.max(0, ...steps.map((s) => s.tracedPeakBytes));
      return `tracemalloc peak ${fmtMb(peak)} MB, after each step: ${steps.map((s) => `${s.name} ${fmtMb(s.tracedBytes)}`).join(", ")}; peak RSS ${fmtMb(Number(stats.peakRssBytes))} MB; sites are live memory after the table build`;
    }
    default:
      return `allocated ${fmtMb(num(stats.memStats, "totalAllocBytes"))} MB in ${num(stats.memStats, "mallocs")} allocations, ${num(stats.memStats, "gcCycles")} GC cycles, GC pause ${(num(stats.memStats, "gcPauseTotalNs") / 1e6).toFixed(1)} ms, peak RSS ${fmtMb(Number(stats.peakRssBytes))} MB`;
  }
}

// ---- the command line -------------------------------------------------------------------------------------

/** The configuration of an argument list, or the line that says what is wrong. */
export function parseArgs(argv: string[]): Config | string {
  const flags = new Set(["--tier", "--languages", "--sizes", "--corpus", "--samples", "--repeats", "--jobs", "--rounds", "--against", "--output", "--profile-dir", "--top", "--root"]);
  const switches = new Set(["--no-phases", "--no-memory", "--profile", "--interference", "--self-test"]);
  const values = new Map<string, string>();
  const on = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (switches.has(a)) on.add(a);
    else if (flags.has(a)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) return `${a} needs a value`;
      values.set(a, v);
    } else return `unknown argument: ${a}`;
  }
  const integer = (name: string, dflt: number, min: number): number | string => {
    const v = values.get(name);
    if (v === undefined) return dflt;
    const n = Number(v);
    return Number.isInteger(n) && n >= min ? n : `${name} must be an integer of at least ${min}, not ${v}`;
  };
  const profile = on.has("--profile");
  const against = values.get("--against");
  const interference = on.has("--interference");
  if ([profile, against !== undefined, interference].filter(Boolean).length > 1) return "--profile, --against and --interference cannot be combined";

  const tier = (values.get("--tier") ?? "quick") as Tier;
  if (!TIERS.includes(tier)) return `--tier must be quick or full, not ${values.get("--tier")}`;
  if (against !== undefined && tier !== "quick") return "--against runs the quick tier; it takes no --tier full";
  const numbers = {
    samples: integer("--samples", against !== undefined ? DEFAULT_AGAINST_SAMPLES : DEFAULT_SAMPLES, 1),
    repeats: integer("--repeats", DEFAULT_REPEATS, 1),
    jobs: integer("--jobs", DEFAULT_JOBS, 1),
    rounds: integer("--rounds", DEFAULT_ROUNDS, 1),
    top: integer("--top", DEFAULT_TOP, 1),
  };
  for (const v of Object.values(numbers)) if (typeof v === "string") return v;

  let languages: Language[] = [...LANGUAGES];
  const l = values.get("--languages");
  if (l !== undefined) {
    const names = l.split(",").filter((x) => x !== "");
    const bad = names.filter((n) => !(LANGUAGES as readonly string[]).includes(n));
    if (bad.length > 0 || names.length === 0) return `--languages: unknown language ${bad.join(", ") || l}; the languages are ${LANGUAGES.join(", ")}`;
    languages = LANGUAGES.filter((x) => names.includes(x));
  }

  let sizes = TIER_SIZES[tier];
  const s = values.get("--sizes");
  if (s !== undefined) {
    if (s === "none") sizes = [];
    else {
      const parsed = s.split(",").map(Number);
      if (parsed.some((n) => !Number.isFinite(n) || n <= 0)) return `--sizes must be a list of sizes in MB, or none, not ${s}`;
      sizes = parsed;
    }
  }

  let corpus: Config["corpus"] = profile || interference ? "none" : "all";
  const c = values.get("--corpus");
  if (c !== undefined) corpus = c === "all" || c === "none" ? c : c.split(",").filter((x) => x !== "");

  return {
    tier,
    languages,
    sizes,
    corpus,
    samples: numbers.samples as number,
    repeats: numbers.repeats as number,
    jobs: numbers.jobs as number,
    phases: !on.has("--no-phases"),
    memory: !on.has("--no-memory") && against === undefined,
    against,
    rounds: numbers.rounds as number,
    profile,
    interference,
    profileDir: values.get("--profile-dir") ?? DEFAULT_PROFILE_DIR,
    output: values.get("--output") ?? (profile ? DEFAULT_PROFILE_OUTPUT : against !== undefined ? DEFAULT_AGAINST_OUTPUT : interference ? DEFAULT_INTERFERENCE_OUTPUT : DEFAULT_OUTPUT),
    root: values.get("--root") ?? EVALUATOR_DIR,
    top: numbers.top as number,
  };
}

/** The corpus inputs that the configuration selects. */
export function selectCorpus(inputs: Input[], corpus: Config["corpus"]): Input[] {
  if (corpus === "all") return inputs;
  if (corpus === "none") return [];
  return inputs.filter((i) => corpus.some((part) => i.id.includes(part)));
}

const USAGE = [
  "Usage: tsx scripts/bench-evaluator.ts [--tier quick|full] [--sizes N,N|none] [--samples N] [--repeats N] [--languages L,L] [--jobs N]",
  "                                       [--corpus all|none|PART,PART] [--no-phases] [--no-memory] [--output FILE] [--root DIR]",
  "                                       [--against REF [--rounds N]] [--profile [--profile-dir DIR] [--top N]] [--interference] | --self-test",
];

interface Work {
  specs: InputSpec[];
  corpus: CorpusSpec | undefined;
}

/** Builds the generated documents and the files that the programs read. */
function prepareWork(config: Config, scratch: string): Work {
  const ids = kindIds();
  const dir = path.join(scratch, "inputs");
  const sized = buildSized(scratch, config.sizes);
  const specs = sized.map((s) => writeInputSpec(dir, s.input, ids));
  const corpusInputs = selectCorpus(inputSet(), config.corpus);
  return { specs, corpus: corpusInputs.length > 0 ? writeCorpusSpec(dir, corpusInputs, ids) : undefined };
}

const log = (line: string) => console.error(`[${new Date().toISOString().slice(11, 19)}] ${line}`);

async function runBenchmark(config: Config, scratch: string, work: Work): Promise<number> {
  const phases: PhasesMode = config.phases ? "require" : "off";
  const programs = new Map<Language, Program>();
  const problems: Problem[] = [];
  for (const language of config.languages) {
    try {
      const dir = path.join(scratch, language);
      fs.mkdirSync(dir);
      programs.set(language, prepareProgram(language, config.root, dir, phases));
    } catch (error) {
      problems.push({ language, message: (error as Error).message });
    }
  }
  const options: Options = { samples: config.samples, repeats: config.repeats, phases, memory: config.memory };
  const startedAt = Date.now();
  const loadStart = os.loadavg();
  const results = await pool(
    [...programs].map(([language, program]) => () => benchLanguage(language, work.specs, work.corpus, program.run, options, log)),
    config.jobs,
  );
  const concurrency = concurrencyOf(config.jobs, loadStart, startedAt);
  const rows = results.flatMap((r) => r.rows);
  problems.push(...results.flatMap((r) => r.problems));
  const report = buildReport(config, environment(), concurrency, work.specs, work.corpus, rows, problems);
  writeJson(config.output, report);
  console.log(renderReport(report));
  console.log(`\nJSON: ${config.output}`);
  return finish(problems);
}

async function runComparison(config: Config, scratch: string, work: Work): Promise<number> {
  const ref = config.against as string;
  const refRoot = extractRef(ref, path.join(scratch, "ref"));
  const refCommit = text(realRunner, "git", ["rev-parse", `${ref}^{commit}`]);
  // The reference may lack an internal step, and then its phases are skipped. The current tree may not: a missing step there is an error.
  const phases = { reference: (config.phases ? "optional" : "off") as PhasesMode, current: (config.phases ? "require" : "off") as PhasesMode };
  const problems: Problem[] = [];
  const sides = new Map<Language, { reference: Program; current: Program }>();
  // A reference without Api.CheckIsUnique, Api.CheckIndexes, Api.CheckExpect or Api.CheckMatches cannot run that entry point. Then neither side runs it, and
  // the comparison covers the other entry points only: no row of the missing entry point, no combined row and no corpus loop.
  const withUnique = new Map<Language, boolean>();
  const withIndexes = new Map<Language, boolean>();
  const withExpect = new Map<Language, boolean>();
  const withMatches = new Map<Language, boolean>();
  const uniqueNotes: string[] = [];
  for (const language of config.languages) {
    try {
      const dir = path.join(scratch, language);
      const unique = uniqueAvailable(language, refRoot);
      const indexes = indexesAvailable(language, refRoot);
      const expect = expectAvailable(language, refRoot);
      withUnique.set(language, unique);
      withIndexes.set(language, indexes);
      const matches = matchesAvailable(language, refRoot);
      withExpect.set(language, expect);
      withMatches.set(language, matches);
      if (!unique) uniqueNotes.push(`${language}: ${ref} has no Api.CheckIsUnique, so the is-unique entry point, the combined call and the corpus loop are not compared`);
      if (!indexes) uniqueNotes.push(`${language}: ${ref} has no Api.CheckIndexes, so the index entry point, the combined call and the corpus loop are not compared`);
      if (!expect) uniqueNotes.push(`${language}: ${ref} has no Api.CheckExpect, so the expect entry point, the combined call and the corpus loop are not compared`);
      if (!matches) uniqueNotes.push(`${language}: ${ref} has no Api.CheckMatches, so the matches entry point, the combined call and the corpus loop are not compared`);
      sides.set(language, {
        reference: prepareProgram(language, refRoot, sub(dir, "reference"), phases.reference, realRunner, spawnAsync, unique, indexes, expect, matches),
        current: prepareProgram(language, config.root, sub(dir, "current"), phases.current, realRunner, spawnAsync, unique, indexes, expect, matches),
      });
    } catch (error) {
      problems.push({ language, message: (error as Error).message });
    }
  }
  const startedAt = Date.now();
  const loadStart = os.loadavg();
  const refRuns: Row[][] = Array.from({ length: config.rounds }, () => []);
  const curRuns: Row[][] = Array.from({ length: config.rounds }, () => []);
  const results = await pool(
    [...sides].map(([language, side]) => async () => {
      const own: Problem[] = [];
      // The order of one language: reference, current, reference, current, ...
      for (let round = 0; round < config.rounds; round++) {
        for (const which of ["reference", "current"] as const) {
          const unique = withUnique.get(language) === true;
          const indexes = withIndexes.get(language) === true;
          const expect = withExpect.get(language) === true;
          const matches = withMatches.get(language) === true;
          const o: Options = { samples: config.samples, repeats: config.repeats, phases: phases[which], memory: false, unique, indexes, expect, matches };
          const r = await benchLanguage(language, work.specs, unique && indexes && expect && matches ? work.corpus : undefined, side[which].run, o, (line) => log(`${which} round ${round + 1}: ${line}`));
          (which === "reference" ? refRuns : curRuns)[round].push(...r.rows);
          own.push(...r.problems.map((p) => ({ ...p, message: `${which}: ${p.message}` })));
        }
      }
      return own;
    }),
    config.jobs,
  );
  problems.push(...results.flat());
  const concurrency = concurrencyOf(config.jobs, loadStart, startedAt);
  const compared = compareRuns(refRuns, curRuns);
  const ratios = compared.ratios;
  const notes = [...uniqueNotes, ...compared.notes];
  const base = buildReport(config, environment(), concurrency, work.specs, work.corpus, [], []);
  const report: ComparisonReport = {
    schema: 6,
    kind: "comparison",
    tier: config.tier,
    createdAt: base.createdAt,
    timedRegion: TIMED_REGION,
    ref: { name: ref, commit: refCommit },
    rounds: config.rounds,
    spreadThreshold: SPREAD_THRESHOLD,
    options: base.options,
    environment: base.environment,
    concurrency,
    ratios,
    notes,
    runs: { reference: refRuns, current: curRuns },
    problems,
  };
  writeJson(config.output, report);
  console.log(renderComparison(report));
  console.log(`\nJSON: ${config.output}`);
  return finish(problems);
}

async function runProfile(config: Config, scratch: string, work: Work): Promise<number> {
  const problems: Problem[] = [];
  // The default document is the largest one of the sizes.
  const largest = work.specs.reduce<InputSpec | undefined>((a, b) => (a === undefined || b.bytes > a.bytes ? b : a), undefined);
  if (largest === undefined) {
    console.error("--profile needs a generated document: --sizes none gives none");
    return 2;
  }
  const startedAt = Date.now();
  const loadStart = os.loadavg();
  const tasks = config.languages.map((language) => async () => {
    try {
      const dir = path.join(scratch, language);
      fs.mkdirSync(dir);
      const program = prepareProgram(language, config.root, dir, "off");
      log(`${language}: profile ${largest.input.id}`);
      return await profileInput(language, largest, program.run, config.profileDir, config.top);
    } catch (error) {
      return { problems: [{ language, input: largest.input.id, message: (error as Error).message }] };
    }
  });
  const results = await pool(tasks, config.jobs);
  problems.push(...results.flatMap((r) => r.problems));
  const report: ProfileReport = {
    schema: 6,
    kind: "profile",
    createdAt: new Date().toISOString(),
    note: PROFILE_NOTE,
    timedRegion: TIMED_REGION,
    options: { languages: config.languages, sizesMb: config.sizes, top: config.top, profileDir: config.profileDir },
    environment: environment(),
    concurrency: concurrencyOf(config.jobs, loadStart, startedAt),
    results: results.flatMap((r) => (r.result ? [r.result] : [])),
    problems,
  };
  writeJson(config.output, report);
  console.log(renderProfile(report));
  console.log(`\nJSON: ${config.output}`);
  return finish(problems);
}

export interface InterferenceReport {
  schema: 6;
  kind: "interference";
  createdAt: string;
  document: string;
  rounds: number;
  samples: number;
  note: string;
  soloSamplesMs: number[][];
  concurrentSamplesMs: number[][];
  verdict: ReturnType<typeof interferenceVerdict>;
  toleranceShare: number;
  environment: Environment;
  problems: Problem[];
}

/**
 * The interference test: the combined call of JavaScript on the first size, alone and then while the Python and Go
 * programs time the same document in a loop at the same time, in turn, `--rounds` times (default 3 here).
 */
async function runInterference(config: Config, scratch: string, work: Work): Promise<number> {
  const spec = work.specs[0];
  if (spec === undefined) {
    console.error("--interference needs a generated document: --sizes none gives none");
    return 2;
  }
  const rounds = config.rounds === DEFAULT_ROUNDS ? 3 : config.rounds;
  const make = (language: Language) => {
    const dir = path.join(scratch, language);
    fs.mkdirSync(dir);
    return prepareProgram(language, config.root, dir, "off");
  };
  const js = make("javascript");
  const background = [make("python"), make("go")];
  const solo: number[][] = [];
  const concurrent: number[][] = [];
  const problems: Problem[] = [];
  const timeJs = async () => {
    const reply = await js.run(spec.input.input, { mode: "time", entries: ["all"], samples: config.samples, phases: "off", expectedFile: spec.expectedFile });
    return finiteList(reply.samples?.all, config.samples, "combined samples");
  };
  for (let round = 0; round < rounds; round++) {
    log(`interference: round ${round + 1}: javascript alone`);
    solo.push(await timeJs());
    log(`interference: round ${round + 1}: javascript with python and go`);
    // The background programs time the document in a loop and are stopped when JavaScript is done. They get a head start,
    // so that their timed calls overlap the timed calls of JavaScript.
    const stop = new AbortController();
    const running = background.map((p) =>
      p.run(spec.input.input, { mode: "time", entries: ["all"], samples: 100000, phases: "off", expectedFile: spec.expectedFile, signal: stop.signal }).then(
        () => "the program finished before JavaScript did, so the overlap is incomplete",
        (error: Error) => (stop.signal.aborted ? null : error.message),
      ),
    );
    await new Promise((resolve) => setTimeout(resolve, HEAD_START_MS));
    concurrent.push(await timeJs());
    stop.abort();
    for (const state of await Promise.all(running)) if (state !== null) problems.push({ language: "background", message: state });
  }
  const verdict = interferenceVerdict(solo.flat(), concurrent.flat());
  const report: InterferenceReport = {
    schema: 6,
    kind: "interference",
    createdAt: new Date().toISOString(),
    document: spec.input.id,
    rounds,
    samples: config.samples,
    note: `JavaScript combined call (Api.Check + Api.CheckCardinality + Api.CheckIsUnique + Api.CheckIndexes + Api.CheckExpect + Api.CheckMatches) alone and with the Python and Go programs timing the same document at the same time. Within ${INTERFERENCE_TOLERANCE * 100}%: ${verdict.within}.`,
    soloSamplesMs: solo,
    concurrentSamplesMs: concurrent,
    verdict,
    toleranceShare: INTERFERENCE_TOLERANCE,
    environment: environment(),
    problems,
  };
  writeJson(config.output, report);
  console.log(renderInterference(report));
  console.log(`\nJSON: ${config.output}`);
  return finish(problems);
}

/** The head start of the programs in the background, in ms. The Python program needs a few seconds to load the document. */
const HEAD_START_MS = 8000;

function renderInterference(report: InterferenceReport): string {
  const rows = (name: string, lists: number[][]) => lists.map((l, i) => [name, String(i + 1), l.map(fmtMs).join(" / "), fmtMs(median(l))]);
  return [
    `Interference test on ${report.document}: ${report.note}`,
    renderTable(["condition", "round", "samples ms", "round median ms"], rows("alone", report.soloSamplesMs).flatMap((r, i) => [r, rows("with python and go", report.concurrentSamplesMs)[i]]), [0]),
    `median alone ${fmtMs(report.verdict.soloMedian)} ms, with the others ${fmtMs(report.verdict.concurrentMedian)} ms, ratio ${report.verdict.ratio.toFixed(3)}: ${report.verdict.within ? "within" : "not within"} ${INTERFERENCE_TOLERANCE * 100}%`,
    ...(report.problems.length > 0 ? ["Problems:", ...report.problems.map((p) => `  ${p.language}: ${p.message}`)] : []),
  ].join("\n");
}

export function sub(parent: string, name: string): string {
  const dir = path.join(parent, name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function finish(problems: Problem[]): number {
  if (problems.length > 0) {
    console.error(`evaluator bench: ${problems.length} problems`);
    return 1;
  }
  return 0;
}

async function main(argv: string[]): Promise<number> {
  if (argv.includes("--self-test")) return selfTest();
  const config = parseArgs(argv);
  if (typeof config === "string") {
    console.error(config);
    for (const line of USAGE) console.error(line);
    return 2;
  }
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-bench-"));
  try {
    const work = prepareWork(config, scratch);
    if (work.specs.length === 0 && work.corpus === undefined) {
      console.error("no input: --corpus none and --sizes none");
      return 2;
    }
    if (config.interference) return await runInterference(config, scratch, work);
    if (config.profile) return await runProfile(config, scratch, work);
    if (config.against !== undefined) return await runComparison(config, scratch, work);
    return await runBenchmark(config, scratch, work);
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

// ---- the self-test ----------------------------------------------------------------------------------------

/** A fixture process runner. It gives plausible replies and records the requests. The times come from a counter. */
function fixtureRunner(
  calls: Array<{ doc: string; request: Request }>,
  change: (reply: Reply, request: Request) => Reply = (r) => r,
  documents = 3,
): ProcessRunner {
  let n = 0;
  const counts: Record<Entry, number> = { check: 4, cardinality: 2, unique: 3, indexes: 5, expect: 6, matches: 7, all: 27 };
  return async (doc, request) => {
    calls.push({ doc, request });
    n++;
    const entries = request.entries ?? entriesOf(request.unique !== false, request.indexes !== false, request.expect !== false, request.matches !== false);
    const repeats = request.repeats ?? DEFAULT_REPEATS;
    let reply: Reply;
    switch (request.mode) {
      case "time": {
        // check: 10 + n, cardinality: 20 + n, unique: 30 + n, indexes: 40 + n, expect: 50 + n, matches: 60 + n, all: 90 + n, so that the combined time is not the sum of the others.
        const base: Record<Entry, number> = { check: 10, cardinality: 20, unique: 30, indexes: 40, expect: 50, matches: 60, all: 90 };
        const samples = Object.fromEntries(entries.map((e) => [e, Array.from({ length: request.samples ?? 1 }, (_, i) => base[e] + n + i)])) as Reply["samples"];
        reply = { mode: "time", counts, coldRunMs: 99, samples };
        if (request.phases === "require" || request.phases === "optional") {
          reply.phases = {
            check: [{ name: "index", ms: 4 }, { name: "targets", ms: 5 }, { name: "table", ms: 1 }, { name: "failures", ms: 1 }],
            cardinality: [{ name: "card-index", ms: 2 }, { name: "card-failures", ms: 1 }],
            ...(request.unique === false ? {} : { unique: [{ name: "unique-index", ms: 3 }, { name: "unique-failures", ms: 1 }] }),
            ...(request.indexes === false ? {} : { indexes: [{ name: "indexes-index", ms: 2 }, { name: "indexes-names", ms: 6 }] }),
            ...(request.expect === false ? {} : { expect: [{ name: "expect-index", ms: 2 }, { name: "expect-failures", ms: 5 }] }),
            ...(request.matches === false ? {} : { matches: [{ name: "matches-index", ms: 2 }, { name: "matches-failures", ms: 4 }] }),
          };
        }
        break;
      }
      case "memory":
        reply = { mode: "memory", entry: request.entry, failureCount: counts[request.entry as Entry], memory: { rssBeforeBytes: 50 * MB, peakRssBeforeBytes: 60 * MB, peakRssBytes: 80 * MB } };
        break;
      case "corpus": {
        const totals = Array.from({ length: repeats }, (_, i) => 100 + i);
        const perDocument = Array.from({ length: documents }, (_, d) => Array.from({ length: repeats }, (_, i) => d + 1 + i));
        reply = { mode: "corpus", documents, totals, perDocument };
        break;
      }
      default:
        reply = { mode: request.mode, files: [], top: [], ms: 1 };
    }
    return change(reply, request);
  };
}

/** A copy of the evaluator of a language in which one internal step has another name everywhere, so that the evaluator still works and the step is missing. */
function renamedStepRoot(tmp: string, language: Language, ...steps: string[]): string {
  const root = path.join(tmp, `renamed-${language}-${steps.join("-")}`);
  copyTree(path.join(EVALUATOR_DIR, language), path.join(root, language));
  for (const step of steps) {
    let changed = 0;
    for (const rel of fs.readdirSync(path.join(root, language), { recursive: true, encoding: "utf8" })) {
      const file = path.join(root, language, rel);
      if (!fs.statSync(file).isFile() || !/\.(js|py|go)$/.test(file)) continue;
      const source = fs.readFileSync(file, "utf8");
      const renamed = source.split(`${step}(`).join(`${step}Renamed(`);
      if (renamed !== source) changed++;
      fs.writeFileSync(file, renamed);
    }
    if (changed === 0) throw new Error(`${language}: the rename of ${step} changed nothing`);
  }
  return root;
}

/** The names that an evaluator without the is-unique entry point lacks, as the evaluator of a ref before the is-unique kind does. */
const NO_UNIQUE = ["CheckIsUnique", "BuildKeyField", "BuildUniqEntry", "UniqEntryFailuresI", "UniqAsEntry"];
/** The names that an evaluator without the index entry point lacks, as the evaluator of origin/main does. */
const NO_INDEXES = ["CheckIndexes", "BuildIndexEntry", "BuildHasKeyEntry", "ProcessAllNamesI", "IndexAsEntry", "HasKeyAsEntry"];
/** The names that an evaluator without the expect entry point lacks, as the evaluator of origin/main does. */
const NO_EXPECT = ["CheckExpect", "BuildExpectEntry", "ExpectEntryFailuresI", "ExpectAsEntry"];
/** The names that an evaluator without the matches entry point lacks, as the evaluator of origin/main does. */
const NO_MATCHES = ["CheckMatches", "BuildMatchesEntry", "MatchesEntryFailuresI", "MatchesAsEntry"];

const wrong = (): ProcessRunner => async (_doc, request) => {
  if (request.mode === "time" || request.mode === "corpus" || request.mode.startsWith("profile")) throw new WrongResultError("python", ["document: allowed-values: expected 4 failures, got 5; missing []; unexpected [\"x\"]"]);
  throw new Error("a process ran after a wrong result");
};

async function selfTest(): Promise<number> {
  const inputs = inputSet();
  const ids = kindIds();
  const failing = inputs.find((i) => i.expected.some((p) => ids.cardinality.has(p.split("\t")[0]))) ?? inputs.find((i) => i.expected.length > 0)!;
  const spec: InputSpec = { input: failing, bytes: fs.statSync(failing.input).size, expectedFile: "unused.json" };
  const other = inputs.find((i) => i.id !== failing.id)!;
  const corpus: CorpusSpec = { inputsFile: "unused.json", ids: ["a", "b", "c"], bytes: 30 };
  const o: Options = { samples: 3, repeats: 4, phases: "require", memory: true };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-bench-test-"));
  const text = (lines: string[]) => lines.join("\n      ");
  const problemsText = (r: Outcome) => text(r.problems.map((p) => p.message));
  const row = (language: string, entry: Entry, samples: number[], extra: Partial<Row> = {}): Row => ({ ...rowOf(language, "large-1mb", "large", 1000, entry, samples), ...extra });
  const phase = (name: string, ms: number): PhaseRow => ({ name, samples: [ms], median: ms });
  const quick = { tier: "quick" as const, samples: 3, repeats: 4, phases: true, memory: true, languages: ["python" as Language], sizes: [1], corpus: "all" as const };
  const loads = concurrencyOf(1, [1, 2, 3], Date.now() - 5000, [2, 3, 4]);

  // The real programs run on a small generated document and on the first corpus documents.
  const small = buildSized(tmp, [0.1])[0];
  const smallSpec = writeInputSpec(path.join(tmp, "inputs"), small.input, ids);
  const corpusDocs = inputs.slice(0, 3);
  const realCorpus = writeCorpusSpec(path.join(tmp, "inputs"), corpusDocs, ids);
  const jsProgram = (name: string, phases: PhasesMode = "require", root = EVALUATOR_DIR, unique = true, indexes = true, expect = true, matches = true) =>
    prepareProgram("javascript", root, sub(tmp, name), phases, realRunner, spawnAsync, unique, indexes, expect, matches);

  const cases: Array<[string, () => Promise<boolean | string> | boolean | string]> = [
    ["the median of an odd and of an even number of samples", () => median([3, 1, 2]) === 2 && median([4, 1, 3, 2]) === 2.5 && median([7]) === 7],
    ["the summary holds the median, the minimum and the maximum", () => {
      const s = summarize([30, 10, 20, 100, 40]);
      return (s.median === 30 && s.min === 10 && s.max === 100) || JSON.stringify(s);
    }],
    ["the first sample is flagged when it is 20% away from the median of the others, and with at least 3 samples only", () => {
      const slow = firstSampleGap([150, 100, 100]);
      const fast = firstSampleGap([70, 100, 100]);
      const calm = firstSampleGap([110, 100, 100]);
      return (slow.flagged && fast.flagged && !calm.flagged && slow.ratio === 1.5 && !firstSampleGap([500, 100]).flagged && firstSampleGap([500, 100]).ratio === null) || JSON.stringify([slow, fast, calm]);
    }],
    ["the spread is (max - min) / median of the round medians, and unknown for one round", () => {
      return (spread([100, 110]) === 10 / 105 && spread([100]) === null && spread([5, 5]) === 0) || String(spread([100, 110]));
    }],
    ["a correct fixture gives the samples, the median, the minimum and the maximum of each entry point, and the combined row is its own run", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("python", spec, fixtureRunner(calls), o);
      if (r.problems.length > 0) return problemsText(r);
      const [check, card, unique, , , , all] = r.rows;
      return (r.rows.map((x) => x.entryName).join() === "allowed-values,has-cardinality,is-unique,index and index-has-key,expect,matches,combined" && check.samples.length === 3 && check.median === check.samples[1] && check.min === Math.min(...check.samples) && check.max === Math.max(...check.samples) &&
        all.median > 90 && all.median !== check.median + card.median + unique.median + r.rows[3].median + r.rows[4].median + r.rows[5].median && all.coldRunMs === 99 && check.coldRunMs === undefined && all.bytes === spec.bytes && check.inputKind === "large") || JSON.stringify(r.rows.map((x) => x.samples));
    }],
    ["the process of an input verifies before it times: one time process, then the memory processes", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      await benchInput("go", spec, fixtureRunner(calls), o);
      const modes = calls.map((c) => c.request.mode).join();
      return (modes === "time,memory,memory,memory,memory,memory,memory,memory" && calls[0].request.samples === 3 && calls[0].request.expectedFile === "unused.json") || modes;
    }],
    ["a wrong result is a problem that names the language and the input, and no process times or measures it", async () => {
      const r = await benchLanguage("python", [spec], undefined, wrong(), o);
      return (r.rows.length === 0 && r.problems.length === 1 && r.problems[0].language === "python" && r.problems[0].input === failing.id && r.problems[0].message.startsWith("wrong result, no time reported: document: allowed-values")) || problemsText(r);
    }],
    ["a wrong result of one input does not stop the next input", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const inner = fixtureRunner(calls);
      const run: ProcessRunner = (doc, request) => (doc === failing.input && request.mode === "time" ? wrong()(doc, request) : inner(doc, request));
      const r = await benchLanguage("python", [spec, { input: other, bytes: 1, expectedFile: "x" }], undefined, run, o);
      return (r.problems.length === 1 && r.problems[0].input === failing.id && r.rows.length === 7 && r.rows.every((x) => x.input === other.id)) || `${r.rows.length} rows; ${problemsText(r)}`;
    }],
    ["a time process that gives too few samples is a problem of the input", async () => {
      const r = await benchLanguage("go", [spec], undefined, fixtureRunner([], (reply) => ({ ...reply, samples: { ...reply.samples, check: [1] } })), o);
      return (r.rows.length === 0 && r.problems.length === 1 && r.problems[0].message.includes("allowed-values samples: expected 3 finite numbers")) || problemsText(r);
    }],
    ["the phases of each entry point have a value and a sum, and the combined row has none", async () => {
      const r = await benchInput("python", spec, fixtureRunner([]), o);
      const [check, card, unique, indexes, expect, matches, all] = r.rows;
      return (check.phases!.map((p) => p.name).join() === "index,targets,table,failures" && check.phasesSumMedian === 11 && card.phases!.map((p) => p.name).join() === "card-index,card-failures" && card.phasesSumMedian === 3 &&
        unique.phases!.map((p) => p.name).join() === "unique-index,unique-failures" && unique.phasesSumMedian === 4 &&
        indexes.phases!.map((p) => p.name).join() === "indexes-index,indexes-names" && indexes.phasesSumMedian === 8 &&
        expect.phases!.map((p) => p.name).join() === "expect-index,expect-failures" && expect.phasesSumMedian === 7 &&
        matches.phases!.map((p) => p.name).join() === "matches-index,matches-failures" && matches.phasesSumMedian === 6 && all.phases === undefined) || JSON.stringify([check.phases, card.phases, unique.phases, indexes.phases, expect.phases, matches.phases]);
    }],
    ["a time process that gives no phases of is-unique when it gives phases is a problem of the input", async () => {
      const r = await benchLanguage("go", [spec], undefined, fixtureRunner([], (reply) => (reply.phases ? { ...reply, phases: { check: reply.phases.check, cardinality: reply.phases.cardinality, indexes: reply.phases.indexes, expect: reply.phases.expect, matches: reply.phases.matches } } : reply)), o);
      return (r.rows.length === 0 && r.problems.length === 1 && r.problems[0].message.includes("is-unique: the time process gave bad phases")) || problemsText(r);
    }],
    ["without is-unique, index, expect and matches (a reference that lacks Api.CheckIsUnique) the run has the two entry points, asks the program for --unique off, --indexes off, --expect off and --matches off and has no phases of them", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("go", spec, fixtureRunner(calls), { ...o, unique: false, indexes: false, expect: false, matches: false });
      const asked = calls.every((c) => c.request.unique === false && c.request.indexes === false && c.request.expect === false && c.request.matches === false) && calls.map((c) => c.request.mode).join() === "time,memory,memory";
      return (r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality" && r.rows.every((x) => x.phases !== undefined) && asked) || `${r.rows.map((x) => x.entry)}; ${problemsText(r)}; ${calls.map((c) => c.request.unique)}`;
    }],
    ["without index only (a reference that lacks Api.CheckIndexes) the run has no index and no combined entry point, and asks the program for --indexes off", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("go", spec, fixtureRunner(calls), { ...o, indexes: false });
      const asked = calls.every((c) => c.request.indexes === false && c.request.unique === undefined && c.request.expect === undefined) && calls.map((c) => c.request.mode).join() === "time,memory,memory,memory,memory,memory";
      return (r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,unique,expect,matches" && r.rows.every((x) => x.phases !== undefined) && asked) || `${r.rows.map((x) => x.entry)}; ${problemsText(r)}`;
    }],
    ["without expect only (a reference that lacks Api.CheckExpect, as origin/main) the run has no expect and no combined entry point, and asks the program for --expect off", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("go", spec, fixtureRunner(calls), { ...o, expect: false });
      const asked = calls.every((c) => c.request.expect === false && c.request.unique === undefined && c.request.indexes === undefined) && calls.map((c) => c.request.mode).join() === "time,memory,memory,memory,memory,memory";
      return (r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,unique,indexes,matches" && r.rows.every((x) => x.phases !== undefined) && asked) || `${r.rows.map((x) => x.entry)}; ${problemsText(r)}`;
    }],
    ["without matches only (a reference that lacks Api.CheckMatches, as origin/main) the run has no matches and no combined entry point, and asks the program for --matches off", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("go", spec, fixtureRunner(calls), { ...o, matches: false });
      const asked = calls.every((c) => c.request.matches === false && c.request.unique === undefined && c.request.indexes === undefined && c.request.expect === undefined) && calls.map((c) => c.request.mode).join() === "time,memory,memory,memory,memory,memory";
      return (r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,unique,indexes,expect" && r.rows.every((x) => x.phases !== undefined) && asked) || `${r.rows.map((x) => x.entry)}; ${problemsText(r)}`;
    }],
    ["the entry points of a run: all seven with the four optional kinds, and no combined run without one of them", () => {
      const all = entriesOf(true, true, true, true).join();
      const noUnique = entriesOf(false, true, true, true).join();
      const noIndexes = entriesOf(true, false, true, true).join();
      const noExpect = entriesOf(true, true, false, true).join();
      const noMatches = entriesOf(true, true, true, false).join();
      const none = entriesOf(false, false, false, false).join();
      return (all === "check,cardinality,unique,indexes,expect,matches,all" && noUnique === "check,cardinality,indexes,expect,matches" && noIndexes === "check,cardinality,unique,expect,matches" && noExpect === "check,cardinality,unique,indexes,matches" && noMatches === "check,cardinality,unique,indexes,expect" && none === "check,cardinality") || [all, noUnique, noIndexes, noExpect, noMatches, none].join(" | ");
    }],
    ["the flags of a process: --unique off, --indexes off, --expect off and --matches off only when the request says so", () => {
      const off = flagsOf({ mode: "time", unique: false, indexes: false, expect: false, matches: false }).join(" ");
      const on = flagsOf({ mode: "time", unique: true, indexes: true, expect: true, matches: true }).join(" ");
      const unset = flagsOf({ mode: "time" }).join(" ");
      return (off === "--mode time --unique off --indexes off --expect off --matches off" && on === "--mode time" && unset === "--mode time") || `${off} | ${on} | ${unset}`;
    }],
    ["--no-phases asks for no phase", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("go", spec, fixtureRunner(calls), { ...o, phases: "off" });
      return (r.rows.every((x) => x.phases === undefined) && calls[0].request.phases === "off") || "phases were asked for";
    }],
    ["skipped phases keep the step name on the rows and no phase values", async () => {
      const r = await benchInput("python", spec, fixtureRunner([], (reply) => ({ ...reply, phases: undefined, phasesSkipped: "Impl.TargetsAllI" })), { ...o, phases: "optional" });
      return (r.rows.slice(0, 6).every((x) => x.phasesSkipped === "Impl.TargetsAllI" && x.phases === undefined) && r.rows[6].phasesSkipped === undefined) || JSON.stringify(r.rows[0]);
    }],
    ["the memory of an entry point has the peak, the memory before and the growth, one fresh process each", async () => {
      const r = await benchInput("javascript", spec, fixtureRunner([]), o);
      return r.rows.every((x) => x.memory?.peakRssBytes === 80 * MB && x.memory.rssBeforeBytes === 50 * MB && x.memory.growthBytes === 30 * MB && x.memory.peakRaisedByCall) || JSON.stringify(r.rows[0].memory);
    }],
    ["--no-memory starts no memory process", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchInput("javascript", spec, fixtureRunner(calls), { ...o, memory: false });
      return (calls.length === 1 && r.rows.every((x) => x.memory === undefined)) || String(calls.length);
    }],
    ["a memory process with another number of failures than the verified run is a problem of the input", async () => {
      const r = await benchLanguage("javascript", [spec], undefined, fixtureRunner([], (reply) => (reply.mode === "memory" ? { ...reply, failureCount: 999 } : reply)), o);
      return (r.rows.length === 0 && r.problems.length === 1 && r.problems[0].message.includes("999 failures")) || problemsText(r);
    }],
    ["a missing internal step stops the language with an error that names the step", async () => {
      const run: ProcessRunner = async () => {
        throw new MissingStepError("python", "Impl.BuildTableI");
      };
      const r = await benchLanguage("python", [spec, spec], undefined, run, o);
      return (r.problems.length === 1 && r.problems[0].input === undefined && r.problems[0].message.startsWith("python: the internal step Impl.BuildTableI is missing") && r.rows.length === 0) || problemsText(r);
    }],
    ["the reply of a process: the missing step, the wrong result, a bad exit and no JSON are errors with the details", () => {
      const expect = (status: number, out: string, check: (e: Error) => boolean) => {
        try {
          parseReply("javascript", status, out, "node run.cjs");
        } catch (error) {
          return check(error as Error);
        }
        return false;
      };
      return (
        expect(3, '{"error":"missing-step","step":"Impl.TargetsAllI"}\n', (e) => e instanceof MissingStepError && e.step === "Impl.TargetsAllI" && e.message.includes("javascript")) &&
        expect(4, '{"error":"wrong-result","details":["a","b"]}\n', (e) => e instanceof WrongResultError && e.details.join() === "a,b") &&
        expect(5, '{"error":"unstable-result","details":["x"]}\n', (e) => e.message.includes("unstable-result: x")) &&
        expect(3, "boom", (e) => e.message.includes("exited with 3") && e.message.includes("boom")) &&
        expect(0, "text\n", (e) => e.message.includes("printed no JSON line")) &&
        parseReply("go", 0, 'noise\n{"mode":"time"}\n', "x").mode === "time"
      );
    }],
    ["the corpus runs in one process: one aggregate row for the loop, and the median of each document in the JSON", async () => {
      const calls: Array<{ doc: string; request: Request }> = [];
      const r = await benchCorpus("python", corpus, fixtureRunner(calls), o);
      const loop = r.rows[0];
      return (calls.length === 1 && calls[0].request.mode === "corpus" && calls[0].request.repeats === 4 && r.rows.length === 1 && loop.entry === "all" && loop.input === "corpus" && loop.inputKind === "corpus" && loop.documents === 3 && loop.samples.join() === "100,101,102,103" &&
        loop.median === 101.5 && loop.perDocumentMedianMs?.a === 2.5 && loop.perDocumentMedianMs?.c === 4.5 && loop.bytes === 30) || JSON.stringify(r.rows[0]);
    }],
    ["a wrong corpus document is a problem of the corpus, and no time", async () => {
      const r = await benchLanguage("go", [], corpus, wrong(), o);
      return (r.rows.length === 0 && r.problems.length === 1 && r.problems[0].input === "corpus" && r.problems[0].message.startsWith("wrong result, no time reported")) || problemsText(r);
    }],
    ["a corpus process with times for another number of documents is a problem", async () => {
      const r = await benchLanguage("go", [], corpus, fixtureRunner([], undefined, 2), o);
      return (r.problems.length === 1 && r.problems[0].message.includes("ran 2 documents")) || problemsText(r);
    }],
    ["--jobs: at most N tasks run at the same time, and the results keep the order of the tasks", async () => {
      const maxima: number[] = [];
      const orders: number[][] = [];
      for (const jobs of [1, 2, 3]) {
        let running = 0;
        let max = 0;
        const task = (i: number) => async () => {
          running++;
          max = Math.max(max, running);
          await new Promise((resolve) => setTimeout(resolve, 20 - 5 * i));
          running--;
          return i;
        };
        orders.push(await pool([0, 1, 2, 3].map(task), jobs));
        maxima.push(max);
      }
      return (maxima.join() === "1,2,3" && orders.every((x) => x.join() === "0,1,2,3")) || `${maxima} ${orders.join(";")}`;
    }],
    ["the ratio of --against is current / reference over all samples of all rounds, for each entry point and phase", () => {
      const ref = [[row("go", "check", [100, 100, 100], { phases: [phase("index", 10)] })], [row("go", "check", [100, 100, 100], { phases: [phase("index", 10)] })]];
      const cur = [[row("go", "check", [50, 50, 50], { phases: [phase("index", 15)] })], [row("go", "check", [50, 50, 50], { phases: [phase("index", 15)] })]];
      const { ratios } = compareRuns(ref, cur);
      const total = ratios.find((r) => r.kind === "entry")!;
      const idx = ratios.find((r) => r.phase === "index")!;
      return (ratios.length === 2 && total.ratio === 0.5 && total.refMedian === 100 && total.currentMedian === 50 && !total.untrustworthy && total.refSpread === 0 && idx.ratio === 1.5 && idx.entryName === "allowed-values") || JSON.stringify(ratios);
    }],
    ["the ratio is pooled over the samples of the rounds: the median of 6 samples, not the mean of round medians", () => {
      const ref = [[row("go", "all", [10, 10, 100])], [row("go", "all", [10, 10, 10])]];
      const cur = [[row("go", "all", [20, 20, 20])], [row("go", "all", [20, 20, 20])]];
      const r = compareRuns(ref, cur).ratios[0];
      return (r.refMedian === 10 && r.ratio === 2) || JSON.stringify(r);
    }],
    ["a ratio is marked untrustworthy when the round medians of a side spread by more than the threshold, and for one round", () => {
      const calm = compareRuns([[row("go", "all", [100, 100])], [row("go", "all", [105, 105])]], [[row("go", "all", [90, 90])], [row("go", "all", [90, 90])]]).ratios[0];
      const noisy = compareRuns([[row("go", "all", [100, 100])], [row("go", "all", [150, 150])]], [[row("go", "all", [90, 90])], [row("go", "all", [90, 90])]]).ratios[0];
      const single = compareRuns([[row("go", "all", [100, 100])]], [[row("go", "all", [90, 90])]]).ratios[0];
      return (!calm.untrustworthy && noisy.untrustworthy && noisy.refSpread! > SPREAD_THRESHOLD && single.untrustworthy && single.refSpread === null) || JSON.stringify([calm, noisy, single]);
    }],
    ["a reference that lacks an internal step skips the phase comparison with a note, and keeps the total ratio", () => {
      const ref = [[row("python", "check", [100], { phasesSkipped: "Impl.TargetsAllI" })]];
      const cur = [[row("python", "check", [90], { phases: [phase("index", 1)] })]];
      const r = compareRuns(ref, cur);
      return (r.ratios.length === 1 && r.ratios[0].kind === "entry" && r.notes.length === 1 && r.notes[0].includes("phase comparison skipped, the reference lacks Impl.TargetsAllI")) || JSON.stringify(r);
    }],
    ["a row that one side lacks gets a note and no ratio", () => {
      const r = compareRuns([[row("go", "check", [1]), row("go", "all", [1])]], [[row("go", "check", [1])], [row("go", "cardinality", [1])]]);
      return (r.ratios.length === 1 && r.notes.length === 2) || JSON.stringify(r);
    }],
    ["the JSON report has the tier, the commit, the toolchain, the host, the concurrency, the inputs and the results with their samples", async () => {
      const r = await benchInput("python", spec, fixtureRunner([]), o);
      const c = await benchCorpus("python", corpus, fixtureRunner([]), o);
      const report = JSON.parse(JSON.stringify(buildReport(quick, environment(), loads, [spec], corpus, [...r.rows, ...c.rows], [], "2000-01-01T00:00:00.000Z"))) as Report;
      const e = report.environment;
      const first = report.results[0];
      const ok =
        report.schema === 6 && report.kind === "benchmark" && report.tier === "quick" && report.statistic === "median" && report.timedRegion.includes("Not timed") && report.options.samples === 3 && report.options.repeats === 4 &&
        typeof e.commit === "string" && e.commit.length >= 7 && typeof e.dirty === "boolean" && e.toolchain.node === process.version && typeof e.toolchain.python === "string" && typeof e.toolchain.go === "string" &&
        typeof e.host.os === "string" && typeof e.host.cpuModel === "string" && e.host.cores > 0 && e.host.memoryBytes > 0 &&
        report.concurrency.jobs === 1 && report.concurrency.loadAverageStart.join() === "1,2,3" && report.concurrency.loadAverageEnd.join() === "2,3,4" && report.concurrency.seconds >= 5 &&
        report.inputs.length === 2 && report.inputs[0].id === failing.id && report.inputs[0].bytes > 0 && report.inputs[1].documents === 3 &&
        report.results.length === 8 && first.language === "python" && first.input === failing.id && first.bytes > 0 && first.entry === "check" && first.samples.length === 3 && typeof first.median === "number" && typeof first.min === "number" && typeof first.max === "number" &&
        first.memory!.peakRssBytes > 0 && report.results[7].perDocumentMedianMs !== undefined && report.results[6].entry === "all" && report.results[5].entry === "matches" && report.results[4].entry === "expect" && report.results[3].entry === "indexes" && report.results[2].entry === "unique" && Array.isArray(report.problems);
      return ok || JSON.stringify(report).slice(0, 700);
    }],
    ["the table names the timed region, the entry points, the concurrency, the load averages and the memory columns, and flags a first sample", async () => {
      const calls = fixtureRunner([], (reply) => (reply.mode === "time" ? { ...reply, samples: { ...reply.samples, check: [300, 10, 10] } } : reply));
      const r = await benchInput("python", spec, calls, o);
      const c = await benchCorpus("python", corpus, fixtureRunner([]), o);
      const out = renderReport(buildReport(quick, environment(), loads, [spec], corpus, [...r.rows, ...c.rows], []));
      const ok = out.includes("Not timed: reading and parsing the JSON document") && out.includes("allowed-values (Api.Check)") && out.includes("has-cardinality (Api.CheckCardinality)") && out.includes("is-unique (Api.CheckIsUnique)") &&
        out.includes("index and index-has-key (Api.CheckIndexes)") && out.includes("expect (Api.CheckExpect)") && out.includes("matches (Api.CheckMatches)") && out.includes("combined (Api.Check + Api.CheckCardinality + Api.CheckIsUnique + Api.CheckIndexes + Api.CheckExpect + Api.CheckMatches)") && out.includes("unique-index 3.000") && out.includes("indexes-names 6.000") && out.includes("expect-failures 5.000") && out.includes("matches-failures 4.000") && out.includes("with all six calls on each") &&
        out.includes("peak RSS MB") && out.includes("growth MB") && out.includes("index 4.000") && out.includes("median ms") && out.includes("--jobs 1 (serial)") && out.includes("at the start 1.00 2.00 3.00, at the end 2.00 3.00 4.00") &&
        out.includes("corpus (3 documents, whole loop)") && /300\.0\* \/ 10\.0 \/ 10\.0/.test(out);
      return ok || out;
    }],
    ["the comparison report names the ref, the rounds and the threshold, prints the ratios and warns about a noisy one", () => {
      const ref = [[row("go", "all", [100, 100, 100])], [row("go", "all", [150, 150, 150])]];
      const cur = [[row("go", "all", [90, 90, 90])], [row("go", "all", [90, 90, 90])]];
      const { ratios, notes } = compareRuns(ref, cur);
      const report: ComparisonReport = {
        schema: 6, kind: "comparison", tier: "quick", createdAt: "2000-01-01T00:00:00.000Z", timedRegion: TIMED_REGION, ref: { name: "origin/main", commit: "abcdef0123456789" }, rounds: 2, spreadThreshold: SPREAD_THRESHOLD,
        options: buildReport(quick, environment(), loads, [], undefined, [], []).options, environment: environment(), concurrency: loads, ratios, notes, runs: { reference: ref, current: cur }, problems: [],
      };
      const out = renderComparison(JSON.parse(JSON.stringify(report)));
      return (out.includes("with origin/main (abcdef012345)") && out.includes("ratio") && out.includes("0.720") && /!\s*$/m.test(out) && out.includes("WARNING: 1 of 1 ratios") && out.includes("10.0%")) || out;
    }],
    ["the arguments: the quick tier is the default, the full tier has 5 MB and 10 MB, and the flags override", () => {
      const d = parseArgs([]);
      const f = parseArgs(["--tier", "full"]);
      const q = parseArgs(["--languages", "go,javascript", "--sizes", "1,2", "--corpus", "a,b", "--samples", "5", "--repeats", "2", "--jobs", "3", "--no-phases", "--no-memory", "--output", "x.json"]);
      const p = parseArgs(["--profile"]);
      const a = parseArgs(["--against", "HEAD", "--rounds", "3"]);
      if (typeof d === "string" || typeof f === "string" || typeof q === "string" || typeof p === "string" || typeof a === "string") return "an argument list was refused";
      const ok = d.tier === "quick" && d.samples === 3 && d.repeats === 3 && d.languages.join() === "javascript,python,go" && d.sizes.join() === "1" && d.corpus === "all" && d.phases && d.memory && d.jobs === DEFAULT_JOBS && d.output === DEFAULT_OUTPUT && d.against === undefined &&
        f.tier === "full" && f.sizes.join() === "5,10" && f.samples === 3 &&
        q.languages.join() === "javascript,go" && q.sizes.join() === "1,2" && Array.isArray(q.corpus) && q.corpus.join() === "a,b" && q.samples === 5 && q.repeats === 2 && q.jobs === 3 && !q.phases && !q.memory && q.output === "x.json" &&
        p.profile && p.sizes.join() === "1" && p.corpus === "none" && p.output === DEFAULT_PROFILE_OUTPUT && p.profileDir === DEFAULT_PROFILE_DIR &&
        a.against === "HEAD" && a.rounds === 3 && a.samples === DEFAULT_AGAINST_SAMPLES && !a.memory && a.output === DEFAULT_AGAINST_OUTPUT;
      return ok || JSON.stringify([d, f, q, p, a]);
    }],
    ["the arguments: a bad flag, tier, language, size, count or combination is refused", () => {
      const bad = [["--bogus"], ["--tier", "huge"], ["--languages", "ruby"], ["--sizes", "0"], ["--samples", "0"], ["--jobs", "0"], ["--samples"], ["--top", "x"], ["--against", "HEAD", "--profile"], ["--against", "HEAD", "--tier", "full"]];
      const out = bad.filter((a) => typeof parseArgs(a) !== "string");
      return out.length === 0 || JSON.stringify(out);
    }],
    ["the expected failures split by the kind of the entry, and a failure of another kind is left out", () => {
      const kinds: KindIds = { check: new Set(["a"]), cardinality: new Set(["c"]), unique: new Set(["u"]), indexes: new Set(["i"]), expect: new Set(["e"]), matches: new Set(["m"]) };
      const split = expectedByKind({ id: "x", input: "x", expected: ["c\t$['2']", "a\t$['1']", "u\t$['3']", "a\t$['0']", "z\t$['4']", "i\t$['5']", "e\t$['6']"] }, kinds);
      return (split.check.join("|") === "a\t$['0']|a\t$['1']" && split.cardinality.join("|") === "c\t$['2']" && split.unique.join("|") === "u\t$['3']" && split.indexes.join("|") === "i\t$['5']" && split.expect.join("|") === "e\t$['6']") || JSON.stringify(split);
    }],
    ["the manifest has entries of each of the kinds that the benchmark runs, and no identifier is of two of them", () => {
      const sets = [ids.check, ids.cardinality, ids.unique, ids.indexes, ids.expect, ids.matches];
      const overlap = sets.flatMap((a, i) => sets.slice(i + 1).flatMap((b) => [...a].filter((x) => b.has(x))));
      return (sets.every((x) => x.size > 0) && overlap.length === 0) || JSON.stringify([sets.map((x) => x.size), overlap]);
    }],
    ["the corpus selection by a part of an identifier", () => {
      const part = failing.id.slice(0, 12);
      const picked = selectCorpus(inputs, [part]);
      return (picked.length > 0 && picked.every((i) => i.id.includes(part)) && selectCorpus(inputs, "none").length === 0 && selectCorpus(inputs, "all").length === inputs.length) || `${picked.length}`;
    }],
    ["the verdict of the interference test: within 3% of the solo median or not", () => {
      const within = interferenceVerdict([100, 102, 98], [101, 103, 100]);
      const outside = interferenceVerdict([100, 100, 100], [110, 108, 112]);
      return (within.within && within.soloMedian === 100 && within.concurrentMedian === 101 && !outside.within && outside.ratio === 1.1) || JSON.stringify([within, outside]);
    }],
    ["the sources of evaluator/ define each internal step, and a renamed step is a clear error for each language", () => {
      for (const language of LANGUAGES) checkSteps(language, EVALUATOR_DIR);
      const out: string[] = [];
      for (const language of LANGUAGES) {
        const root = renamedStepRoot(tmp, language, "BuildTableI");
        try {
          prepareProgram(language, root, sub(tmp, `renamed-${language}`), "require");
          out.push(`${language}: no error`);
        } catch (error) {
          if (!(error instanceof MissingStepError) || error.step !== "Impl.BuildTableI" || !error.message.startsWith(`${language}: the internal step Impl.BuildTableI is missing`)) out.push(`${language}: ${(error as Error).message}`);
        }
      }
      return out.length === 0 || text(out);
    }],
    ["the is-unique entry point is available in evaluator/ and not in an evaluator that lacks Api.CheckIsUnique, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        if (!uniqueAvailable(language, EVALUATOR_DIR)) out.push(`${language}: evaluator/ lacks is-unique`);
        if (uniqueAvailable(language, renamedStepRoot(tmp, language, "CheckIsUnique"))) out.push(`${language}: a renamed CheckIsUnique is found`);
        if (uniqueAvailable(language, renamedStepRoot(tmp, language, "UniqAsEntry"))) out.push(`${language}: a renamed UniqAsEntry is found`);
      }
      return out.length === 0 || text(out);
    }],
    ["the index entry point is available in evaluator/ and not in an evaluator that lacks Api.CheckIndexes, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        if (!indexesAvailable(language, EVALUATOR_DIR)) out.push(`${language}: evaluator/ lacks index`);
        if (indexesAvailable(language, renamedStepRoot(tmp, language, "CheckIndexes"))) out.push(`${language}: a renamed CheckIndexes is found`);
        if (indexesAvailable(language, renamedStepRoot(tmp, language, "ProcessAllNamesI"))) out.push(`${language}: a renamed ProcessAllNamesI is found`);
        // The is-unique entry point is not the index entry point.
        if (!uniqueAvailable(language, renamedStepRoot(tmp, language, "CheckIndexes"))) out.push(`${language}: a renamed CheckIndexes hides is-unique`);
      }
      return out.length === 0 || text(out);
    }],
    ["the expect entry point is available in evaluator/ and not in an evaluator that lacks Api.CheckExpect, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        if (!expectAvailable(language, EVALUATOR_DIR)) out.push(`${language}: evaluator/ lacks expect`);
        if (expectAvailable(language, renamedStepRoot(tmp, language, "CheckExpect"))) out.push(`${language}: a renamed CheckExpect is found`);
        if (expectAvailable(language, renamedStepRoot(tmp, language, "ExpectEntryFailuresI"))) out.push(`${language}: a renamed ExpectEntryFailuresI is found`);
        // The index entry point is not the expect entry point.
        if (!indexesAvailable(language, renamedStepRoot(tmp, language, "CheckExpect"))) out.push(`${language}: a renamed CheckExpect hides index`);
      }
      return out.length === 0 || text(out);
    }],
    ["the matches entry point is available in evaluator/ and not in an evaluator that lacks Api.CheckMatches, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        if (!matchesAvailable(language, EVALUATOR_DIR)) out.push(`${language}: evaluator/ lacks matches`);
        if (matchesAvailable(language, renamedStepRoot(tmp, language, "CheckMatches"))) out.push(`${language}: a renamed CheckMatches is found`);
        if (matchesAvailable(language, renamedStepRoot(tmp, language, "MatchesEntryFailuresI"))) out.push(`${language}: a renamed MatchesEntryFailuresI is found`);
        // The expect entry point is not the matches entry point.
        if (!expectAvailable(language, renamedStepRoot(tmp, language, "CheckMatches"))) out.push(`${language}: a renamed CheckMatches hides expect`);
      }
      return out.length === 0 || text(out);
    }],
    ["a renamed matches step stops the language with an error that names it, unless the run is without matches, and that program builds, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        const root = renamedStepRoot(tmp, language, "MatchesEntryFailuresI");
        try {
          prepareProgram(language, root, sub(tmp, `renamed-matches-${language}`), "require");
          out.push(`${language}: no error`);
        } catch (error) {
          if (!(error instanceof MissingStepError) || error.step !== "Impl.MatchesEntryFailuresI") out.push(`${language}: ${(error as Error).message}`);
        }
        // The reference of --against that has the other kinds and no matches name, as origin/main. The Go program must build without the calls.
        const old = renamedStepRoot(tmp, language, ...NO_MATCHES);
        try {
          const program = prepareProgram(language, old, sub(tmp, `no-matches-${language}`), "require", realRunner, spawnAsync, true, true, true, false);
          if (program.skippedStep !== undefined) out.push(`${language}: skipped ${program.skippedStep}`);
        } catch (error) {
          out.push(`${language}: without matches: ${(error as Error).message}`);
        }
      }
      return out.length === 0 || text(out);
    }],
    ["a renamed expect step stops the language with an error that names it, unless the run is without expect, and that program builds, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        const root = renamedStepRoot(tmp, language, "ExpectEntryFailuresI");
        try {
          prepareProgram(language, root, sub(tmp, `renamed-expect-${language}`), "require");
          out.push(`${language}: no error`);
        } catch (error) {
          if (!(error instanceof MissingStepError) || error.step !== "Impl.ExpectEntryFailuresI") out.push(`${language}: ${(error as Error).message}`);
        }
        // The reference of --against that has the other kinds and no expect name, as origin/main. The Go program must build without the calls.
        const old = renamedStepRoot(tmp, language, ...NO_EXPECT);
        try {
          const program = prepareProgram(language, old, sub(tmp, `no-expect-${language}`), "require", realRunner, spawnAsync, true, true, false);
          if (program.skippedStep !== undefined) out.push(`${language}: skipped ${program.skippedStep}`);
        } catch (error) {
          out.push(`${language}: without expect: ${(error as Error).message}`);
        }
      }
      return out.length === 0 || text(out);
    }],
    ["a renamed index step stops the language with an error that names it, unless the run is without index, and that program builds, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        const root = renamedStepRoot(tmp, language, "ProcessAllNamesI");
        try {
          prepareProgram(language, root, sub(tmp, `renamed-indexes-${language}`), "require");
          out.push(`${language}: no error`);
        } catch (error) {
          if (!(error instanceof MissingStepError) || error.step !== "Impl.ProcessAllNamesI") out.push(`${language}: ${(error as Error).message}`);
        }
        // The reference of --against that has is-unique and no index name, as origin/main. The Go program must build without the calls.
        const old = renamedStepRoot(tmp, language, ...NO_INDEXES);
        try {
          const program = prepareProgram(language, old, sub(tmp, `no-indexes-${language}`), "require", realRunner, spawnAsync, true, false);
          if (program.skippedStep !== undefined) out.push(`${language}: skipped ${program.skippedStep}`);
        } catch (error) {
          out.push(`${language}: without index: ${(error as Error).message}`);
        }
      }
      return out.length === 0 || text(out);
    }],
    ["a renamed is-unique step stops the language with an error that names it, unless the run is without is-unique, and that program builds, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        const root = renamedStepRoot(tmp, language, "UniqEntryFailuresI");
        try {
          prepareProgram(language, root, sub(tmp, `renamed-unique-${language}`), "require");
          out.push(`${language}: no error`);
        } catch (error) {
          if (!(error instanceof MissingStepError) || error.step !== "Impl.UniqEntryFailuresI") out.push(`${language}: ${(error as Error).message}`);
        }
        // The reference of --against: an evaluator without any is-unique name. The Go program must build without the calls.
        // An evaluator of a ref before the is-unique kind has no index kinds either: both use the key fields of is-unique.
        const old = renamedStepRoot(tmp, language, ...NO_UNIQUE, ...NO_INDEXES);
        try {
          const program = prepareProgram(language, old, sub(tmp, `no-unique-${language}`), "require", realRunner, spawnAsync, false, false);
          if (program.skippedStep !== undefined) out.push(`${language}: skipped ${program.skippedStep}`);
        } catch (error) {
          out.push(`${language}: without is-unique: ${(error as Error).message}`);
        }
      }
      return out.length === 0 || text(out);
    }],
    ["the Go program builds with an evaluator directory with no go.mod, as --against extracts from a ref before the Go module", () => {
      const root = path.join(tmp, "no-go-mod");
      copyTree(path.join(EVALUATOR_DIR, "go"), path.join(root, "go"));
      const files = readTree(path.join(root, "go"));
      files.delete("go.mod");
      for (const [name, content] of files) files.set(name, Buffer.from(content.toString("utf8").replaceAll(`"${EVALUATOR_GO_MODULE}/`, '"example.com/binding/internal/evaluator/')));
      writeTree(files, path.join(root, "go"));
      prepareProgram("go", root, sub(tmp, "no-go-mod-program"), "require");
      return true;
    }],
    ["with optional phases, an evaluator that lacks a step gives a program without phases that names the step, for each language", () => {
      const out: string[] = [];
      for (const language of LANGUAGES) {
        const program = prepareProgram(language, renamedStepRoot(tmp, language, "BuildTableI"), sub(tmp, `optional-${language}`), "optional");
        if (program.skippedStep !== "Impl.BuildTableI") out.push(`${language}: ${program.skippedStep}`);
      }
      return out.length === 0 || text(out);
    }],
    ["the evaluator of a git ref is extracted into a directory, and a bad ref is a clear error", () => {
      const root = extractRef("HEAD", path.join(tmp, "ref"));
      let message = "";
      try {
        extractRef("no-such-ref-for-the-bench", path.join(tmp, "ref-bad"));
      } catch (error) {
        message = (error as Error).message;
      }
      return (fs.existsSync(path.join(root, "javascript", "index.js")) && fs.existsSync(path.join(root, "python")) && fs.existsSync(path.join(root, "go")) && message.includes("does not name a commit")) || `${root} ${message}`;
    }],
    ["the rows of go tool pprof -top become self time in ms and allocated bytes", () => {
      const cpu = parsePprofTop("File: bench\nType: cpu\nDuration: 1s, Total samples = 1.5s\n      flat  flat%   sum%        cum   cum%\n     1.20s 80.00% 80.00%      1.20s 80.00%  github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Impl.f (inline)\n     300ms 20.00%   100%      300ms 20.00%  runtime.gcDrain\n", "cpu", 5);
      const alloc = parsePprofTop("      flat  flat%   sum%        cum   cum%\n 1041.09kB 28.38% 28.38%  1041.09kB 28.38%  math/big.nat.make (inline)\n   1.50MB 10.00% 38.38%    1.50MB 10.00%  runtime.malg\n", "alloc", 1);
      const ok = cpu.length === 2 && cpu[0].selfMs === 1200 && cpu[0].name === "Impl.f" && cpu[1].selfMs === 300 && alloc.length === 1 && Math.round(alloc[0].bytes!) === Math.round(1041.09 * 1024) && alloc[0].name === "math/big.nat.make";
      return ok || JSON.stringify([cpu, alloc]);
    }],
    ["a profile run of a wrong result writes no profile", async () => {
      const dir = path.join(tmp, "profiles-wrong");
      const r = await profileInput("python", spec, wrong(), dir, 3);
      return (r.result === undefined && r.problems.length === 1 && r.problems[0].message.startsWith("wrong result, no profile written")) || "a profile was written";
    }],
    ["a real run of the JavaScript program on a small generated document gives verified times, phases and memory", async () => {
      const r = await benchInput("javascript", smallSpec, jsProgram("js").run, { samples: 2, repeats: 1, phases: "require", memory: true });
      if (r.problems.length > 0) return problemsText(r);
      const [check, card, unique, indexes, expect, matches, all] = r.rows;
      const ok = r.rows.length === 7 && matches.phases!.map((p) => p.name).join() === "matches-index,matches-failures" && matches.samples.every((x) => x > 0) && expect.phases!.map((p) => p.name).join() === "expect-index,expect-failures" && expect.samples.every((x) => x > 0) && indexes.phases!.map((p) => p.name).join() === "indexes-index,indexes-names" && indexes.samples.every((x) => x > 0) && check.samples.length === 2 && check.samples.every((x) => x > 0) && unique.samples.every((x) => x > 0) && all.samples[0] > 0 && all.coldRunMs! > 0 && check.phases!.map((p) => p.name).join() === "index,targets,table,failures" &&
        card.phases!.map((p) => p.name).join() === "card-index,card-failures" && unique.phases!.map((p) => p.name).join() === "unique-index,unique-failures" && check.phasesSumMedian! > 0 && r.rows.every((x) => x.memory!.peakRssBytes > 0 && x.memory!.rssBeforeBytes > 0) && all.bytes === smallSpec.bytes;
      return ok || JSON.stringify(r.rows[0]);
    }],
    ["a real run of the JavaScript program on a wrong expected result gives a problem and no time", async () => {
      const wrongFile = path.join(tmp, "inputs", "wrong.expected.json");
      const expected = JSON.parse(fs.readFileSync(smallSpec.expectedFile, "utf8")) as { check: string[]; cardinality: string[]; unique: string[]; indexes: string[]; expect: string[]; matches: string[] };
      fs.writeFileSync(wrongFile, JSON.stringify({ check: [...expected.check, "extra-id\t$['x']"].sort(), cardinality: expected.cardinality.slice(1), unique: expected.unique, indexes: expected.indexes, expect: expected.expect, matches: expected.matches }));
      const r = await benchLanguage("javascript", [{ ...smallSpec, expectedFile: wrongFile }], undefined, jsProgram("js-wrong").run, { samples: 1, repeats: 1, phases: "require", memory: true });
      const message = r.problems.map((p) => p.message).join("\n");
      return (r.rows.length === 0 && r.problems.length >= 1 && r.problems.every((p) => p.language === "javascript" && p.input === smallSpec.input.id) && message.includes("wrong result, no time reported") && message.includes("allowed-values: expected") && message.includes("unexpected")) || message;
    }],
    ["a real run of the JavaScript program on an is-unique failure at the wrong location gives a problem that names the difference and no time", async () => {
      const wrongFile = path.join(tmp, "inputs", "wrong-unique.expected.json");
      const expected = JSON.parse(fs.readFileSync(smallSpec.expectedFile, "utf8")) as { check: string[]; cardinality: string[]; unique: string[]; indexes: string[]; expect: string[] };
      const id = [...ids.unique][0];
      fs.writeFileSync(wrongFile, JSON.stringify({ ...expected, unique: [...expected.unique, `${id}\t$['wrong-location']`].sort() }));
      const r = await benchLanguage("javascript", [{ ...smallSpec, expectedFile: wrongFile }], undefined, jsProgram("js-wrong-unique").run, { samples: 1, repeats: 1, phases: "require", memory: true });
      const message = r.problems.map((p) => p.message).join("\n");
      return (r.rows.length === 0 && r.problems.length === 1 && r.problems[0].language === "javascript" && r.problems[0].input === smallSpec.input.id && message.includes("wrong result, no time reported") &&
        message.includes(`is-unique: expected ${expected.unique.length + 1} failures, got ${expected.unique.length}`) && message.includes(`missing ["${id}\\t$['wrong-location']"]`) && !message.includes("allowed-values") && !message.includes("has-cardinality")) || message;
    }],
    ["a real run of the JavaScript program on an evaluator without index and with --indexes off gives the other entry points that it has", async () => {
      const root = renamedStepRoot(tmp, "javascript", ...NO_INDEXES);
      const program = jsProgram("js-no-indexes", "require", root, true, false);
      const r = await benchInput("javascript", smallSpec, program.run, { samples: 1, repeats: 1, phases: "require", memory: true, indexes: false });
      const ok = r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,unique,expect,matches" && r.rows.every((x) => x.phases !== undefined && x.memory!.peakRssBytes > 0);
      return ok || `${problemsText(r)}; ${r.rows.map((x) => x.entry)}`;
    }],
    ["a real run of the JavaScript program on a matches failure that the evaluator does not give is a problem that names the difference and no time", async () => {
      const wrongFile = path.join(tmp, "inputs", "wrong-matches.expected.json");
      const expected = JSON.parse(fs.readFileSync(smallSpec.expectedFile, "utf8")) as { matches: string[] };
      const id = [...ids.matches][0];
      fs.writeFileSync(wrongFile, JSON.stringify({ ...expected, matches: [...expected.matches, `${id}\t$['wrong-location']`].sort() }));
      const r = await benchLanguage("javascript", [{ ...smallSpec, expectedFile: wrongFile }], undefined, jsProgram("js-wrong-matches").run, { samples: 1, repeats: 1, phases: "require", memory: true });
      const message = r.problems.map((p) => p.message).join("\n");
      return (r.rows.length === 0 && r.problems.length === 1 && expected.matches.length > 0 && message.includes("wrong result, no time reported") &&
        message.includes(`matches: expected ${expected.matches.length + 1} failures, got ${expected.matches.length}`) && !message.includes("allowed-values")) || message;
    }],
    ["the matches identifiers of the benchmark hold no entry that the evaluator does not check", () => {
      const wrong = UNSUPPORTED_MATCHES.filter((id) => ids.matches.has(id));
      return (wrong.length === 0 && ids.matches.has("oscal-check-hash-length-SHA2-3-256")) || wrong.join(", ");
    }],
    ["a real run of the JavaScript program on an evaluator without matches, as origin/main, and with --matches off gives the five other entry points", async () => {
      const root = renamedStepRoot(tmp, "javascript", ...NO_MATCHES);
      const program = jsProgram("js-no-matches", "require", root, true, true, true, false);
      const r = await benchInput("javascript", smallSpec, program.run, { samples: 1, repeats: 1, phases: "require", memory: true, matches: false });
      const ok = r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,unique,indexes,expect" && r.rows.every((x) => x.phases !== undefined && x.memory!.peakRssBytes > 0);
      return ok || `${problemsText(r)}; ${r.rows.map((x) => x.entry)}`;
    }],
    ["a real run of the JavaScript program on an evaluator without expect, as origin/main, and with --expect off gives the four other entry points", async () => {
      const root = renamedStepRoot(tmp, "javascript", ...NO_EXPECT);
      const program = jsProgram("js-no-expect", "require", root, true, true, false);
      const r = await benchInput("javascript", smallSpec, program.run, { samples: 1, repeats: 1, phases: "require", memory: true, expect: false });
      const ok = r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,unique,indexes,matches" && r.rows.every((x) => x.phases !== undefined && x.memory!.peakRssBytes > 0);
      return ok || `${problemsText(r)}; ${r.rows.map((x) => x.entry)}`;
    }],
    ["a real run of the JavaScript program on an evaluator without is-unique and index and with --unique off and --indexes off gives the other entry points that it has", async () => {
      const root = renamedStepRoot(tmp, "javascript", ...NO_UNIQUE, ...NO_INDEXES);
      const program = jsProgram("js-no-unique", "require", root, false, false);
      const r = await benchInput("javascript", smallSpec, program.run, { samples: 1, repeats: 1, phases: "require", memory: true, unique: false, indexes: false });
      const ok = r.problems.length === 0 && r.rows.map((x) => x.entry).join() === "check,cardinality,expect,matches" && r.rows.every((x) => x.phases !== undefined && x.memory!.peakRssBytes > 0);
      return ok || `${problemsText(r)}; ${r.rows.map((x) => x.entry)}`;
    }],
    ["a real run of the JavaScript program on the first corpus documents gives the loop times and the time of each document", async () => {
      const r = await benchCorpus("javascript", realCorpus, jsProgram("js-corpus").run, { samples: 1, repeats: 2, phases: "off", memory: false });
      const loop = r.rows[0];
      return (r.problems.length === 0 && r.rows.length === 1 && loop.documents === 3 && loop.samples.length === 2 && loop.samples.every((x) => x > 0) && Object.keys(loop.perDocumentMedianMs!).length === 3) || JSON.stringify(r.rows[0]);
    }],
    ["a real run of the JavaScript program on an evaluator that lacks a step: the program names the step when the phases are required, and skips the phases when they are optional", async () => {
      const root = renamedStepRoot(tmp, "javascript", "TargetsAllI");
      // The program checks the step itself, without the preflight of the runner.
      const program = jsProgram("js-renamed-run", "optional", root);
      let required = "no error";
      try {
        await program.run(smallSpec.input.input, { mode: "time", samples: 1, phases: "require", expectedFile: smallSpec.expectedFile });
      } catch (error) {
        required = error instanceof MissingStepError && error.step === "Impl.TargetsAllI" ? "ok" : (error as Error).message;
      }
      const optional = await benchInput("javascript", smallSpec, program.run, { samples: 1, repeats: 1, phases: "optional", memory: false });
      const ok = required === "ok" && optional.problems.length === 0 && optional.rows.length === 7 && optional.rows[0].phasesSkipped === "Impl.TargetsAllI" && optional.rows[0].phases === undefined;
      return ok || `${required}; ${JSON.stringify(optional.problems)}; ${JSON.stringify(optional.rows[0])}`;
    }],
    ["a real profile run of the JavaScript program on a small input writes the profiles and gives the rows", async () => {
      const dir = path.join(tmp, "profiles");
      const r = await profileInput("javascript", smallSpec, jsProgram("js-profile", "off").run, dir, 3);
      if (r.result === undefined) return text(r.problems.map((p) => p.message));
      const files = [...(r.result.cpu?.files ?? []), ...(r.result.alloc?.files ?? [])];
      const ok = files.length === 2 && files.every((f) => fs.existsSync(f) && f.startsWith(dir)) && r.result.cpu!.top.length > 0 && r.result.cpu!.top.length <= 3 && r.result.alloc!.top.length > 0;
      return ok || JSON.stringify(r.result);
    }],
  ];

  let failed = 0;
  try {
    for (const [name, fn] of cases) {
      let out: boolean | string;
      try {
        out = await fn();
      } catch (error) {
        out = `threw ${(error as Error).message}`;
      }
      const ok = out === true;
      if (!ok) failed++;
      console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (path.basename(process.argv[1] ?? "") === "bench-evaluator.ts") {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
