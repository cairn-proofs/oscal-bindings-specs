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

"""Benchmark program of the Python evaluator. It is store tooling and is not in the archive.
scripts/bench-evaluator.ts starts a few processes of this program for each document. A process loads its input once.
Usage: python3 -I -B run.py LIB MANIFEST DOC --mode MODE [--entry ENTRY] [--samples N] [--repeats N]
         [--phases require|optional|off] [--unique on|off] [--indexes on|off] [--expect on|off] [--matches on|off] [--entries E,E] [--expected FILE] [--inputs FILE] [--out DIR]
         [--name NAME] [--top N]
  LIB       the directory of a copy of evaluator/python/, imported by its directory name
  MANIFEST  manifest/<release>/constraints.json
  DOC       the path of a JSON document ("-" in mode corpus)
  MODE      time | memory | corpus | profile-cpu | profile-alloc
  --unique    `off` leaves out the is-unique entries and Api.CheckIsUnique, for an evaluator that lacks them. Default: on
  --indexes   `off` leaves out the index and index-has-key entries and Api.CheckIndexes, for an evaluator that lacks them. Default: on
  --expect    `off` leaves out the expect entries and Api.CheckExpect, for an evaluator that lacks them. Default: on
  --matches   `off` leaves out the matches entries and Api.CheckMatches, for an evaluator that lacks them. Default: on
  --entries   the entry points that mode time samples. Default: check,cardinality,unique,indexes,expect,matches,all (without the entry points that
              --unique off, --indexes off, --expect off or --matches off leave out, and without all when one of them is off)
  --expected  JSON { check: [...], cardinality: [...], unique: [...], indexes: [...], expect: [...], matches: [...] }: the expected failures of DOC as "id TAB location", sorted
  --inputs    JSON [{ id, input, expected: { check, cardinality, unique, indexes, expect, matches } }]: the documents of mode corpus
A matches entry whose pattern Parser.BuildMatchesEntry rejects is left out. The expected failures hold no failure of such an entry.
The JSON parsing, the manifest parsing, the entry construction and the conversion of the documents to Dafny values
happen before any timed region. Each mode but `memory` first runs Api.Check, Api.CheckCardinality, Api.CheckIsUnique,
Api.CheckIndexes, Api.CheckExpect and Api.CheckMatches once on each document and compares the failures with the expected ones. A wrong result prints
{ error: "wrong-result", details } and exits with 4, and no time is printed. The timed region holds the calls of `Api.Check`,
`Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` (modes time and corpus), or each internal step
(phases of mode time). Mode corpus times the loop that runs all six calls on each document, `--repeats` times, and gives the time of the loop
and of each document for each repeat.
When an internal step that the phases need is missing, mode `time` with `--phases require` prints
{ error: "missing-step", step } and exits with 3. With `--phases optional` it skips the phases and says which step.
It prints one JSON line."""
import gc, importlib, json, os, resource, subprocess, sys, time

sys.setrecursionlimit(10000)


def flag(name, default=None):
    argv = sys.argv
    return argv[argv.index("--" + name) + 1] if "--" + name in argv else default


lib, manifest_file = (os.path.abspath(p) for p in sys.argv[1:3])
doc_file = sys.argv[3]
mode = flag("mode")
entry = flag("entry", "all")
samples_n = int(flag("samples", "3"))
repeats_n = int(flag("repeats", "5"))
phases_mode = flag("phases", "require")
use_unique = flag("unique", "on") != "off"
use_indexes = flag("indexes", "on") != "off"
use_expect = flag("expect", "on") != "off"
use_matches = flag("matches", "on") != "off"
timed_entries = flag("entries", ",".join(["check", "cardinality"] + (["unique"] if use_unique else []) + (["indexes"] if use_indexes else [])
                                         + (["expect"] if use_expect else []) + (["matches"] if use_matches else [])
                                         + (["all"] if use_unique and use_indexes and use_expect and use_matches else []))).split(",")
