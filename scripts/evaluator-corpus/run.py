# Copyright 2026 Always August, LLC
# SPDX-License-Identifier: Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Test program of the Python evaluator (STO-074). It is store tooling and is not in the archive.
Usage: python3 -I run.py LIB MANIFEST WORK
  LIB       the directory of a copy of evaluator/python/, imported by its directory name
  MANIFEST  manifest/<release>/constraints.json
  WORK      a JSON list of { id, input }, where input is the path of a JSON document
It prints one JSON line first, { rejected: [id] }: the identifiers of the `matches` entries that
`Parser.BuildMatchesEntry` rejects. The program holds no list of these entries. It runs the other entries.
For each work item it prints one JSON line, { id, failures: [{ id, location }], ms }. The failures are those of
`Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches`,
in one list. ms is the time of the six calls together, in milliseconds.
The location is an RFC 9535 Normalized Path. A failure of an entry without an identifier has the identifier "<null-id>"."""
import importlib, json, os, sys, time

sys.setrecursionlimit(10000)
lib, manifest_file, work_file = (os.path.abspath(p) for p in sys.argv[1:4])
sys.path.insert(0, os.path.dirname(lib))
_dafny, Spec, Parser, Api = (importlib.import_module(os.path.basename(lib) + "." + m) for m in ("_dafny", "Spec", "Parser", "Api"))


def S(s):
    return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, s))


def seq_of(xs):
    return _dafny.Seq(list(xs))


def to_json(v):
    if v is None:
        return Spec.Json_JNull()
    if isinstance(v, bool):
        return Spec.Json_JBool(v)
    if isinstance(v, (int, float)):
        return Spec.Json_JNum(S(repr(v)))
    if isinstance(v, str):
        return Spec.Json_JStr(S(v))
    if isinstance(v, list):
        return Spec.Json_JArr(seq_of(to_json(x) for x in v))
    return Spec.Json_JObj(seq_of(Spec.Member_Member(S(k), to_json(x)) for k, x in v.items()))


def from_str(seq):
    return "".join(seq)


SHORT_ESCAPES = {"\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t", "'": "\\'", "\\": "\\\\"}


def normalized_name(name):
    out = []
    for c in name:
        if c in SHORT_ESCAPES:
            out.append(SHORT_ESCAPES[c])
        elif ord(c) < 0x20:
            out.append("\\u%04x" % ord(c))
        else:
            out.append(c)
    return "".join(out)


def normalized_path(path):
    out = "$"
    for seg in path:
        out += "['%s']" % normalized_name(from_str(seg.k)) if seg.is_SKey else "[%d]" % seg.i
    return out


def load(p):
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)


def bound(n):
    # A bound of a has-cardinality entry is an Option<nat>. The manifest omits a bound that does not apply.
    return Spec.Option_None() if n is None else Spec.Option_Some(n)


def prefix(p):
    # The prefix of a key field is an Option<string>. The manifest omits a prefix that does not apply.
    return Spec.Option_None() if p is None else Spec.Option_Some(S(p))
def key_field(e, kf):
    r = Parser.default__.BuildKeyField(seq_of(S(q) for q in kf["target"]), prefix(kf.get("prefix")))
    if not r.is_Ok:
        raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
    return r.value
entries = []
card_entries = []
uniq_entries = []
index_entries = []
has_key_entries = []
expect_entries = []
matches_entries = []
rejected = []
for e in load(manifest_file)["entries"]:
    if e["kind"] not in ("allowed-values", "has-cardinality", "is-unique", "index", "index-has-key", "expect", "matches"):
        continue
    opt = Spec.Option_None() if e["id"] is None else Spec.Option_Some(S(e["id"]))
    context = seq_of(S(q) for q in e["context"]["document"])
    target = seq_of(S(q) for q in e["target"])
    if e["kind"] == "matches":
        # The builder gives an error for a pattern outside the supported set. The entry is then reported, not run.
        m = Parser.default__.BuildMatchesEntry(opt, context, target, S(e["pattern"]))
        if m.is_Ok:
            matches_entries.append(m.value)
        else:
            rejected.append("<null-id>" if e["id"] is None else e["id"])
        continue
    if e["kind"] == "allowed-values":
        r = Parser.default__.BuildEntry(opt, context, target, seq_of(S(v) for v in e["values"]), e["allow-other"])
    elif e["kind"] == "has-cardinality":
        r = Parser.default__.BuildCardEntry(opt, context, target, bound(e.get("min-occurs")), bound(e.get("max-occurs")))
    elif e["kind"] == "is-unique":
        r = Parser.default__.BuildUniqEntry(opt, context, target, seq_of(key_field(e, kf) for kf in e["key-fields"]))
    elif e["kind"] == "index":
        # The name of an `index` or `index-has-key` entry is its `index-name`. The checker reads the flag `partial` from
        # the `index` entries only, because the flag of the index decides (CNS-015).
        r = Parser.default__.BuildIndexEntry(opt, S(e["index-name"]), context, target,
                                             seq_of(key_field(e, kf) for kf in e["key-fields"]), e.get("partial") is True)
    elif e["kind"] == "expect":
        r = Parser.default__.BuildExpectEntry(opt, context, target, S(e["test"]))
    else:
        r = Parser.default__.BuildHasKeyEntry(opt, S(e["index-name"]), context, target, seq_of(key_field(e, kf) for kf in e["key-fields"]))
    if not r.is_Ok:
        raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
    {"allowed-values": entries, "has-cardinality": card_entries, "is-unique": uniq_entries, "index": index_entries,
     "index-has-key": has_key_entries, "expect": expect_entries}[e["kind"]].append(r.value)
entry_seq = seq_of(entries)
card_seq = seq_of(card_entries)
uniq_seq = seq_of(uniq_entries)
index_seq = seq_of(index_entries)
has_key_seq = seq_of(has_key_entries)
expect_seq = seq_of(expect_entries)
matches_seq = seq_of(matches_entries)
print(json.dumps({"rejected": rejected}))

for w in load(work_file):
    doc = to_json(load(w["input"]))
    start = time.perf_counter()
    fails = (list(Api.default__.Check(entry_seq, doc)) + list(Api.default__.CheckCardinality(card_seq, doc))
             + list(Api.default__.CheckIsUnique(uniq_seq, doc)) + list(Api.default__.CheckIndexes(index_seq, has_key_seq, doc))
             + list(Api.default__.CheckExpect(expect_seq, doc)) + list(Api.default__.CheckMatches(matches_seq, doc)))
    ms = (time.perf_counter() - start) * 1000
    failures = [{"id": from_str(f.id_.v) if f.id_.is_Some else "<null-id>", "location": normalized_path(f.location)} for f in fails]
    print(json.dumps({"id": w["id"], "failures": failures, "ms": ms}))
