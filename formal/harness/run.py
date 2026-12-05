"""Python harness: loads the manifest and the document-level corpus cases, runs the compiled Dafny checker, and
compares the allowed-values, has-cardinality and is-unique failures with the expected ones. A failure is a pair of
the `id` of its entry and its location as an RFC 9535 Normalized Path (CNS-017, CNS-024). Pairs compare as multisets,
over the failures of the three entry points (`Api.Check`, `Api.CheckCardinality` and `Api.CheckIsUnique`).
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
    return seq_of(entries), meta, seq_of(card_entries), card_meta, seq_of(uniq_entries), uniq_meta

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

# The failures of the three entry points, as one list of `id TAB location` pairs.
def check_all(doc):
    return (failure_pairs(Api.default__.Check(entries, doc)) + failure_pairs(Api.default__.CheckCardinality(card_entries, doc))
            + failure_pairs(Api.default__.CheckIsUnique(uniq_entries, doc)))

# ---- main --------------------------------------------------------------------------------------------------
def load(p):
    with open(p, encoding="utf-8") as fh:
        return json.load(fh)

t0 = time.perf_counter()
manifest = load(MANIFEST)
entries, meta, card_entries, card_meta, uniq_entries, uniq_meta = build_entries(manifest)
kind_ids = {e["id"] for e in meta + card_meta + uniq_meta if e["id"] is not None}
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
uncovered = [i for i in {e["id"] for e in meta + card_meta + uniq_meta if e["reportable"]} if i not in seen]
card_exercised = sum(1 for e in card_meta if e["id"] in seen)
uniq_exercised = sum(1 for e in uniq_meta if e["id"] in seen)
print(json.dumps(dict(language="python", entries=len(meta), cardinalityEntries=len(card_meta),
                      cardinalityExercised=card_exercised, uniqueEntries=len(uniq_meta), uniqueExercised=uniq_exercised, summary=summary, uncoveredReportable=len(uncovered),
                      setupMs=(t1 - t0) * 1000, runMs=(t2 - t1) * 1000), indent=1))
for r in results:
    if not r["ok"]:
        print("DISAGREE", r["id"], "expected", json.dumps(r["exp"]), "got", json.dumps(r["got"]))
if "--out" in sys.argv:
    with open(sys.argv[sys.argv.index("--out") + 1], "w") as fh:
        json.dump(dict(summary=summary, results=results), fh, indent=1)
sys.exit(0 if all(r["ok"] for r in results) else 1)