expected_file = flag("expected")
inputs_file = flag("inputs")
out_dir = flag("out")
out_name = flag("name", "profile")
top = int(flag("top", "10"))
sys.path.insert(0, os.path.dirname(lib))
pkg = os.path.basename(lib)
_dafny, Spec, Data, Impl, Parser, Api = (importlib.import_module(pkg + "." + m) for m in ("_dafny", "Spec", "Data", "Impl", "Parser", "Api"))

ENTRIES = ["check", "cardinality", "unique", "indexes", "expect", "matches", "all"]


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


def pairs_of(seq):
    """The failures of a Dafny list as sorted "id TAB location" strings."""
    return sorted("%s\t%s" % (from_str(f.id_.v) if f.id_.is_Some else "<null-id>", normalized_path(f.location)) for f in seq)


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
for e in load(manifest_file)["entries"]:
    wanted = (e["kind"] in ("allowed-values", "has-cardinality") or (use_unique and e["kind"] == "is-unique")
              or (use_indexes and e["kind"] in ("index", "index-has-key")) or (use_expect and e["kind"] == "expect")
              or (use_matches and e["kind"] == "matches"))
    if not wanted:
        continue
    opt = Spec.Option_None() if e["id"] is None else Spec.Option_Some(S(e["id"]))
    context = seq_of(S(q) for q in e["context"]["document"])
    target = seq_of(S(q) for q in e["target"])
    if e["kind"] == "matches":
        # The builder gives an error for a pattern outside the supported set. The entry is then left out.
        m = Parser.default__.BuildMatchesEntry(opt, context, target, S(e["pattern"]))
        if m.is_Ok:
            matches_entries.append(m.value)
        continue
    if e["kind"] == "allowed-values":
        r = Parser.default__.BuildEntry(opt, context, target, seq_of(S(v) for v in e["values"]), e["allow-other"])
    elif e["kind"] == "has-cardinality":
        r = Parser.default__.BuildCardEntry(opt, context, target, bound(e.get("min-occurs")), bound(e.get("max-occurs")))
    elif e["kind"] == "is-unique":
        r = Parser.default__.BuildUniqEntry(opt, context, target, seq_of(key_field(e, kf) for kf in e["key-fields"]))
    elif e["kind"] == "index":
        # The name of an index or index-has-key entry is its `index-name`. The checker reads the flag `partial` from the index entries only.
        r = Parser.default__.BuildIndexEntry(opt, S(e["index-name"]), context, target, seq_of(key_field(e, kf) for kf in e["key-fields"]), e.get("partial") is True)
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


def call(d, which):
    """The calls of one entry point, in the order Api.Check, Api.CheckCardinality, Api.CheckIsUnique, Api.CheckIndexes,
    Api.CheckExpect, Api.CheckMatches. The entry point `all` runs the six calls, or the calls that `--unique off`,
    `--indexes off`, `--expect off` and `--matches off` leave in."""
    lists = []
    if which in ("check", "all"):
        lists.append(Api.default__.Check(entry_seq, d))
    if which in ("cardinality", "all"):
        lists.append(Api.default__.CheckCardinality(card_seq, d))
    if which == "unique" or (which == "all" and use_unique):
        lists.append(Api.default__.CheckIsUnique(uniq_seq, d))
    if which == "indexes" or (which == "all" and use_indexes):
        lists.append(Api.default__.CheckIndexes(index_seq, has_key_seq, d))
    if which == "expect" or (which == "all" and use_expect):
        lists.append(Api.default__.CheckExpect(expect_seq, d))
    if which == "matches" or (which == "all" and use_matches):
        lists.append(Api.default__.CheckMatches(matches_seq, d))
    return lists


def count(lists):
    return sum(len(x) for x in lists)


def emit(o):
    print(json.dumps(o))


