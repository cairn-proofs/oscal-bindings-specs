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

// Test program of the JavaScript evaluator (STO-074). It is store tooling and is not in the archive.
// Usage: node run.cjs LIB MANIFEST WORK
//   LIB       the index.js of a copy of evaluator/javascript/
//   MANIFEST  manifest/<release>/constraints.json
//   WORK      a JSON list of { id, input }, where input is the path of a JSON document
// It prints one JSON line first, { rejected: [id] }: the identifiers of the `matches` entries that
// `Parser.BuildMatchesEntry` rejects. The program holds no list of these entries. It runs the other entries.
// For each work item it prints one JSON line, { id, failures: [{ id, location }], ms }. The failures are those of
// `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and
// `Api.CheckMatches`, in one list. ms is the time of the six calls together, in milliseconds.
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
  // oxlint-disable-next-line no-control-regex -- the pattern names the C0 control characters on purpose
  name.replace(/[\\'\u0000-\u001f]/g, (c) => SHORT_ESCAPES[c] ?? "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const normalizedPath = (p) => {
  let out = "$";
  for (let i = 0; i < p.length; i++) out += p[i].is_SKey ? `['${normalizedName(fromStr(p[i].dtor_k))}']` : `[${p[i].dtor_i.toString()}]`;
  return out;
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
const rejected = [];
const KINDS = new Set(["allowed-values", "has-cardinality", "is-unique", "index", "index-has-key", "expect", "matches"]);
for (const e of JSON.parse(fs.readFileSync(manifestFile, "utf8")).entries) {
  if (!KINDS.has(e.kind)) continue;
  const id = e.id === null ? Spec.Option.create_None() : Spec.Option.create_Some(S(e.id));
  const context = seqOf(e.context.document.map(S));
  const target = seqOf(e.target.map(S));
  if (e.kind === "matches") {
    // The builder gives an error for a pattern outside the supported set. The entry is then reported, not run.
    const m = Parser.__default.BuildMatchesEntry(id, context, target, S(e.pattern));
    if (m.is_Ok) matchesEntries.push(m.dtor_value);
    else rejected.push(e.id === null ? "<null-id>" : e.id);
    continue;
  }
  const kfs = () => seqOf(e["key-fields"].map((kf) => keyField(e, kf)));
  // The name of an `index` or `index-has-key` entry is its `index-name`. The checker reads the flag `partial` from the
  // `index` entries only, because the flag of the index decides (CNS-015).
  const r = e.kind === "allowed-values"
    ? Parser.__default.BuildEntry(id, context, target, seqOf(e.values.map(S)), e["allow-other"])
    : e.kind === "has-cardinality"
      ? Parser.__default.BuildCardEntry(id, context, target, bound(e["min-occurs"]), bound(e["max-occurs"]))
      : e.kind === "is-unique"
        ? Parser.__default.BuildUniqEntry(id, context, target, kfs())
        : e.kind === "index"
          ? Parser.__default.BuildIndexEntry(id, S(e["index-name"]), context, target, kfs(), e.partial === true)
          : e.kind === "expect"
            ? Parser.__default.BuildExpectEntry(id, context, target, S(e.test))
            : Parser.__default.BuildHasKeyEntry(id, S(e["index-name"]), context, target, kfs());
  if (!r.is_Ok) throw new Error(`entry ${e.id}: ${fromStr(r.dtor_msg)}`);
  const list = { "allowed-values": entries, "has-cardinality": cardEntries, "is-unique": uniqEntries, index: indexEntries, "index-has-key": hasKeyEntries, expect: expectEntries }[e.kind];
  list.push(r.dtor_value);
}
const entrySeq = seqOf(entries);
const cardSeq = seqOf(cardEntries);
const uniqSeq = seqOf(uniqEntries);
const indexSeq = seqOf(indexEntries);
const hasKeySeq = seqOf(hasKeyEntries);
const expectSeq = seqOf(expectEntries);
const matchesSeq = seqOf(matchesEntries);
console.log(JSON.stringify({ rejected }));

for (const w of JSON.parse(fs.readFileSync(workFile, "utf8"))) {
  const doc = toJson(JSON.parse(fs.readFileSync(w.input, "utf8")));
  const start = process.hrtime.bigint();
  const fails = [Api.__default.Check(entrySeq, doc), Api.__default.CheckCardinality(cardSeq, doc), Api.__default.CheckIsUnique(uniqSeq, doc), Api.__default.CheckIndexes(indexSeq, hasKeySeq, doc), Api.__default.CheckExpect(expectSeq, doc), Api.__default.CheckMatches(matchesSeq, doc)];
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
