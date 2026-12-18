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
 * Checks that each shipped evaluator gives the expected failures of the corpus (STO-074), and that it rejects exactly
 * the `matches` entries that docs/evaluator.md names (STO-077). The set of inputs is:
 *
 * 1. Each `parse` case of the corpus that has a JSON document and `expected-constraints`. The expected failures are the
 *    ones of the entries that the evaluator checks, as identifier and location: the `allowed-values`,
 *    `has-cardinality`, `is-unique`, `index`, `index-has-key` and `expect` entries of the manifest, and its `matches`
 *    entries except the entries of UNSUPPORTED_MATCHES. The programs call `Api.Check`, `Api.CheckCardinality`,
 *    `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` and print the failures of the
 *    six in one list.
 * 2. Each JSON document of `documents/valid/` that no case of item 1 uses. It must give no failure.
 *
 * A program holds no list of the `matches` entries that the evaluator does not check. It builds each `matches` entry
 * and prints the identifiers that the builder rejects. The check fails when these identifiers are not exactly
 * UNSUPPORTED_MATCHES of scripts/formal-check.ts, and it names the entry and the language.
 *
 * A test program of each language runs the evaluator on the set and prints the failures of each input as identifier and
 * location. The programs are in scripts/evaluator-corpus/. They are store tooling and are not in the archive. The check
 * fails when, for an input, the failures differ from the expected ones. It fails when a program runs one input fewer or
 * more than the set holds, and when a program does not run. The failure names the language and the input.
 *
 * The check runs the JavaScript copy with `node`, the Python copy with `python3 -I -B`, and the Go copy in a scratch module
 * with the module path of the Go binding (GO_MODULE and GO_PATH of scripts/evaluator.ts). The tools are the ones in
 * mise.toml.
 *
 *   npm run evaluator:corpus:check       run the three languages on the evaluator/ directory
 *   npm run evaluator:corpus:self-test   run the scenarios of STO-074 and STO-077
 *
 * `--root DIR` reads the directories `DIR/javascript`, `DIR/python` and `DIR/go` instead of `evaluator/`.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { EVALUATOR_DIR, GO_MODULE, GO_PATH, LANGUAGES, realRunner, type Language, type Runner } from "./evaluator.js";
import { EVALUATOR_DOC, UNSUPPORTED_MATCHES, compareUnsupported } from "./formal-check.js";

const CORPUS = "corpus/1.2.3";
const MANIFEST = "manifest/1.2.3/constraints.json";
const PROGRAMS = "scripts/evaluator-corpus";

/** One input of the set. `expected` holds the failures as `id TAB location`, sorted. */
export interface Input {
  id: string;
  /** The absolute path of the JSON document. */
  input: string;
  expected: string[];
}

export interface Answer {
  id: string;
  failures: Array<{ id: string; location: string }>;
  /** The time of `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` together, in milliseconds. The programs print it. */
  ms?: number;
}

/** What the program of one language prints: one answer for each input, and the `matches` entries that the builder rejects. */
export interface Output {
  answers: Answer[];
  /** The identifiers of the `matches` entries for which `Parser.BuildMatchesEntry` gives an error. */
  rejected: string[];
}

/** Runs the evaluator of one language on the inputs. It throws when the program does not run or its output is bad. */
export type LanguageRunner = (inputs: Input[]) => Output;

const pair = (id: string, location: string) => `${id}\t${location}`;

interface Case {
  id: string;
  operation: string;
  input?: string;
  "expected-constraints"?: Array<{ id: string; location: string }>;
}

