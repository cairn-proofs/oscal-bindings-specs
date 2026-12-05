// JS harness: loads the manifest and the document-level corpus cases, runs the compiled Dafny checker, and
// compares the allowed-values, has-cardinality and is-unique failures with the expected ones. A failure is a pair
// of the `id` of its entry and its location as an RFC 9535 Normalized Path (CNS-017, CNS-024). Pairs compare as
// multisets, over the failures of the three entry points (`Api.Check`, `Api.CheckCardinality` and
// `Api.CheckIsUnique`).
// Usage: node harness/run.js [--out build/results-js.json]
//        node harness/run.js --doc FILE   run the checker on one JSON document, print its failures and its time
"use strict";
const fs = require("fs");
const path = require("path");
const { _dafny, Spec, Parser, Api } = require(process.env.FORMAL_JS_LIB || "../build/js/formal_lib.js");

const ROOT = path.resolve(__dirname, "../..");
const MANIFEST = path.join(ROOT, "manifest/1.2.3/constraints.json");
const CORPUS = path.join(ROOT, "corpus/1.2.3");

// ---- adapters: JS values to Dafny values ------------------------------------------------------------------
const S = (str) => _dafny.Seq.UnicodeFromString(str);
// Push one by one: spreading a large array into `Seq.of(...)` overflows the stack for documents of megabytes.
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
const optId = (id) => (id === null ? Spec.Option.create_None() : Spec.Option.create_Some(S(id)));
// A bound of a has-cardinality entry is an Option<nat>. The manifest omits a bound that does not apply (CNS-011).
const optBound = (n) => (n === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(_dafny.ZERO.plus(n)));

// The prefix of a key field is an Option<string>. The manifest omits a prefix that does not apply (CNS-012).
const optPrefix = (p) => (p === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(S(p)));
function buildKeyField(entryId, kf) {
  const r = Parser.__default.BuildKeyField(seqOf(kf.target.map(S)), optPrefix(kf.prefix));
  if (!r.is_Ok) throw new Error(`entry ${entryId}: ${fromStr(r.dtor_msg)}`);
  return r.dtor_value;
}
function buildEntries(manifest) {
  const entries = [], meta = [], cardEntries = [], cardMeta = [], uniqEntries = [], uniqMeta = [];
  for (const e of manifest.entries) {
    const context = seqOf(e.context.document.map(S)), target = seqOf(e.target.map(S));
    if (e.kind === "allowed-values") {
      const r = Parser.__default.BuildEntry(optId(e.id), context, target, seqOf(e.values.map(S)), e["allow-other"]);
      if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
      entries.push(r.dtor_value);
      meta.push(e);
    } else if (e.kind === "has-cardinality") {
      const r = Parser.__default.BuildCardEntry(optId(e.id), context, target, optBound(e["min-occurs"]), optBound(e["max-occurs"]));
      if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
      cardEntries.push(r.dtor_value);
      cardMeta.push(e);
    } else if (e.kind === "is-unique") {
      const kfs = seqOf(e["key-fields"].map((kf) => buildKeyField(e.id, kf)));
      const r = Parser.__default.BuildUniqEntry(optId(e.id), context, target, kfs);
      if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
      uniqEntries.push(r.dtor_value);
      uniqMeta.push(e);
    }
  }
  return { entries: seqOf(entries), meta, cardEntries: seqOf(cardEntries), cardMeta, uniqEntries: seqOf(uniqEntries), uniqMeta };
}

// The failures of the three entry points, in one Dafny-free list of `id TAB location` pairs.
const checkAll = (doc) => [
  ...failurePairs(Api.__default.Check(entries, doc)),
  ...failurePairs(Api.__default.CheckCardinality(cardEntries, doc)),
  ...failurePairs(Api.__default.CheckIsUnique(uniqEntries, doc)),
];

