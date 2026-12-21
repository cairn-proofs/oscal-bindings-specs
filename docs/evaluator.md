# The verified constraint evaluator

The spec artifact holds one evaluator for the `allowed-values`, `has-cardinality`, `is-unique`,
`index`, `index-has-key`, `expect` and `matches` kinds. For the `matches` kind, it checks the
entries with a supported pattern only. It is the translation of a Dafny checker. Dafny proves
that the checker gives the failures that the Dafny specification defines. A JavaScript or Python
binding copies one directory of the archive, and a Go binding requires the Go directory as a module.
The binding calls six functions and needs no Dafny.

## What the evaluator does

The evaluator takes the entries of `manifest/<release>/constraints.json` and one JSON document. It
checks the entries of these kinds:

1. `allowed-values`, with the function `Api.Check`.
2. `has-cardinality`, with the function `Api.CheckCardinality`.
3. `is-unique`, with the function `Api.CheckIsUnique`.
4. `index` and `index-has-key`, together, with the function `Api.CheckIndexes`.
5. `expect`, with the function `Api.CheckExpect`.
6. `matches`, with the function `Api.CheckMatches`, for each entry with a supported pattern. The
   section [Supported patterns](#supported-patterns) gives these patterns. The section
   [The `matches` entries that the evaluator does not
   check](#the-matches-entries-that-the-evaluator-does-not-check) names the other entries.

It gives the failures of the document for those entries, as the requirements of the
`constraint-validation` capability define them. A binding calls the six functions on the same
document and joins the six lists of failures. An `index-has-key` entry reads the index that the
`index` entries of its name define, so one function takes the entries of both kinds. The other
kinds do not interact, so the order of the calls does not change the failures. A binding calls
`Api.CheckIndexes` for a document only, because the check of an element does not include these
two kinds (CNS-018). The evaluator does not check the other kinds. It does not check an element. A
binding checks those with its own code.

## The API

The functions are `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`,
`Api.CheckExpect` and `Api.CheckMatches`. Their Dafny signatures are:

```dafny
method Check(entries: seq<Spec.Entry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.Failures(entries, doc)

method CheckCardinality(entries: seq<Spec.CardEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.CardFailures(entries, doc)
method CheckIsUnique(entries: seq<Spec.UniqEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.UniqFailures(entries, doc)
method CheckIndexes(ixs: seq<Spec.IndexEntry>, hks: seq<Spec.HasKeyEntry>, doc: Spec.Json)
    returns (out: seq<Spec.Failure>)
  ensures out == Spec.IndexFailures(ixs, hks, doc)
method CheckExpect(entries: seq<Spec.ExpectEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.ExpectFailures(entries, doc)
method CheckMatches(entries: seq<Spec.MatchesEntry>, doc: Spec.Json) returns (out: seq<Spec.Failure>)
  ensures out == Spec.MatchesFailures(entries, doc)
```

Each `ensures` line is a theorem that Dafny proves. For each list of entries and each document,
`Check` returns exactly the failures of `Spec.Failures`, `CheckCardinality` returns exactly the
failures of `Spec.CardFailures`, `CheckIsUnique` returns exactly the failures of
`Spec.UniqFailures`, `CheckIndexes` returns exactly the failures of `Spec.IndexFailures`,
`CheckExpect` returns exactly the failures of `Spec.ExpectFailures`, and `CheckMatches` returns
exactly the failures of `Spec.MatchesFailures`. A
`has-cardinality` entry fails at its context node when the number of its target nodes is below
`min-occurs` or above `max-occurs`. An `is-unique` entry fails at a target node when an earlier
target node of the same context node has the same key. The first of the nodes with the same key
gives no failure, and a node without a key gives none.

An `index` entry adds its target nodes to the index of its name. The index holds each node once,
and it holds no node without a key. An `index` entry fails at a node when an earlier node of the
index has the same key, in the order of locations. An `index-has-key` entry fails at a target node
for each key of the node that the index of its name does not hold. A key that one node gives twice
gives one failure. An `index-has-key` entry gives no failure when an `index` entry of its name
states that the index is partial.

An `expect` entry runs its test query on an array that holds only one target node. It fails at
that target node when the test selects no node of the array. A target node that two context nodes
select gives one failure. The test query uses the filter forms that the parser accepts. For each
other form, `Parser.BuildExpectEntry` returns `Err(message)`.

A `matches` entry fails at a target node when the node does not hold a string that the pattern
matches in full. A target node that holds a number, a boolean, `null`, an array or an object gives
one failure. A target node that two context nodes select gives one failure.

The values are Dafny datatypes:

1. `Spec.Json` is one of `JNull`, `JBool(b)`, `JNum(lexeme)`, `JStr(s)`, `JArr(items)` or
   `JObj(members)`. A number keeps its text. An object keeps its members in document order, as a
   list of `Member(key, value)`.
2. `Spec.Entry` is the value that `Parser.BuildEntry(id, docContext, target, values, allowOther)`
   returns. `id` is a `Spec.Option` of a string. The three lists hold the query texts and the
   allowed values of one manifest entry. The call returns `Ok(entry)` or `Err(message)`.
3. `Spec.CardEntry` is the value that
   `Parser.BuildCardEntry(id, docContext, target, min, max)` returns. `id` and the two lists are as
   for `Parser.BuildEntry`. `min` and `max` are the bounds `min-occurs` and `max-occurs` of the
   manifest entry. Each bound is a `Spec.Option` of a `nat`. A bound that the manifest entry omits
   is `Option.None`, and then the bound does not apply. The host builds the `nat` in the way of its
   language: in JavaScript `_dafny.ZERO.plus(n)`, in Python an `int`, and in Go
   `_dafny.IntOfInt64(n)`. The call returns `Ok(entry)` or `Err(message)`.
4. `Spec.KeyField` is the value that `Parser.BuildKeyField(target, prefix)` returns. `target` holds
   the query texts of one key field of a manifest entry. `prefix` is a `Spec.Option` of a string. A
   prefix that the manifest omits is `Option.None`. The call returns `Ok(keyField)` or
   `Err(message)`.
5. `Spec.UniqEntry` is the value that
   `Parser.BuildUniqEntry(id, docContext, target, keyFields)` returns. `id` and the two lists of
   query texts are as for `Parser.BuildEntry`. `keyFields` is the list of the values that
   `Parser.BuildKeyField` returned for the `key-fields` of the manifest entry, in order. The call
   returns `Ok(entry)` or `Err(message)`.
6. `Spec.IndexEntry` is the value that
   `Parser.BuildIndexEntry(id, name, docContext, target, keyFields, partial)` returns. `id`, the two
   lists of query texts and `keyFields` are as for `Parser.BuildUniqEntry`. `name` is the member
   `index-name` of the manifest entry. `partial` is the member `partial` of the manifest entry, as a
   boolean. The call returns `Ok(entry)` or `Err(message)`.
7. `Spec.HasKeyEntry` is the value that
   `Parser.BuildHasKeyEntry(id, name, docContext, target, keyFields)` returns. The arguments are as
   for `Parser.BuildIndexEntry`, without `partial`. The member `partial` of an `index-has-key`
   entry is not an argument, because the flag of the `index` entries of the name decides. The call
   returns `Ok(entry)` or `Err(message)`.
8. `Spec.ExpectEntry` is the value that
   `Parser.BuildExpectEntry(id, docContext, target, test)` returns. `id`, `docContext` and `target`
   are as for `Parser.BuildEntry`. `test` is the member `test` of the manifest entry, one query
   text. The call returns `Ok(entry)` or `Err(message)`, and the message names the test query.
9. `Spec.MatchesEntry` is the value that
   `Parser.BuildMatchesEntry(id, docContext, target, pattern)` returns. `id`, `docContext` and
   `target` are as for `Parser.BuildEntry`. `pattern` is the member `pattern` of the manifest
   entry, one text. The call returns `Ok(entry)` or `Err(message)`. It returns `Err(message)` for a
   pattern that is not a supported pattern, and the message names the pattern.
10. `Spec.Failure` has an `id` (a `Spec.Option` of the identifier of the entry) and a `location`.
    The `location` is the list of steps from the root. A step is `SKey(k)` for a member name or
    `SIdx(i)` for an array index.
11. A Dafny string is a list of Unicode scalar values. The generation uses `--unicode-char=true`.

The binding builds the entries of the seven kinds once, from the manifest, and then calls `Check`,
`CheckCardinality`, `CheckIsUnique`, `CheckIndexes`, `CheckExpect` and `CheckMatches` for each
document. The binding does not give `CheckMatches` an entry for which the builder returns `Err`.

## The manifest entry of a failure

A constraint failure of a parse error carries the `departure` of its manifest entry when that entry
has one (PRS-029). A `Spec.Failure` holds the `id` of its entry and a location, and no other member
of the entry. Two entries can have the same `id`. In release 1.2.3, an `index` entry and an
`index-has-key` entry have the `id` `oscal-index-system-implementation-component-uuid-service`, and
only the `index-has-key` entry has `departure`. A binding that finds the entry of a failure by its
`id` alone gives a wrong departure to the failures of one of the two entries. The binding finds the
entry in one of these ways:

1. The binding keeps the function that returned each failure, and finds the entry by its kind and
   its `id`. `Api.CheckIndexes` returns the failures of the `index` entries first, then those of the
   `index-has-key` entries (`Spec.IndexFailures`). When a call with the `index` entries and an empty
   list of `index-has-key` entries returns n failures, the first n failures of the call with both
   lists are failures of `index` entries.
2. The binding gives each builder a text of its own as the `id`, for example the position of the
   entry in the manifest. The evaluator copies the `id` of an entry to each failure of the entry,
   and the `id` decides no failure. The binding then reads the `id` and the `departure` of the
   manifest entry at that position. This way also tells apart entries without an `id`.

## Supported patterns

`Parser.BuildMatchesEntry` accepts three forms of pattern. It returns `Err(message)` for each other
pattern text.

1. A class sequence. This is a sequence of items. An item is one character test and an optional
   count. The pattern text has no group and no alternation. A string matches when it divides into
   one part for each item, in order. The part of an item holds only characters that pass its test,
   and the number of its characters is in the limits of its count. Each division is permitted, so
   the result does not depend on a greedy or a lazy reading of a count.
2. The text `[^ \t\n\r](.*[^ \t\n\r])?`, and no other text with a group. A string matches when it
   is one character that is not a space, a tab, a line feed or a carriage return. A string also
   matches when it starts and ends with such a character and holds no line feed and no carriage
   return between them.
3. The pattern text of the entry `oscal-metadata-link-resource-fragment-datatype`, and no other
   text with an alternation. A string matches when it divides into one token or more. A token is
   one character of `[0-9a-zA-Z._~/?!$&'()*+;=:@,-]`, or `%` and two characters of `[0-9A-F]`.

A character test of a class sequence is one of these:

1. A normal character. Only that character passes.
2. A single-character escape of RFC 9485: `\` and one of `( ) * + - . ? [ \ ] ^ n r t { | }`.
3. `.`. Each character but line feed and carriage return passes.
4. A class expression `[...]` or `[^...]`. A member is a character, a single-character escape or a
   range of two of them. A `-` directly after the start or directly before `]` is a character.

A count is one of `?`, `*`, `+`, `{n}`, `{n,}` and `{n,m}`. An item with no count needs one
character. A text with `(`, `|` or a category escape such as `\p{L}` is not a class sequence.

A character is one Unicode scalar value. The manifest of release 1.2.3 holds 18 `matches` entries
with a supported pattern.

## The `matches` entries that the evaluator does not check

`Parser.BuildMatchesEntry` returns `Err(message)` for a `matches` entry whose pattern is not a
supported pattern. The evaluator does not check such an entry. A binding checks it with its own
code. The manifest of release 1.2.3 holds six such entries. They have these five identifiers:

1. `oscal-component-release-date-value-datatype`, on two definitions: a date pattern.
2. `oscal-component-prop-isa-date-value-datatype`: a date-time pattern.
3. `oscal-back-matter-resource-prop-published-datatype`: a date-time pattern with a time zone.
4. `oscal-component-prop-ipv4address-value-datatype`: the IPv4 pattern.
5. `oscal-component-prop-ipv6address-value-datatype`: the IPv6 pattern.

The contract store checks fail when the entries that the checker or a shipped evaluator rejects are
not exactly these entries (STO-077).

## Layout and path of each language

Each directory of `evaluator/` holds the translation and the runtime that it needs. A directory has
no other dependency. The generation edits the translation so that a JavaScript or Python directory
works at the path that this table gives. A copy changes no file. The Go directory is a Go module,
and a Go binding requires it and copies nothing.

| Language | Directory of the archive | Path in the binding |
|---|---|---|
| JavaScript | `evaluator/javascript/` | `src/evaluator/`, or any other path |
| Python | `evaluator/python/` | `<package>/evaluator/`, or any other path inside a package |
| Go | `evaluator/go/` | None. The binding requires the module `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go` |

1. JavaScript: the directory holds CommonJS files, and a `package.json` that marks them as CommonJS,
   so that they also load in a project of type `module`. `index.js` exports `_dafny`, `Spec`, `Impl`,
   `Parser` and `Api`. Loading it runs no code. The directory holds `bignumber.js` (version
   9.1.2, MIT licence, in `LICENCE.md`). The files load each other with relative paths.
2. Python: the directory is one package. Each import is a relative import, the `_dafny` runtime
   included. The binding imports it as a subpackage of its own package. The code recurses to the
   depth of the document. For a deep document, the binding sets `sys.setrecursionlimit`. An import
   writes `__pycache__` directories into the copy. Do not commit them. The pre-commit hook checks
   the staged files only, so an untracked cache does not fail it. A run of the binding checker in the
   working tree, such as the last step of `install.sh`, reports each cache file as extra. Remove the
   `__pycache__` directories of the copy before such a run.
3. Go: the directory is a Go module of its own. Its `go.mod` has the module path
   `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go` and the directive `go 1.27`, and it has
   no `require`, because the runtime needs only the Go standard library. The import paths in the
   files start with the module path, and the module names no binding. Each release has the Git tag
   `evaluator/go/v<MAJOR.MINOR.PATCH>` on the commit of the release tag, where the numbers are those
   of `VERSION` and the build metadata is left out. For `0.14.0+oscal.1.2.3`, the tag is
   `evaluator/go/v0.14.0`. Go needs that tag to resolve a module in a subdirectory. A binding
   requires the module version `v0.14.0`, and the Go command verifies the files with the Go
   checksum database. Go adds the `LICENSE` of the repository to the module when the directory has
   none. The contract store checks that the module at the tag equals the directory of the archive
   (STO-114).

## Vendor a directory

For JavaScript and Python:

1. Pin the spec artifact of a release by its `sha256`, as the README states.
2. Copy the directory of your language from the archive to your path. Copy all files, at all depths.
   Do not edit a file, and do not add one.
3. Add the member `evaluator` to your traceability record. `language` is `javascript` or `python`.
   `path` is the directory of your copy, relative to the root of your repository.
4. Write the adapter, as the examples show. The adapter is your code and it is outside the archive.
5. At each pin move, copy the directory again. The binding checker compares your copy with the
   pinned directory and fails on a file that differs, is missing or is extra.

For Go, the binding requires the module and copies no file:

1. Pin the spec artifact of a release by its `sha256`, as the README states.
2. Run `go get github.com/cairn-proofs/oscal-bindings-specs/evaluator/go@v<MAJOR.MINOR.PATCH>`,
   with the numbers of `VERSION` in the pinned archive. Commit `go.mod` and `go.sum`. The `go.sum`
   holds the two hash lines of the module version. Do not add a `replace` directive for the module.
   Keep no `go.work` file and no `vendor/` copy of the module at the root of your repository. Go
   takes the code from them and does not compare it with `go.sum`. `go mod vendor` copies all
   modules, so do not vendor your dependencies.
3. Add the member `evaluator` to your traceability record with `language` `go` and `version`, the
   module version, for example `v0.14.0`. The member has no `path`.
4. Write the adapter, as the example shows. The adapter is your code and it is outside the archive.
5. At each pin move, run `go get` again at the module version of the new archive. The binding
   checker compares the record, the `go.mod` and the `go.sum` with the pinned archive.

## Examples

Each example reads a manifest file and a document file. It builds the entries of the seven kinds,
and it calls `Check`, `CheckCardinality`, `CheckIsUnique`, `CheckIndexes`, `CheckExpect` and
`CheckMatches`. It skips a `matches` entry for which the builder returns `Err`. It
prints the identifier and the location of each failure.
The location is the list of steps joined with `/`. A binding that reports the RFC 9535 Normalized
Path of a location writes that conversion itself.

The commands run in the root of a scratch project. `$STORE` is a checkout of the contract store.
The document `corpus/1.2.3/documents/invalid/nested-control-part-name.json` gives two failures.
The end of this section gives the output for this document and for six other documents.

### JavaScript

Copy the directory to `src/evaluator/` and save the program as `check.js` in the root:

```javascript
const fs = require("fs");
const { _dafny, Spec, Parser, Api } = require("./src/evaluator");

const str = (s) => _dafny.Seq.UnicodeFromString(s);
const seq = (items) => {
  const s = _dafny.Seq.of();
  for (const x of items) s.push(x);
  return s;
};
const member = (k, x) => Spec.Member.create_Member(str(k), toJson(x));
const toJson = (v) => {
  if (v === null) return Spec.Json.create_JNull();
  if (typeof v === "boolean") return Spec.Json.create_JBool(v);
  if (typeof v === "number") return Spec.Json.create_JNum(str(String(v)));
  if (typeof v === "string") return Spec.Json.create_JStr(str(v));
  if (Array.isArray(v)) return Spec.Json.create_JArr(seq(v.map(toJson)));
  return Spec.Json.create_JObj(seq(Object.entries(v).map(([k, x]) => member(k, x))));
};
const text = (s) => s.toVerbatimString(false);
// A bound is an Option<nat>. The manifest omits a bound that does not apply.
const bound = (n) =>
  n === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(_dafny.ZERO.plus(n));

const [manifestFile, documentFile] = process.argv.slice(2);
// A prefix is an Option<string>. The manifest omits a prefix that does not apply.
const prefix = (p) => (p === undefined ? Spec.Option.create_None() : Spec.Option.create_Some(str(p)));
const keyField = (kf) => {
  const r = Parser.__default.BuildKeyField(seq(kf.target.map(str)), prefix(kf.prefix));
  if (!r.is_Ok) throw new Error(text(r.dtor_msg));
  return r.dtor_value;
};
const lists = { "allowed-values": [], "has-cardinality": [], "is-unique": [], index: [], "index-has-key": [], expect: [], matches: [] };
for (const e of JSON.parse(fs.readFileSync(manifestFile, "utf8")).entries) {
  if (!Object.hasOwn(lists, e.kind)) continue;
  const id = e.id === null ? Spec.Option.create_None() : Spec.Option.create_Some(str(e.id));
  const context = seq(e.context.document.map(str));
  const target = seq(e.target.map(str));
  if (e.kind === "matches") {
    // The builder returns Err for a pattern that is not supported. Check such an entry with your code.
    const m = Parser.__default.BuildMatchesEntry(id, context, target, str(e.pattern));
    if (m.is_Ok) lists.matches.push(m.dtor_value);
    continue;
  }
  // The name of an `index` entry or an `index-has-key` entry is its `index-name`. Only an `index`
  // entry gets the member `partial`, because the flag of the index decides.
  const r = e.kind === "allowed-values"
    ? Parser.__default.BuildEntry(id, context, target, seq(e.values.map(str)), e["allow-other"])
    : e.kind === "has-cardinality"
      ? Parser.__default.BuildCardEntry(id, context, target, bound(e["min-occurs"]), bound(e["max-occurs"]))
      : e.kind === "is-unique"
        ? Parser.__default.BuildUniqEntry(id, context, target, seq(e["key-fields"].map(keyField)))
        : e.kind === "index"
          ? Parser.__default.BuildIndexEntry(id, str(e["index-name"]), context, target,
              seq(e["key-fields"].map(keyField)), e.partial === true)
          : e.kind === "expect"
            ? Parser.__default.BuildExpectEntry(id, context, target, str(e.test))
            : Parser.__default.BuildHasKeyEntry(id, str(e["index-name"]), context, target,
                seq(e["key-fields"].map(keyField)));
  if (!r.is_Ok) throw new Error(text(r.dtor_msg));
  lists[e.kind].push(r.dtor_value);
}
const document = toJson(JSON.parse(fs.readFileSync(documentFile, "utf8")));
const failures = [
  ...Api.__default.Check(seq(lists["allowed-values"]), document),
  ...Api.__default.CheckCardinality(seq(lists["has-cardinality"]), document),
  ...Api.__default.CheckIsUnique(seq(lists["is-unique"]), document),
  ...Api.__default.CheckIndexes(seq(lists.index), seq(lists["index-has-key"]), document),
  ...Api.__default.CheckExpect(seq(lists.expect), document),
  ...Api.__default.CheckMatches(seq(lists.matches), document),
];
for (const f of failures) {
  const id = f.dtor_id.is_Some ? text(f.dtor_id.dtor_v) : "<no id>";
  const steps = [...f.dtor_location].map((s) => (s.is_SKey ? text(s.dtor_k) : s.dtor_i.toString()));
  console.log(id, steps.join("/"));
}
```

Run it with the Node version below:

```sh
node check.js $STORE/manifest/1.2.3/constraints.json \
  $STORE/corpus/1.2.3/documents/invalid/nested-control-part-name.json
```

### Python

Copy the directory to `mypkg/evaluator/`, add an empty `mypkg/__init__.py`, and save the program as
`check.py` in the root:

```python
import json
import sys

from mypkg.evaluator import _dafny, Spec, Parser, Api

sys.setrecursionlimit(10000)  # The evaluator recurses to the depth of the document.


def string(s):
    return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, s))


