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

// Benchmark program of the JavaScript evaluator. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts starts a few processes of this program for each document. A process loads its input once.
// Usage: node --expose-gc run.cjs LIB MANIFEST DOC --mode MODE [--entry ENTRY] [--samples N] [--repeats N]
//          [--phases require|optional|off] [--unique on|off] [--indexes on|off] [--expect on|off] [--matches on|off] [--entries E,E] [--expected FILE] [--inputs FILE] [--out DIR]
//          [--name NAME] [--top N]
//   LIB       the index.js of a copy of evaluator/javascript/
//   MANIFEST  manifest/<release>/constraints.json
//   DOC       the path of a JSON document ("-" in mode corpus)
//   MODE      time | memory | corpus | profile-cpu | profile-alloc
//   --unique    `off` leaves out the is-unique entries and Api.CheckIsUnique, for an evaluator that lacks them. Default: on
//   --indexes   `off` leaves out the index and index-has-key entries and Api.CheckIndexes, for an evaluator that lacks them. Default: on
//   --expect    `off` leaves out the expect entries and Api.CheckExpect, for an evaluator that lacks them. Default: on
//   --matches   `off` leaves out the matches entries and Api.CheckMatches, for an evaluator that lacks them. Default: on
//   --entries   the entry points that mode time samples. Default: check,cardinality,unique,indexes,expect,matches,all (without the entry points that
//               --unique off, --indexes off, --expect off or --matches off leave out, and without all when one of them is off)
//   --expected  JSON { check: [...], cardinality: [...], unique: [...], indexes: [...], expect: [...], matches: [...] }: the expected failures of DOC as "id TAB location", sorted
//   --inputs    JSON [{ id, input, expected: { check, cardinality, unique, indexes, expect, matches } }]: the documents of mode corpus
// A matches entry whose pattern Parser.BuildMatchesEntry rejects is left out. The expected failures hold no failure of such an entry.
// The JSON parsing, the manifest parsing, the entry construction and the conversion of the documents to Dafny values
// happen before any timed region. Each mode but `memory` first runs Api.Check, Api.CheckCardinality, Api.CheckIsUnique,
// Api.CheckIndexes, Api.CheckExpect and Api.CheckMatches once on each document and compares the failures with the expected ones. A wrong result prints
// { error: "wrong-result", details } and exits with 4, and no time is printed. The timed region holds the calls of `Api.Check`,
// `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` (modes time and corpus), or each internal step (phases of mode time).
// Mode corpus times the loop that runs all six calls on each document, `--repeats` times, and gives the time of the loop
// and of each document for each repeat.
// When an internal step that the phases need is missing, mode `time` with `--phases require` prints
// { error: "missing-step", step } and exits with 3. With `--phases optional` it skips the phases and says which step.
// It prints one JSON line.
"use strict";
const fs = require("fs");
const path = require("path");
const v8 = require("v8");

const argv = process.argv.slice(2);
const [lib, manifestFile, docFile] = argv;
const flag = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : dflt;
};
const mode = flag("mode");
const entry = flag("entry", "all");
const samplesN = Number(flag("samples", "3"));
const repeatsN = Number(flag("repeats", "5"));
const phasesMode = flag("phases", "require");
const useUnique = flag("unique", "on") !== "off";
const useIndexes = flag("indexes", "on") !== "off";
const useExpect = flag("expect", "on") !== "off";
const useMatches = flag("matches", "on") !== "off";
const timedEntries = flag("entries", ["check", "cardinality", ...(useUnique ? ["unique"] : []), ...(useIndexes ? ["indexes"] : []), ...(useExpect ? ["expect"] : []), ...(useMatches ? ["matches"] : []), ...(useUnique && useIndexes && useExpect && useMatches ? ["all"] : [])].join(",")).split(",");
const expectedFile = flag("expected");
const inputsFile = flag("inputs");
const outDir = flag("out");
const outName = flag("name", "profile");
const top = Number(flag("top", "10"));
const { _dafny, Spec, Impl, Parser, Api } = require(path.resolve(lib));