def ms_since(start):
    return (time.perf_counter() - start) * 1000


# ---- the verification --------------------------------------------------------------------------------------


def differences(label, got, want):
    """The lines that say how the sorted failures `got` differ from the sorted failures `want`."""
    if got == want:
        return []
    got_set, want_set = set(got), set(want)
    missing = [p for p in want if p not in got_set]
    extra = [p for p in got if p not in want_set]

    def show(items):
        return json.dumps(items[:3]) + (f" and {len(items) - 3} more" if len(items) > 3 else "")

    return [f"{label}: expected {len(want)} failures, got {len(got)}; missing {show(missing)}; unexpected {show(extra)}"]


def verify(label, d, want):
    """Runs all calls on a converted document. It gives the failure counts and the lines of the differences."""
    check, cardinality, *rest = call(d, "all")
    lines = differences(f"{label}: allowed-values", pairs_of(check), want["check"]) + differences(f"{label}: has-cardinality", pairs_of(cardinality), want["cardinality"])
    unique = rest.pop(0) if use_unique else None
    indexes = rest.pop(0) if use_indexes else None
    expect = rest.pop(0) if use_expect else None
    matches = rest.pop(0) if use_matches else None
    if unique is not None:
        lines += differences(f"{label}: is-unique", pairs_of(unique), want["unique"])
    if indexes is not None:
        lines += differences(f"{label}: index and index-has-key", pairs_of(indexes), want["indexes"])
    if expect is not None:
        lines += differences(f"{label}: expect", pairs_of(expect), want["expect"])
    if matches is not None:
        lines += differences(f"{label}: matches", pairs_of(matches), want["matches"])
    counts = {"check": len(check), "cardinality": len(cardinality), "unique": len(unique) if unique is not None else 0,
              "indexes": len(indexes) if indexes is not None else 0, "expect": len(expect) if expect is not None else 0,
              "matches": len(matches) if matches is not None else 0}
    return lines, {**counts, "all": sum(counts.values())}


def wrong_result(details):
    emit({"error": "wrong-result", "details": details[:20]})
    sys.exit(4)


def unstable(label, got, want):
    emit({"error": "unstable-result", "details": [f"{label}: a timed call gave {got} failures and the verified call gave {want}"]})
    sys.exit(5)


# ---- memory ------------------------------------------------------------------------------------------------


def peak_rss():
    """The high-water mark of the process, in bytes. ru_maxrss is in bytes on macOS and in kilobytes on Linux."""
    maxrss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return maxrss if sys.platform == "darwin" else maxrss * 1024


def rss_now():
    """The resident memory of the process, in bytes: /proc on Linux, `ps` elsewhere."""
    try:
        with open("/proc/self/statm") as fh:
            return int(fh.read().split()[1]) * os.sysconf("SC_PAGE_SIZE")
    except OSError:
        out = subprocess.run(["ps", "-o", "rss=", "-p", str(os.getpid())], capture_output=True, text=True, check=True).stdout
        return int(out.strip()) * 1024


def settle():
    """Collect the garbage of the parsing, so that the baseline is the memory that the evaluator inputs hold."""
    gc.collect()


# ---- the internal steps ------------------------------------------------------------------------------------

STEPS = [("Impl", Impl, "BuildQIndexI"), ("Impl", Impl, "TargetsAllI"), ("Impl", Impl, "BuildTableI"), ("Impl", Impl, "EntryFailuresI"),
         ("Impl", Impl, "CardEntryFailuresI"), ("Spec", Spec, "AsEntry")]
