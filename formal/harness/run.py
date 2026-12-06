"""Python harness: loads the manifest and the document-level corpus cases, runs the compiled Dafny checker, and
compares the allowed-values, has-cardinality, is-unique, index, index-has-key and expect failures with the expected
ones. A failure is a pair of the `id` of its entry and its location as an RFC 9535 Normalized Path (CNS-017, CNS-024).
Pairs compare as multisets, over the failures of the five entry points (`Api.Check`, `Api.CheckCardinality`,
`Api.CheckIsUnique`, `Api.CheckIndexes` and `Api.CheckExpect`).

The parser is not proved, and no failure of release 1.2.3 can show a wrong meaning of the two filter tests that the
`index-has-key` entries use (see formal/REPORT.md). So the harness also checks the parsed form of those queries: each
query with `match(@['href'], '#(.|\\n|\\r)*')` must hold the test `StartsWith("#")` on `href`, and each query with
`@['party-uuids'][*]` as a test must hold the test `HasItem` on `party-uuids`. The harness exits with 1 and names the
entry and the query when a query holds another value.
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
    return (seq_of(entries), meta, seq_of(card_entries), card_meta, seq_of(uniq_entries), uniq_meta,
            seq_of(index_entries), index_meta, seq_of(has_key_entries), has_key_meta, seq_of(expect_entries), expect_meta)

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
    def expect(e, text, name, is_form, label, counter):
        r = Parser.default__.ParseQuery(S(text))
        if not r.is_Ok:
            failures.append(f"entry {e['id']}: query {text} does not parse: {from_str(r.msg)}")
            return
        # The query must hold exactly one test that is not a plain `@['name']`: the expected test, with no `!` above it.
        tests = [x for f in filters_of(r.value) for x in leaves_of(f) if not x[0].form.is_Present]
        count[counter] += 1
        ok = len(tests) == 1 and not tests[0][1] and from_str(tests[0][0].name) == name and is_form(tests[0][0].form)
        if not ok:
            held = " and ".join(describe_leaf(x) for x in tests) or "no such test"
            failures.append(f"entry {e['id']}: query {text} holds {held}, expected {label}")
    # Only the entries of the six kinds that the checker runs. The other kind uses `match()` in other forms, and the
    # checker does not parse it.
    handled = {"allowed-values", "has-cardinality", "is-unique", "index", "index-has-key", "expect"}
    for e in (x for x in manifest["entries"] if x["kind"] in handled):
        texts = (list(e["context"]["document"]) + list(e["target"]) + [q for kf in e.get("key-fields", []) for q in kf["target"]]
                 + ([e["test"]] if e["kind"] == "expect" else []))
        for text in texts:
            if re.search(r"\bmatch\(", text):
                expect(e, text, "href", lambda f: f.is_StartsWith and from_str(f.lit) == "#", 'LExists("href", StartsWith("#"))', "startsWith")
            if re.search(r"@\['party-uuids'\]\[\*\]\]", text):
                expect(e, text, "party-uuids", lambda f: f.is_HasItem, 'LExists("party-uuids", HasItem)', "hasItem")
    if count["startsWith"] == 0:
        failures.append("no query of the six kinds has a match() test")
    if count["hasItem"] == 0:
        failures.append("no query of the six kinds has a party-uuids test")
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

# The failures of the five entry points, as one list of `id TAB location` pairs.
def check_all(doc):
    return (failure_pairs(Api.default__.Check(entries, doc)) + failure_pairs(Api.default__.CheckCardinality(card_entries, doc))
            + failure_pairs(Api.default__.CheckIsUnique(uniq_entries, doc))
            + failure_pairs(Api.default__.CheckIndexes(index_entries, has_key_entries, doc))
            + failure_pairs(Api.default__.CheckExpect(expect_entries, doc)))

# ---- main --------------------------------------------------------------------------------------------------
def load(p):
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)

t0 = time.perf_counter()
manifest = load(MANIFEST)
entries, meta, card_entries, card_meta, uniq_entries, uniq_meta, index_entries, index_meta, has_key_entries, has_key_meta, expect_entries, expect_meta = build_entries(manifest)
kind_ids = {e["id"] for e in meta + card_meta + uniq_meta + index_meta + has_key_meta + expect_meta if e["id"] is not None}
parsed_failures, parsed_count = check_parsed_filters(manifest)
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

results = []
for w in work:
    doc = w["doc"] if "doc" in w else load(os.path.join(CORPUS, w["input"]))
    ts = time.perf_counter()
    fails = check_all(to_json(doc))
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
uncovered = [i for i in {e["id"] for e in meta + card_meta + uniq_meta + index_meta + has_key_meta + expect_meta if e["reportable"]} if i not in seen]
# Entries share an `id` (for example, one `index` entry and two `index-has-key` entries), so each count is over the
# positions of the manifest, not over the ids. An entry that is not reportable has no expected failure.
card_exercised = sum(1 for e in card_meta if e["id"] in seen)
uniq_exercised = sum(1 for e in uniq_meta if e["id"] in seen)
index_exercised = sum(1 for e in index_meta if e["id"] in seen)
has_key_exercised = sum(1 for e in has_key_meta if e["id"] in seen)
expect_exercised = sum(1 for e in expect_meta if e["id"] in seen)
print(json.dumps(dict(language="python", entries=len(meta), cardinalityEntries=len(card_meta),
                      cardinalityExercised=card_exercised, uniqueEntries=len(uniq_meta), uniqueExercised=uniq_exercised,
                      indexEntries=len(index_meta), indexExercised=index_exercised,
                      indexReportable=sum(1 for e in index_meta if e["reportable"]),
                      hasKeyEntries=len(has_key_meta), hasKeyExercised=has_key_exercised,
                      hasKeyReportable=sum(1 for e in has_key_meta if e["reportable"]),
                      expectEntries=len(expect_meta), expectExercised=expect_exercised,
                      expectReportable=sum(1 for e in expect_meta if e["reportable"]),
                      parsedFilters=dict(startsWith=parsed_count["startsWith"], hasItem=parsed_count["hasItem"], failures=len(parsed_failures)),
                      summary=summary, uncoveredReportable=len(uncovered),
                      setupMs=(t1 - t0) * 1000, runMs=(t2 - t1) * 1000), indent=1))
for r in results:
    if not r["ok"]:
        print("DISAGREE", r["id"], "expected", json.dumps(r["exp"]), "got", json.dumps(r["got"]))
for m in parsed_failures:
    print("PARSED-FILTER", m)
if "--out" in sys.argv:
    with open(sys.argv[sys.argv.index("--out") + 1], "w") as fh:
        json.dump(dict(summary=summary, results=results), fh, indent=1)
sys.exit(0 if all(r["ok"] for r in results) and not parsed_failures else 1)