const ENTRIES = ["check", "cardinality", "unique", "indexes", "expect", "matches", "all"];
const S = (str) => _dafny.Seq.UnicodeFromString(str);
// Push one by one: spreading a large array into `Seq.of(...)` overflows the stack for a large document.
const seqOf = (arr) => {
  const s = _dafny.Seq.of();
  for (const x of arr) s.push(x);
  return s;
};
const toJson = (v) => {
  if (v === null) return Spec.Json.create_JNull();
  switch (typeof v) {
    case "boolean": return Spec.Json.create_JBool(v);
    case "number": return Spec.Json.create_JNum(S(String(v)));
    case "string": return Spec.Json.create_JStr(S(v));
  }
  if (Array.isArray(v)) return Spec.Json.create_JArr(seqOf(v.map(toJson)));
  return Spec.Json.create_JObj(seqOf(Object.entries(v).map(([k, x]) => Spec.Member.create_Member(S(k), toJson(x)))));
};
const fromStr = (seq) => seq.toVerbatimString(false);

const SHORT_ESCAPES = { "\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t", "'": "\\'", "\\": "\\\\" };
const normalizedName = (name) =>
  // oxlint-disable-next-line no-control-regex -- the pattern names the C0 control characters on purpose
  name.replace(/[\\'\u0000-\u001f]/g, (c) => SHORT_ESCAPES[c] ?? "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const normalizedPath = (p) => {
  let out = "$";
  for (let i = 0; i < p.length; i++) out += p[i].is_SKey ? `['${normalizedName(fromStr(p[i].dtor_k))}']` : `[${p[i].dtor_i.toString()}]`;
  return out;
};
/** The failures of a Dafny list as sorted "id TAB location" strings. */
const pairsOf = (list) => {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const id = list[i].dtor_id;
    out.push(`${id.is_Some ? fromStr(id.dtor_v) : "<null-id>"}\t${normalizedPath(list[i].dtor_location)}`);
  }
  return out.sort();
};

// A bound of a has-cardinality entry is an Option<nat>. The manifest omits a bound that does not apply.
const bound = (n) => (n === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(_dafny.ZERO.plus(n)));
// The prefix of a key field is an Option<string>. The manifest omits a prefix that does not apply.
const prefix = (p) => (p === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(S(p)));
const keyField = (e, kf) => {
  const r = Parser.__default.BuildKeyField(seqOf(kf.target.map(S)), prefix(kf.prefix));
  if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
  return r.dtor_value;
};

const entries = [];
const cardEntries = [];
const uniqEntries = [];
const indexEntries = [];
const hasKeyEntries = [];
const expectEntries = [];
const matchesEntries = [];
for (const e of JSON.parse(fs.readFileSync(manifestFile, "utf8")).entries) {
  const wanted = e.kind === "allowed-values" || e.kind === "has-cardinality" || (useUnique && e.kind === "is-unique") || (useIndexes && (e.kind === "index" || e.kind === "index-has-key")) || (useExpect && e.kind === "expect") || (useMatches && e.kind === "matches");
  if (!wanted) continue;
  const id = e.id === null ? Spec.Option.create_None() : Spec.Option.create_Some(S(e.id));
  const context = seqOf(e.context.document.map(S));
  const target = seqOf(e.target.map(S));
  if (e.kind === "matches") {
    // The builder gives an error for a pattern outside the supported set. The entry is then left out.
    const m = Parser.__default.BuildMatchesEntry(id, context, target, S(e.pattern));
    if (m.is_Ok) matchesEntries.push(m.dtor_value);
    continue;
  }
  const keyFields = () => seqOf(e["key-fields"].map((kf) => keyField(e, kf)));
  // The name of an index or index-has-key entry is its `index-name`. The checker reads the flag `partial` from the index entries only.
  const r = e.kind === "allowed-values"
    ? Parser.__default.BuildEntry(id, context, target, seqOf(e.values.map(S)), e["allow-other"])
    : e.kind === "has-cardinality"
      ? Parser.__default.BuildCardEntry(id, context, target, bound(e["min-occurs"]), bound(e["max-occurs"]))
      : e.kind === "is-unique"
        ? Parser.__default.BuildUniqEntry(id, context, target, keyFields())
        : e.kind === "index"
          ? Parser.__default.BuildIndexEntry(id, S(e["index-name"]), context, target, keyFields(), e.partial === true)
          : e.kind === "expect"
            ? Parser.__default.BuildExpectEntry(id, context, target, S(e.test))
            : Parser.__default.BuildHasKeyEntry(id, S(e["index-name"]), context, target, keyFields());
  if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
  ({ "allowed-values": entries, "has-cardinality": cardEntries, "is-unique": uniqEntries, index: indexEntries, "index-has-key": hasKeyEntries, expect: expectEntries })[e.kind].push(r.dtor_value);
}
const entrySeq = seqOf(entries);
const cardSeq = seqOf(cardEntries);
const uniqSeq = seqOf(uniqEntries);
const indexSeq = seqOf(indexEntries);
const hasKeySeq = seqOf(hasKeyEntries);
const expectSeq = seqOf(expectEntries);
const matchesSeq = seqOf(matchesEntries);