# The steps of Api.CheckIsUnique. An evaluator without is-unique lacks them, so `--unique off` does not look for them.
UNIQUE_STEPS = [("Api", Api, "CheckIsUnique"), ("Impl", Impl, "UniqEntryFailuresI"), ("Spec", Spec, "UniqAsEntry")]
# The steps of Api.CheckIndexes. An evaluator without the index kinds lacks them, so `--indexes off` does not look for them.
INDEXES_STEPS = [("Api", Api, "CheckIndexes"), ("Impl", Impl, "ProcessAllNamesI"), ("Spec", Spec, "IndexAsEntry"), ("Spec", Spec, "HasKeyAsEntry")]
# The steps of Api.CheckExpect. An evaluator without the expect kind lacks them, so `--expect off` does not look for them.
EXPECT_STEPS = [("Api", Api, "CheckExpect"), ("Impl", Impl, "ExpectEntryFailuresI"), ("Spec", Spec, "ExpectAsEntry")]
# The steps of Api.CheckMatches. An evaluator without the matches kind lacks them, so `--matches off` does not look for them.
MATCHES_STEPS = [("Api", Api, "CheckMatches"), ("Impl", Impl, "MatchesEntryFailuresI"), ("Spec", Spec, "MatchesAsEntry")]


def missing_step():
    """The first internal step that the evaluator does not define, as `Module.Name`, or None."""
    for module_name, module, name in STEPS + (UNIQUE_STEPS if use_unique else []) + (INDEXES_STEPS if use_indexes else []) + (EXPECT_STEPS if use_expect else []) + (MATCHES_STEPS if use_matches else []):
        if not callable(getattr(module.default__, name, None)):
            return f"{module_name}.{name}"
    return None


def new_buf():
    buf = Data.Buf()
    buf.ctor__(Spec.Failure_Failure(Spec.Option_None(), _dafny.SeqWithoutIsStrInference([])))
    return buf


def steps(d, which, lap):
    """`Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` or `Api.CheckMatches`
    step by step: the steps of Impl.CheckAllowedValues and Impl.CheckHasCardinality, the index build and
    Impl.UniqEntryFailuresI for is-unique, the index build and Impl.ProcessAllNamesI for index and index-has-key, the index
    build and Impl.ExpectEntryFailuresI for expect, and the index build and Impl.MatchesEntryFailuresI for matches. `lap(name)` is called after each step. It gives the number of failures."""
    if which == "check":
        idx = Impl.default__.BuildQIndexI(entry_seq, d)
        lap("index")
        tg, total = Impl.default__.TargetsAllI(entry_seq, d, idx)
        lap("targets")
        app = Impl.default__.BuildTableI(tg, total)
        lap("table")
        ob = new_buf()
        for i in range(len(entry_seq)):
            Impl.default__.EntryFailuresI(entry_seq, d, tg, app, i, ob)
        n = len(ob.ToSeq())
        lap("failures")
    elif which == "indexes":
        mapped = _dafny.SeqWithoutIsStrInference([Spec.default__.IndexAsEntry(index_seq[i]) for i in range(len(index_seq))]
                                                 + [Spec.default__.HasKeyAsEntry(has_key_seq[i]) for i in range(len(has_key_seq))])
        idx = Impl.default__.BuildQIndexI(mapped, d)
        lap("indexes-index")
        ires, hres = Impl.default__.ProcessAllNamesI(index_seq, has_key_seq, d, idx)
        n = sum(len(x) for x in ires) + sum(len(x) for x in hres)
        lap("indexes-names")
    elif which == "matches":
        mapped = _dafny.SeqWithoutIsStrInference([Spec.default__.MatchesAsEntry(matches_seq[i]) for i in range(len(matches_seq))])
        idx = Impl.default__.BuildQIndexI(mapped, d)
        lap("matches-index")
        ob = new_buf()
        for i in range(len(matches_seq)):
            ob.AppendSeq(Impl.default__.MatchesEntryFailuresI(matches_seq[i], d, idx))
        n = len(ob.ToSeq())
        lap("matches-failures")
    elif which == "expect":
        mapped = _dafny.SeqWithoutIsStrInference([Spec.default__.ExpectAsEntry(expect_seq[i]) for i in range(len(expect_seq))])
        idx = Impl.default__.BuildQIndexI(mapped, d)
        lap("expect-index")
        ob = new_buf()
        for i in range(len(expect_seq)):
            ob.AppendSeq(Impl.default__.ExpectEntryFailuresI(expect_seq[i], d, idx))
        n = len(ob.ToSeq())
        lap("expect-failures")
    elif which == "unique":
        mapped = _dafny.SeqWithoutIsStrInference([Spec.default__.UniqAsEntry(uniq_seq[i]) for i in range(len(uniq_seq))])
        idx = Impl.default__.BuildQIndexI(mapped, d)
        lap("unique-index")
        ob = new_buf()
        for i in range(len(uniq_seq)):
            ob.AppendSeq(Impl.default__.UniqEntryFailuresI(uniq_seq[i], d, idx))
        n = len(ob.ToSeq())
        lap("unique-failures")
    else:
        mapped = _dafny.SeqWithoutIsStrInference([Spec.default__.AsEntry(card_seq[i]) for i in range(len(card_seq))])
        idx = Impl.default__.BuildQIndexI(mapped, d)
        lap("card-index")
        ob = new_buf()
        for i in range(len(card_seq)):
            ob.AppendSeq(Impl.default__.CardEntryFailuresI(card_seq[i], d, idx))
        n = len(ob.ToSeq())
        lap("card-failures")
    return n


