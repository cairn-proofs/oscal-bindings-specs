// JS harness: loads the manifest and the document-level corpus cases, runs the compiled Dafny checker, and
// compares the allowed-values, has-cardinality, is-unique, index, index-has-key and expect failures with the expected
// ones. A failure is a pair of the `id` of its entry and its location as an RFC 9535 Normalized Path (CNS-017,
// CNS-024). Pairs compare as multisets, over the failures of the five entry points (`Api.Check`,
// `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes` and `Api.CheckExpect`).
//
// The parser is not proved, and no failure of release 1.2.3 can show a wrong meaning of the two filter tests that the
// `index-has-key` entries use (see formal/REPORT.md). So the harness also checks the parsed form of those queries:
// each query with `match(@['href'], '#(.|\n|\r)*')` must hold the test `StartsWith("#")` on `href`, and each query
// with `@['party-uuids'][*]` as a test must hold the test `HasItem` on `party-uuids`. The harness exits with 1 and
// names the entry and the query when a query holds another value.
//
// The test of the expect entry `oscal-catalog-control-require-statement-when-appropriate` holds two member-child
// filters. A leaf list cannot show their grouping, so the harness compares the complete parsed filter with the
// expected tree (`EXPECTED_STATEMENT_TEST`).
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
  const indexEntries = [], indexMeta = [], hasKeyEntries = [], hasKeyMeta = [], expectEntries = [], expectMeta = [];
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
    } else if (e.kind === "index") {
      // The name is `index-name`, and the flag `partial` is the flag of the index (CNS-014).
      const kfs = seqOf(e["key-fields"].map((kf) => buildKeyField(e.id, kf)));
      const r = Parser.__default.BuildIndexEntry(optId(e.id), S(e["index-name"]), context, target, kfs, e.partial === true);
      if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
      indexEntries.push(r.dtor_value);
      indexMeta.push(e);
    } else if (e.kind === "index-has-key") {
      // The checker does not read the `partial` flag of an `index-has-key` entry: the flag of the index decides (CNS-015).
      const kfs = seqOf(e["key-fields"].map((kf) => buildKeyField(e.id, kf)));
      const r = Parser.__default.BuildHasKeyEntry(optId(e.id), S(e["index-name"]), context, target, kfs);
      if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
      hasKeyEntries.push(r.dtor_value);
      hasKeyMeta.push(e);
    } else if (e.kind === "expect") {
      // The test is one query. An entry whose query is outside the supported subset does not build (CNS-016).
      const r = Parser.__default.BuildExpectEntry(optId(e.id), context, target, S(e.test));
      if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
      expectEntries.push(r.dtor_value);
      expectMeta.push(e);
    }
  }
  return { entries: seqOf(entries), meta, cardEntries: seqOf(cardEntries), cardMeta, uniqEntries: seqOf(uniqEntries), uniqMeta,
    indexEntries: seqOf(indexEntries), indexMeta, hasKeyEntries: seqOf(hasKeyEntries), hasKeyMeta,
    expectEntries: seqOf(expectEntries), expectMeta };
}

// The filters of a parsed query, one for each `[?...]` selector.
const filtersOf = (query) => {
  const out = [];
  for (let i = 0; i < query.length; i++) if (query[i].dtor_sel.is_SelFilter) out.push(query[i].dtor_sel.dtor_f);
  return out;
};
// The member tests of a filter, each with whether a `!` is above it. A comparison (`==`) holds no member test.
const leavesOf = (f, negated = false) => {
  if (f.is_LExists) return [{ leaf: f, negated }];
  if (f.is_LNot) return leavesOf(f.dtor_e, !negated);
  if (f.is_LOr || f.is_LAnd) return [...leavesOf(f.dtor_l, negated), ...leavesOf(f.dtor_r, negated)];
  return [];
};
// A filter as text, with every constructor and the grouping. Two filters are the same when their texts are the same.
const operandShape = (o) => (o.is_ORel ? `@${JSON.stringify(fromStr(o.dtor_name))}` : JSON.stringify(fromStr(o.dtor_s)));
const formShape = (f) =>
  f.is_Present ? "Present" : f.is_HasItem ? "HasItem" : f.is_StartsWith ? `StartsWith(${JSON.stringify(fromStr(f.dtor_lit))})` : `HasChild(${shapeOf(f.dtor_f)})`;
