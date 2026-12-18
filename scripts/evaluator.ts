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

/**
 * Generates and checks the shipped constraint evaluator, `evaluator/<language>/` for `javascript`, `python` and `go`
 * (STO-072, STO-073). The source is the Dafny checker in formal/dafny/ (`Api.Check` and `Api.CheckCardinality`). The
 * generation has four steps:
 *
 * 1. `dafny verify` proves the source. The generation stops when Dafny does not prove it. Only `--write` runs this
 *    step. `--check` leaves the proof to `npm run formal:check`, which proves the same source in the same run.
 * 2. `dafny translate` writes the translation for `js`, `py` and `go`, with `--unicode-char=true` and
 *    `--include-runtime`. Dafny and Z3 are the versions in mise.toml.
 * 3. The edits of decision 2 of the change ship-verified-constraint-evaluator make each directory self-contained:
 *    1. JavaScript: one CommonJS directory. The last line, which runs `Main`, is cut. `index.js` exports the modules.
 *       The directory holds `bignumber.js` at the version of formal/package-lock.json, with its licence, and loads it
 *       by a relative path. A `package.json` marks the directory as CommonJS, so that it also loads in a project of
 *       type `module`. Each place that spreads a sequence into the arguments of a call is replaced by a loop, because
 *       such a call overflows the stack for about 100 000 items.
 *    2. Python: one package. Each import of a module of the translation, the `_dafny` runtime included, is a relative
 *       import. The `__main__` module is cut.
 *    3. Go: a package tree with no `go.mod`, for `internal/evaluator` of the Go binding. The import paths use
 *       GO_MODULE and GO_PATH. The `System_` import of the runtime is set the same way. `goimports` formats the files,
 *       and the lines that `go vet` reports as unreachable code or self-assignment are removed.
 * 4. The translation runs a second time. The generation fails when the two outputs differ, so the output holds no date
 *    and no path.
 *
 *   npm run evaluator:write       generate evaluator/ and replace the files in it
 *   npm run evaluator:check       translate in memory, with no proof, and compare with evaluator/. A different, missing or extra file
 *                                 fails the check and the check names it.
 *   npm run evaluator:self-test   run the scenarios of STO-072 and STO-073
 *
 * The tools are dafny, go, goimports (mise.toml), and npm for bignumber.js. A tool that does not start fails the run.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Z3_BUILD, realDafnyHome } from "./formal-check.js";

export const SOURCE = "formal/dafny";
export const EVALUATOR_DIR = "evaluator";
export const LANGUAGES = ["javascript", "python", "go"] as const;
export type Language = (typeof LANGUAGES)[number];

/** The module path of the Go binding, and the directory of the evaluator in that module (decision 2 of the design). */
export const GO_MODULE = "github.com/cairn-proofs/oscal-bindings-go";
export const GO_PATH = "internal/evaluator";

/** The modules that `index.js` exports. The list is the one that formal/build.sh exports. */
const JS_EXPORTS = "module.exports = { _dafny, Spec, Impl, Parser, Api };";

/** The `package.json` of the JavaScript directory. Without it, a parent `"type": "module"` makes Node read the files as ES modules. */
const JS_PACKAGE = '{\n  "type": "commonjs"\n}\n';

/**
 * The places of the Dafny JavaScript runtime that spread a sequence into the arguments of a call. Each one must be in
 * the translation once. A spread of about 100 000 items overflows the stack.
 */
const JS_SPREADS: Array<[string, string]> = [
  [
    "static UnicodeFromString(s) {\n      return new Seq(...([...s].map(c => new _dafny.CodePoint(c.codePointAt(0)))))\n    }",
    "static FromArray(a) {\n      const r = new Seq();\n      for (let i = 0; i < a.length; i++) r.push(a[i]);\n      return r;\n    }\n" +
      "    static UnicodeFromString(s) {\n      return Seq.FromArray([...s].map(c => new _dafny.CodePoint(c.codePointAt(0))))\n    }",
  ],
  ["let r = Seq.of(...a);\n        r.push(...b);", "let r = Seq.FromArray(a);\n        for (let i = 0; i < b.length; i++) r.push(b[i]);"],
];