def phases_of(d, which, expected_count):
    """The phases of one entry point, timed once."""
    phases = []
    last = [time.perf_counter()]

    def lap(name):
        t = time.perf_counter()
        phases.append({"name": name, "ms": (t - last[0]) * 1000})
        last[0] = time.perf_counter()

    n = steps(d, which, lap)
    if n != expected_count:
        unstable(f"phases of {which}", n, expected_count)
    return phases


# ---- the modes ---------------------------------------------------------------------------------------------


def time_mode():
    d, want = to_json(load(doc_file)), load(expected_file)
    missing = None if phases_mode == "off" else missing_step()
    if missing is not None and phases_mode == "require":
        emit({"error": "missing-step", "step": missing})
        sys.exit(3)
    # The first run of all calls is the verification. Its time is the cold time of a fresh process.
    settle()
    cold_start = time.perf_counter()
    lines, counts = verify("document", d, want)
    cold_run_ms = ms_since(cold_start)
    if lines:
        wrong_result(lines)
    samples = {e: [] for e in timed_entries}
    for _ in range(samples_n):
        for e in timed_entries:
            start = time.perf_counter()
            lists = call(d, e)
            ms = ms_since(start)
            if count(lists) != counts[e]:
                unstable(e, count(lists), counts[e])
            samples[e].append(ms)
    reply = {"mode": mode, "counts": counts, "coldRunMs": cold_run_ms, "samples": samples}
    if phases_mode != "off":
        if missing is None:
            reply["phases"] = {"check": phases_of(d, "check", counts["check"]), "cardinality": phases_of(d, "cardinality", counts["cardinality"])}
            if use_unique:
                reply["phases"]["unique"] = phases_of(d, "unique", counts["unique"])
            if use_indexes:
                reply["phases"]["indexes"] = phases_of(d, "indexes", counts["indexes"])
            if use_expect:
                reply["phases"]["expect"] = phases_of(d, "expect", counts["expect"])
            if use_matches:
                reply["phases"]["matches"] = phases_of(d, "matches", counts["matches"])
        else:
            reply["phasesSkipped"] = missing
    emit(reply)


def memory_mode():
    d = to_json(load(doc_file))
    settle()
    before = {"rssBeforeBytes": rss_now(), "peakRssBeforeBytes": peak_rss()}
    lists = call(d, entry)
    emit({"mode": mode, "entry": entry, "failureCount": count(lists), "memory": {**before, "peakRssBytes": peak_rss()}})


