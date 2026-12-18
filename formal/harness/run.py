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

"""Python harness: loads the manifest and the document-level corpus cases, runs the compiled Dafny checker, and
compares the allowed-values, has-cardinality, is-unique, index, index-has-key, expect and matches failures with the
expected ones. A failure is a pair of the `id` of its entry and its location as an RFC 9535 Normalized Path (CNS-017,
CNS-024). Pairs compare as multisets, over the failures of the six entry points (`Api.Check`, `Api.CheckCardinality`,
`Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches`).

The checker supports a subset of the patterns of the `matches` kind. `Parser.BuildMatchesEntry` gives an error for each
other pattern. The harness holds no list of the entries that it rejects: it builds each `matches` entry, compares the
failures of the entries that build, and reports the identifiers of the others as `matchesRejected`.

The parser is not proved, and no failure of release 1.2.3 can show a wrong meaning of the two filter tests that the
`index-has-key` entries use (see formal/REPORT.md). So the harness also checks the parsed form of those queries: each
query with `match(@['href'], '#(.|\\n|\\r)*')` must hold the test `StartsWith("#")` on `href`, and each query with
`@['party-uuids'][*]` as a test must hold the test `HasItem` on `party-uuids`. The `match()` test must have a `!` above
it exactly when the query text has `!(match(`. The harness exits with 1 and names the entry and the query when a query
holds another value.

The pattern parser is not proved. So the harness compares the parsed form of the pattern of each `matches` entry that
builds with an expected form (`EXPECTED_PATTERNS`), and it runs the pattern cases of `pattern-cases.json`: for each
pattern, an array of JSON values and the expected result of each value. The manifest queries limit the values that an
entry can test, so the pattern cases use an entry with the target query `$[0][*]` on the array.
The test of the expect entry `oscal-catalog-control-require-statement-when-appropriate` holds two member-child filters.
A leaf list cannot show their grouping, so the harness compares the complete parsed filter with the expected tree
(`EXPECTED_STATEMENT_TEST`).
Usage: python3 -I harness/run.py [--out build/results-py.json]
       FORMAL_PY_LIB=DIR python3 -I harness/run.py ...   use the package in DIR (a copy of evaluator/python/)
       python3 -I harness/run.py --doc FILE   run the checker on one JSON document, print its failures and its time"""
import json, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.setrecursionlimit(10000)
if os.environ.get("FORMAL_PY_LIB"):
    # A copy of evaluator/python/ at another path: a package, so import it by its directory name.
    import importlib
    _lib = os.path.abspath(os.environ["FORMAL_PY_LIB"])
    sys.path.insert(0, os.path.dirname(_lib))
    _dafny, Spec, Parser, Api = (importlib.import_module(os.path.basename(_lib) + "." + m) for m in ("_dafny", "Spec", "Parser", "Api"))
else:
    sys.path.insert(0, os.path.join(HERE, "../build/py/formal-py"))
    import _dafny, Spec, Parser, Api  # noqa: E402  (the generated modules)

ROOT = os.path.abspath(os.path.join(HERE, "../.."))
MANIFEST = os.path.join(ROOT, "manifest/1.2.3/constraints.json")
CORPUS = os.path.join(ROOT, "corpus/1.2.3")

# ---- adapters: Python values to Dafny values ---------------------------------------------------------------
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

def opt_id(i):
    return Spec.Option_None() if i is None else Spec.Option_Some(S(i))

# A bound of a has-cardinality entry is an Option<nat>. The manifest omits a bound that does not apply (CNS-011).
def opt_bound(n):
    return Spec.Option_None() if n is None else Spec.Option_Some(n)

# The prefix of a key field is an Option<string>. The manifest omits a prefix that does not apply (CNS-012).
def opt_prefix(p):
    return Spec.Option_None() if p is None else Spec.Option_Some(S(p))
def build_key_field(entry_id, kf):
    r = Parser.default__.BuildKeyField(seq_of(S(q) for q in kf["target"]), opt_prefix(kf.get("prefix")))
    if not r.is_Ok:
        raise RuntimeError(f"entry {entry_id}: {from_str(r.msg)}")
    return r.value
