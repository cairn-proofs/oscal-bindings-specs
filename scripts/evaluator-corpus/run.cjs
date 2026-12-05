// Test program of the JavaScript evaluator (STO-074). It is store tooling and is not in the archive.
// Usage: node run.cjs LIB MANIFEST WORK
//   LIB       the index.js of a copy of evaluator/javascript/
//   MANIFEST  manifest/<release>/constraints.json
//   WORK      a JSON list of { id, input }, where input is the path of a JSON document
// For each work item it prints one JSON line, { id, failures: [{ id, location }], ms }. The failures are those of
// `Api.Check` and `Api.CheckCardinality`, in one list. ms is the time of both calls together, in milliseconds.
// The location is an RFC 9535 Normalized Path. A failure of an entry without an identifier has the identifier "<null-id>".
"use strict";
const fs = require("fs");
const path = require("path");
const [lib, manifestFile, workFile] = process.argv.slice(2);
const { _dafny, Spec, Parser, Api } = require(path.resolve(lib));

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
  name.replace(/[\\'\u0000-\u001f]/g, (c) => SHORT_ESCAPES[c] ?? "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const normalizedPath = (p) => {
  let out = "$";
  for (let i = 0; i < p.length; i++) out += p[i].is_SKey ? `['${normalizedName(fromStr(p[i].dtor_k))}']` : `[${p[i].dtor_i.toString()}]`;
  return out;
};

// A bound of a has-cardinality entry is an Option<nat>. The manifest omits a bound that does not apply.
const bound = (n) => (n === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(_dafny.ZERO.plus(n)));

const entries = [];
const cardEntries = [];
for (const e of JSON.parse(fs.readFileSync(manifestFile, "utf8")).entries) {
  if (e.kind !== "allowed-values" && e.kind !== "has-cardinality") continue;
  const id = e.id === null ? Spec.Option.create_None() : Spec.Option.create_Some(S(e.id));
  const context = seqOf(e.context.document.map(S));
  const target = seqOf(e.target.map(S));
  const r = e.kind === "allowed-values"
    ? Parser.__default.BuildEntry(id, context, target, seqOf(e.values.map(S)), e["allow-other"])
    : Parser.__default.BuildCardEntry(id, context, target, bound(e["min-occurs"]), bound(e["max-occurs"]));
  if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
  (e.kind === "allowed-values" ? entries : cardEntries).push(r.dtor_value);
}
const entrySeq = seqOf(entries);
const cardSeq = seqOf(cardEntries);

for (const w of JSON.parse(fs.readFileSync(workFile, "utf8"))) {
  const doc = toJson(JSON.parse(fs.readFileSync(w.input, "utf8")));
  const start = process.hrtime.bigint();
  const fails = [Api.__default.Check(entrySeq, doc), Api.__default.CheckCardinality(cardSeq, doc)];
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  const failures = [];
  for (const list of fails) {
    for (let i = 0; i < list.length; i++) {
      const id = list[i].dtor_id;
      failures.push({ id: id.is_Some ? fromStr(id.dtor_v) : "<null-id>", location: normalizedPath(list[i].dtor_location) });
    }
  }
  console.log(JSON.stringify({ id: w.id, failures, ms }));
}