/** The set of inputs of STO-074. */
export function inputSet(corpus = CORPUS, manifestFile = MANIFEST): Input[] {
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
  const kinds = ["allowed-values", "has-cardinality", "is-unique", "index", "index-has-key", "expect"];
  // The entries that the evaluator checks: each entry of the six kinds, and each `matches` entry with a supported pattern.
  const supported = (e: { id: string | null; kind: string }) => kinds.includes(e.kind) || (e.kind === "matches" && e.id !== null && !UNSUPPORTED_MATCHES.includes(e.id));
  const ids = new Set(manifest.entries.filter((e) => supported(e) && e.id !== null).map((e) => e.id));
  const cases = (JSON.parse(fs.readFileSync(path.join(corpus, "cases.json"), "utf8")) as { cases: Case[] }).cases;
  const inputs: Input[] = [];
  const used = new Set<string>();
  for (const c of cases) {
    if (c.operation !== "parse" || c.input === undefined || !c.input.endsWith(".json") || c["expected-constraints"] === undefined) continue;
    const expected = c["expected-constraints"].filter((x) => ids.has(x.id)).map((x) => pair(x.id, x.location));
    inputs.push({ id: c.id, input: path.resolve(corpus, c.input), expected: expected.sort() });
    used.add(path.resolve(corpus, c.input));
  }
  const valid = path.join(corpus, "documents/valid");
  for (const f of fs.readdirSync(valid).sort()) {
    const file = path.resolve(valid, f);
    if (f.endsWith(".json") && !used.has(file)) inputs.push({ id: `valid/${f}`, input: file, expected: [] });
  }
  return inputs;
}

/**
 * The failures of one language: the answers against the set. A line names the language and the input. An input that
 * the program skipped, ran twice or did not know is a failure, and so is each difference in identifier or location.
 */
export function compare(language: string, inputs: Input[], answers: Answer[]): string[] {
  const out: string[] = [];
  const byId = new Map<string, Answer[]>();
  for (const a of answers) byId.set(a.id, [...(byId.get(a.id) ?? []), a]);
  const known = new Set(inputs.map((i) => i.id));
  for (const i of inputs) {
    const got = byId.get(i.id) ?? [];
    if (got.length !== 1) {
      out.push(`${language}: ${i.id}: the program ran this input ${got.length} times, not once`);
      continue;
    }
    const failures = got[0].failures.map((f) => pair(f.id, f.location)).sort();
    if (JSON.stringify(failures) !== JSON.stringify(i.expected)) {
      out.push(`${language}: ${i.id}: expected ${JSON.stringify(i.expected)}, got ${JSON.stringify(failures)}`);
    }
  }
  for (const id of byId.keys()) if (!known.has(id)) out.push(`${language}: the program ran an input that is not in the set: ${id}`);
  if (answers.length !== inputs.length) out.push(`${language}: the program ran ${answers.length} inputs and the set holds ${inputs.length}`);
  return out;
}

/**
 * The failures of the rejected entries of one language (STO-077): the `matches` entries that its builder rejects must
 * be exactly the entries that docs/evaluator.md names. A line names the language and the entry.
 */
export function compareRejected(language: string, rejected: string[]): string[] {
  return compareUnsupported(
    rejected,
    (id) => `${language}: the evaluator rejects the pattern of the matches entry ${id}, and ${EVALUATOR_DOC} does not name it`,
    (id) => `${language}: ${EVALUATOR_DOC} names the matches entry ${id}, and the evaluator accepts its pattern`,
  );
}

/** Runs one language and compares. A program that does not run is a failure. */
export function checkLanguage(language: string, inputs: Input[], run: LanguageRunner): string[] {
  try {
    const out = run(inputs);
    return [...compareRejected(language, out.rejected), ...compare(language, inputs, out.answers)];
  } catch (error) {
    return [`${language}: ${(error as Error).message}`];
  }
}

// ---- the programs -----------------------------------------------------------------------------------------

/** The output of a program: the line `{ rejected }`, and one line for each input. A program must print the first line once. */
function parseAnswers(language: string, out: string): Output {
  const lines = out
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      try {
        return JSON.parse(line) as Answer | { rejected: string[] };
      } catch {
        throw new Error(`the program printed a line that is not JSON: ${line.slice(0, 200)}`);
      }
    });
  const lists = lines.filter((l): l is { rejected: string[] } => "rejected" in l);
  if (lists.length !== 1 || !Array.isArray(lists[0].rejected)) throw new Error(`the program printed ${lists.length} lists of the matches entries that it rejects, not one`);
  return { answers: lines.filter((l): l is Answer => !("rejected" in l)), rejected: lists[0].rejected };
}