def build_entries(manifest):
    entries, meta, card_entries, card_meta, uniq_entries, uniq_meta = [], [], [], [], [], []
    index_entries, index_meta, has_key_entries, has_key_meta = [], [], [], []
    expect_entries, expect_meta = [], []
    matches_entries, matches_meta, matches_rejected = [], [], []
    for e in manifest["entries"]:
        if e["kind"] == "allowed-values":
            r = Parser.default__.BuildEntry(opt_id(e["id"]), seq_of(S(q) for q in e["context"]["document"]),
                                            seq_of(S(q) for q in e["target"]), seq_of(S(v) for v in e["values"]),
                                            e["allow-other"])
            if not r.is_Ok:
                raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
            entries.append(r.value)
            meta.append(e)
        elif e["kind"] == "has-cardinality":
            r = Parser.default__.BuildCardEntry(opt_id(e["id"]), seq_of(S(q) for q in e["context"]["document"]),
                                                seq_of(S(q) for q in e["target"]), opt_bound(e.get("min-occurs")),
                                                opt_bound(e.get("max-occurs")))
            if not r.is_Ok:
                raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
            card_entries.append(r.value)
            card_meta.append(e)
        elif e["kind"] == "is-unique":
            kfs = seq_of(build_key_field(e["id"], kf) for kf in e["key-fields"])
            r = Parser.default__.BuildUniqEntry(opt_id(e["id"]), seq_of(S(q) for q in e["context"]["document"]),
                                                seq_of(S(q) for q in e["target"]), kfs)
            if not r.is_Ok:
                raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
            uniq_entries.append(r.value)
            uniq_meta.append(e)
        elif e["kind"] == "index":
            # The name is `index-name`, and the flag `partial` is the flag of the index (CNS-014).
            kfs = seq_of(build_key_field(e["id"], kf) for kf in e["key-fields"])
            r = Parser.default__.BuildIndexEntry(opt_id(e["id"]), S(e["index-name"]), seq_of(S(q) for q in e["context"]["document"]),
                                                 seq_of(S(q) for q in e["target"]), kfs, e.get("partial") is True)
            if not r.is_Ok:
                raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
            index_entries.append(r.value)
            index_meta.append(e)
        elif e["kind"] == "index-has-key":
            # The checker does not read the `partial` flag of an `index-has-key` entry: the flag of the index decides (CNS-015).
            kfs = seq_of(build_key_field(e["id"], kf) for kf in e["key-fields"])
            r = Parser.default__.BuildHasKeyEntry(opt_id(e["id"]), S(e["index-name"]), seq_of(S(q) for q in e["context"]["document"]),
                                                  seq_of(S(q) for q in e["target"]), kfs)
            if not r.is_Ok:
                raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
            has_key_entries.append(r.value)
            has_key_meta.append(e)
        elif e["kind"] == "expect":
            # The test is one query. An entry whose query is outside the supported subset does not build (CNS-016).
            r = Parser.default__.BuildExpectEntry(opt_id(e["id"]), seq_of(S(q) for q in e["context"]["document"]),
                                                  seq_of(S(q) for q in e["target"]), S(e["test"]))
            if not r.is_Ok:
                raise RuntimeError(f"entry {e['id']}: {from_str(r.msg)}")
            expect_entries.append(r.value)
            expect_meta.append(e)
        elif e["kind"] == "matches":
            # An entry whose pattern is outside the supported set does not build (CNS-010). This is not an error of
            # the harness: the entry goes to `matches_rejected`, and scripts/formal-check.ts checks the list of run.js.
            r = Parser.default__.BuildMatchesEntry(opt_id(e["id"]), seq_of(S(q) for q in e["context"]["document"]),
                                                   seq_of(S(q) for q in e["target"]), S(e["pattern"]))
            if r.is_Ok:
                matches_entries.append(r.value)
                matches_meta.append(e)
            else:
                matches_rejected.append(e["id"])
    return (seq_of(entries), meta, seq_of(card_entries), card_meta, seq_of(uniq_entries), uniq_meta,
            seq_of(index_entries), index_meta, seq_of(has_key_entries), has_key_meta, seq_of(expect_entries), expect_meta,
            seq_of(matches_entries), matches_meta, matches_rejected)

# The filters of a parsed query, one for each `[?...]` selector.
def filters_of(query):
    return [seg.sel.f for seg in query if seg.sel.is_SelFilter]

# The member tests of a filter, each with whether a `!` is above it. A comparison (`==`) holds no member test.
def leaves_of(f, negated=False):
    if f.is_LExists:
        return [(f, negated)]
    if f.is_LNot:
        return leaves_of(f.e, not negated)
    if f.is_LOr or f.is_LAnd:
        return leaves_of(f.l, negated) + leaves_of(f.r, negated)
    return []

