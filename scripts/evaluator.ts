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
 * 3. The edits of decision 2 of the change ship-verified-constraint-evaluator make each directory self-contained. Each
 *    edit has an identifier and a kind in `EDITS` and runs through `applyEdit` (STO-113):
 *    1. JavaScript: one CommonJS directory. The last line, which runs `Main`, is cut. `index.js` exports the modules.
 *       The directory holds `bignumber.js` at the version of formal/package-lock.json, with its licence, and loads it
 *       by a relative path. A `package.json` marks the directory as CommonJS, so that it also loads in a project of
 *       type `module`. Each place that spreads a sequence into the arguments of a call is replaced by a loop, because
 *       such a call overflows the stack for about 100 000 items.
 *    2. Python: one package. Each import of a module of the translation, the `_dafny` runtime included, is a relative
 *       import. The `__main__` module is cut.
 *    3. Go: a Go module of its own, with the module path EVALUATOR_GO_MODULE and a `go.mod` at the root of
 *       `evaluator/go/`. The import paths use that module path, and the `System_` import of the runtime is set the
 *       same way. `goimports` formats the files, and the lines that `go vet` reports as unreachable code or
 *       self-assignment are removed.
 *    The `code` edits are `js-spread-loop` and `go-vet-removal`. The section "What the proof does not cover" of
 *    docs/evaluator.md names each one, and `--write` and `--check` fail when the names and the `code` edits differ.
 *    A run fails when the log of the edits of a language and the list in `EDITS` differ.
 * 4. The translation runs a second time. The generation fails when the two outputs differ, so the output holds no date
 *    and no path.
 *
 *   npm run evaluator:write       generate evaluator/ and replace the files in it
 *   npm run evaluator:check       translate in memory, with no proof, and compare with evaluator/. A different, missing or extra file
 *                                 fails the check and the check names it.
 *   npm run evaluator:self-test   run the scenarios of STO-072, STO-073 and STO-113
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

/**
 * The module path of `evaluator/go/`. `evaluator/go/go.mod` declares it, and each import of a package of the directory
 * starts with it. It names no binding. A Go binding requires the module by this path.
 */
export const EVALUATOR_GO_MODULE = "github.com/cairn-proofs/oscal-bindings-specs/evaluator/go";

/** The file of the document that names the `code` edits of the translation. */
export const EVALUATOR_DOC = "docs/evaluator.md";

/** The heading of the section of {@link EVALUATOR_DOC} that names the `code` edits. */
export const EDIT_HEADING = "## What the proof does not cover";

/** The form of an edit identifier: the language prefix and one or more lowercase words joined by `-`. */
const EDIT_ID = /^(js|py|go)-[a-z]+(-[a-z]+)*$/;

/**
 * The kind of an edit of a translation. A `packaging` edit changes only import paths, the entry point, the bundled
 * runtime, the module and package files, or formatting. Each other edit is a `code` edit. No script can tell whether
 * a text change leaves the executable code the same, so the kind of a new edit is a decision of the review.
 */
export type EditKind = "packaging" | "code";

/** One edit of a translation: its language, its kind, and what it does. */
export interface EditInfo {
  language: Language;
  kind: EditKind;
  what: string;
}

/**
 * The edits that the generation makes to the translations, by identifier. The generation fails when the edits that it
 * records for a language differ from the entries of that language (STO-113). The `code` entries are the ones that
 * {@link EVALUATOR_DOC} names.
 */