def corpus_mode():
    inputs = load(inputs_file)
    docs = [to_json(load(i["input"])) for i in inputs]
    lines = []
    counts = {e: 0 for e in ENTRIES}
    for i, d in zip(inputs, docs):
        more, c = verify(i["id"], d, i["expected"])
        lines += more
        for e in ENTRIES:
            counts[e] += c[e]
    if lines:
        wrong_result(lines)
    settle()
    # The loop runs all calls on each document. totals holds one time for each repeat, per_document[document] one per repeat.
    totals = []
    per_document = [[] for _ in docs]
    for _ in range(repeats_n):
        found = 0
        start = time.perf_counter()
        for i, d in enumerate(docs):
            t = time.perf_counter()
            found += count(call(d, "all"))
            per_document[i].append(ms_since(t))
        totals.append(ms_since(start))
        if found != counts["all"]:
            unstable("corpus", found, counts["all"])
    emit({"mode": mode, "documents": len(docs), "counts": counts, "totals": totals, "perDocument": per_document})


def profile_file(extension):
    return os.path.join(out_dir, out_name + extension)


def profile_mode():
    d, want = to_json(load(doc_file)), load(expected_file)
    lines, counts = verify("document", d, want)
    if lines:
        wrong_result(lines)
    settle()
    if mode == "profile-cpu":
        import cProfile, pstats

        profiler = cProfile.Profile()
        start = time.perf_counter()
        profiler.enable()
        lists = call(d, "all")
        profiler.disable()
        ms = ms_since(start)
        file = profile_file(".prof")
        profiler.dump_stats(file)
        stats = pstats.Stats(profiler).stats
        total = sum(v[2] for v in stats.values())
        rows = sorted(stats.items(), key=lambda kv: kv[1][2], reverse=True)[:top]
        tops = [
            {"name": f"{name} {os.path.basename(filename)}:{line}" if filename != "~" else name, "selfMs": tt * 1000, "selfPct": 100 * tt / total if total else 0}
            for (filename, line, name), (cc, nc, tt, ct, callers) in rows
        ]
        emit({"mode": mode, "entry": "all", "ms": ms, "failureCount": count(lists), "files": [file], "top": tops})
        return
    import tracemalloc

    tracemalloc.start(1)
    traced = []
    snapshot = []

    def lap(name):
        current, peak = tracemalloc.get_traced_memory()
        traced.append({"name": name, "tracedBytes": current, "tracedPeakBytes": peak})
        # The table build is the point where the index, the target nodes and the table are all alive.
        if name == "table":
            snapshot.append(tracemalloc.take_snapshot())

    start = time.perf_counter()
    n = steps(d, "check", lap) + steps(d, "cardinality", lap) + (steps(d, "unique", lap) if use_unique else 0) + (steps(d, "indexes", lap) if use_indexes else 0) + (steps(d, "expect", lap) if use_expect else 0) + (steps(d, "matches", lap) if use_matches else 0)
    ms = ms_since(start)
    snap = snapshot[0]
    sites = snap.statistics("lineno")[:top]
    file = profile_file(".tracemalloc.json")
    with open(file, "w") as fh:
        json.dump({"steps": traced, "liveAtTable": [{"site": str(s.traceback), "bytes": s.size, "blocks": s.count} for s in snap.statistics("lineno")[:200]]}, fh)
    emit({
        "mode": mode, "entry": "all", "ms": ms, "failureCount": n, "files": [file], "steps": traced, "peakRssBytes": peak_rss(),
        "top": [{"name": f"{os.path.basename(s.traceback[0].filename)}:{s.traceback[0].lineno}", "bytes": s.size} for s in sites],
    })


if mode == "time":
    time_mode()
elif mode == "memory":
    memory_mode()
elif mode == "corpus":
    corpus_mode()
elif mode in ("profile-cpu", "profile-alloc"):
    profile_mode()
else:
    raise RuntimeError(f"unknown mode: {mode}")