# A filter as text, with every constructor and the grouping. Two filters are the same when their texts are the same.
def operand_shape(o):
    return "@" + json.dumps(from_str(o.name)) if o.is_ORel else json.dumps(from_str(o.s))
def form_shape(f):
    if f.is_Present:
        return "Present"
    if f.is_HasItem:
        return "HasItem"
    if f.is_StartsWith:
        return "StartsWith(%s)" % json.dumps(from_str(f.lit))
    return "HasChild(%s)" % shape_of(f.f)
def shape_of(e):
    if e.is_LOr:
        return "LOr(%s, %s)" % (shape_of(e.l), shape_of(e.r))
    if e.is_LAnd:
        return "LAnd(%s, %s)" % (shape_of(e.l), shape_of(e.r))
    if e.is_LNot:
        return "LNot(%s)" % shape_of(e.e)
    if e.is_LExists:
        return "LExists(%s, %s)" % (json.dumps(from_str(e.name)), form_shape(e.form))
    return "LEq(%s, %s)" % (operand_shape(e.a), operand_shape(e.b))
# A member test in a short text, for the message of a failed check.
def describe_leaf(leaf):
    f, negated = leaf
    return "%s%s" % ("!" if negated else "", shape_of(f))
# The filter that the test of `oscal-catalog-control-require-statement-when-appropriate` must parse to. The `&&` of
# the first comparison binds closer than each `||`, and each `||` groups to the left. Each member-child filter holds
# its own comparisons.
STATEMENT_TEST_ID = "oscal-catalog-control-require-statement-when-appropriate"
EXPECTED_STATEMENT_TEST = (
    'LOr(LExists("props", HasChild(LOr(LOr(LOr(LAnd(LEq(@"name", "status"), LEq(@"value", "withdrawn")), LEq(@"value", "Withdrawn")), '
    'LEq(@"value", "reserved")), LEq(@"value", "superseded")))), LExists("parts", HasChild(LEq(@"name", "statement"))))')

# The check of the parsed filter tests. Returns the messages of the failed checks, and the number of queries checked.
def check_parsed_filters(manifest):
    import re
    failures, count = [], {"startsWith": 0, "hasItem": 0}
    def expect(e, text, name, is_form, label, counter, negated):
        r = Parser.default__.ParseQuery(S(text))
        if not r.is_Ok:
            failures.append(f"entry {e['id']}: query {text} does not parse: {from_str(r.msg)}")
            return
        # The query must hold exactly one test that is not a plain `@['name']`: the expected test, with the expected `!`.
        tests = [x for f in filters_of(r.value) for x in leaves_of(f) if not x[0].form.is_Present]
        count[counter] += 1
        ok = len(tests) == 1 and tests[0][1] == negated and from_str(tests[0][0].name) == name and is_form(tests[0][0].form)
        if not ok:
            held = " and ".join(describe_leaf(x) for x in tests) or "no such test"
            failures.append(f"entry {e['id']}: query {text} holds {held}, expected {'!' if negated else ''}{label}")
    # The entries of the seven kinds. The target queries of four `matches` entries hold `!(match(...))`: the test must
    # then have a `!` above it. Each other `match()` test must have none.
    for e in manifest["entries"]:
        texts = (list(e["context"]["document"]) + list(e["target"]) + [q for kf in e.get("key-fields", []) for q in kf["target"]]
                 + ([e["test"]] if e["kind"] == "expect" else []))
        for text in texts:
            if re.search(r"\bmatch\(", text):
                expect(e, text, "href", lambda f: f.is_StartsWith and from_str(f.lit) == "#", 'LExists("href", StartsWith("#"))', "startsWith",
                       re.search(r"!\s*\(\s*match\(", text) is not None)
            if re.search(r"@\['party-uuids'\]\[\*\]\]", text):
                expect(e, text, "party-uuids", lambda f: f.is_HasItem, 'LExists("party-uuids", HasItem)', "hasItem", False)
    if count["startsWith"] == 0:
        failures.append("no query of the seven kinds has a match() test")
    if count["hasItem"] == 0:
        failures.append("no query of the seven kinds has a party-uuids test")
    # The complete parsed filter of the test with two member-child filters.
    statement = next((x for x in manifest["entries"] if x["kind"] == "expect" and x["id"] == STATEMENT_TEST_ID), None)
    if statement is None:
        failures.append(f"no expect entry {STATEMENT_TEST_ID}")
    else:
        r = Parser.default__.ParseQuery(S(statement["test"]))
        if not r.is_Ok:
            failures.append(f"entry {statement['id']}: test {statement['test']} does not parse: {from_str(r.msg)}")
        else:
            filters = filters_of(r.value)
            shape = shape_of(filters[0]) if len(r.value) == 1 and len(filters) == 1 else "a query that is not one filter"
            if shape != EXPECTED_STATEMENT_TEST:
                failures.append(f"entry {statement['id']}: test {statement['test']} parses to {shape}, expected {EXPECTED_STATEMENT_TEST}")
    return failures, count