def seq(items):
    return _dafny.Seq(list(items))


def to_json(v):
    if v is None:
        return Spec.Json_JNull()
    if isinstance(v, bool):
        return Spec.Json_JBool(v)
    if isinstance(v, (int, float)):
        return Spec.Json_JNum(string(repr(v)))
    if isinstance(v, str):
        return Spec.Json_JStr(string(v))
    if isinstance(v, list):
        return Spec.Json_JArr(seq(to_json(x) for x in v))
    return Spec.Json_JObj(seq(Spec.Member_Member(string(k), to_json(x)) for k, x in v.items()))


def bound(n):
    # A bound is an Option<nat>. The manifest omits a bound that does not apply.
    return Spec.Option_None() if n is None else Spec.Option_Some(n)


def prefix(p):
    # A prefix is an Option<string>. The manifest omits a prefix that does not apply.
    return Spec.Option_None() if p is None else Spec.Option_Some(string(p))
def key_field(kf):
    r = Parser.default__.BuildKeyField(seq(map(string, kf["target"])), prefix(kf.get("prefix")))
    if not r.is_Ok:
        raise RuntimeError("".join(r.msg))
    return r.value
manifest_file, document_file = sys.argv[1:3]
lists = {"allowed-values": [], "has-cardinality": [], "is-unique": [], "index": [], "index-has-key": [], "expect": [],
         "matches": []}