const now = () => process.hrtime.bigint();
const msSince = (start) => Number(process.hrtime.bigint() - start) / 1e6;
const print = (o) => console.log(JSON.stringify(o));
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/**
 * The calls of one entry point, in the order Api.Check, Api.CheckCardinality, Api.CheckIsUnique, Api.CheckIndexes,
 * Api.CheckExpect, Api.CheckMatches. The entry point `all` runs the six calls, or the calls that `--unique off`,
 * `--indexes off`, `--expect off` and `--matches off` leave in.
 */
const call = (d, which) => {
  const lists = [];
  if (which === "check" || which === "all") lists.push(Api.__default.Check(entrySeq, d));
  if (which === "cardinality" || which === "all") lists.push(Api.__default.CheckCardinality(cardSeq, d));
  if (which === "unique" || (which === "all" && useUnique)) lists.push(Api.__default.CheckIsUnique(uniqSeq, d));
  if (which === "indexes" || (which === "all" && useIndexes)) lists.push(Api.__default.CheckIndexes(indexSeq, hasKeySeq, d));
  if (which === "expect" || (which === "all" && useExpect)) lists.push(Api.__default.CheckExpect(expectSeq, d));
  if (which === "matches" || (which === "all" && useMatches)) lists.push(Api.__default.CheckMatches(matchesSeq, d));
  return lists;
};
const count = (lists) => lists.reduce((n, l) => n + l.length, 0);

// ---- the verification ------------------------------------------------------------------------------------

/** The lines that say how the sorted failures `got` differ from the sorted failures `want`. */
function differences(label, got, want) {
  if (got.length === want.length && got.every((p, i) => p === want[i])) return [];
  const gotSet = new Set(got);
  const wantSet = new Set(want);
  const missing = want.filter((p) => !gotSet.has(p));
  const extra = got.filter((p) => !wantSet.has(p));
  const show = (list) => JSON.stringify(list.slice(0, 3)) + (list.length > 3 ? ` and ${list.length - 3} more` : "");
  return [`${label}: expected ${want.length} failures, got ${got.length}; missing ${show(missing)}; unexpected ${show(extra)}`];
}