# ---- the parsed patterns of the matches entries -------------------------------------------------------------
# A parsed pattern as text, with each item, its class ranges, its `negated` flag, `min` and `max`. A character is
# written as `U+` and its code point in hexadecimal digits, so that a space or a line break is visible.
def char_shape(c):
    return "U+%04X" % ord(c)
def class_shape(cls):
    ranges = [char_shape(r.lo) if r.lo == r.hi else char_shape(r.lo) + "-" + char_shape(r.hi) for r in cls.ranges]
    return "[%s%s]" % ("^" if cls.negated else "", " ".join(ranges))
def pattern_shape(p):
    if p.is_PTrimmedLine:
        return "PTrimmedLine"
    if p.is_PFragment:
        return "PFragment"
    return "PItems(%s)" % " ".join("%s{%d,%s}" % (class_shape(it.cls), it.min_, it.max_.v if it.max_.is_Some else "") for it in p.items)

# The expected form of each supported pattern of release 1.2.3, in the notation of `pattern_shape`. `cls` takes the
# `negated` flag and the ranges: one character, or the two ends of a range. `item` takes a class, `min` and `max`
# (None for no maximum).
def cls(negated, *ranges):
    return "[%s%s]" % ("^" if negated else "", " ".join("-".join(char_shape(c) for c in r) for r in ranges))
def item(c, lo, hi):
    return "%s{%d,%s}" % (c, lo, "" if hi is None else hi)
def items(*its):
    return "PItems(%s)" % " ".join(its)
HEX = cls(False, "09", "af", "AF")
UUID_HEX = cls(False, "09", "AF", "af")
DASH = item(cls(False, "-"), 1, 1)
NOT_SPACE = cls(True, " ", "\t", "\n", "\r")
EXPECTED_PATTERNS = {
    "[0-9a-fA-F]{56}": items(item(HEX, 56, 56)),
    "[0-9a-fA-F]{64}": items(item(HEX, 64, 64)),
    "[0-9a-fA-F]{96}": items(item(HEX, 96, 96)),
    "[0-9a-fA-F]{128}": items(item(HEX, 128, 128)),
    "[A-Z]{2}": items(item(cls(False, "AZ"), 2, 2)),
    "[+-]?[0-9]+": items(item(cls(False, "+", "-"), 0, 1), item(cls(False, "09"), 1, None)),
    "[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[45][0-9A-Fa-f]{3}-[89ABab][0-9A-Fa-f]{3}-[0-9A-Fa-f]{12}":
        items(item(UUID_HEX, 8, 8), DASH, item(UUID_HEX, 4, 4), DASH, item(cls(False, "4", "5"), 1, 1), item(UUID_HEX, 3, 3), DASH,
              item(cls(False, "8", "9", "A", "B", "a", "b"), 1, 1), item(UUID_HEX, 3, 3), DASH, item(UUID_HEX, 12, 12)),
    "[a-zA-Z][a-zA-Z0-9+\\-.]+:.*[^ \\t\\n\\r]":
        items(item(cls(False, "az", "AZ"), 1, 1), item(cls(False, "az", "AZ", "09", "+", "-", "."), 1, None), item(cls(False, ":"), 1, 1),
              item(cls(True, "\n", "\r"), 0, None), item(NOT_SPACE, 1, 1)),
    "[^ \\t\\n\\r](.*[^ \\t\\n\\r])?": "PTrimmedLine",
    "(([0-9a-zA-Z._~/?!$&'()*+;=:@-]|,)|%[0-9A-F][0-9A-F])+": "PFragment",
}

# The check of one pattern text: its parsed form must be the expected form. Returns the message of a failed check, or
# None.
def check_parsed_pattern(owner, text):
    r = Parser.default__.ParsePattern(S(text))
    if not r.is_Ok:
        return f"{owner}: pattern {text} does not parse: {from_str(r.msg)}"
    expected = EXPECTED_PATTERNS.get(text)
    if expected is None:
        return f"{owner}: pattern {text} parses, and the harness has no expected form for it"
    shape = pattern_shape(r.value)
    return None if shape == expected else f"{owner}: pattern {text} parses to {shape}, expected {expected}"