with open(manifest_file, encoding="utf-8") as f:
    manifest = json.load(f)
for e in manifest["entries"]:
    if e["kind"] not in lists:
        continue
    id_ = Spec.Option_None() if e["id"] is None else Spec.Option_Some(string(e["id"]))
    context = seq(map(string, e["context"]["document"]))
    target = seq(map(string, e["target"]))
    if e["kind"] == "matches":
        # The builder returns Err for a pattern that is not supported. Check such an entry with your code.
        m = Parser.default__.BuildMatchesEntry(id_, context, target, string(e["pattern"]))
        if m.is_Ok:
            lists["matches"].append(m.value)
        continue
    # The name of an `index` entry or an `index-has-key` entry is its `index-name`. Only an `index`
    # entry gets the member `partial`, because the flag of the index decides.
    if e["kind"] == "allowed-values":
        r = Parser.default__.BuildEntry(id_, context, target, seq(map(string, e["values"])), e["allow-other"])
    elif e["kind"] == "has-cardinality":
        r = Parser.default__.BuildCardEntry(
            id_, context, target, bound(e.get("min-occurs")), bound(e.get("max-occurs")))
    elif e["kind"] == "is-unique":
        r = Parser.default__.BuildUniqEntry(
            id_, context, target, seq(key_field(kf) for kf in e["key-fields"]))
    elif e["kind"] == "index":
        r = Parser.default__.BuildIndexEntry(
            id_, string(e["index-name"]), context, target,
            seq(key_field(kf) for kf in e["key-fields"]), e.get("partial") is True)
    elif e["kind"] == "expect":
        r = Parser.default__.BuildExpectEntry(id_, context, target, string(e["test"]))
    else:
        r = Parser.default__.BuildHasKeyEntry(
            id_, string(e["index-name"]), context, target, seq(key_field(kf) for kf in e["key-fields"]))
    if not r.is_Ok:
        raise RuntimeError("".join(r.msg))
    lists[e["kind"]].append(r.value)