/** Runs all calls on a converted document. It gives the failure counts, or the lines of the differences. */
function verify(label, d, want) {
  const [check, cardinality, ...rest] = call(d, "all");
  const unique = useUnique ? rest.shift() : undefined;
  const indexes = useIndexes ? rest.shift() : undefined;
  const expect = useExpect ? rest.shift() : undefined;
  const matches = useMatches ? rest.shift() : undefined;
  const lines = [...differences(`${label}: allowed-values`, pairsOf(check), want.check), ...differences(`${label}: has-cardinality`, pairsOf(cardinality), want.cardinality)];
  if (unique !== undefined) lines.push(...differences(`${label}: is-unique`, pairsOf(unique), want.unique));
  if (indexes !== undefined) lines.push(...differences(`${label}: index and index-has-key`, pairsOf(indexes), want.indexes));
  if (expect !== undefined) lines.push(...differences(`${label}: expect`, pairsOf(expect), want.expect));
  if (matches !== undefined) lines.push(...differences(`${label}: matches`, pairsOf(matches), want.matches));
  const counts = { check: check.length, cardinality: cardinality.length, unique: unique === undefined ? 0 : unique.length, indexes: indexes === undefined ? 0 : indexes.length, expect: expect === undefined ? 0 : expect.length, matches: matches === undefined ? 0 : matches.length };
  return { lines, counts: { ...counts, all: counts.check + counts.cardinality + counts.unique + counts.indexes + counts.expect + counts.matches } };
}

function wrongResult(details) {
  print({ error: "wrong-result", details: details.slice(0, 20) });
  process.exit(4);
}

function unstable(label, got, want) {
  print({ error: "unstable-result", details: [`${label}: a timed call gave ${got} failures and the verified call gave ${want}`] });
  process.exit(5);
}

// ---- memory ----------------------------------------------------------------------------------------------

/** The memory in use and the high-water mark of the process, in bytes. maxRSS of Node is in kilobytes on each platform. */
const memoryNow = () => ({ rssBeforeBytes: process.memoryUsage.rss(), peakRssBeforeBytes: process.resourceUsage().maxRSS * 1024 });
const peakRss = () => process.resourceUsage().maxRSS * 1024;
/** Collect garbage of the parsing, so that the baseline is the memory that the evaluator inputs hold. */
const settle = () => {
  if (typeof global.gc === "function") global.gc();
};

// ---- the internal steps ----------------------------------------------------------------------------------

const STEPS = [["Impl", Impl, "BuildQIndexI"], ["Impl", Impl, "TargetsAllI"], ["Impl", Impl, "BuildTableI"], ["Impl", Impl, "EntryFailuresI"],
  ["Impl", Impl, "CardEntryFailuresI"], ["Spec", Spec, "AsEntry"]];
// The steps of Api.CheckIsUnique. An evaluator without is-unique lacks them, so `--unique off` does not look for them.
const UNIQUE_STEPS = [["Api", Api, "CheckIsUnique"], ["Impl", Impl, "UniqEntryFailuresI"], ["Spec", Spec, "UniqAsEntry"]];
// The steps of Api.CheckIndexes. An evaluator without the index kinds lacks them, so `--indexes off` does not look for them.
const INDEXES_STEPS = [["Api", Api, "CheckIndexes"], ["Impl", Impl, "ProcessAllNamesI"], ["Spec", Spec, "IndexAsEntry"], ["Spec", Spec, "HasKeyAsEntry"]];
// The steps of Api.CheckExpect. An evaluator without the expect kind lacks them, so `--expect off` does not look for them.
const EXPECT_STEPS = [["Api", Api, "CheckExpect"], ["Impl", Impl, "ExpectEntryFailuresI"], ["Spec", Spec, "ExpectAsEntry"]];
// The steps of Api.CheckMatches. An evaluator without the matches kind lacks them, so `--matches off` does not look for them.
const MATCHES_STEPS = [["Api", Api, "CheckMatches"], ["Impl", Impl, "MatchesEntryFailuresI"], ["Spec", Spec, "MatchesAsEntry"]];

/** The first internal step that the evaluator does not define, as `Module.Name`, or null. */
function missingStep() {
  for (const [moduleName, module, name] of [...STEPS, ...(useUnique ? UNIQUE_STEPS : []), ...(useIndexes ? INDEXES_STEPS : []), ...(useExpect ? EXPECT_STEPS : []), ...(useMatches ? MATCHES_STEPS : [])]) {
    if (typeof module.__default[name] !== "function") return `${moduleName}.${name}`;
  }
  return null;
}