# The check of the patterns of the `matches` entries that build. Returns the messages of the failed checks.
def check_parsed_patterns(metas):
    return [m for m in (check_parsed_pattern(f"entry {e['id']}", e["pattern"]) for e in metas) if m is not None]

# The RFC 9535 Normalized Path of a Dafny Path (section 2.7): `$`, then ['name'] or [index] for each step. In a
# name, `'` and `\\` get a backslash, and each control character below U+0020 is written as \\b \\f \\n \\r \\t or
# \\u00xx with lower-case hex digits. Nothing else is escaped.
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

# One string for each failure, `id TAB location`; an entry without an id gives `<null-id>`.
def pair_of(id_, location):
    return id_ + "\t" + location

def failure_pairs(fails):
    out = []
    for f in fails:
        i = f.id_
        out.append(pair_of(from_str(i.v) if i.is_Some else "<null-id>", normalized_path(f.location)))
    return out

# The failures of the six entry points, as one list of `id TAB location` pairs.
def check_all(doc):
    return (failure_pairs(Api.default__.Check(entries, doc)) + failure_pairs(Api.default__.CheckCardinality(card_entries, doc))
            + failure_pairs(Api.default__.CheckIsUnique(uniq_entries, doc))
            + failure_pairs(Api.default__.CheckIndexes(index_entries, has_key_entries, doc))
            + failure_pairs(Api.default__.CheckExpect(expect_entries, doc))
            + failure_pairs(Api.default__.CheckMatches(matches_entries, doc)))

# ---- main --------------------------------------------------------------------------------------------------
def load(p):
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)

t0 = time.perf_counter()
manifest = load(MANIFEST)
(entries, meta, card_entries, card_meta, uniq_entries, uniq_meta, index_entries, index_meta, has_key_entries, has_key_meta,
 expect_entries, expect_meta, matches_entries, matches_meta, matches_rejected) = build_entries(manifest)
# The identifiers of the entries that the checker runs. A `matches` entry that did not build is not in the set, so the
# harness does not compare its expected failures.
all_meta = meta + card_meta + uniq_meta + index_meta + has_key_meta + expect_meta + matches_meta
kind_ids = {e["id"] for e in all_meta if e["id"] is not None}
parsed_failures, parsed_count = check_parsed_filters(manifest)
parsed_patterns = check_parsed_patterns(matches_meta)
t1 = time.perf_counter()

# One document from a path: print the failures (`id TAB location`) and the time of the check, and stop (task 1.3).
if "--doc" in sys.argv:
    file = sys.argv[sys.argv.index("--doc") + 1]
    doc = to_json(load(file))
    ts = time.perf_counter()
    fails = check_all(doc)
    ms = (time.perf_counter() - ts) * 1000
    print(json.dumps({"language": "py", "file": file, "ms": ms, "failures": sorted(fails)}))
    sys.exit(0)

cases = load(os.path.join(CORPUS, "cases.json"))["cases"]
work = []
for c in cases:
    if c["operation"] == "parse" and "expected-constraints" in c:
        work.append(dict(id=c["id"], kind="failing", input=c["input"], expected=[pair_of(x["id"], x["location"]) for x in c["expected-constraints"] if x["id"] in kind_ids]))
    elif c["operation"] == "round-trip" and c["input"].endswith(".json"):
        work.append(dict(id=c["id"], kind="valid", input=c["input"], expected=[]))
covered = {w["input"] for w in work}
for f in sorted(os.listdir(os.path.join(CORPUS, "documents/valid"))):
    rel = "documents/valid/" + f
    if f.endswith(".json") and rel not in covered:
        work.append(dict(id="extra/" + f, kind="valid-extra", input=rel, expected=[]))

# Directed cases written for this harness (not corpus cases): union rule, filter edge cases, non-string values.
for c in load(os.path.join(HERE, "extra-cases.json")):
    work.append(dict(id="directed/" + c["id"], kind="directed", doc=c["document"], expected=[pair_of(x["id"], x["location"]) for x in c["expected"]]))