with open(document_file, encoding="utf-8") as f:
    document = to_json(json.load(f))
failures = [*Api.default__.Check(seq(lists["allowed-values"]), document),
            *Api.default__.CheckCardinality(seq(lists["has-cardinality"]), document),
            *Api.default__.CheckIsUnique(seq(lists["is-unique"]), document),
            *Api.default__.CheckIndexes(seq(lists["index"]), seq(lists["index-has-key"]), document),
            *Api.default__.CheckExpect(seq(lists["expect"]), document),
            *Api.default__.CheckMatches(seq(lists["matches"]), document)]
for failure in failures:
    steps = ["".join(s.k) if s.is_SKey else str(s.i) for s in failure.location]
    print("".join(failure.id_.v) if failure.id_.is_Some else "<no id>", "/".join(steps))
```

Run it with the Python version below:

```sh
python check.py $STORE/manifest/1.2.3/constraints.json \
  $STORE/corpus/1.2.3/documents/invalid/nested-control-part-name.json
```

### Go

Create a module that requires the evaluator module and replaces it with the directory of the
checkout, and save the program as `cmd/check/main.go`. The `replace` directive is for this example
only. A binding requires the published version, as "Vendor a directory" states, and has no `replace`
directive.

```sh
cat > go.mod <<EOF
module example.com/check