// The RFC 9535 Normalized Path of a Dafny Path (section 2.7): `$`, then ['name'] or [index] for each step. In a
// name, `'` and `\\` get a backslash, and each control character below U+0020 is written as \\b \\f \\n \\r \\t or
// \\u00xx with lower-case hex digits. Nothing else is escaped.
const SHORT_ESCAPES = { "\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t", "'": "\\'", "\\": "\\\\" };
const normalizedName = (name) =>
  name.replace(/[\\'\u0000-\u001f]/g, (c) => SHORT_ESCAPES[c] ?? "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const normalizedPath = (path) => {
  let out = "$";
  for (let i = 0; i < path.length; i++) {
    const seg = path[i];
    out += seg.is_SKey ? `['${normalizedName(fromStr(seg.dtor_k))}']` : `[${seg.dtor_i.toString()}]`;
  }
  return out;
};

// One string for each failure, `id TAB location`; an entry without an id gives `<null-id>`.
const pairOf = (id, location) => `${id}\t${location}`;
const failurePairs = (fs_) => {
  const out = [];
  for (let i = 0; i < fs_.length; i++) {
    const id = fs_[i].dtor_id;
    out.push(pairOf(id.is_Some ? fromStr(id.dtor_v) : "<null-id>", normalizedPath(fs_[i].dtor_location)));
  }
  return out;
};

// ---- main -------------------------------------------------------------------------------------------------
const t0 = process.hrtime.bigint();
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const { entries, meta, cardEntries, cardMeta, uniqEntries, uniqMeta } = buildEntries(manifest);
const kindIds = new Set([...meta, ...cardMeta, ...uniqMeta].map((e) => e.id).filter((x) => x !== null));
const t1 = process.hrtime.bigint();

// One document from a path: print the failures (`id TAB location`) and the time of the check, and stop (task 1.3).
const docIndex = process.argv.indexOf("--doc");
if (docIndex >= 0) {
  const file = process.argv[docIndex + 1];
  if (!file) throw new Error("--doc needs a path");
  const doc = toJson(JSON.parse(fs.readFileSync(file, "utf8")));
  const ts = process.hrtime.bigint();
  const fails = checkAll(doc);
  const ms = Number(process.hrtime.bigint() - ts) / 1e6;
  console.log(JSON.stringify({ language: "js", file, ms, failures: fails.sort() }));
  process.exit(0);
}

const cases = JSON.parse(fs.readFileSync(path.join(CORPUS, "cases.json"), "utf8")).cases;
const work = [];
for (const c of cases) {
  if (c.operation === "parse" && c["expected-constraints"]) {
    work.push({ id: c.id, kind: "failing", input: c.input, expected: c["expected-constraints"].filter((x) => kindIds.has(x.id)).map((x) => pairOf(x.id, x.location)) });
  } else if (c.operation === "round-trip" && c.input.endsWith(".json")) {
    work.push({ id: c.id, kind: "valid", input: c.input, expected: [] });
  }
}
// Extra, not corpus cases: every other JSON document of documents/valid/ (README: none may fail an entry).
const covered = new Set(work.map((w) => w.input));
for (const f of fs.readdirSync(path.join(CORPUS, "documents/valid")).sort()) {
  const rel = "documents/valid/" + f;
  if (f.endsWith(".json") && !covered.has(rel)) work.push({ id: "extra/" + f, kind: "valid-extra", input: rel, expected: [] });
}

// Directed cases written for this harness (not corpus cases): union rule, filter edge cases, non-string values.
for (const c of JSON.parse(fs.readFileSync(path.join(__dirname, "extra-cases.json"), "utf8")))
  work.push({ id: "directed/" + c.id, kind: "directed", doc: c.document, expected: c.expected.map((x) => pairOf(x.id, x.location)) });

const results = [];
for (const w of work) {
  const doc = w.doc !== undefined ? w.doc : JSON.parse(fs.readFileSync(path.join(CORPUS, w.input), "utf8"));
  const ts = process.hrtime.bigint();
  const fails = checkAll(toJson(doc));
  const ms = Number(process.hrtime.bigint() - ts) / 1e6;
  const got = fails.sort();
  const exp = [...w.expected].sort();
  const ok = got.length === exp.length && got.every((x, i) => x === exp[i]);
  results.push({ id: w.id, kind: w.kind, ok, ms, got, exp });
}
const t2 = process.hrtime.bigint();

const summary = {};
for (const r of results) {
  summary[r.kind] ??= { total: 0, agree: 0 };
  summary[r.kind].total++;
  if (r.ok) summary[r.kind].agree++;
}
// Reportable entries that no run exercises (CNS-020 coverage): reportable ids of the manifest seen in expected lists.
const seenExpected = new Set(results.flatMap((r) => r.exp.map((p) => p.split("\t")[0])));
const reportable = [...meta, ...cardMeta, ...uniqMeta].filter((e) => e.reportable).map((e) => e.id);
const uncovered = [...new Set(reportable)].filter((i) => !seenExpected.has(i));
const cardExercised = cardMeta.filter((e) => seenExpected.has(e.id)).length;
const uniqExercised = uniqMeta.filter((e) => seenExpected.has(e.id)).length;

console.log(JSON.stringify({ language: "js", entries: meta.length, cardinalityEntries: cardMeta.length, cardinalityExercised: cardExercised, uniqueEntries: uniqMeta.length, uniqueExercised: uniqExercised, summary, uncoveredReportable: uncovered.length,
  setupMs: Number(t1 - t0) / 1e6, runMs: Number(t2 - t1) / 1e6 }, null, 1));
for (const r of results) if (!r.ok) console.log("DISAGREE", r.id, "expected", JSON.stringify(r.exp), "got", JSON.stringify(r.got));
const outIdx = process.argv.indexOf("--out");
if (outIdx > 0) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify({ summary, results }, null, 1));
process.exit(results.every((r) => r.ok) ? 0 : 1);