const shapeOf = (e) =>
  e.is_LOr ? `LOr(${shapeOf(e.dtor_l)}, ${shapeOf(e.dtor_r)})`
  : e.is_LAnd ? `LAnd(${shapeOf(e.dtor_l)}, ${shapeOf(e.dtor_r)})`
  : e.is_LNot ? `LNot(${shapeOf(e.dtor_e)})`
  : e.is_LExists ? `LExists(${JSON.stringify(fromStr(e.dtor_name))}, ${formShape(e.dtor_form)})`
  : `LEq(${operandShape(e.dtor_a)}, ${operandShape(e.dtor_b)})`;
// A member test in a short text, for the message of a failed check.
const describeLeaf = ({ leaf, negated }) => `${negated ? "!" : ""}${shapeOf(leaf)}`;
// The filter that the test of `oscal-catalog-control-require-statement-when-appropriate` must parse to. The `&&` of
// the first comparison binds closer than each `||`, and each `||` groups to the left. Each member-child filter holds
// its own comparisons.
const STATEMENT_TEST_ID = "oscal-catalog-control-require-statement-when-appropriate";
const EXPECTED_STATEMENT_TEST =
  'LOr(LExists("props", HasChild(LOr(LOr(LOr(LAnd(LEq(@"name", "status"), LEq(@"value", "withdrawn")), LEq(@"value", "Withdrawn")), ' +
  'LEq(@"value", "reserved")), LEq(@"value", "superseded")))), LExists("parts", HasChild(LEq(@"name", "statement"))))';
// The check of the parsed filter tests. Returns the messages of the failed checks, and the number of queries checked.
function checkParsedFilters(manifest) {
  const failures = [];
  const count = { startsWith: 0, hasItem: 0 };
  const expect = (e, text, name, isForm, label, counter) => {
    const r = Parser.__default.ParseQuery(S(text));
    if (!r.is_Ok) { failures.push(`entry ${e.id}: query ${text} does not parse: ${fromStr(r.dtor_msg)}`); return; }
    // The query must hold exactly one test that is not a plain `@['name']`: the expected test, with no `!` above it.
    const tests = filtersOf(r.dtor_value).flatMap((f) => leavesOf(f)).filter((x) => !x.leaf.dtor_form.is_Present);
    count[counter]++;
    const ok = tests.length === 1 && !tests[0].negated && fromStr(tests[0].leaf.dtor_name) === name && isForm(tests[0].leaf.dtor_form);
    if (!ok) failures.push(`entry ${e.id}: query ${text} holds ${tests.map(describeLeaf).join(" and ") || "no such test"}, expected ${label}`);
  };
  // Only the entries of the six kinds that the checker runs. The other kind uses `match()` in other forms, and the
  // checker does not parse it.
  const handled = new Set(["allowed-values", "has-cardinality", "is-unique", "index", "index-has-key", "expect"]);
  for (const e of manifest.entries.filter((x) => handled.has(x.kind))) {
    const texts = [...e.context.document, ...e.target, ...(e["key-fields"] ?? []).flatMap((kf) => kf.target), ...(e.kind === "expect" ? [e.test] : [])];
    for (const text of texts) {
      if (/\bmatch\(/.test(text))
        expect(e, text, "href", (f) => f.is_StartsWith && fromStr(f.dtor_lit) === "#", 'LExists("href", StartsWith("#"))', "startsWith");
      if (/@\['party-uuids'\]\[\*\]\]/.test(text))
        expect(e, text, "party-uuids", (f) => f.is_HasItem, 'LExists("party-uuids", HasItem)', "hasItem");
    }
  }
  if (count.startsWith === 0) failures.push("no query of the six kinds has a match() test");
  if (count.hasItem === 0) failures.push("no query of the six kinds has a party-uuids test");
  // The complete parsed filter of the test with two member-child filters.
  const statement = manifest.entries.find((x) => x.kind === "expect" && x.id === STATEMENT_TEST_ID);
  if (statement === undefined) failures.push(`no expect entry ${STATEMENT_TEST_ID}`);
  else {
    const r = Parser.__default.ParseQuery(S(statement.test));
    if (!r.is_Ok) failures.push(`entry ${statement.id}: test ${statement.test} does not parse: ${fromStr(r.dtor_msg)}`);
    else {
      const filters = filtersOf(r.dtor_value);
      const shape = r.dtor_value.length === 1 && filters.length === 1 ? shapeOf(filters[0]) : "a query that is not one filter";
      if (shape !== EXPECTED_STATEMENT_TEST) failures.push(`entry ${statement.id}: test ${statement.test} parses to ${shape}, expected ${EXPECTED_STATEMENT_TEST}`);
    }
  }
  return { failures, count };
}