const outputOf = (run: Runner, command: string, args: string[], cwd: string | undefined, env: Record<string, string> = {}): string => {
  const r = run(command, args, cwd, env);
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} exited with ${r.status}:\n${r.out.slice(-1000).trimEnd()}`);
  return r.out;
};

function copyTree(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}

/** The runner of a language, for the directories under `root`. `scratch` is a directory that the runner may fill. */
export function realLanguageRunner(language: Language, root: string, scratch: string, run: Runner = realRunner): LanguageRunner {
  return (inputs) => {
    const work = path.join(scratch, `${language}-work.json`);
    fs.writeFileSync(work, JSON.stringify(inputs.map((i) => ({ id: i.id, input: i.input }))));
    const manifest = path.resolve(MANIFEST);
    const programs = path.resolve(PROGRAMS);
    const lib = path.resolve(root, language);
    switch (language) {
      case "javascript": {
        // The files are CommonJS. The package.json of the store has "type": "module", so the copy goes out of the store.
        const copy = path.join(scratch, "javascript-copy");
        copyTree(lib, copy);
        return parseAnswers(language, outputOf(run, process.execPath, [path.join(programs, "run.cjs"), path.join(copy, "index.js"), manifest, work], scratch));
      }
      case "python":
        // `-B`: the import writes no `__pycache__` into the directory of the evaluator.
        return parseAnswers(language, outputOf(run, "python3", ["-I", "-B", path.join(programs, "run.py"), lib, manifest, work], scratch));
      case "go": {
        const module = path.join(scratch, "go-module");
        fs.mkdirSync(path.join(module, "cmd", "corpus"), { recursive: true });
        fs.writeFileSync(path.join(module, "go.mod"), `module ${GO_MODULE}\n\ngo 1.27\n`);
        copyTree(lib, path.join(module, GO_PATH));
        fs.copyFileSync(path.join(programs, "run.go"), path.join(module, "cmd", "corpus", "main.go"));
        const env = { GOTOOLCHAIN: "local", GOWORK: "off", GOFLAGS: "-mod=mod" };
        const binary = path.join(module, "corpus");
        outputOf(run, "go", ["build", "-o", binary, "./cmd/corpus"], module, env);
        return parseAnswers(language, outputOf(run, binary, [manifest, work], module, env));
      }
    }
  };
}

/** The failures of all languages, as lines. An empty list means that the check passes. */
export function checkAll(root: string, languages: readonly Language[] = LANGUAGES, run: Runner = realRunner): string[] {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-corpus-"));
  try {
    const inputs = inputSet();
    return languages.flatMap((language) => checkLanguage(language, inputs, realLanguageRunner(language, root, scratch, run)));
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

// ---- the self-test ----------------------------------------------------------------------------------------

/** A runner that gives the expected failures of each input, and rejects the entries of UNSUPPORTED_MATCHES. */
const exact: LanguageRunner = (inputs) => ({
  answers: inputs.map((i) => ({ id: i.id, failures: i.expected.map((p) => ({ id: p.split("\t")[0], location: p.split("\t")[1] })) })),
  rejected: [...UNSUPPORTED_MATCHES],
});
/** The runner `exact` with a change to each answer. */
const change =
  (fn: (a: Answer) => Answer): LanguageRunner =>
  (inputs) => {
    const out = exact(inputs);
    return { ...out, answers: out.answers.map(fn) };
  };

function selfTest(): number {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-corpus-test-"));
  const inputs = inputSet();
  const withFailures = inputs.filter((i) => i.expected.length > 0);
  const text = (lines: string[]) => lines.join("\n      ");

  const cases: Array<[string, () => boolean | string]> = [
    ["STO-074.01: a failure at another location fails and names the case and the language", () => {
      const target = withFailures[0];
      const moved: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.map((f, n) => (n === 0 ? { ...f, location: `${f.location}['moved']` } : f)) } : a));
      const out = checkLanguage("python", inputs, moved);
      return (out.length === 1 && out[0].startsWith(`python: ${target.id}: `) && out[0].includes("['moved']")) || text(out);
    }],
    ["STO-074.01: a failure with another identifier at the same location fails", () => {
      const target = withFailures[0];
      const other: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.map((f, n) => (n === 0 ? { ...f, id: `${f.id}-other` } : f)) } : a));
      const out = checkLanguage("go", inputs, other);
      return (out.length === 1 && out[0].startsWith(`go: ${target.id}: `)) || text(out);
    }],
    ["STO-074.01: a failure for a valid document fails and names the document", () => {
      const valid = inputs.find((i) => i.id.startsWith("valid/"));
      if (valid === undefined) return "the set holds no valid document";
      const extra: LanguageRunner = change((a) => (a.id === valid.id ? { ...a, failures: [{ id: "x", location: "$" }] } : a));
      const out = checkLanguage("javascript", inputs, extra);
      return (out.length === 1 && out[0].startsWith(`javascript: ${valid.id}: `)) || text(out);
    }],
    ["STO-074.01: a copy of the JavaScript evaluator that moves a failure fails the check", () => {
      const root = path.join(tmp, "moved-root");
      copyTree(EVALUATOR_DIR, root);
      // The copy wraps `Api.Check`. The first failure of each result gets one more step in its location.
      fs.appendFileSync(
        path.join(root, "javascript", "index.js"),
        `\n{ const check = Api.__default.Check; Api.__default.Check = (e, d) => { const r = check(e, d);
  if (r.length > 0) r[0] = Spec.Failure.create_Failure(r[0].dtor_id, r[0].dtor_location.concat(_dafny.Seq.of(Spec.Seg.create_SKey(_dafny.Seq.UnicodeFromString("moved"))))); return r; }; }\n`,
      );
      const out = checkLanguage("javascript", inputs, realLanguageRunner("javascript", root, sub(tmp, "moved"), realRunner));
      return (out.length > 0 && out.every((l) => l.startsWith("javascript: ") && l.includes("['moved']"))) || text(out);
    }],
    ["STO-074.04: an evaluator that gives no failure for a has-cardinality entry that a case expects fails and names the case", () => {
      const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
      const cardIds = new Set(manifest.entries.filter((e) => e.kind === "has-cardinality" && e.id !== null).map((e) => e.id));
      const target = inputs.find((i) => i.expected.some((p) => cardIds.has(p.split("\t")[0])));
      if (target === undefined) return "no case expects the failure of a has-cardinality entry";
      const dropped: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.filter((f) => !cardIds.has(f.id)) } : a));
      const out = checkLanguage("javascript", inputs, dropped);
      return (out.length === 1 && out[0].startsWith(`javascript: ${target.id}: `)) || text(out);
    }],
    ["STO-074.05: an evaluator that gives an is-unique failure at the first node with a key fails and names the case", () => {
      const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
      const uniqIds = new Set(manifest.entries.filter((e) => e.kind === "is-unique" && e.id !== null).map((e) => e.id));
      // The expected failure is at the second of two nodes with the same key: the last step of its location is index 1.
      const at = (p: string) => uniqIds.has(p.split("\t")[0]) && p.endsWith("][1]");
      const target = inputs.find((i) => i.expected.some(at));
      if (target === undefined) return "no case expects an is-unique failure at the second node of a list";
      const first: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.map((f) => (at(`${f.id}\t${f.location}`) ? { ...f, location: f.location.replace(/\[1\]$/, "[0]") } : f)) } : a));
      const out = checkLanguage("go", inputs, first);
      return (out.length === 1 && out[0].startsWith(`go: ${target.id}: `) && out[0].includes("][0]")) || text(out);
    }],
    ["STO-074.06: an evaluator that gives an index failure at the first node with a key fails and names the case", () => {
      // The case has two parts with one identifier, in the members `groups` and `controls`. The member `groups` comes first in
      // the document, and `controls` comes first by code point, so the failure is at the part in `groups`.
      const target = inputs.find((i) => i.id === "parse/index-parts-in-two-members");
      if (target === undefined) return "the case parse/index-parts-in-two-members is not in the set";
      const first: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.map((f) => ({ ...f, location: f.location.replace("['groups'][0]", "['controls'][0]") })) } : a));
      const out = checkLanguage("python", inputs, first);
      return (out.length === 1 && out[0].startsWith(`python: ${target.id}: `) && out[0].includes("['controls'][0]")) || text(out);
    }],
    ["STO-074.07: an evaluator that omits an index-has-key failure fails and names the case", () => {
      const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
      const idsOf = (kind: string) => new Set(manifest.entries.filter((e) => e.kind === kind && e.id !== null).map((e) => e.id));
      const indexIds = idsOf("index");
      // An entry of `index-has-key` whose identifier no `index` entry has: dropping it cannot hide in the failures of an `index` entry.
      const hasKeyIds = new Set([...idsOf("index-has-key")].filter((i) => !indexIds.has(i)));
      const target = inputs.find((i) => i.expected.some((p) => hasKeyIds.has(p.split("\t")[0])));
      if (target === undefined) return "no case expects the failure of an index-has-key entry";
      const dropped: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.filter((f) => !hasKeyIds.has(f.id)) } : a));
      const out = checkLanguage("javascript", inputs, dropped);
      return (out.length === 1 && out[0].startsWith(`javascript: ${target.id}: `)) || text(out);
    }],
    ["STO-074.08: an evaluator that omits an expect failure fails and names the case", () => {
      const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
      const expectIds = new Set(manifest.entries.filter((e) => e.kind === "expect" && e.id !== null).map((e) => e.id));
      const target = inputs.find((i) => i.expected.some((p) => expectIds.has(p.split("\t")[0])));
      if (target === undefined) return "no case expects the failure of an expect entry";
      const dropped: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.filter((f) => !expectIds.has(f.id)) } : a));
      const out = checkLanguage("go", inputs, dropped);
      return (out.length === 1 && out[0].startsWith(`go: ${target.id}: `)) || text(out);
    }],
    ["STO-074.09: an evaluator that omits a matches failure fails and names the case", () => {
      const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as { entries: Array<{ id: string | null; kind: string }> };
      const matchesIds = new Set(manifest.entries.filter((e) => e.kind === "matches" && e.id !== null).map((e) => e.id));
      const target = inputs.find((i) => i.expected.some((p) => matchesIds.has(p.split("\t")[0])));
      if (target === undefined) return "no case expects the failure of a matches entry";
      const dropped: LanguageRunner = change((a) => (a.id === target.id ? { ...a, failures: a.failures.filter((f) => !matchesIds.has(f.id)) } : a));
      const out = checkLanguage("python", inputs, dropped);
      return (out.length === 1 && out[0].startsWith(`python: ${target.id}: `)) || text(out);
    }],
    ["STO-074.09: the set expects no failure of a matches entry that the evaluator does not check", () => {
      const all = inputs.flatMap((i) => i.expected.map((p) => p.split("\t")[0]));
      const wrong = UNSUPPORTED_MATCHES.filter((id) => all.includes(id));
      return (wrong.length === 0 && all.includes("oscal-check-hash-length-SHA2-3-256")) || wrong.join(", ");
    }],
    ["STO-077.03: an evaluator of one language that rejects the hash pattern fails and names the entry and the language", () => {
      const hash = "oscal-check-hash-length-SHA2-3-224";
      // The runner of this language rejects the entry, so it gives no failure of it.
      const rejecting: LanguageRunner = (all) => {
        const out = exact(all);
        return { answers: out.answers.map((a) => ({ ...a, failures: a.failures.filter((f) => f.id !== hash) })), rejected: [...out.rejected, hash] };
      };
      const out = [...checkLanguage("javascript", inputs, exact), ...checkLanguage("go", inputs, rejecting)];
      const named = out.filter((l) => l === `go: the evaluator rejects the pattern of the matches entry ${hash}, and ${EVALUATOR_DOC} does not name it`);
      return (named.length === 1 && out.every((l) => l.startsWith("go: "))) || text(out);
    }],
    ["STO-077.03: an evaluator that accepts the pattern of an entry that the document names fails and names the entry", () => {
      const out = checkLanguage("python", inputs, (all) => ({ ...exact(all), rejected: UNSUPPORTED_MATCHES.slice(1) }));
      return (out.length === 1 && out[0] === `python: ${EVALUATOR_DOC} names the matches entry ${UNSUPPORTED_MATCHES[0]}, and the evaluator accepts its pattern`) || text(out);
    }],
    ["a program that prints no list of the rejected entries fails", () => {
      const run: Runner = () => ({ status: 0, out: `${JSON.stringify({ id: "x", failures: [] })}\n` });
      const out = checkLanguage("python", inputs, realLanguageRunner("python", EVALUATOR_DIR, sub(tmp, "no-list"), run));
      return (out.length === 1 && out[0].startsWith("python: ") && out[0].includes("not one")) || text(out);
    }],
    ["STO-074.02: an evaluator that gives the expected failures reports no failure", () => {
      const out = checkLanguage("python", inputs, exact);
      return out.length === 0 || text(out);
    }],
    ["STO-074.02: the JavaScript copy of evaluator/ gives the expected failures for each input", () => {
      const out = checkLanguage("javascript", inputs, realLanguageRunner("javascript", EVALUATOR_DIR, sub(tmp, "js"), realRunner));
      return out.length === 0 || text(out.slice(0, 5));
    }],
    ["STO-074.02: the set holds the failing cases and the valid documents", () => {
      const failing = inputs.filter((i) => !i.id.startsWith("valid/"));
      const valid = inputs.filter((i) => i.id.startsWith("valid/"));
      return (failing.length > 0 && withFailures.length > 0 && valid.length > 0 && valid.every((i) => i.expected.length === 0)) || `${failing.length} cases, ${valid.length} valid`;
    }],
    ["STO-074.03: a runner that skips one input fails and names the language and the input", () => {
      const skipped = inputs[inputs.length - 1];
      const out = checkLanguage("go", inputs, (all) => ({ ...exact(all), answers: exact(all).answers.slice(0, -1) }));
      return (out.some((l) => l.startsWith(`go: ${skipped.id}: `)) && out.some((l) => l.includes("the set holds"))) || text(out);
    }],
    ["STO-074.03: a runner that runs one input twice fails", () => {
      const out = checkLanguage("python", inputs, (all) => ({ ...exact(all), answers: [...exact(all).answers, exact(all).answers[0]] }));
      return (out.length > 0 && out.every((l) => l.startsWith("python: "))) || text(out);
    }],
    ["STO-074.03: a runner that runs an unknown input fails", () => {
      const out = checkLanguage("python", inputs, (all) => ({ ...exact(all), answers: [...exact(all).answers, { id: "unknown", failures: [] }] }));
      return out.some((l) => l.includes("not in the set: unknown")) || text(out);
    }],
    ["a program that does not run fails and names the language", () => {
      const out = checkLanguage("go", inputs, () => {
        throw new Error("go: spawn go ENOENT");
      });
      return (out.length === 1 && out[0] === "go: go: spawn go ENOENT") || text(out);
    }],
    ["a program that exits with a status other than 0 fails and names the language", () => {
      const run: Runner = () => ({ status: 3, out: "boom" });
      const out = checkLanguage("javascript", inputs, realLanguageRunner("javascript", EVALUATOR_DIR, sub(tmp, "exit"), run));
      return (out.length === 1 && out[0].startsWith("javascript: ") && out[0].includes("exited with 3")) || text(out);
    }],
    ["a program that prints text that is not JSON fails", () => {
      const run: Runner = () => ({ status: 0, out: "not json\n" });
      const out = checkLanguage("python", inputs, realLanguageRunner("python", EVALUATOR_DIR, sub(tmp, "text"), run));
      return (out.length === 1 && out[0].startsWith("python: ") && out[0].includes("not JSON")) || text(out);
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

function sub(parent: string, name: string): string {
  const dir = path.join(parent, name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// ---- the command ------------------------------------------------------------------------------------------

function main(argv: string[]): number {
  if (argv.includes("--self-test")) return selfTest();
  const rootIndex = argv.indexOf("--root");
  const root = rootIndex >= 0 ? argv[rootIndex + 1] : EVALUATOR_DIR;
  if (root === undefined) {
    console.error("Usage: tsx scripts/check-evaluator-corpus.ts [--root DIR] | --self-test");
    return 2;
  }
  const failures = checkAll(root);
  if (failures.length > 0) {
    for (const f of failures) console.error(f);
    console.error(`evaluator corpus: ${failures.length} failures`);
    return 1;
  }
  console.log(`evaluator corpus: ${LANGUAGES.join(", ")} give the expected failures for ${inputSet().length} inputs`);
  return 0;
}

if (path.basename(process.argv[1] ?? "") === "check-evaluator-corpus.ts") {
  process.exit(main(process.argv.slice(2)));
}