go 1.27

require github.com/cairn-proofs/oscal-bindings-specs/evaluator/go v0.0.0

replace github.com/cairn-proofs/oscal-bindings-specs/evaluator/go => "$STORE/evaluator/go"
EOF
```

```go
package main

import (
	"encoding/json"
	"fmt"
	"os"
	"sort"
	"strings"

	"github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Api"
	"github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Parser"
	"github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/dafny"
)

func str(s string) _dafny.Sequence { return _dafny.UnicodeSeqOfUtf8Bytes(s) }

func strs(items []string) _dafny.Sequence {
	values := make([]interface{}, len(items))
	for i, s := range items {
		values[i] = str(s)
	}
	return _dafny.SeqOf(values...)
}

// toJSON converts a value that a decoder with UseNumber gives into Spec.Json. The decoder keeps
// the lexeme of a number. This example sorts the members of an object, because a Go map has no
// order.
func toJSON(v interface{}) Spec.Json {
	switch v := v.(type) {
	case nil:
		return Spec.Companion_Json_.Create_JNull_()
	case bool:
		return Spec.Companion_Json_.Create_JBool_(v)
	case json.Number:
		return Spec.Companion_Json_.Create_JNum_(str(v.String()))
	case string:
		return Spec.Companion_Json_.Create_JStr_(str(v))
	case []interface{}:
		items := make([]interface{}, len(v))
		for i, x := range v {
			items[i] = toJSON(x)
		}
		return Spec.Companion_Json_.Create_JArr_(_dafny.SeqOf(items...))
	}
	object := v.(map[string]interface{})
	keys := make([]string, 0, len(object))
	for k := range object {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	members := make([]interface{}, len(keys))
	for i, k := range keys {
		members[i] = Spec.Companion_Member_.Create_Member_(str(k), toJSON(object[k]))
	}
	return Spec.Companion_Json_.Create_JObj_(_dafny.SeqOf(members...))
}

// bound builds the Option<nat> of a bound. The manifest omits a bound that does not apply.
func bound(n *int64) Spec.Option {
	if n == nil {
		return Spec.Companion_Option_.Create_None_()
	}
	return Spec.Companion_Option_.Create_Some_(_dafny.IntOfInt64(*n))
}

// prefix builds the Option<string> of a prefix. The manifest omits a prefix that does not apply.
func prefix(p *string) Spec.Option {
	if p == nil {
		return Spec.Companion_Option_.Create_None_()
	}
	return Spec.Companion_Option_.Create_Some_(str(*p))
}

func read(file string, into interface{}) {
	f, err := os.Open(file)
	if err != nil {
		panic(err)
	}
	defer f.Close()
	d := json.NewDecoder(f)
	d.UseNumber()
	if err := d.Decode(into); err != nil {
		panic(err)
	}
}

func main() {
	var manifest struct {
		Entries []struct {
			ID      *string `json:"id"`
			Kind    string  `json:"kind"`
			Context struct {
				Document []string `json:"document"`
			} `json:"context"`
			Target     []string `json:"target"`
			Values     []string `json:"values"`
			AllowOther bool     `json:"allow-other"`
			MinOccurs  *int64   `json:"min-occurs"`
			MaxOccurs  *int64   `json:"max-occurs"`
			IndexName  string   `json:"index-name"`
			Partial    bool     `json:"partial"`
			Test       string   `json:"test"`
			Pattern    string   `json:"pattern"`
			KeyFields  []struct {
				Target []string `json:"target"`
				Prefix *string  `json:"prefix"`
			} `json:"key-fields"`
		} `json:"entries"`
	}
	read(os.Args[1], &manifest)
	var entries, cardEntries, uniqEntries, indexEntries, hasKeyEntries, expectEntries, matchesEntries []interface{}
	for _, e := range manifest.Entries {
		switch e.Kind {
		case "allowed-values", "has-cardinality", "is-unique", "index", "index-has-key", "expect", "matches":
		default:
			continue
		}
		id := Spec.Companion_Option_.Create_None_()
		if e.ID != nil {
			id = Spec.Companion_Option_.Create_Some_(str(*e.ID))
		}
		if e.Kind == "matches" {
			// The builder returns Err for a pattern that is not supported. Check such an entry with
			// your code.
			m := Parser.Companion_Default___.BuildMatchesEntry(
				id, strs(e.Context.Document), strs(e.Target), str(e.Pattern))
			if m.Is_Ok() {
				matchesEntries = append(matchesEntries, m.Dtor_value())
			}
			continue
		}
		var r Parser.Result
		if e.Kind == "allowed-values" {
			r = Parser.Companion_Default___.BuildEntry(
				id, strs(e.Context.Document), strs(e.Target), strs(e.Values), e.AllowOther)
		} else if e.Kind == "has-cardinality" {
			r = Parser.Companion_Default___.BuildCardEntry(
				id, strs(e.Context.Document), strs(e.Target), bound(e.MinOccurs), bound(e.MaxOccurs))
		} else if e.Kind == "expect" {
			r = Parser.Companion_Default___.BuildExpectEntry(
				id, strs(e.Context.Document), strs(e.Target), str(e.Test))
		} else {
			var keyFields []interface{}
			for _, kf := range e.KeyFields {
				k := Parser.Companion_Default___.BuildKeyField(strs(kf.Target), prefix(kf.Prefix))
				if k.Is_Err() {
					panic(k.Dtor_msg().VerbatimString(false))
				}
				keyFields = append(keyFields, k.Dtor_value())
			}
			// The name of an `index` entry or an `index-has-key` entry is its `index-name`. Only an
			// `index` entry gets the member `partial`, because the flag of the index decides.
			switch e.Kind {
			case "is-unique":
				r = Parser.Companion_Default___.BuildUniqEntry(
					id, strs(e.Context.Document), strs(e.Target), _dafny.SeqOf(keyFields...))
			case "index":
				r = Parser.Companion_Default___.BuildIndexEntry(
					id, str(e.IndexName), strs(e.Context.Document), strs(e.Target),
					_dafny.SeqOf(keyFields...), e.Partial)
			default:
				r = Parser.Companion_Default___.BuildHasKeyEntry(
					id, str(e.IndexName), strs(e.Context.Document), strs(e.Target),
					_dafny.SeqOf(keyFields...))
			}
		}
		if r.Is_Err() {
			panic(r.Dtor_msg().VerbatimString(false))
		}
		switch e.Kind {
		case "allowed-values":
			entries = append(entries, r.Dtor_value())
		case "has-cardinality":
			cardEntries = append(cardEntries, r.Dtor_value())
		case "index":
			indexEntries = append(indexEntries, r.Dtor_value())
		case "index-has-key":
			hasKeyEntries = append(hasKeyEntries, r.Dtor_value())
		case "expect":
			expectEntries = append(expectEntries, r.Dtor_value())
		default:
			uniqEntries = append(uniqEntries, r.Dtor_value())
		}
	}
	var document interface{}
	read(os.Args[2], &document)
	doc := toJSON(document)
	for _, failures := range []_dafny.Sequence{
		Api.Companion_Default___.Check(_dafny.SeqOf(entries...), doc),
		Api.Companion_Default___.CheckCardinality(_dafny.SeqOf(cardEntries...), doc),
		Api.Companion_Default___.CheckIsUnique(_dafny.SeqOf(uniqEntries...), doc),
		Api.Companion_Default___.CheckIndexes(_dafny.SeqOf(indexEntries...), _dafny.SeqOf(hasKeyEntries...), doc),
		Api.Companion_Default___.CheckExpect(_dafny.SeqOf(expectEntries...), doc),
		Api.Companion_Default___.CheckMatches(_dafny.SeqOf(matchesEntries...), doc),
	} {
		for i := uint32(0); i < failures.Cardinality(); i++ {
			f := failures.Select(i).(Spec.Failure)
			id := "<no id>"
			if f.Dtor_id().Is_Some() {
				id = f.Dtor_id().Dtor_v().(_dafny.Sequence).VerbatimString(false)
			}
			var steps []string
			location := f.Dtor_location()
			for j := uint32(0); j < location.Cardinality(); j++ {
				seg := location.Select(j).(Spec.Seg)
				if seg.Is_SKey() {
					steps = append(steps, seg.Dtor_k().VerbatimString(false))
				} else {
					steps = append(steps, seg.Dtor_i().String())
				}
			}
			fmt.Println(id, strings.Join(steps, "/"))
		}
	}
}
```

Run it with the Go version below:

```sh
go vet ./... && go run ./cmd/check $STORE/manifest/1.2.3/constraints.json \
  $STORE/corpus/1.2.3/documents/invalid/nested-control-part-name.json
```

Each example prints the same lines for a document. Each run uses the manifest
`$STORE/manifest/1.2.3/constraints.json`. The path of a document is below
`$STORE/corpus/1.2.3/documents/invalid/`.

1. `nested-control-part-name.json` gives two `allowed-values` failures:

```text
oscal-control-part-name catalog/groups/0/controls/0/controls/0/parts/1/name
oscal-control-statement-part-name catalog/groups/0/controls/0/controls/0/parts/1/name
```

2. `constraints/oscal-activity-type-cardinality.json` gives the failure of an entry that has a
   minimum and no maximum. The activity has no `method` prop:

```text
oscal-activity-type-cardinality assessment-plan/local-definitions/activities/0
```

3. `constraints/oscal-assessment-objective-cardinality.json` gives the failure of an entry that has
   a maximum, and the failures of two other entries for the same context node:

```text
oscal-assessment-objective-cardinality assessment-plan/local-definitions/objectives-and-methods/0
oscal-assessment-method-cardinality assessment-plan/local-definitions/objectives-and-methods/0
oscal-assessment-objects-cardinality assessment-plan/local-definitions/objectives-and-methods/0
```
4. `constraints/oscal-unique-metadata-property.json` gives the failure of an `is-unique` entry. The
   second prop of the metadata has the same `name` and `value` as the first, and neither prop has
   an `ns`, a `class` or a `group`:
```text
oscal-unique-metadata-property assessment-plan/metadata/props/1
```
5. `index-parts-in-two-members.json` gives the failures of two `index` entries. A part in the
   first group and a part in the first control have the same `id`. The member `groups` comes first
   in the document, and by code point `controls` comes first, so both failures are at the part in
   the group:
```text
oscal-catalog-parts catalog/groups/0/parts/0
oscal-catalog-groups-controls-parts catalog/groups/0/parts/0
```
6. `constraints/oscal-catalog-control-require-statement-when-appropriate.json` gives the failure of
   an `expect` entry. The first control of the catalog has no `statement` part and no `status` prop
   that marks it as withdrawn, so the test of the entry selects no node:
```text
oscal-catalog-control-require-statement-when-appropriate catalog/controls/0
```
7. `constraints/oscal-check-hash-length-SHA2-3-224.json` gives the failure of a `matches` entry.
   The hash has the algorithm `SHA-224`, and its value does not have 56 hexadecimal digits:
```text
oscal-check-hash-length-SHA2-3-224 assessment-plan/back-matter/resources/0/rlinks/0/hashes/0/value
```

## What the proof does not cover

Dafny proves that `Api.Check` gives the failures of `Spec.Failures`, that `Api.CheckCardinality`
gives the failures of `Spec.CardFailures`, that `Api.CheckIsUnique` gives the failures of
`Spec.UniqFailures`, that `Api.CheckIndexes` gives the failures of `Spec.IndexFailures`, that
`Api.CheckExpect` gives the failures of `Spec.ExpectFailures`, and that `Api.CheckMatches` gives the
failures of `Spec.MatchesFailures`. The proof does not cover these parts:

1. The adapters of the binding. The adapter converts the JSON type of the binding to `Spec.Json`
   and reads the failures back. A host JSON parser can lose a number lexeme, reorder members or
   drop a duplicate member name. For the TypeScript binding, the adapter also holds the type
   declarations of the JavaScript output, because Dafny has no TypeScript target.
2. The parser (`Parser.dfy`). The directory holds it because a binding needs it to build entries
   from the manifest. Dafny checks that it ends and that its indexes are safe. No proof relates a
   query text to the entry that it gives. In particular, the parser reads
   `match(@['name'], 'lit(.|\n|\r)*')` as the test "the member is a string that starts with `lit`",
   and it rejects each other use of `match()`. It reads `@['name'][*]` as the test "the member is an
   array with one item or more, or an object with one member or more". It reads
   `@['name'][?filter]` as the test "the member has a child that passes the filter". The checks of
   the contract store compare the parsed form of the queries of release 1.2.3 with these three
   tests.
3. The pattern parser (`Parser.ParsePattern`), which is a part of `Parser.dfy`. No proof relates a
   pattern text to the `Spec.Pattern` that it gives. The parser gives each of the two fixed
   patterns of [Supported patterns](#supported-patterns) for one exact text. The checks of the
   contract store compare the parsed form of each supported pattern of release 1.2.3 with an
   expected form. They also run each supported pattern on values that match and on values that do
   not match.
4. The edits to the translation. The generation edits each translation after the proof, and each
   edit has an identifier. A packaging edit changes only import paths, the entry point (it cuts the
   code that runs `Main`), the bundled runtime (it copies `bignumber.js`), the module and package
   files, or formatting. Each other edit is a code edit. Two code edits exist, and they change
   executable code that the proof did not cover:
   - `js-spread-loop` replaces each spread of a sequence into the arguments of a call in the
     JavaScript output with a loop.
   - `go-vet-removal` removes each line of the Go output that `go vet` reports as unreachable code
     or self-assignment.

   The checks fail when this list and the code edits of the generation differ (STO-113).
5. The Dafny compilers and the runtimes, the depth of the stack and the memory. A deep document
   can raise `RecursionError` in the Python evaluator.
6. The meaning of `Spec.dfy`. Review, the corpus and the properties in `SpecProps.dfy` check that
   the specification says what the requirements say.

## Pinned toolchain

`mise.toml` and `mise.lock` pin the tools. The contract store generates the directories with them.

| Tool | Version | Use |
|---|---|---|
| Dafny | 4.11.0 | proves the source and translates it, with the Z3 build that it holds |
| Go | 1.27.4 | `go vet`, and the build of the Go copy |
| goimports | 0.53.0 | formats the Go files |
| Python | 3.14 | runs the Python copy in the checks |
| Node | 26.13.0 | runs the JavaScript copy in the checks |

A different version of a tool can change the output. A change of the Dafny or the Z3 version needs a
new `npm run evaluator:write` and a new proof run.

## Generation and checks

1. `npm run evaluator:write` proves the source, translates it and writes `evaluator/`.
2. `npm run evaluator:check` translates the source again and compares the files with `evaluator/`. It
   fails on a file that differs, is missing or is extra. It does not prove the source again.
   `npm run formal:check` proves it, and the contract store checks run both.
3. `npm run evaluator:self-test` runs the scenarios of the generation.
4. `npm run evaluator:write` and `npm run evaluator:check` first compare the identifiers that "What
   the proof does not cover" names with the code edits of the generation, and fail when they differ
   (STO-113). The generation also fails when the edits that it applies to a language differ from the
   list of edits for that language.