// The failures of the five entry points, in one Dafny-free list of `id TAB location` pairs.
const checkAll = (doc) => [
  ...failurePairs(Api.__default.Check(entries, doc)),
  ...failurePairs(Api.__default.CheckCardinality(cardEntries, doc)),
  ...failurePairs(Api.__default.CheckIsUnique(uniqEntries, doc)),
  ...failurePairs(Api.__default.CheckIndexes(indexEntries, hasKeyEntries, doc)),
  ...failurePairs(Api.__default.CheckExpect(expectEntries, doc)),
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
const { entries, meta, cardEntries, cardMeta, uniqEntries, uniqMeta, indexEntries, indexMeta, hasKeyEntries, hasKeyMeta, expectEntries, expectMeta } = buildEntries(manifest);
const kindIds = new Set([...meta, ...cardMeta, ...uniqMeta, ...indexMeta, ...hasKeyMeta, ...expectMeta].map((e) => e.id).filter((x) => x !== null));
const parsedFilters = checkParsedFilters(manifest);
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
const reportable = [...meta, ...cardMeta, ...uniqMeta, ...indexMeta, ...hasKeyMeta, ...expectMeta].filter((e) => e.reportable).map((e) => e.id);
const uncovered = [...new Set(reportable)].filter((i) => !seenExpected.has(i));
// Entries share an `id` (for example, one `index` entry and two `index-has-key` entries), so each count is over the
// positions of the manifest, not over the ids. An entry that is not reportable has no expected failure.
const cardExercised = cardMeta.filter((e) => seenExpected.has(e.id)).length;
const uniqExercised = uniqMeta.filter((e) => seenExpected.has(e.id)).length;
const indexExercised = indexMeta.filter((e) => seenExpected.has(e.id)).length;
const hasKeyExercised = hasKeyMeta.filter((e) => seenExpected.has(e.id)).length;
const expectExercised = expectMeta.filter((e) => seenExpected.has(e.id)).length;

console.log(JSON.stringify({ language: "js", entries: meta.length, cardinalityEntries: cardMeta.length, cardinalityExercised: cardExercised, uniqueEntries: uniqMeta.length, uniqueExercised: uniqExercised,
  indexEntries: indexMeta.length, indexExercised, indexReportable: indexMeta.filter((e) => e.reportable).length,
  hasKeyEntries: hasKeyMeta.length, hasKeyExercised, hasKeyReportable: hasKeyMeta.filter((e) => e.reportable).length,
  expectEntries: expectMeta.length, expectExercised, expectReportable: expectMeta.filter((e) => e.reportable).length,
  parsedFilters: { startsWith: parsedFilters.count.startsWith, hasItem: parsedFilters.count.hasItem, failures: parsedFilters.failures.length },
  summary, uncoveredReportable: uncovered.length, setupMs: Number(t1 - t0) / 1e6, runMs: Number(t2 - t1) / 1e6 }, null, 1));
for (const r of results) if (!r.ok) console.log("DISAGREE", r.id, "expected", JSON.stringify(r.exp), "got", JSON.stringify(r.got));
for (const m of parsedFilters.failures) console.log("PARSED-FILTER", m);
const outIdx = process.argv.indexOf("--out");
if (outIdx > 0) fs.writeFileSync(process.argv[outIdx + 1], JSON.stringify({ summary, results }, null, 1));
process.exit(results.every((r) => r.ok) && parsedFilters.failures.length === 0 ? 0 : 1);