/** The output buffer of `EntryFailuresI`. The module Data is not exported, so a list takes the place of Data.Buf. */
class ListBuf {
  constructor() {
    this.a = [];
  }
  Push(x) {
    this.a.push(x);
  }
  AppendSeq(r) {
    for (let i = 0; i < r.length; i++) this.a.push(r[i]);
  }
  ToSeq() {
    return seqOf(this.a);
  }
}

/**
 * `Api.Check`, step by step: the steps of Impl.CheckAllowedValues. `Api.CheckCardinality`, step by step: the steps of
 * Impl.CheckHasCardinality, which builds its index on the entries mapped by Spec.AsEntry. `Api.CheckIsUnique`, step by
 * step: the same index build on the entries mapped by Spec.UniqAsEntry, then Impl.UniqEntryFailuresI. `Api.CheckIndexes`, step
 * by step: the same index build on the entries mapped by Spec.IndexAsEntry and Spec.HasKeyAsEntry, then Impl.ProcessAllNamesI,
 * which builds the index of each name and gives the failures of each entry. `Api.CheckExpect`, step by step: the same index
 * build on the entries mapped by Spec.ExpectAsEntry, then Impl.ExpectEntryFailuresI. `Api.CheckMatches`, step by step: the
 * same index build on the entries mapped by Spec.MatchesAsEntry, then Impl.MatchesEntryFailuresI. `lap(name)` is called after
 * each step. It gives the number of failures.
 */
function steps(d, which, lap) {
  if (which === "check") {
    const idx = Impl.__default.BuildQIndexI(entrySeq, d);
    lap("index");
    const [tg, total] = Impl.__default.TargetsAllI(entrySeq, d, idx);
    lap("targets");
    const app = Impl.__default.BuildTableI(tg, total);
    lap("table");
    const ob = new ListBuf();
    for (let i = 0; i < entrySeq.length; i++) Impl.__default.EntryFailuresI(entrySeq, d, tg, app, _dafny.ZERO.plus(i), ob);
    const n = ob.ToSeq().length;
    lap("failures");
    return n;
  }
  if (which === "indexes") {
    const mapped = [];
    for (let i = 0; i < indexSeq.length; i++) mapped.push(Spec.__default.IndexAsEntry(indexSeq[i]));
    for (let i = 0; i < hasKeySeq.length; i++) mapped.push(Spec.__default.HasKeyAsEntry(hasKeySeq[i]));
    const idx = Impl.__default.BuildQIndexI(seqOf(mapped), d);
    lap("indexes-index");
    const [ires, hres] = Impl.__default.ProcessAllNamesI(indexSeq, hasKeySeq, d, idx);
    let n = 0;
    for (let i = 0; i < ires.length; i++) n += ires[i].length;
    for (let i = 0; i < hres.length; i++) n += hres[i].length;
    lap("indexes-names");
    return n;
  }
  if (which === "matches") {
    const mappedMatches = [];
    for (let i = 0; i < matchesSeq.length; i++) mappedMatches.push(Spec.__default.MatchesAsEntry(matchesSeq[i]));
    const idx = Impl.__default.BuildQIndexI(seqOf(mappedMatches), d);
    lap("matches-index");
    const ob = new ListBuf();
    for (let i = 0; i < matchesSeq.length; i++) ob.AppendSeq(Impl.__default.MatchesEntryFailuresI(matchesSeq[i], d, idx));
    const n = ob.ToSeq().length;
    lap("matches-failures");
    return n;
  }
  if (which === "expect") {
    const mappedExpect = [];
    for (let i = 0; i < expectSeq.length; i++) mappedExpect.push(Spec.__default.ExpectAsEntry(expectSeq[i]));
    const idx = Impl.__default.BuildQIndexI(seqOf(mappedExpect), d);
    lap("expect-index");
    const ob = new ListBuf();
    for (let i = 0; i < expectSeq.length; i++) ob.AppendSeq(Impl.__default.ExpectEntryFailuresI(expectSeq[i], d, idx));
    const n = ob.ToSeq().length;
    lap("expect-failures");
    return n;
  }
  if (which === "unique") {
    const mappedUnique = [];
    for (let i = 0; i < uniqSeq.length; i++) mappedUnique.push(Spec.__default.UniqAsEntry(uniqSeq[i]));
    const idx = Impl.__default.BuildQIndexI(seqOf(mappedUnique), d);
    lap("unique-index");
    const ob = new ListBuf();
    for (let i = 0; i < uniqSeq.length; i++) ob.AppendSeq(Impl.__default.UniqEntryFailuresI(uniqSeq[i], d, idx));
    const n = ob.ToSeq().length;
    lap("unique-failures");
    return n;
  }
  const asEntries = [];
  for (let i = 0; i < cardSeq.length; i++) asEntries.push(Spec.__default.AsEntry(cardSeq[i]));
  const idx = Impl.__default.BuildQIndexI(seqOf(asEntries), d);
  lap("card-index");
  const ob = new ListBuf();
  for (let i = 0; i < cardSeq.length; i++) ob.AppendSeq(Impl.__default.CardEntryFailuresI(cardSeq[i], d, idx));
  const n = ob.ToSeq().length;
  lap("card-failures");
  return n;
}