# The pattern cases (not corpus cases): one entry for each pattern, with the context query `$` and the target query
# `$[0][*]`, on the array of the values. A value that must not match gives one failure at its position. The entry has
# the identifier `pattern/` and the identifier of the case.
for c in load(os.path.join(HERE, "pattern-cases.json")):
    pid = "pattern/" + c["id"]
    wrong = check_parsed_pattern(f"pattern case {c['id']}", c["pattern"])
    if wrong is not None:
        parsed_patterns.append(wrong)
    r = Parser.default__.BuildMatchesEntry(opt_id(pid), seq_of([S("$")]), seq_of([S("$[0][*]")]), S(c["pattern"]))
    if not r.is_Ok:
        parsed_patterns.append(f"pattern case {c['id']}: the entry does not build: {from_str(r.msg)}")
        continue
    work.append(dict(id=pid, kind="pattern", doc=[v["value"] for v in c["values"]], only=seq_of([r.value]),
                     expected=[pair_of(pid, "$[%d]" % i) for i, v in enumerate(c["values"]) if not v["matches"]]))

results = []
for w in work:
    doc = w["doc"] if "doc" in w else load(os.path.join(CORPUS, w["input"]))
    ts = time.perf_counter()
    fails = failure_pairs(Api.default__.CheckMatches(w["only"], to_json(doc))) if "only" in w else check_all(to_json(doc))
    ms = (time.perf_counter() - ts) * 1000
    got = sorted(fails)
    exp = sorted(w["expected"])
    results.append(dict(id=w["id"], kind=w["kind"], ok=got == exp, ms=ms, got=got, exp=exp))
t2 = time.perf_counter()

summary = {}
for r in results:
    s = summary.setdefault(r["kind"], dict(total=0, agree=0))
    s["total"] += 1
    s["agree"] += r["ok"]
seen = {p.split("\t")[0] for r in results for p in r["exp"]}
uncovered = [i for i in {e["id"] for e in all_meta if e["reportable"]} if i not in seen]
# Entries share an `id` (for example, one `index` entry and two `index-has-key` entries), so each count is over the
# positions of the manifest, not over the ids. An entry that is not reportable has no expected failure.
card_exercised = sum(1 for e in card_meta if e["id"] in seen)
uniq_exercised = sum(1 for e in uniq_meta if e["id"] in seen)
index_exercised = sum(1 for e in index_meta if e["id"] in seen)
has_key_exercised = sum(1 for e in has_key_meta if e["id"] in seen)
expect_exercised = sum(1 for e in expect_meta if e["id"] in seen)
matches_exercised = sum(1 for e in matches_meta if e["id"] in seen)
print(json.dumps(dict(language="python", entries=len(meta), cardinalityEntries=len(card_meta),
                      cardinalityExercised=card_exercised, uniqueEntries=len(uniq_meta), uniqueExercised=uniq_exercised,
                      indexEntries=len(index_meta), indexExercised=index_exercised,
                      indexReportable=sum(1 for e in index_meta if e["reportable"]),
                      hasKeyEntries=len(has_key_meta), hasKeyExercised=has_key_exercised,
                      hasKeyReportable=sum(1 for e in has_key_meta if e["reportable"]),
                      expectEntries=len(expect_meta), expectExercised=expect_exercised,
                      expectReportable=sum(1 for e in expect_meta if e["reportable"]),
                      matchesEntries=len(matches_meta), matchesExercised=matches_exercised,
                      matchesReportable=sum(1 for e in matches_meta if e["reportable"]), matchesRejected=matches_rejected,
                      parsedFilters=dict(startsWith=parsed_count["startsWith"], hasItem=parsed_count["hasItem"], failures=len(parsed_failures)),
                      parsedPatterns=dict(checked=len(matches_meta), failures=len(parsed_patterns)),
                      summary=summary, uncoveredReportable=len(uncovered),
                      setupMs=(t1 - t0) * 1000, runMs=(t2 - t1) * 1000), indent=1))
for r in results:
    if not r["ok"]:
        print("DISAGREE", r["id"], "expected", json.dumps(r["exp"]), "got", json.dumps(r["got"]))
for m in parsed_failures:
    print("PARSED-FILTER", m)
for m in parsed_patterns:
    print("PARSED-PATTERN", m)
if "--out" in sys.argv:
    with open(sys.argv[sys.argv.index("--out") + 1], "w") as fh:
        json.dump(dict(summary=summary, matchesRejected=matches_rejected, results=results), fh, indent=1)
sys.exit(0 if all(r["ok"] for r in results) and not parsed_failures and not parsed_patterns else 1)