export const EDITS: Readonly<Record<string, EditInfo>> = {
  "js-main": { language: "javascript", kind: "packaging", what: "Cuts the last line, which runs `Main` (entry point)." },
  "js-runtime": { language: "javascript", kind: "packaging", what: "Loads `./bignumber.js`, and adds `bignumber.js` and `LICENCE.md` (bundled runtime)." },
  "js-exports": { language: "javascript", kind: "packaging", what: "Appends the `module.exports` line (entry point)." },
  "js-package": { language: "javascript", kind: "packaging", what: "Adds `package.json` (package file)." },
  "js-spread-loop": { language: "javascript", kind: "code", what: "Replaces each spread of a sequence into call arguments with a loop." },
  "py-main": { language: "python", kind: "packaging", what: "Cuts `__main__.py` (entry point)." },
  "py-imports": { language: "python", kind: "packaging", what: "Makes each import of a module of the translation relative (import paths)." },
  "py-package": { language: "python", kind: "packaging", what: "Adds `__init__.py`, and cuts the `.dtr` file (package files)." },
  "go-main": { language: "go", kind: "packaging", what: "Cuts `formal.go`, which runs `Main` (entry point)." },
  "go-imports": { language: "go", kind: "packaging", what: "Sets the module path in the `_dafny` import of `System_` (import paths)." },
  "go-module": { language: "go", kind: "packaging", what: "Adds `go.mod`, and cuts the `.dtr` file (module file)." },
  "go-format": { language: "go", kind: "packaging", what: "Runs `goimports` on each file (formatting)." },
  "go-vet-removal": { language: "go", kind: "code", what: "Removes each line that `go vet` reports as unreachable code or self-assignment." },
};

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

/**
 * The state of the edits of one translation. `tree` is the files after the edits so far, and `log` holds the
 * identifier of each edit that ran. A function changes `tree` only through {@link applyEdit}, because the type of
 * `tree` allows no change in place.
 */
export interface EditContext {
  tree: ReadonlyMap<string, Buffer>;
  readonly log: string[];
}

/** The files of a translation after the edits, and the identifiers of the edits that made them. */
export interface Edited {
  files: Files;
  log: string[];
}

/**
 * Applies one edit of {@link EDITS} to the tree of `ctx`: `fn` gets the tree and returns the changed tree. The edit
 * is logged after `fn` returns, also when `fn` changes nothing. `ctx.tree` becomes the new tree, and the function
 * returns it.
 *
 * @throws Error when `id` is not a key of {@link EDITS}. The message names `id`. An error of `fn` passes through and
 * the edit is not logged.
 */
export function applyEdit(ctx: EditContext, id: string, fn: (tree: ReadonlyMap<string, Buffer>) => ReadonlyMap<string, Buffer>): ReadonlyMap<string, Buffer> {
  if (!Object.hasOwn(EDITS, id)) throw new Error(`The edit ${id} is not in EDITS of scripts/evaluator.ts.`);
  const next = fn(ctx.tree);
  ctx.log.push(id);
  ctx.tree = next;
  return next;
}

/**
 * The messages of a comparison of the log of one language with the entries of {@link EDITS} for it, in both
 * directions. The result is empty when the log holds each listed identifier and no other.
 */
export function checkEditLog(language: Language, log: readonly string[]): string[] {
  const listed = Object.entries(EDITS).filter(([, e]) => e.language === language).map(([id]) => id);
  const messages: string[] = [];
  for (const id of listed) if (!log.includes(id)) messages.push(`${id}: EDITS lists this edit for ${language}, and the generation did not apply it.`);
  for (const id of new Set(log)) if (!listed.includes(id)) messages.push(`${id}: the generation of ${language} applied this edit, and EDITS does not list it for ${language}.`);
  return messages;
}

/**
 * The identifiers in backticks that the section of `text` under {@link EDIT_HEADING} holds, sorted. The section ends
 * at the next heading of level 1 or 2. An identifier has the form of {@link EDIT_ID}. The result is undefined when
 * the text has no such section.
 */