/** The phases of one entry point, timed once. */
function phasesOf(d, which, expectedCount) {
  const phases = [];
  let last = now();
  const n = steps(d, which, (name) => {
    const t = now();
    phases.push({ name, ms: Number(t - last) / 1e6 });
    last = now();
  });
  if (n !== expectedCount) unstable(`phases of ${which}`, n, expectedCount);
  return phases;
}

// ---- the modes -------------------------------------------------------------------------------------------

function loadDocument() {
  const d = toJson(readJson(docFile));
  return { d, want: expectedFile === undefined ? undefined : readJson(expectedFile) };
}

function timeMode() {
  const { d, want } = loadDocument();
  const missing = phasesMode === "off" ? null : missingStep();
  if (missing !== null && phasesMode === "require") {
    print({ error: "missing-step", step: missing });
    process.exit(3);
  }
  // The first run of all calls is the verification. Its time is the cold time of a fresh process.
  settle();
  const coldStart = now();
  const verified = verify("document", d, want);
  const coldRunMs = msSince(coldStart);
  if (verified.lines.length > 0) wrongResult(verified.lines);
  const samples = Object.fromEntries(timedEntries.map((e) => [e, []]));
  for (let n = 0; n < samplesN; n++) {
    for (const e of timedEntries) {
      const start = now();
      const lists = call(d, e);
      const ms = msSince(start);
      if (count(lists) !== verified.counts[e]) unstable(e, count(lists), verified.counts[e]);
      samples[e].push(ms);
    }
  }
  const reply = { mode, counts: verified.counts, coldRunMs, samples };
  if (phasesMode !== "off") {
    if (missing === null) {
      reply.phases = { check: phasesOf(d, "check", verified.counts.check), cardinality: phasesOf(d, "cardinality", verified.counts.cardinality) };
      if (useUnique) reply.phases.unique = phasesOf(d, "unique", verified.counts.unique);
      if (useIndexes) reply.phases.indexes = phasesOf(d, "indexes", verified.counts.indexes);
      if (useExpect) reply.phases.expect = phasesOf(d, "expect", verified.counts.expect);
      if (useMatches) reply.phases.matches = phasesOf(d, "matches", verified.counts.matches);
    }
    else reply.phasesSkipped = missing;
  }
  print(reply);
}

function memoryMode() {
  const { d } = loadDocument();
  settle();
  const before = memoryNow();
  const lists = call(d, entry);
  print({ mode, entry, failureCount: count(lists), memory: { ...before, peakRssBytes: peakRss() } });
}