/** The translation of an array slice `a[..]` or `a[..n]`, which spreads the items too. */
const JS_ARRAY_SLICE = /_dafny\.Seq\.of\(\.\.\.(\([\w.]+\)\.slice\([^()]*\))\)/g;

/** The files of a generation or of a directory. A key is a relative path with `/` separators. */
export type Files = Map<string, Buffer>;

export interface Result {
  status: number;
  out: string;
}

/** Runs a command and gives its exit status and its output. A command that does not start has status 127. */
export type Runner = (command: string, args: string[], cwd?: string, env?: Record<string, string>) => Result;

export const realRunner: Runner = (command, args, cwd, env) => {
  const r = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, ...env } });
  if (r.error) return { status: 127, out: `${command}: ${r.error.message}` };
  return { status: r.status ?? 1, out: `${r.stdout}${r.stderr}` };
};

const must = (run: Runner, what: string, command: string, args: string[], cwd?: string, env?: Record<string, string>): string => {
  const r = run(command, args, cwd, env);
  if (r.status !== 0) throw new Error(`${what} failed (${command} ${args.join(" ")}):\n${r.out.trimEnd()}`);
  return r.out;
};

const posix = (p: string) => p.split(path.sep).join("/");

/** The files under a directory, at any depth. A `__pycache__` directory is not a file of the evaluator. */
export function readTree(dir: string): Files {
  const files: Files = new Map();
  if (!fs.existsSync(dir)) return files;
  for (const rel of fs.readdirSync(dir, { recursive: true, encoding: "utf8" })) {
    const full = path.join(dir, rel);
    if (!fs.statSync(full).isFile()) continue;
    const name = posix(rel);
    if (name.split("/").includes("__pycache__")) continue;
    files.set(name, fs.readFileSync(full));
  }
  return new Map([...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

function listFiles(dir: string, prefix = ""): string[] {
  return [...readTree(dir).keys()].map((f) => prefix + f);
}

/** The failures of a comparison: a file that differs, a file that the generation lacks, and a file that the directory lacks. */
export function compareFiles(generated: Files, onDisk: Files): string[] {
  const failures: string[] = [];
  for (const [name, content] of generated) {
    const have = onDisk.get(name);
    if (have === undefined) failures.push(`${EVALUATOR_DIR}/${name}: the file is missing. A new generation has it.`);
    else if (!have.equals(content)) failures.push(`${EVALUATOR_DIR}/${name}: the file differs from a new generation.`);
  }
  for (const name of onDisk.keys()) {
    if (!generated.has(name)) failures.push(`${EVALUATOR_DIR}/${name}: the file is not in a new generation.`);
  }
  return failures;
}

// ---- the edits --------------------------------------------------------------------------------------------

/** The JavaScript directory from the output of `dafny translate js`. */
export function editJavaScript(translation: string, bignumber: { code: Buffer; licence: Buffer }): Files {
  const lines = translation.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  const last = lines.pop() ?? "";
  if (!last.startsWith("_dafny.HandleHaltExceptions(() => Api.__default.Main(")) {
    throw new Error(`The last line of the JavaScript translation is not the call of Main: ${last}`);
  }
  let text = lines.join("\n") + "\n";
  const require = "require('bignumber.js')";
  if (text.split(require).length !== 2) throw new Error(`The JavaScript translation must hold ${require} once.`);
  text = text.replace(require, "require('./bignumber.js')");
  for (const [from, to] of JS_SPREADS) {
    if (text.split(from).length !== 2) throw new Error(`The JavaScript translation must hold this text once:\n${from}`);
    text = text.replace(from, () => to);
  }
  text = text.replace(JS_ARRAY_SLICE, "_dafny.Seq.FromArray($1)");
  if (text.includes("_dafny.Seq.of(...")) throw new Error("The JavaScript translation spreads a sequence at a place that the edit does not know.");
  text += `${JS_EXPORTS}\n`;
  return new Map<string, Buffer>([
    ["index.js", Buffer.from(text)],
    ["package.json", Buffer.from(JS_PACKAGE)],
    ["bignumber.js", bignumber.code],
    ["LICENCE.md", bignumber.licence],
  ]);
}

/**
 * The Python package from the files of `dafny translate py`. `files` has paths relative to the translation directory.
 * The `__main__` module and the `.dtr` file are cut. Each import of a module of the translation is a relative import.
 */
export function editPython(files: Files): Files {
  const modules = new Set<string>();
  for (const name of files.keys()) {
    const top = name.split("/")[0];
    if (top.endsWith(".py") && top !== "__main__.py") modules.add(top.slice(0, -3));
    else if (name.includes("/")) modules.add(top);
  }
  const out: Files = new Map([["__init__.py", Buffer.alloc(0)]]);
  const own = [...modules].map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const absolute = new RegExp(`^\\s*(?:import|from)\\s+(?:${own})\\b`);
  for (const [name, content] of files) {
    if (name === "__main__.py" || name.endsWith(".dtr")) continue;
    if (!name.endsWith(".py")) throw new Error(`The Python translation holds a file that the edit does not know: ${name}`);
    const dots = ".".repeat(name.split("/").length);
    const text = content
      .toString("utf8")
      .split("\n")
      .map((line) => line.replace(new RegExp(`^import (${own}) as \\1$`), (_, m: string) => `from ${dots} import ${m} as ${m}`))
      .join("\n");
    const bad = text.split("\n").find((line) => absolute.test(line));
    if (bad !== undefined) throw new Error(`${name} imports a module of the translation by its top-level name: ${bad}`);
    out.set(name, Buffer.from(text));
  }
  return out;
}

/**
 * The Go package tree from the files of `dafny translate go`. The `main` file and the `.dtr` file are cut. The import
 * `_dafny "dafny"` of `System_` gets the module path, and `goimports` and `go vet` clean each file.
 */
export function editGo(files: Files, run: Runner, scratch: string): Files {
  const root = path.join(scratch, "go-module");
  const tree = path.join(root, GO_PATH);
  fs.rmSync(root, { recursive: true, force: true });
  const prefix = `${GO_MODULE}/${GO_PATH}`;
  for (const [name, content] of files) {
    if (name.endsWith(".dtr")) continue;
    if (!name.includes("/")) {
      if (name === "formal.go") continue;
      throw new Error(`The Go translation holds a file at the top that the edit does not know: ${name}`);
    }
    if (!name.endsWith(".go")) throw new Error(`The Go translation holds a file that the edit does not know: ${name}`);
    const text = content.toString("utf8").replace(/^(\s*_dafny )"dafny"$/m, `$1"${prefix}/dafny"`);
    fs.mkdirSync(path.dirname(path.join(tree, name)), { recursive: true });
    fs.writeFileSync(path.join(tree, name), text);
  }
  fs.writeFileSync(path.join(root, "go.mod"), `module ${GO_MODULE}\n\ngo 1.27\n`);
  const env = { GOTOOLCHAIN: "local", GOWORK: "off", GOFLAGS: "-mod=mod", GO111MODULE: "on" };
  const goFiles = () => listFiles(tree).filter((f) => f.endsWith(".go"));
  must(run, "goimports", "goimports", ["-w", ...goFiles().map((f) => path.join(GO_PATH, f))], root, env);

  const DIAGNOSTIC = /^(?:vet: )?(\S+\.go):(\d+):(?:\d+:)? (.*)$/;
  for (let round = 0; ; round++) {
    const r = run("go", ["vet", "./..."], root, env);
    if (r.status === 0) break;
    if (round >= 10) throw new Error(`go vet still reports after 10 rounds of removal:\n${r.out}`);
    const remove = new Map<string, number[]>();
    for (const line of r.out.split("\n")) {
      if (line.startsWith("#") || line.trim() === "") continue;
      const m = DIAGNOSTIC.exec(line);
      if (m === null || !(m[3] === "unreachable code" || /^self-assignment of \w+$/.test(m[3]))) {
        throw new Error(`go vet reports a problem that the generation does not remove:\n${r.out}`);
      }
      remove.set(m[1], [...(remove.get(m[1]) ?? []), Number(m[2])]);
    }
    for (const [file, numbers] of remove) {
      const lines = fs.readFileSync(path.join(root, file), "utf8").split("\n");
      for (const n of [...new Set(numbers)].sort((a, b) => b - a)) lines.splice(n - 1, 1);
      fs.writeFileSync(path.join(root, file), lines.join("\n"));
    }
  }
  must(run, "go build", "go", ["build", "./..."], root, env);
  return readTree(tree);
}

// ---- the generation ---------------------------------------------------------------------------------------

/**
 * The files of bignumber.js at the version of formal/package-lock.json. `npm ci` installs them in a directory of the
 * scratch space, so that a run of this step at the same time as `formal:check` (`npm run check:parallel`) does not
 * read formal/node_modules while `formal/build.sh` replaces it.
 */
function readBignumber(run: Runner, scratch: string): { code: Buffer; licence: Buffer } {
  const lock = JSON.parse(fs.readFileSync("formal/package-lock.json", "utf8")) as { packages: Record<string, { version: string }> };
  const wanted = lock.packages["node_modules/bignumber.js"]?.version;
  const dir = path.join(scratch, "bignumber");
  fs.mkdirSync(dir, { recursive: true });
  for (const name of ["package.json", "package-lock.json"]) fs.copyFileSync(path.join("formal", name), path.join(dir, name));
  must(run, "npm ci of formal/package-lock.json", "npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund", "--silent"], dir);
  const module = path.join(dir, "node_modules", "bignumber.js");
  const installed = (JSON.parse(fs.readFileSync(path.join(module, "package.json"), "utf8")) as { version: string }).version;
  if (installed !== wanted) throw new Error(`bignumber.js ${wanted} (formal/package-lock.json) is not in ${module}.`);
  return { code: fs.readFileSync(path.join(module, "bignumber.js")), licence: fs.readFileSync(path.join(module, "LICENCE.md")) };
}

export interface Options {
  /** The Dafny source directory, with `Api.dfy`. */
  source: string;
  /** Prove the source before the translation. */
  verify: boolean;
  run: Runner;
  /** The Z3 build for the proof. The default is the pinned build in the Dafny install, as for `formal:check`. */
  solver?: string;
}

/** One translation of the source for the three languages. */
function translateOnce(o: Options, scratch: string, bignumber: { code: Buffer; licence: Buffer }): Files {
  const api = path.resolve(o.source, "Api.dfy");
  const common = ["--unicode-char=true", "--no-verify", "--include-runtime"];
  const out = path.join(scratch, "translation");
  fs.rmSync(out, { recursive: true, force: true });
  must(o.run, "dafny translate js", "dafny", ["translate", "js", ...common, "-o", path.join(out, "js", "formal"), api]);
  must(o.run, "dafny translate py", "dafny", ["translate", "py", ...common, "-o", path.join(out, "py", "formal"), api]);
  must(o.run, "dafny translate go", "dafny", ["translate", "go", ...common, "--go-module-name", `${GO_MODULE}/${GO_PATH}`, "-o", path.join(out, "go", "formal"), api]);

  const result: Files = new Map();
  const add = (language: Language, files: Files) => {
    for (const [name, content] of files) result.set(`${language}/${name}`, content);
  };
  add("javascript", editJavaScript(fs.readFileSync(path.join(out, "js", "formal.js"), "utf8"), bignumber));
  add("python", editPython(readTree(path.join(out, "py", "formal-py"))));
  add("go", editGo(readTree(path.join(out, "go", "formal-go")), o.run, scratch));
  return new Map([...result].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** The pinned Z3 build of the Dafny install, the one that `formal:check` uses. A proof can need that build to finish in 30 s. */
function pinnedSolver(): string {
  const home = realDafnyHome();
  const z3 = home === undefined ? undefined : path.join(home, "z3", "bin", Z3_BUILD);
  if (z3 === undefined || !fs.existsSync(z3)) throw new Error(`The Z3 build ${Z3_BUILD} is not at ${z3 ?? "any Dafny install"} (z3/bin/ of the Dafny install).`);
  return z3;
}

/** The files of `evaluator/`. It proves the source when `verify` is set, and it translates twice and compares. */
export function generate(o: Options): Files {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-"));
  try {
    if (o.verify) {
      const solver = o.solver ?? pinnedSolver();
      must(o.run, "dafny verify of the source", "dafny", ["verify", "--unicode-char=true", ...(solver === undefined ? [] : ["--solver-path", solver]), "--verify-included-files", path.resolve(o.source, "Api.dfy")]);
    }
    const bignumber = readBignumber(o.run, scratch);
    const first = translateOnce(o, scratch, bignumber);
    const second = translateOnce(o, scratch, bignumber);
    const differences = compareFiles(first, second);
    if (differences.length > 0) throw new Error(`Two translations of the same source differ:\n${differences.join("\n")}`);
    return first;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

/** Replaces `evaluator/` with the generated files. */
export function writeTree(files: Files, dir = EVALUATOR_DIR): void {
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [name, content] of files) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
}

// ---- the self-test ----------------------------------------------------------------------------------------

const CORPUS = "corpus/1.2.3";
const MANIFEST = "manifest/1.2.3/constraints.json";

interface Case {
  id: string;
  operation: string;
  input: string;
  "expected-constraints"?: Array<{ id: string; location: string }>;
}

/** One corpus case with a JSON document and an `allowed-values` or `has-cardinality` failure: its file, and the failures as `id TAB location`. */
function corpusCase(): { file: string; expected: string[] } {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
  const ids = new Set(manifest.entries.filter((e) => (e.kind === "allowed-values" || e.kind === "has-cardinality") && e.id !== null).map((e) => e.id));
  const cases = (JSON.parse(fs.readFileSync(path.join(CORPUS, "cases.json"), "utf8")) as { cases: Case[] }).cases;
  for (const c of cases) {
    const expected = (c["expected-constraints"] ?? []).filter((x) => ids.has(x.id));
    if (c.operation === "parse" && c.input.endsWith(".json") && expected.length > 0) {
      return { file: path.resolve(CORPUS, c.input), expected: expected.map((x) => `${x.id}\t${x.location}`).sort() };
    }
  }
  throw new Error("The corpus has no parse case with a JSON document and an allowed-values or has-cardinality failure.");
}

function copyTree(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

function selfTest(): number {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-test-"));
  let cached: Files | undefined;
  /** A generation of the real source, without the proof. The tests share it. */
  const generated = (): Files => (cached ??= generate({ source: SOURCE, verify: false, run: realRunner }));
  const shipped = (language: Language) => path.join(EVALUATOR_DIR, language);
  const sub = (name: string) => {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  };
  const runDoc = (command: string, args: string[], env: Record<string, string>, cwd: string): string[] | string => {
    const r = realRunner(command, args, cwd, env);
    if (r.status !== 0) return `exit ${r.status}: ${r.out.slice(-400)}`;
    const line = r.out.trim().split("\n").pop() ?? "";
    return (JSON.parse(line) as { failures: string[] }).failures;
  };
  const same = (got: string[] | string, expected: string[]) =>
    (Array.isArray(got) && JSON.stringify(got) === JSON.stringify(expected)) || `expected ${JSON.stringify(expected)}, got ${JSON.stringify(got).slice(0, 400)}`;

  const cases: Array<[string, () => boolean | string]> = [
    ["STO-072.02: a JavaScript copy at another path loads and gives the failures of a corpus case", () => {
      const project = sub("js-project");
      fs.writeFileSync(path.join(project, "package.json"), '{ "type": "module" }\n');
      copyTree(shipped("javascript"), path.join(project, "vendor", "copy"));
      const c = corpusCase();
      const got = runDoc(process.execPath, [path.resolve("formal/harness/run.js"), "--doc", c.file], { FORMAL_JS_LIB: path.join(project, "vendor", "copy", "index.js") }, project);
      return same(got, c.expected);
    }],
    ["the JavaScript copy takes a string and an array of 200 000 items", () => {
      const program = `const { _dafny, Spec, Parser, Api } = require(process.argv[1]);
const S = (s) => _dafny.Seq.UnicodeFromString(s);
const seq = (a) => { const s = _dafny.Seq.of(); for (const x of a) s.push(x); return s; };
const items = seq(Array.from({ length: 200000 }, () => Spec.Json.create_JNull()));
const doc = Spec.Json.create_JObj(seq([
  Spec.Member.create_Member(S("long"), Spec.Json.create_JStr(S("x".repeat(200000)))),
  Spec.Member.create_Member(S("many"), Spec.Json.create_JArr(items))]));
const e = Parser.__default.BuildEntry(Spec.Option.create_None(), seq([S("$")]), seq([S("$[0]['many'][*]")]), seq([]), false);
if (!e.is_Ok) throw new Error(e.dtor_msg.toVerbatimString(false));
console.log(JSON.stringify({ failures: [String(Api.__default.Check(seq([e.dtor_value]), doc).length)] }));`;
      return same(runDoc(process.execPath, ["-e", program, path.resolve(shipped("javascript"), "index.js")], {}, sub("js-large")), ["200000"]);
    }],
    ["STO-072.03: a Python copy at another path loads and gives the failures of a corpus case", () => {
      const project = sub("py-project");
      copyTree(shipped("python"), path.join(project, "vendor", "evaluator_copy"));
      const c = corpusCase();
      const got = runDoc("python3", ["-I", "-B", path.resolve("formal/harness/run.py"), "--doc", c.file], { FORMAL_PY_LIB: path.join(project, "vendor", "evaluator_copy") }, project);
      return same(got, c.expected);
    }],
    ["STO-072.04: a Go copy at the path of docs/evaluator.md in a module builds and passes go vet", () => {
      const module = sub("go-module");
      fs.writeFileSync(path.join(module, "go.mod"), `module ${GO_MODULE}\n\ngo 1.27\n`);
      copyTree(shipped("go"), path.join(module, GO_PATH));
      const env = { GOTOOLCHAIN: "local", GOWORK: "off", GOFLAGS: "-mod=mod" };
      for (const args of [["build", "./..."], ["vet", "./..."]]) {
        const r = realRunner("go", args, module, env);
        if (r.status !== 0) return `go ${args[0]}: ${r.out.slice(-400)}`;
      }
      return true;
    }],
    ["STO-073.01: an edit of one file of evaluator/python/ fails the comparison and names the file", () => {
      const dir = sub("edit");
      copyTree(EVALUATOR_DIR, dir);
      fs.appendFileSync(path.join(dir, "python", "Api.py"), "# edited by hand\n");
      const out = compareFiles(generated(), readTree(dir));
      return (out.length === 1 && out[0].startsWith("evaluator/python/Api.py:")) || JSON.stringify(out);
    }],
    ["STO-073.02: a change of the Dafny source without a new generation fails the comparison", () => {
      const source = sub("source");
      copyTree(SOURCE, source);
      fs.appendFileSync(path.join(source, "Api.dfy"), "\nmodule ApiExtra {\n  function Seven(): nat { 7 }\n}\n");
      const changed = generate({ source, verify: false, run: realRunner });
      const out = compareFiles(changed, readTree(EVALUATOR_DIR));
      return out.length > 0 || "the comparison reports no difference";
    }],
    ["STO-073.03: a new file in evaluator/go/ fails the comparison and names the file", () => {
      const dir = sub("extra");
      copyTree(EVALUATOR_DIR, dir);
      fs.writeFileSync(path.join(dir, "go", "extra.go"), "package extra\n");
      const out = compareFiles(generated(), readTree(dir));
      return (out.length === 1 && out[0].startsWith("evaluator/go/extra.go:")) || JSON.stringify(out);
    }],
    ["a missing file fails the comparison and names the file", () => {
      const dir = sub("missing");
      copyTree(EVALUATOR_DIR, dir);
      fs.rmSync(path.join(dir, "javascript", "bignumber.js"));
      const out = compareFiles(generated(), readTree(dir));
      return (out.length === 1 && out[0].startsWith("evaluator/javascript/bignumber.js:")) || JSON.stringify(out);
    }],
    ["the shipped files equal a new generation of the source", () => {
      const out = compareFiles(generated(), readTree(EVALUATOR_DIR));
      return out.length === 0 || out.join("\n      ");
    }],
    ["a Python file with an import of a module of the translation by its top-level name fails", () => {
      const files: Files = new Map([["Api.py", Buffer.from("import _dafny as _dafny\n")], ["_dafny/__init__.py", Buffer.from("import Api\n")]]);
      try {
        editPython(files);
        return "the edit accepted the import";
      } catch (error) {
        return /top-level name/.test((error as Error).message) || (error as Error).message;
      }
    }],
    ["a source that Dafny does not prove stops the generation before the translation", () => {
      const calls: string[] = [];
      const run: Runner = (command, args) => (calls.push(`${command} ${args[0]}`), command === "dafny" && args[0] === "verify" ? { status: 4, out: "1 error" } : { status: 0, out: "" });
      try {
        generate({ source: SOURCE, verify: true, run, solver: "z3" });
        return "the generation went on";
      } catch (error) {
        return (/dafny verify/.test((error as Error).message) && calls.length === 1) || `${(error as Error).message} ${calls.join(",")}`;
      }
    }],
    ["a tool that does not start fails the generation", () => {
      const run: Runner = () => ({ status: 127, out: "dafny: spawn dafny ENOENT" });
      try {
        generate({ source: SOURCE, verify: false, run });
        return "the generation went on";
      } catch (error) {
        return /ENOENT/.test((error as Error).message) || (error as Error).message;
      }
    }],
  ];

  let failed = 0;
  try {
    for (const [name, fn] of cases) {
      let out: boolean | string;
      try {
        out = fn();
      } catch (error) {
        out = `threw ${(error as Error).message}`;
      }
      const ok = out === true;
      if (!ok) failed++;
      console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

// ---- the commands -----------------------------------------------------------------------------------------

function main(argv: string[]): number {
  if (argv.includes("--self-test")) return selfTest();
  const write = argv.includes("--write");
  if (write === argv.includes("--check")) {
    console.error("Usage: tsx scripts/evaluator.ts --write | --check | --self-test");
    return 2;
  }
  try {
    const files = generate({ source: SOURCE, verify: write, run: realRunner });
    if (write) {
      writeTree(files);
      console.log(`evaluator: wrote ${files.size} files to ${EVALUATOR_DIR}/`);
      return 0;
    }
    const failures = compareFiles(files, readTree(EVALUATOR_DIR));
    if (failures.length > 0) {
      for (const f of failures) console.error(f);
      console.error("evaluator: run `npm run evaluator:write` and commit the files.");
      return 1;
    }
    console.log(`evaluator: ${files.size} files equal a new generation of ${SOURCE}`);
    return 0;
  } catch (error) {
    console.error(`evaluator: ${(error as Error).message}`);
    return 1;
  }
}

if (path.basename(process.argv[1] ?? "") === "evaluator.ts") {
  process.exit(main(process.argv.slice(2)));
}