function editSectionIds(text: string): string[] | undefined {
  const lines = text.split("\n");
  const start = lines.indexOf(EDIT_HEADING);
  if (start < 0) return undefined;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (/^#{1,2} /.test(lines[i])) {
      end = i;
      break;
    }
  }
  const found = new Set<string>();
  for (const m of lines.slice(start + 1, end).join("\n").matchAll(/`([^`\n]+)`/g)) if (EDIT_ID.test(m[1])) found.add(m[1]);
  return [...found].sort();
}

/**
 * The identifiers in backticks that the section of `text` under {@link EDIT_HEADING} holds, sorted. The result is
 * empty when the text has no such section.
 */
export function documentedEdits(text: string): string[] {
  return editSectionIds(text) ?? [];
}

/**
 * The messages of a comparison of the identifiers that `text` (the content of {@link EVALUATOR_DOC}) names with the
 * `code` edits of {@link EDITS}, in both directions (STO-113). The result is empty when they are equal.
 */
export function checkEditDocument(text: string): string[] {
  const code = Object.entries(EDITS).filter(([, e]) => e.kind === "code").map(([id]) => id).sort();
  const section = editSectionIds(text);
  const named = section ?? [];
  const messages: string[] = [];
  if (section === undefined) messages.push(`${EVALUATOR_DOC} has no section "${EDIT_HEADING.slice(3)}".`);
  for (const id of code) if (!named.includes(id)) messages.push(`${id}: a code edit that the section "${EDIT_HEADING.slice(3)}" of ${EVALUATOR_DOC} does not name.`);
  for (const id of named) {
    if (code.includes(id)) continue;
    const kind = Object.hasOwn(EDITS, id) ? `a ${EDITS[id].kind} edit` : "not an edit";
    messages.push(`${id}: the section "${EDIT_HEADING.slice(3)}" of ${EVALUATOR_DOC} names it, and it is ${kind}, not a code edit.`);
  }
  return messages;
}

/** The JavaScript directory from the tree of `dafny translate js`, which holds `formal.js`. */
export function editJavaScript(translation: ReadonlyMap<string, Buffer>, bignumber: { code: Buffer; licence: Buffer }): Edited {
  const ctx: EditContext = { tree: translation, log: [] };
  const text = (tree: ReadonlyMap<string, Buffer>, name: string): string => {
    const content = tree.get(name);
    if (content === undefined) throw new Error(`The JavaScript translation has no ${name}.`);
    return content.toString("utf8");
  };
  applyEdit(ctx, "js-main", (tree) => {
    const lines = text(tree, "formal.js").split("\n");
    if (lines[lines.length - 1] === "") lines.pop();
    const last = lines.pop() ?? "";
    if (!last.startsWith("_dafny.HandleHaltExceptions(() => Api.__default.Main(")) {
      throw new Error(`The last line of the JavaScript translation is not the call of Main: ${last}`);
    }
    return new Map([["formal.js", Buffer.from(lines.join("\n") + "\n")]]);
  });
  applyEdit(ctx, "js-runtime", (tree) => {
    const require = "require('bignumber.js')";
    const code = text(tree, "formal.js");
    if (code.split(require).length !== 2) throw new Error(`The JavaScript translation must hold ${require} once.`);
    return new Map<string, Buffer>([
      ["formal.js", Buffer.from(code.replace(require, "require('./bignumber.js')"))],
      ["bignumber.js", bignumber.code],
      ["LICENCE.md", bignumber.licence],
    ]);
  });
  applyEdit(ctx, "js-spread-loop", (tree) => {
    let code = text(tree, "formal.js");
    for (const [from, to] of JS_SPREADS) {
      if (code.split(from).length !== 2) throw new Error(`The JavaScript translation must hold this text once:\n${from}`);
      code = code.replace(from, () => to);
    }
    code = code.replace(JS_ARRAY_SLICE, "_dafny.Seq.FromArray($1)");
    if (code.includes("_dafny.Seq.of(...")) throw new Error("The JavaScript translation spreads a sequence at a place that the edit does not know.");
    return new Map([...tree, ["formal.js", Buffer.from(code)]]);
  });
  applyEdit(ctx, "js-exports", (tree) => {
    const next = new Map(tree);
    next.delete("formal.js");
    next.set("index.js", Buffer.from(`${text(tree, "formal.js")}${JS_EXPORTS}\n`));
    return next;
  });
  applyEdit(ctx, "js-package", (tree) => new Map([...tree, ["package.json", Buffer.from(JS_PACKAGE)]]));
  return { files: new Map(ctx.tree), log: ctx.log };
}

/**
 * The Python package from the files of `dafny translate py`. `files` has paths relative to the translation directory.
 * The `__main__` module and the `.dtr` file are cut. Each import of a module of the translation is a relative import.
 *
 * @throws Error when a file is neither a `.py` file nor the `.dtr` file, or when a `.py` file imports a module of the
 * translation by its top-level name after the edit.
 */
export function editPython(files: ReadonlyMap<string, Buffer>): Edited {
  const ctx: EditContext = { tree: files, log: [] };
  applyEdit(ctx, "py-main", (tree) => new Map([...tree].filter(([name]) => name !== "__main__.py")));
  applyEdit(ctx, "py-imports", (tree) => {
    const modules = new Set<string>();
    for (const name of tree.keys()) {
      const top = name.split("/")[0];
      if (top.endsWith(".py")) modules.add(top.slice(0, -3));
      else if (name.includes("/")) modules.add(top);
    }
    const own = [...modules].map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const absolute = new RegExp(`^\\s*(?:import|from)\\s+(?:${own})\\b`);
    const next = new Map<string, Buffer>();
    for (const [name, content] of tree) {
      if (!name.endsWith(".py")) {
        next.set(name, content);
        continue;
      }
      const dots = ".".repeat(name.split("/").length);
      const text = content
        .toString("utf8")
        .split("\n")
        .map((line) => line.replace(new RegExp(`^import (${own}) as \\1$`), (_, m: string) => `from ${dots} import ${m} as ${m}`))
        .join("\n");
      const bad = text.split("\n").find((line) => absolute.test(line));
      if (bad !== undefined) throw new Error(`${name} imports a module of the translation by its top-level name: ${bad}`);
      next.set(name, Buffer.from(text));
    }
    return next;
  });
  applyEdit(ctx, "py-package", (tree) => {
    const next = new Map<string, Buffer>([["__init__.py", Buffer.alloc(0)]]);
    for (const [name, content] of tree) {
      if (name.endsWith(".dtr")) continue;
      if (!name.endsWith(".py")) throw new Error(`The Python translation holds a file that the edit does not know: ${name}`);
      next.set(name, content);
    }
    return next;
  });
  return { files: new Map(ctx.tree), log: ctx.log };
}

/**
 * The Go module from the files of `dafny translate go`, made with `--go-module-name` {@link EVALUATOR_GO_MODULE}. The
 * module is the directory itself: its `go.mod` is at the root, next to the package directories. The `main` file and
 * the `.dtr` file are cut. The import `_dafny "dafny"` of `System_` gets the module path, and `goimports` and
 * `go vet` clean each file.
 *
 * `scratch` is a directory for the module on disk, because `goimports` and `go vet` read files. `run` starts them.
 *
 * @throws Error when the translation holds a file that no edit knows, when `goimports` or `go build` fails, or when
 * `go vet` reports a problem that is neither unreachable code nor a self-assignment, or still reports after 10 rounds
 * of removal. A message holds the output of the tool.
 */
export function editGo(files: ReadonlyMap<string, Buffer>, run: Runner, scratch: string): Edited {
  const root = path.join(scratch, "go-module");
  const ctx: EditContext = { tree: files, log: [] };
  const env = { GOTOOLCHAIN: "local", GOWORK: "off", GOFLAGS: "-mod=mod", GO111MODULE: "on" };
  applyEdit(ctx, "go-main", (tree) => {
    for (const name of tree.keys()) {
      if (!name.includes("/") && name !== "formal.go" && !name.endsWith(".dtr")) {
        throw new Error(`The Go translation holds a file at the top that the edit does not know: ${name}`);
      }
    }
    return new Map([...tree].filter(([name]) => name !== "formal.go"));
  });
  applyEdit(ctx, "go-imports", (tree) => {
    const next = new Map<string, Buffer>();
    for (const [name, content] of tree) {
      next.set(name, name.endsWith(".go") ? Buffer.from(content.toString("utf8").replace(/^(\s*_dafny )"dafny"$/m, `$1"${EVALUATOR_GO_MODULE}/dafny"`)) : content);
    }
    return next;
  });
  applyEdit(ctx, "go-module", (tree) => {
    const next = new Map<string, Buffer>([["go.mod", Buffer.from(`module ${EVALUATOR_GO_MODULE}\n\ngo 1.27\n`)]]);
    for (const [name, content] of tree) {
      if (name.endsWith(".dtr")) continue;
      if (!name.endsWith(".go")) throw new Error(`The Go translation holds a file that the edit does not know: ${name}`);
      next.set(name, content);
    }
    return next;
  });
  applyEdit(ctx, "go-format", (tree) => {
    writeTree(tree, root);
    const files = [...readTree(root).keys()].filter((f) => f.endsWith(".go"));
    must(run, "goimports", "goimports", ["-w", ...files], root, env);
    return readTree(root);
  });
  applyEdit(ctx, "go-vet-removal", () => {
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
    return readTree(root);
  });
  must(run, "go build", "go", ["build", "./..."], root, env);
  return { files: new Map(ctx.tree), log: ctx.log };
}

/**
 * Writes `go.mod` in `dir` for a scratch module that requires the evaluator module {@link EVALUATOR_GO_MODULE} and
 * replaces it with the directory `lib`, which holds `evaluator/go/` or a copy of it. A program in `dir` imports the packages of the
 * evaluator by their module path, and Go reads them from `lib`. The module needs no `go.sum` and no network when the
 * Go command runs with `GOFLAGS=-mod=mod` and `GOPROXY=off`. `lib` may be a relative path, and the file holds its
 * absolute path. The function creates `dir` when it does not exist and overwrites an existing `go.mod`.
 */
export function writeGoCheckModule(dir: string, lib: string): void {
  // Always quoted: without quotes, go.mod reads a bracket, a parenthesis or a comma of a path as a token of its own.
  const target = JSON.stringify(path.resolve(lib));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "go.mod"),
    `module example.com/evaluator-check\n\ngo 1.27\n\nrequire ${EVALUATOR_GO_MODULE} v0.0.0\n\nreplace ${EVALUATOR_GO_MODULE} => ${target}\n`,
  );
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

/**
 * One translation of the source for the three languages.
 *
 * @throws Error when a tool fails, or when the edits that ran for a language differ from {@link EDITS} (STO-113).
 */
function translateOnce(o: Options, scratch: string, bignumber: { code: Buffer; licence: Buffer }): Files {
  const api = path.resolve(o.source, "Api.dfy");
  const common = ["--unicode-char=true", "--no-verify", "--include-runtime"];
  const out = path.join(scratch, "translation");
  fs.rmSync(out, { recursive: true, force: true });
  must(o.run, "dafny translate js", "dafny", ["translate", "js", ...common, "-o", path.join(out, "js", "formal"), api]);
  must(o.run, "dafny translate py", "dafny", ["translate", "py", ...common, "-o", path.join(out, "py", "formal"), api]);
  must(o.run, "dafny translate go", "dafny", ["translate", "go", ...common, "--go-module-name", EVALUATOR_GO_MODULE, "-o", path.join(out, "go", "formal"), api]);

  const result: Files = new Map();
  const problems: string[] = [];
  const add = (language: Language, edited: Edited) => {
    problems.push(...checkEditLog(language, edited.log));
    for (const [name, content] of edited.files) result.set(`${language}/${name}`, content);
  };
  add("javascript", editJavaScript(new Map([["formal.js", fs.readFileSync(path.join(out, "js", "formal.js"))]]), bignumber));
  add("python", editPython(readTree(path.join(out, "py", "formal-py"))));
  add("go", editGo(readTree(path.join(out, "go", "formal-go")), o.run, scratch));
  if (problems.length > 0) throw new Error(`The edits that the generation applied differ from EDITS:\n${problems.join("\n")}`);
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
export function writeTree(files: ReadonlyMap<string, Buffer>, dir = EVALUATOR_DIR): void {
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

/** The import paths of the text of a Go file: the lines of `import (` blocks and the one-line `import` declarations. */
function goImports(text: string): string[] {
  const found: string[] = [];
  for (const block of text.matchAll(/^import \(\n([\s\S]*?)^\)/gm)) {
    for (const m of block[1].matchAll(/^\s*(?:[\w.]+\s+)?"([^"]+)"/gm)) found.push(m[1]);
  }
  for (const m of text.matchAll(/^import\s+(?:[\w.]+\s+)?"([^"]+)"/gm)) found.push(m[1]);
  return found;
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
    ["STO-072.04: a Go copy in a module that requires the module path of go.mod builds and passes go vet", () => {
      const lib = sub("go-lib");
      copyTree(shipped("go"), lib);
      const module = sub("go-module");
      writeGoCheckModule(module, lib);
      const env = { GOTOOLCHAIN: "local", GOWORK: "off", GOFLAGS: "-mod=mod", GOPROXY: "off" };
      for (const args of [["build", `${EVALUATOR_GO_MODULE}/...`], ["vet", `${EVALUATOR_GO_MODULE}/...`]]) {
        const r = realRunner("go", args, module, env);
        if (r.status !== 0) return `go ${args[0]}: ${r.out.slice(-400)}`;
      }
      return true;
    }],
    ["STO-072.05: the Go module gives the module path of the evaluator and each import of its packages starts with it", () => {
      const tree = readTree(shipped("go"));
      const mod = tree.get("go.mod")?.toString("utf8") ?? "";
      const declared = /^module\s+(\S+)\s*$/m.exec(mod)?.[1];
      if (declared !== EVALUATOR_GO_MODULE) return `go.mod declares the module ${declared}, not ${EVALUATOR_GO_MODULE}`;
      const packages = new Set([...tree.keys()].filter((f) => f.endsWith(".go") && f.includes("/")).map((f) => f.slice(0, f.lastIndexOf("/"))));
      let seen = 0;
      for (const [name, content] of tree) {
        if (!name.endsWith(".go")) continue;
        const text = content.toString("utf8");
        for (const imported of goImports(text)) {
          if (!packages.has(imported.slice(imported.lastIndexOf("/") + 1)) && !imported.startsWith(EVALUATOR_GO_MODULE)) continue;
          seen++;
          if (!packages.has(imported.slice(EVALUATOR_GO_MODULE.length + 1)) || !imported.startsWith(`${EVALUATOR_GO_MODULE}/`)) {
            return `${name} imports ${imported}, which is not a package of ${EVALUATOR_GO_MODULE}`;
          }
        }
      }
      return seen > 0 || "no file imports a package of the module";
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
    ["the section of docs/evaluator.md names exactly the code edits", () => {
      const out = checkEditDocument(fs.readFileSync(EVALUATOR_DOC, "utf8"));
      return out.length === 0 || out.join("\n      ");
    }],
    ["STO-113.01: a code edit that the section does not name fails the check and the message names it", () => {
      const text = fs.readFileSync(EVALUATOR_DOC, "utf8").replaceAll("`js-spread-loop`", "the loop edit");
      const out = checkEditDocument(text);
      return (out.length === 1 && out[0].startsWith("js-spread-loop:")) || JSON.stringify(out);
    }],
    ["STO-113.02: an identifier of a packaging edit and an unknown identifier in the section fail the check and the messages name them", () => {
      const text = fs.readFileSync(EVALUATOR_DOC, "utf8").replace(EDIT_HEADING, `${EDIT_HEADING}\n\nAlso \`js-main\` and \`go-unknown\`.`);
      const out = checkEditDocument(text);
      return (out.length === 2 && out.some((m) => m.startsWith("js-main:")) && out.some((m) => m.startsWith("go-unknown:"))) || JSON.stringify(out);
    }],
    ["STO-113.03: an edit with an identifier that EDITS lacks throws and the message names it", () => {
      const ctx: EditContext = { tree: new Map(), log: [] };
      try {
        applyEdit(ctx, "js-unknown", (tree) => tree);
        return "applyEdit accepted the identifier";
      } catch (error) {
        return ((error as Error).message.includes("js-unknown") && ctx.log.length === 0) || (error as Error).message;
      }
    }],
    ["STO-113.04: a log without a listed edit of its language fails the comparison and the message names the edit", () => {
      const full = Object.entries(EDITS).filter(([, e]) => e.language === "go").map(([id]) => id);
      const out = checkEditLog("go", full.filter((id) => id !== "go-vet-removal"));
      const extra = checkEditLog("go", [...full, "go-extra"]);
      return (out.length === 1 && out[0].startsWith("go-vet-removal:") && extra.length === 1 && extra[0].startsWith("go-extra:") && checkEditLog("go", full).length === 0) || JSON.stringify([out, extra]);
    }],
    ["a document without the edit section fails and names the section", () => {
      const text = fs.readFileSync(EVALUATOR_DOC, "utf8").replace(`${EDIT_HEADING}\n`, "");
      const out = checkEditDocument(text);
      return (
        (documentedEdits(text).length === 0 &&
          out.some((m) => m.startsWith(`${EVALUATOR_DOC} has no section "What the proof does not cover"`)) &&
          out.some((m) => m.startsWith("js-spread-loop:")) &&
          out.some((m) => m.startsWith("go-vet-removal:"))) ||
        JSON.stringify(out)
      );
    }],
    ["an identifier below the next level-2 heading is outside the edit section", () => {
      const text = fs.readFileSync(EVALUATOR_DOC, "utf8").replace("## Pinned toolchain", "## Pinned toolchain\n\n`js-main`");
      const out = checkEditDocument(text);
      return out.length === 0 || JSON.stringify(out);
    }],
    ["an edit function that throws leaves the tree and the log unchanged", () => {
      const before: Files = new Map([["formal.js", Buffer.from("before")]]);
      const ctx: EditContext = { tree: before, log: [] };
      try {
        applyEdit(ctx, "js-main", () => {
          throw new Error("the edit failed");
        });
        return "applyEdit did not throw";
      } catch (error) {
        return (
          ((error as Error).message === "the edit failed" && ctx.tree === before && ctx.log.length === 0 && ctx.tree.get("formal.js")?.toString("utf8") === "before") ||
          `message ${(error as Error).message}, log ${JSON.stringify(ctx.log)}`
        );
      }
    }],
    ["a clean go vet still logs go-vet-removal and the generation succeeds", () => {
      const files: Files = new Map([
        ["formal.go", Buffer.from("package main\n")],
        ["Api/Api.go", Buffer.from('package Api\n\nimport (\n\t_dafny "dafny"\n)\n')],
      ]);
      const calls: string[] = [];
      const run: Runner = (command, args) => {
        calls.push(`${command} ${args.join(" ")}`);
        return { status: 0, out: "" };
      };
      const listed = Object.entries(EDITS).filter(([, e]) => e.language === "go").map(([id]) => id).sort();
      try {
        const edited = editGo(files, run, sub("go-clean"));
        const ok =
          JSON.stringify([...edited.log].sort()) === JSON.stringify(listed) &&
          !edited.files.has("formal.go") &&
          edited.files.get("go.mod")?.toString("utf8").includes(`module ${EVALUATOR_GO_MODULE}`) === true &&
          calls.some((c) => c === "goimports -w Api/Api.go") &&
          calls.some((c) => c === "go vet ./...") &&
          calls.some((c) => c === "go build ./...");
        return ok || JSON.stringify({ log: edited.log, calls });
      } catch (error) {
        return `threw ${(error as Error).message}`;
      }
    }],
    ["a go vet diagnostic that is not removable stops the generation", () => {
      const files: Files = new Map([
        ["formal.go", Buffer.from("package main\n")],
        ["Api/Api.go", Buffer.from("package Api\n\nfunc Broken() { missing() }\n")],
      ]);
      const run: Runner = (command, args) =>
        command === "go" && args[0] === "vet" ? { status: 1, out: "Api/Api.go:3:2: undefined: missing\n" } : { status: 0, out: "" };
      const scratch = sub("go-vet-bad");
      try {
        editGo(files, run, scratch);
        return "the generation removed the reported line";
      } catch (error) {
        const kept = fs.readFileSync(path.join(scratch, "go-module", "Api/Api.go"), "utf8") === files.get("Api/Api.go")?.toString("utf8");
        return (
          ((error as Error).message.includes("does not remove") && (error as Error).message.includes("undefined: missing") && kept) ||
          `message ${(error as Error).message}, file kept ${kept}`
        );
      }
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
    const messages = checkEditDocument(fs.readFileSync(EVALUATOR_DOC, "utf8"));
    if (messages.length > 0) {
      for (const m of messages) console.error(`evaluator: ${m}`);
      return 1;
    }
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