function corpusMode() {
  const inputs = readJson(inputsFile);
  const docs = inputs.map((i) => toJson(readJson(i.input)));
  const lines = [];
  const counts = { check: 0, cardinality: 0, unique: 0, indexes: 0, expect: 0, matches: 0, all: 0 };
  docs.forEach((d, i) => {
    const v = verify(inputs[i].id, d, inputs[i].expected);
    lines.push(...v.lines);
    for (const e of ENTRIES) counts[e] += v.counts[e];
  });
  if (lines.length > 0) wrongResult(lines);
  settle();
  // The loop runs all calls on each document. totals holds one time for each repeat, perDocument[document] one per repeat.
  const totals = [];
  const perDocument = docs.map(() => []);
  for (let r = 0; r < repeatsN; r++) {
    let found = 0;
    const start = now();
    for (let i = 0; i < docs.length; i++) {
      const t = now();
      found += count(call(docs[i], "all"));
      perDocument[i].push(msSince(t));
    }
    totals.push(msSince(start));
    if (found !== counts.all) unstable("corpus", found, counts.all);
  }
  print({ mode, documents: docs.length, counts, totals, perDocument });
}

function inspect() {
  const inspector = require("inspector");
  const session = new inspector.Session();
  session.connect();
  // The callback of a session in the same thread runs before `post` returns.
  return (method, params) => {
    let error;
    let result;
    session.post(method, params, (e, r) => {
      error = e;
      result = r;
    });
    if (error) throw error;
    return result;
  };
}

const functionName = (frame) => `${frame.functionName || "(anonymous)"} ${frame.url ? path.basename(frame.url) : ""}${frame.url ? `:${frame.lineNumber + 1}` : ""}`.trim();

/** The self time of a CPU profile of V8, by function, in milliseconds. */
function cpuTop(profile) {
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const self = new Map();
  profile.samples.forEach((id, i) => {
    const key = functionName(byId.get(id).callFrame);
    self.set(key, (self.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000);
  });
  self.delete("(idle)");
  const total = [...self.values()].reduce((a, b) => a + b, 0);
  return [...self.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, selfMs]) => ({ name, selfMs, selfPct: total > 0 ? (100 * selfMs) / total : 0 }));
}

/** The bytes of a sampling heap profile of V8, by function of the allocation. */
function heapTop(profile) {
  const bytes = new Map();
  const walk = (node) => {
    const key = functionName(node.callFrame);
    bytes.set(key, (bytes.get(key) ?? 0) + node.selfSize);
    for (const child of node.children) walk(child);
  };
  walk(profile.head);
  return [...bytes.entries()]
    .filter(([, b]) => b > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, b]) => ({ name, bytes: b }));
}

function heapStats() {
  const s = v8.getHeapStatistics();
  return { totalHeapBytes: s.total_heap_size, usedHeapBytes: s.used_heap_size, mallocedBytes: s.malloced_memory, peakMallocedBytes: s.peak_malloced_memory };
}

function profileMode() {
  const { d, want } = loadDocument();
  const verified = verify("document", d, want);
  if (verified.lines.length > 0) wrongResult(verified.lines);
  const post = inspect();
  settle();
  if (mode === "profile-cpu") {
    post("Profiler.enable");
    post("Profiler.setSamplingInterval", { interval: 200 });
    post("Profiler.start");
    const start = now();
    const lists = call(d, "all");
    const ms = msSince(start);
    const { profile } = post("Profiler.stop");
    const file = path.join(outDir, `${outName}.cpuprofile`);
    fs.writeFileSync(file, JSON.stringify(profile));
    print({ mode, entry: "all", ms, failureCount: count(lists), files: [file], top: cpuTop(profile) });
  } else {
    const before = heapStats();
    post("HeapProfiler.startSampling", { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const start = now();
    const lists = call(d, "all");
    const ms = msSince(start);
    const { profile } = post("HeapProfiler.stopSampling");
    const after = heapStats();
    const file = path.join(outDir, `${outName}.heapprofile`);
    fs.writeFileSync(file, JSON.stringify(profile));
    print({ mode, entry: "all", ms, failureCount: count(lists), files: [file], before, after, peakRssBytes: peakRss(), top: heapTop(profile) });
  }
}

switch (mode) {
  case "time": timeMode(); break;
  case "memory": memoryMode(); break;
  case "corpus": corpusMode(); break;
  case "profile-cpu":
  case "profile-alloc": profileMode(); break;
  default: throw new Error(`unknown mode: ${mode}`);
}
