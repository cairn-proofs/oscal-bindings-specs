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
 * Checks the Dafny specification and checker of formal/ (STO-070, STO-077). The check runs six steps in this order:
 *
 * 1. The scan: a Dafny file of formal/dafny/ must not hold `assume`, `{:axiom}`, `{:verify false}` or an `{:extern`
 *    attribute. The scan ignores comments and string literals. It needs no toolchain and runs on every machine.
 * 2. The document test: the section of docs/evaluator.md that names the `matches` entries that the evaluator does not
 *    check must name exactly the identifiers of UNSUPPORTED_MATCHES. It needs no toolchain.
 * 3. The tool test: the check fails when the `dafny` command is not on the PATH.
 * 4. `formal/build.sh`: verifies every Dafny file and translates the checker. `Z3` holds the Z3 build of the Dafny
 *    install that Z3_BUILD names.
 * 5. `formal/harness/run.js`: runs the compiled checker on the corpus, and exits with 1 when an `allowed-values`, a
 *    `has-cardinality`, an `is-unique`, an `index`, an `index-has-key`, an `expect` or a `matches` failure differs
 *    from the expected one. The harness compares the `matches` failures of the entries that the checker builds.
 * 6. The rejected entries: the `matches` entries that the checker does not build must be exactly the entries of
 *    UNSUPPORTED_MATCHES. The harness reports them and holds no list.
 *
 * The Dafny version is in mise.toml. The Z3 builds come with the Dafny release.
 *
 *   npm run formal:check       run the six steps
 *   npm run formal:self-test   run the scenarios of STO-070 and STO-077 with no Dafny
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** The file name of the Z3 build in `z3/bin/` of the Dafny install (D2 of the check-formal-in-ci change). */
export const Z3_BUILD = "z3-4.14.1";

export const DAFNY_DIR = "formal/dafny";
export const BUILD_SCRIPT = "formal/build.sh";
export const HARNESS = "formal/harness/run.js";
export const MANIFEST = "manifest/1.2.3/constraints.json";
export const EVALUATOR_DOC = "docs/evaluator.md";

/**
 * The identifiers of the `matches` entries of release 1.2.3 whose pattern the verified checker does not accept: the
 * date patterns, the date-time patterns, the IPv4 pattern and the IPv6 pattern. The manifest holds six such entries,
 * because the first identifier occurs on two definitions. No other file holds this list as code. This file compares
 * it with the entries that the checker rejects and with docs/evaluator.md, and scripts/check-evaluator-corpus.ts
 * compares it with the entries that each shipped evaluator rejects (STO-077).
 */
export const UNSUPPORTED_MATCHES: readonly string[] = [
  "oscal-component-release-date-value-datatype",
  "oscal-component-prop-isa-date-value-datatype",
  "oscal-back-matter-resource-prop-published-datatype",
  "oscal-component-prop-ipv4address-value-datatype",
  "oscal-component-prop-ipv6address-value-datatype",
];

/** The heading of the section of docs/evaluator.md that names the entries of UNSUPPORTED_MATCHES. */
export const UNSUPPORTED_HEADING = "## The `matches` entries that the evaluator does not check";

/**
 * The identifiers that the section UNSUPPORTED_HEADING of docs/evaluator.md names: each text in backticks that
 * starts with `oscal-`. Undefined when the document has no such section.
 */
export function documentedUnsupported(text: string): string[] | undefined {
  const lines = text.split("\n");
  const start = lines.indexOf(UNSUPPORTED_HEADING);
  if (start < 0) return undefined;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^##? /.test(l));
  const section = (end < 0 ? rest : rest.slice(0, end)).join("\n");
  return [...new Set([...section.matchAll(/`(oscal-[A-Za-z0-9-]+)`/g)].map((m) => m[1]))];
}

/**
 * The differences between the identifiers that a source gives and UNSUPPORTED_MATCHES, one message for each
 * identifier. `extra` and `missing` give the text of a message from an identifier.
 */
export function compareUnsupported(found: Iterable<string>, extra: (id: string) => string, missing: (id: string) => string): string[] {
  const have = new Set(found);
  return [...[...have].filter((id) => !UNSUPPORTED_MATCHES.includes(id)).map(extra), ...UNSUPPORTED_MATCHES.filter((id) => !have.has(id)).map(missing)];
}

/** The messages of the document test: docs/evaluator.md against UNSUPPORTED_MATCHES. */
export function checkDocumented(text: string | undefined): string[] {
  const named = text === undefined ? undefined : documentedUnsupported(text);
  if (named === undefined) return [`formal: ${EVALUATOR_DOC} has no section "${UNSUPPORTED_HEADING}".`];
  return compareUnsupported(
    named,
    (id) => `formal: ${EVALUATOR_DOC} names the matches entry ${id}, and UNSUPPORTED_MATCHES in scripts/formal-check.ts does not hold it. The checker accepts the pattern of each entry that is not in that list.`,
    (id) => `formal: ${EVALUATOR_DOC} does not name the matches entry ${id}, and the checker rejects its pattern (UNSUPPORTED_MATCHES in scripts/formal-check.ts).`,
  );
}

/** The messages of the rejected entries of one evaluator: the identifiers that its builder rejects against UNSUPPORTED_MATCHES. */
export function checkRejected(rejected: Iterable<string>, who: string): string[] {
  return compareUnsupported(
    rejected,
    (id) => `formal: ${who} rejects the pattern of the matches entry ${id}, and ${EVALUATOR_DOC} does not name it.`,
    (id) => `formal: ${EVALUATOR_DOC} names the matches entry ${id}, and ${who} accepts its pattern.`,
  );
}

const INSTALL_HINT = "Install the tools with `mise install` (Dafny is pinned in mise.toml).";

// ---- the scan ---------------------------------------------------------------------------------------------

/**
 * The text of a Dafny file with each comment and, unless `keepStrings` is set, the content of each string and
 * character literal replaced by spaces. Line breaks stay, so a line number of the result is a line number of the file.
 * A block comment does not nest here: an inner `*` and `/` ends it. That can make a comment look like code, so the scan
 * can report a false match, but it cannot miss a real one.
 */
export function blank(text: string, keepStrings = false): string {
  let out = "";
  let i = 0;
  const fill = (s: string) => s.replace(/[^\n]/g, " ");
  while (i < text.length) {
    const rest = text.slice(i);
    let m: RegExpExecArray | null;
    if (rest.startsWith("//")) {
      const end = text.indexOf("\n", i);
      const stop = end < 0 ? text.length : end;
      out += fill(text.slice(i, stop));
      i = stop;
    } else if (rest.startsWith("/*")) {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? text.length : end + 2;
      out += fill(text.slice(i, stop));
      i = stop;
    } else if ((m = /^@"(?:[^"]|"")*"/.exec(rest)) !== null || (m = /^"(?:[^"\\\n]|\\.)*"/.exec(rest)) !== null) {
      out += keepStrings ? m[0] : `${m[0][0] === "@" ? "@" : ""}"${fill(m[0].slice(m[0][0] === "@" ? 2 : 1, -1))}"`;
      i += m[0].length;
    } else if (!/[\w']/.test(text[i - 1] ?? " ") && (m = /^'(?:\\u\{[0-9a-fA-F]+\}|\\.|[^'\\\n])'/.exec(rest)) !== null) {
      out += keepStrings ? m[0] : `'${fill(m[0].slice(1, -1))}'`;
      i += m[0].length;
    } else {
      out += text[i];
      i++;
    }
  }
  return out;
}

const BANNED: Array<[string, RegExp]> = [
  ["assume", /\bassume\b/g],
  ["{:axiom}", /\{\s*:\s*axiom\b/g],
  ["{:verify false}", /\{\s*:\s*verify\s*\(?\s*false\b/g],
  ["{:extern", /\{\s*:\s*extern\b/g],
];

/** The matches of a banned construct in the text of one Dafny file, as `file:line: construct`. */
export function scanText(file: string, text: string): string[] {
  const code = blank(text);
  const found: string[] = [];
  for (const [name, pattern] of BANNED) {
    for (const m of code.matchAll(pattern)) {
      const line = code.slice(0, m.index).split("\n").length;
      found.push(`${file}:${line}: ${name} is not allowed in a verified Dafny file`);
    }
  }
  return found;
}

export interface DafnyFile {
  path: string;
  text: string;
}

export const scanFiles = (files: DafnyFile[]): string[] => files.flatMap((f) => scanText(f.path, f.text));

/**
 * The files of formal/dafny/ that `build.sh` does not verify. A `dafny verify` command verifies its own file. With
 * `--verify-included-files` it verifies each file that the file includes, directly or not.
 */
export function unverifiedFiles(buildScript: string, files: DafnyFile[]): string[] {
  const byName = new Map(files.map((f) => [path.posix.basename(f.path), f]));
  const included = (name: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(name)) return seen;
    seen.add(name);
    const text = byName.get(name)?.text ?? "";
    for (const m of blank(text, true).matchAll(/^\s*include\s+"([^"]+)"/gm)) included(path.posix.basename(m[1]), seen);
    return seen;
  };
  const verified = new Set<string>();
  // A command may span the lines of a `{ ...; ...; }` group, so split the script at `;` and at line breaks.
  for (const command of buildScript.split(/[;\n]/)) {
    if (!/\bdafny\s+verify\b/.test(command)) continue;
    const target = /([\w./-]+\.dfy)\b/.exec(command)?.[1];
    if (target === undefined) continue;
    const name = path.posix.basename(target);
    const names = /--verify-included-files\b/.test(command) ? included(name) : new Set([name]);
    for (const n of names) verified.add(n);
  }
  return files.map((f) => path.posix.basename(f.path)).filter((n) => !verified.has(n));
}

// ---- the run ----------------------------------------------------------------------------------------------

export interface Host {
  /** The Dafny files of formal/dafny/. */
  dafnyFiles(): DafnyFile[];
  /** Whether a command is on the PATH. */
  hasCommand(name: string): boolean;
  /** The install directory of Dafny, or undefined when there is none. */
  dafnyHome(): string | undefined;
  exists(file: string): boolean;
  /** The text of a file, or undefined when there is none. */
  readText(file: string): string | undefined;
  /** The path of the file that the harness writes its results to (`--out`). */
  resultsFile(): string;
  /** Runs a command, shows its output, and gives its exit code. */
  run(command: string, args: string[], env: Record<string, string>): number;
}

export interface Outcome {
  code: number;
  lines: string[];
}

/** The identifiers that the harness reports as rejected in its results file. Undefined when the file does not hold them. */
function rejectedOf(text: string | undefined): string[] | undefined {
  if (text === undefined) return undefined;
  try {
    const rejected = (JSON.parse(text) as { matchesRejected?: unknown }).matchesRejected;
    return Array.isArray(rejected) && rejected.every((x) => typeof x === "string") ? rejected : undefined;
  } catch {
    return undefined;
  }
}

/** The six steps of the check, in order, on a host. */
export function formalCheck(host: Host): Outcome {
  const lines: string[] = [];
  const fail = (...more: string[]): Outcome => ({ code: 1, lines: [...lines, ...more] });

  const found = scanFiles(host.dafnyFiles());
  if (found.length) return fail(...found);
  lines.push(`formal: scan ok (${host.dafnyFiles().length} Dafny files)`);

  const undocumented = checkDocumented(host.readText(EVALUATOR_DOC));
  if (undocumented.length) return fail(...undocumented);
  lines.push(`formal: ${EVALUATOR_DOC} names the ${UNSUPPORTED_MATCHES.length} identifiers of the matches entries that the checker does not accept`);

  if (!host.hasCommand("dafny")) return fail(`formal: the dafny command is not on the PATH. ${INSTALL_HINT}`);

  const home = host.dafnyHome();
  const z3 = home === undefined ? undefined : path.join(home, "z3", "bin", Z3_BUILD);
  if (z3 === undefined || !host.exists(z3)) {
    return fail(`formal: the Z3 build ${Z3_BUILD} is not at ${z3 ?? "any Dafny install"} (z3/bin/ of the Dafny install). Update Z3_BUILD in scripts/formal-check.ts.`);
  }

  if (host.run("bash", [BUILD_SCRIPT], { Z3: z3 }) !== 0) return fail(`formal: ${BUILD_SCRIPT} failed. Dafny rejects a proof, or a translation failed.`);
  lines.push("formal: Dafny verified every file");
  const results = host.resultsFile();
  const harnessCode = host.run(process.execPath, [HARNESS, "--out", results], {});
  // The rejected entries come first, because a rejected entry that the list does not hold explains a failed harness.
  const rejected = rejectedOf(host.readText(results));
  const wrong = rejected === undefined ? [`formal: ${HARNESS} did not report the matches entries that the checker rejects.`] : checkRejected(rejected, "the checker");
  if (harnessCode !== 0) return fail(...(rejected === undefined ? [] : wrong), `formal: ${HARNESS} failed. The checker disagrees with the corpus on an allowed-values, a has-cardinality, an is-unique, an index, an index-has-key, an expect or a matches failure, or the parser gives a query or a pattern another form than the expected one.`);
  if (wrong.length) return fail(...wrong);
  lines.push("formal: the checker agrees with the corpus on the allowed-values, has-cardinality, is-unique, index, index-has-key, expect and matches failures");
  lines.push(`formal: the checker rejects the patterns of exactly the matches entries that ${EVALUATOR_DOC} names`);
  return { code: 0, lines };
}

function listDafny(dir: string): DafnyFile[] {
  return fs
    .readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".dfy"))
    .sort()
    .map((f) => ({ path: path.posix.join(dir, f.split(path.sep).join("/")), text: fs.readFileSync(path.join(dir, f), "utf8") }));
}

function onPath(name: string, env: Record<string, string | undefined> = process.env): boolean {
  return (env.PATH ?? "").split(path.delimiter).some((dir) => {
    if (dir === "") return false;
    try {
      fs.accessSync(path.join(dir, name), fs.constants.X_OK);
      return fs.statSync(path.join(dir, name)).isFile();
    } catch {
      return false;
    }
  });
}

/**
 * The install directory of Dafny: `mise where` when mise is on the PATH, else the directory of the real path of the
 * `dafny` command. The path of a mise shim is not the install directory.
 */
export function realDafnyHome(): string | undefined {
  if (onPath("mise")) {
    const r = spawnSync("mise", ["where", "github:dafny-lang/dafny"], { encoding: "utf8" });
    const dir = r.status === 0 ? r.stdout.trim() : "";
    if (dir !== "" && fs.existsSync(dir)) return dir;
  }
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    const candidate = path.join(dir, "dafny");
    if (dir !== "" && fs.existsSync(candidate)) return path.dirname(fs.realpathSync(candidate));
  }
  return undefined;
}

const realHost: Host = {
  dafnyFiles: () => listDafny(DAFNY_DIR),
  hasCommand: (name) => onPath(name),
  dafnyHome: realDafnyHome,
  exists: (file) => fs.existsSync(file),
  readText: (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined),
  resultsFile: () => path.join(os.tmpdir(), `formal-check-results-${process.pid}.json`),
  run: (command, args, env) => spawnSync(command, args, { stdio: "inherit", env: { ...process.env, ...env } }).status ?? 1,
};

// ---- the self-test ----------------------------------------------------------------------------------------

/**
 * A module with the shape of the compiled checker that `run.js` loads (FORMAL_JS_LIB). It answers from a recorded list.
 * Each entry point gives only the recorded pairs of its own kind, selected by the identifiers of the manifest.
 * `Check` runs before `CheckCardinality`, `CheckCardinality` before `CheckIsUnique`, `CheckIsUnique` before
 * `CheckIndexes`, `CheckIndexes` before `CheckExpect`, and `CheckExpect` before `CheckMatches`, for each document.
 * `CheckIndexes` gives the failures of the `index` and `index-has-key` entries. `CheckExpect` gives the failures of
 * the `expect` entries. `CheckMatches` gives the failures of the `matches` entries and of the pattern cases, and it
 * counts the documents, because the harness calls it last, and because it is the only call of a pattern case. The
 * parser of the stub reads the two filter tests of the `index-has-key` entries (`match()` and `@['name'][*]`) as the
 * harness expects, with a `!` above a `match()` test that the query text has in `!(match(`. It gives the test of the
 * entry `oscal-catalog-control-require-statement-when-appropriate` the expected tree with two `HasChild` filters, so
 * that the check of the parsed tests passes. `BuildMatchesEntry` and `ParsePattern` accept the ten supported patterns
 * of release 1.2.3, which the stub reads from the manifest by the identifier of an entry, and they give each one the
 * form that the harness expects. They reject each other pattern. The environment sets the faults:
 * STUB_EXACT=1 gives no allowed-values fault, and without it `Check` moves its first failure to `$['moved']`.
 * STUB_CARD_TARGET=1 moves the first has-cardinality failure from its context node to a target node of it.
 * STUB_UNIQ_FIRST=1 moves the is-unique failure of the second responsible role of a step to the first one.
 * STUB_INDEX_FIRST=1 moves the `index` failure of the case `parse/index-parts-in-two-members` to the part in `controls`.
 * STUB_HASKEY_DROP=1 drops the `index-has-key` failures of the case `parse/constraint/oscal-metadata-link-reference-index-back-matter-resource`.
 * STUB_MATCH_PRESENT=1 makes the parser read `match(@['href'], '#(.|\n|\r)*')` as the plain test `@['href']`.
 * STUB_EXPECT_DROP=1 drops the `expect` failure of the case `parse/constraint/oscal-catalog-control-require-statement-when-appropriate`.
 * STUB_HASCHILD_FLAT=1 makes the parser give the first member-child filter of that test no `&&` group: it reads the
 * `&&` as `||`.
 * STUB_MATCHES_DROP=1 drops the `matches` failure of the case `parse/constraint/oscal-check-hash-length-SHA2-3-224`.
 * STUB_MATCHES_REJECT_HASH=1 makes the builder reject the pattern of `oscal-check-hash-length-SHA2-3-224`.
 * STUB_MATCHES_ACCEPT_ALL=1 makes the builder accept each pattern.
 * STUB_MATCH_NOT_NEGATED=1 makes the parser give the target query of `oscal-diagram-datatype-uri` no `!`.
 */
const STUB = `"use strict";
const fs = require("fs");
const text = (s) => ({ toVerbatimString: () => s });
const unescape = (s) => s.replace(/\\\\(u[0-9a-f]{4}|.)/g, (_, c) => ({ b: "\\b", f: "\\f", n: "\\n", r: "\\r", t: "\\t" })[c] ?? (c[0] === "u" ? String.fromCharCode(parseInt(c.slice(1), 16)) : c));
const results = process.env.STUB_RECORDED ? JSON.parse(fs.readFileSync(process.env.STUB_RECORDED, "utf8")).results : [];
const recorded = results.map((r) => r.exp);
const manifestEntries = JSON.parse(fs.readFileSync("${MANIFEST}", "utf8")).entries;
const kindIds = (kind) => new Set(manifestEntries.filter((e) => e.kind === kind).map((e) => e.id));
const avIds = kindIds("allowed-values");
const cardIds = kindIds("has-cardinality");
const uniqIds = kindIds("is-unique");
const indexIds = kindIds("index");
const hasKeyIds = kindIds("index-has-key");
const expectIds = kindIds("expect");
const matchesIds = kindIds("matches");
let shifted = process.env.STUB_EXACT === "1";
let cardMoved = process.env.STUB_CARD_TARGET !== "1";
let uniqMoved = process.env.STUB_UNIQ_FIRST !== "1";
let indexMoved = process.env.STUB_INDEX_FIRST !== "1";
let hasKeyDropped = process.env.STUB_HASKEY_DROP !== "1";
let expectDropped = process.env.STUB_EXPECT_DROP !== "1";
let matchesDropped = process.env.STUB_MATCHES_DROP !== "1";
let call = 0;
// The parsed form that the harness expects for a query with a filter test of the two new forms.
const test = (name, form) => [{ dtor_sel: { is_SelFilter: true, dtor_f: { is_LExists: true, dtor_name: text(name), dtor_form: { is_Present: false, is_HasItem: false, is_StartsWith: false, dtor_lit: text(""), ...form } } } }];
// The parsed form that the harness expects for the test with two member-child filters.
const operand = { rel: (n) => ({ is_ORel: true, dtor_name: text(n) }), lit: (v) => ({ is_ORel: false, dtor_s: text(v) }) };
const eq = (k, v) => ({ is_LEq: true, dtor_a: operand.rel(k), dtor_b: operand.lit(v) });
const or = (l, r) => ({ is_LOr: true, dtor_l: l, dtor_r: r });
const and = (l, r) => ({ is_LAnd: true, dtor_l: l, dtor_r: r });
const child = (name, f) => ({ is_LExists: true, dtor_name: text(name), dtor_form: { is_Present: false, is_HasItem: false, is_StartsWith: false, dtor_f: f } });
const statementTest = () => {
  const first = process.env.STUB_HASCHILD_FLAT === "1" ? or : and;
  const props = or(or(or(first(eq("name", "status"), eq("value", "withdrawn")), eq("value", "Withdrawn")), eq("value", "reserved")), eq("value", "superseded"));
  return [{ dtor_sel: { is_SelFilter: true, dtor_f: or(child("props", props), child("parts", eq("name", "statement"))) } }];
};
// A match() test with a ! above it, for a query text that has !(match( .
const negate = (query) => [{ dtor_sel: { is_SelFilter: true, dtor_f: { is_LNot: true, dtor_e: query[0].dtor_sel.dtor_f } } }];
const parseQuery = (q) => {
  if (/@\\['props'\\]\\[\\?/.test(q)) return statementTest();
  if (/\\bmatch\\(/.test(q)) {
    const plain = process.env.STUB_MATCH_PRESENT === "1" ? test("href", { is_Present: true }) : test("href", { is_StartsWith: true, dtor_lit: text("#") });
    const keep = process.env.STUB_MATCH_NOT_NEGATED === "1" && q.includes("'diagram'");
    return /!\\s*\\(\\s*match\\(/.test(q) && !keep ? negate(plain) : plain;
  }
  if (/@\\['party-uuids'\\]\\[\\*\\]\\]/.test(q)) return test("party-uuids", { is_HasItem: true });
  return [];
};
// The parsed form that the harness expects for each supported pattern. The stub reads the pattern texts from the
// manifest, by the identifier of one entry with the pattern.
const patternOf = (id) => manifestEntries.find((e) => e.kind === "matches" && e.id === id).pattern;
const point = (c) => ({ value: c.codePointAt(0) });
const cls = (negated, ...ranges) => ({ dtor_negated: negated, dtor_ranges: ranges.map((r) => ({ dtor_lo: point(r), dtor_hi: point(Array.from(r).pop()) })) });
const count = (n) => ({ toString: () => String(n) });
const item = (c, min, max) => ({ dtor_cls: c, dtor_min: count(min), dtor_max: max === null ? { is_Some: false } : { is_Some: true, dtor_v: count(max) } });
const items = (...its) => ({ is_PItems: true, dtor_items: its });
const HEX = cls(false, "09", "af", "AF");
const UUID_HEX = cls(false, "09", "AF", "af");
const DASH = item(cls(false, "-"), 1, 1);
const HASH_224 = patternOf("oscal-check-hash-length-SHA2-3-224");
const patternForms = new Map([
  [HASH_224, items(item(HEX, 56, 56))],
  [patternOf("oscal-check-hash-length-SHA2-3-256"), items(item(HEX, 64, 64))],
  [patternOf("oscal-check-hash-length-SHA2-3-384"), items(item(HEX, 96, 96))],
  [patternOf("oscal-check-hash-length-SHA2-3-512"), items(item(HEX, 128, 128))],
  [patternOf("oscal-metadata-location-address-country-regex"), items(item(cls(false, "AZ"), 2, 2))],
  [patternOf("oscal-risk-priority-datatype"), items(item(cls(false, "+", "-"), 0, 1), item(cls(false, "09"), 1, null))],
  [patternOf("oscal-component-inherited-uuid-value-datatype"), items(item(UUID_HEX, 8, 8), DASH, item(UUID_HEX, 4, 4), DASH, item(cls(false, "4", "5"), 1, 1), item(UUID_HEX, 3, 3), DASH, item(cls(false, "8", "9", "A", "B", "a", "b"), 1, 1), item(UUID_HEX, 3, 3), DASH, item(UUID_HEX, 12, 12))],
  [patternOf("oscal-component-prop-uri-value-datatype"), items(item(cls(false, "az", "AZ"), 1, 1), item(cls(false, "az", "AZ", "09", "+", "-", "."), 1, null), item(cls(false, ":"), 1, 1), item(cls(true, "\\n", "\\r"), 0, null), item(cls(true, " ", "\\t", "\\n", "\\r"), 1, 1))],
  [patternOf("oscal-metadata-link-reference-href-datatype-uri-reference"), { is_PTrimmedLine: true }],
  [patternOf("oscal-metadata-link-resource-fragment-datatype"), { is_PFragment: true }],
]);
const accepts = (pattern) => process.env.STUB_MATCHES_ACCEPT_ALL === "1" || (patternForms.has(pattern) && !(process.env.STUB_MATCHES_REJECT_HASH === "1" && pattern === HASH_224));
const rejection = { is_Ok: false, dtor_msg: text("the stub rejects the pattern") };
const path = (loc) => [...loc.matchAll(/\\[(?:'((?:[^'\\\\]|\\\\.)*)'|(\\d+))\\]/g)].map((m) => (m[1] !== undefined ? { is_SKey: true, dtor_k: text(unescape(m[1])) } : { is_SKey: false, dtor_i: { toString: () => m[2] } }));
const failure = (pair) => { const [id, loc] = pair.split("\\t"); return { dtor_id: { is_Some: true, dtor_v: text(id) }, dtor_location: path(loc) }; };
const idOf = (pair) => pair.split("\\t")[0];
module.exports = {
  _dafny: { Seq: { UnicodeFromString: (s) => s, of: (...a) => a }, ZERO: { plus: () => ({}) } },
  Spec: { Json: new Proxy({}, { get: () => () => ({}) }), Member: { create_Member: () => ({}) }, Option: { create_None: () => ({}), create_Some: () => ({}) } },
  Parser: { __default: { BuildEntry: () => ({ is_Ok: true, dtor_value: {} }), BuildCardEntry: () => ({ is_Ok: true, dtor_value: {} }), BuildKeyField: () => ({ is_Ok: true, dtor_value: {} }), BuildUniqEntry: () => ({ is_Ok: true, dtor_value: {} }), BuildIndexEntry: () => ({ is_Ok: true, dtor_value: {} }), BuildHasKeyEntry: () => ({ is_Ok: true, dtor_value: {} }), BuildExpectEntry: () => ({ is_Ok: true, dtor_value: {} }), BuildMatchesEntry: (id, context, target, pattern) => (accepts(pattern) ? { is_Ok: true, dtor_value: {} } : rejection), ParsePattern: (pattern) => (patternForms.has(pattern) ? { is_Ok: true, dtor_value: patternForms.get(pattern) } : rejection), ParseQuery: (q) => ({ is_Ok: true, dtor_value: parseQuery(q) }) } },
  Api: { __default: {
    Check: () => {
      const pairs = (recorded[call] ?? []).filter((p) => avIds.has(idOf(p)));
      if (!shifted && pairs.length > 0) { pairs[0] = pairs[0].split("\\t")[0] + "\\t$['moved']"; shifted = true; }
      return pairs.map(failure);
    },
    CheckCardinality: () => {
      const pairs = (recorded[call] ?? []).filter((p) => cardIds.has(idOf(p)));
      const target = results[call]?.id === "parse/constraint/oscal-assessment-objective-cardinality" ? pairs.findIndex((p) => idOf(p) === "oscal-assessment-objective-cardinality") : -1;
      if (!cardMoved && target >= 0) { pairs[target] = pairs[target] + "['parts'][0]"; cardMoved = true; }
      return pairs.map(failure);
    },
    CheckIsUnique: () => {
      const pairs = (recorded[call] ?? []).filter((p) => uniqIds.has(idOf(p)));
      const target = results[call]?.id === "parse/constraint/oscal-unique-step-responsible-role" ? pairs.findIndex((p) => idOf(p) === "oscal-unique-step-responsible-role") : -1;
      if (!uniqMoved && target >= 0) { pairs[target] = pairs[target].slice(0, -3) + "[0]"; uniqMoved = true; }
      return pairs.map(failure);
    },
    CheckIndexes: () => {
      let pairs = (recorded[call] ?? []).filter((p) => indexIds.has(idOf(p)) || hasKeyIds.has(idOf(p)));
      const caseId = results[call]?.id;
      if (!indexMoved && caseId === "parse/index-parts-in-two-members") { pairs = pairs.map((p) => p.replace("['groups'][0]", "['controls'][0]")); indexMoved = true; }
      if (!hasKeyDropped && caseId === "parse/constraint/oscal-metadata-link-reference-index-back-matter-resource") { pairs = pairs.filter((p) => !hasKeyIds.has(idOf(p))); hasKeyDropped = true; }
      return pairs.map(failure);
    },
    CheckExpect: () => {
      let pairs = (recorded[call] ?? []).filter((p) => expectIds.has(idOf(p)));
      const caseId = results[call]?.id;
      if (!expectDropped && caseId === "parse/constraint/oscal-catalog-control-require-statement-when-appropriate") { pairs = pairs.filter((p) => idOf(p) !== "oscal-catalog-control-require-statement-when-appropriate"); expectDropped = true; }
      return pairs.map(failure);
    },
    CheckMatches: () => {
      let pairs = (recorded[call] ?? []).filter((p) => matchesIds.has(idOf(p)) || idOf(p).startsWith("pattern/"));
      const caseId = results[call]?.id;
      call++;
      if (!matchesDropped && caseId === "parse/constraint/oscal-check-hash-length-SHA2-3-224") { pairs = pairs.filter((p) => idOf(p) !== "oscal-check-hash-length-SHA2-3-224"); matchesDropped = true; }
      return pairs.map(failure);
    },
  } },
};
`;

type Run = { code: number; out: string };

/** Runs `node formal/harness/run.js` on the stub module. `recorded` is the --out file of an earlier run. */
function runHarness(dir: string, extra: Record<string, string>, outFile?: string): Run {
  const stub = path.join(dir, "stub.cjs");
  fs.writeFileSync(stub, STUB);
  const args = [HARNESS, ...(outFile ? ["--out", outFile] : [])];
  const r = spawnSync(process.execPath, args, { encoding: "utf8", env: { ...process.env, FORMAL_JS_LIB: stub, ...extra } });
  return { code: r.status ?? 1, out: `${r.stdout}${r.stderr}` };
}

function selfTest(): number {
  const dafny = (name: string, text: string): DafnyFile => ({ path: `${DAFNY_DIR}/${name}`, text });
  const clean = [dafny("A.dfy", "include \"B.dfy\"\nlemma L() ensures true {}\n"), dafny("B.dfy", "// assume nothing\nmethod M() {}\n")];
  const harnessDir = fs.mkdtempSync(path.join(os.tmpdir(), "formal-check-"));
  const evaluatorDoc = fs.readFileSync(EVALUATOR_DOC, "utf8");
  const fakeHost = (over: Partial<Host> & { files?: DafnyFile[]; doc?: string } = {}) => {
    const calls: string[] = [];
    const host: Host = {
      dafnyFiles: () => over.files ?? clean,
      hasCommand: (n) => n === "dafny",
      dafnyHome: () => "/opt/dafny",
      exists: () => true,
      // The harness of this host writes no file, so the results hold the expected list.
      readText: (file) => (file === EVALUATOR_DOC ? (over.doc ?? evaluatorDoc) : JSON.stringify({ matchesRejected: UNSUPPORTED_MATCHES })),
      resultsFile: () => path.join(harnessDir, "results.json"),
      run: (command, args) => (calls.push(`${path.basename(command)} ${args.join(" ")}`), 0),
      ...over,
    };
    return { host, calls };
  };
  const text = (o: Outcome) => o.lines.join("\n");
  // The check on a host whose harness is `run.js` on the stub module, with the faults of `env`. The build step passes.
  const checkOnStub = (name: string, env: Record<string, string>): Outcome | string => {
    const recorded = path.join(harnessDir, `recorded-${name}.json`);
    runHarness(harnessDir, {}, recorded);
    const results = path.join(harnessDir, `results-${name}.json`);
    const run = (faults: Record<string, string>) =>
      formalCheck(fakeHost({
        readText: (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined),
        resultsFile: () => results,
        run: (command, args) => (command === "bash" ? 0 : runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", ...faults }, args[args.indexOf("--out") + 1]).code),
      }).host);
    const control = run({});
    if (control.code !== 0) return `the control run did not pass: ${text(control).slice(-300)}`;
    return run(env);
  };

  const cases: Array<[string, () => boolean | string]> = [
    ["STO-070.01: an assume statement in code fails and names the file and the line", () => {
      const out = scanText("f.dfy", "method M() {\n  assume false;\n}\n");
      return (out.length === 1 && out[0].startsWith("f.dfy:2: assume")) || JSON.stringify(out);
    }],
    ["STO-070.01: the other three constructs fail", () => {
      const src = ["lemma {:axiom} A() {}", "lemma {:verify false} B() {}", "method {:extern} C() {}", 'method {:extern "x"} D() {}', "lemma{:  verify  false}E() {}"].join("\n");
      const out = scanText("f.dfy", src);
      return out.length === 5 || JSON.stringify(out);
    }],
    ["STO-070.01: the word in a comment, a string or a character literal passes", () => {
      const src = ['// assume x', "/* assume {:axiom}\n {:verify false} */", 'const s := "assume {:extern"', "const v := @\"a \"\" assume\"", "const c := 'a'", "const q := '\"'", "// {:axiom}"].join("\n");
      const out = scanText("f.dfy", src);
      return out.length === 0 || JSON.stringify(out);
    }],
    ["STO-070.01: a line number counts the lines of a comment before it", () => {
      const out = scanText("f.dfy", "/* a\nb\nc */ assume true;\n");
      return (out.length === 1 && out[0].startsWith("f.dfy:3:")) || JSON.stringify(out);
    }],
    ["STO-070.01: the check fails before it looks for Dafny", () => {
      const { host, calls } = fakeHost({ files: [dafny("C.dfy", "assume false;")] });
      const out = formalCheck(host);
      return (out.code === 1 && text(out).includes("formal/dafny/C.dfy:1") && calls.length === 0) || text(out);
    }],
    ["STO-070.01: a Dafny file of the repository passes the scan", () => {
      const files = listDafny(DAFNY_DIR);
      const out = scanFiles(files);
      return (files.length > 0 && out.length === 0) || JSON.stringify(out);
    }],
    ["STO-070.02: build.sh verifies each file of formal/dafny/ that Api.dfy includes", () => {
      const files = listDafny(DAFNY_DIR);
      const left = unverifiedFiles(fs.readFileSync(BUILD_SCRIPT, "utf8"), files);
      return left.length === 0 || `not verified: ${left.join(", ")}`;
    }],
    ["STO-070.02: a build script without --verify-included-files leaves the included files unverified", () => {
      const script = fs.readFileSync(BUILD_SCRIPT, "utf8").replaceAll("--verify-included-files", "");
      const left = unverifiedFiles(script, listDafny(DAFNY_DIR));
      return left.includes("Impl.dfy") || JSON.stringify(left);
    }],
    ["STO-070.02: a Dafny file that no verify command reaches is unverified", () => {
      const files = [...clean, dafny("Z.dfy", "method Z() {}\n")];
      const left = unverifiedFiles("dafny verify --verify-included-files dafny/A.dfy\n", files);
      return (left.length === 1 && left[0] === "Z.dfy") || JSON.stringify(left);
    }],
    ["STO-070.02: a failing build script fails the check", () => {
      const { host } = fakeHost({ run: (command) => (command === "bash" ? 1 : 0) });
      const out = formalCheck(host);
      return (out.code === 1 && text(out).includes("build.sh failed")) || text(out);
    }],
    ["STO-070.03: a failure at another location fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded.json");
      // The first run has no recorded answers: it records what the corpus expects.
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const moved = runHarness(harnessDir, { STUB_RECORDED: recorded });
      return (moved.code === 1 && /DISAGREE \S+ expected/.test(moved.out) && moved.out.includes("$['moved']")) || `code ${moved.code}: ${moved.out.slice(-300)}`;
    }],
    ["STO-070.04: a has-cardinality failure at a target node fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded-card.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const moved = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_CARD_TARGET: "1" });
      const ok = moved.code === 1 && /DISAGREE parse\/constraint\/oscal-assessment-objective-cardinality expected .* got .*oscal-assessment-objective-cardinality\\t[^"]*\['parts'\]\[0\]/.test(moved.out) && !moved.out.includes("$['moved']");
      return ok || `code ${moved.code}: ${moved.out.slice(-300)}`;
    }],
    ["STO-070.05: an is-unique failure at the first node with a key fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded-uniq.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const moved = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_UNIQ_FIRST: "1" });
      const ok = moved.code === 1 && /DISAGREE parse\/constraint\/oscal-unique-step-responsible-role expected .* got .*oscal-unique-step-responsible-role\\t[^"]*\['responsible-roles'\]\[0\]/.test(moved.out) && !moved.out.includes("$['moved']");
      return ok || `code ${moved.code}: ${moved.out.slice(-300)}`;
    }],
    ["STO-070.06: an index failure at the first node with a key fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded-index.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const moved = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_INDEX_FIRST: "1" });
      const ok = moved.code === 1 && /DISAGREE parse\/index-parts-in-two-members expected .* got .*oscal-catalog-groups-controls-parts\\t[^"]*\['controls'\]\[0\]\['parts'\]\[0\]/.test(moved.out) && !moved.out.includes("$['moved']");
      return ok || `code ${moved.code}: ${moved.out.slice(-300)}`;
    }],
    ["STO-070.07: an index-has-key failure that the checker does not give fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded-haskey.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const dropped = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_HASKEY_DROP: "1" });
      const ok = dropped.code === 1 && /DISAGREE parse\/constraint\/oscal-metadata-link-reference-index-back-matter-resource expected \["oscal-metadata-link-reference-index-back-matter-resource\\t.*"\] got \[\]/.test(dropped.out) && !dropped.out.includes("$['moved']");
      return ok || `code ${dropped.code}: ${dropped.out.slice(-300)}`;
    }],
    ["STO-070.08: an expect failure that the checker does not give fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded-expect.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const dropped = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_EXPECT_DROP: "1" });
      const ok = dropped.code === 1 && /DISAGREE parse\/constraint\/oscal-catalog-control-require-statement-when-appropriate expected \["oscal-catalog-control-require-statement-when-appropriate\\t.*"\] got \[\]/.test(dropped.out) && !dropped.out.includes("$['moved']");
      return ok || `code ${dropped.code}: ${dropped.out.slice(-300)}`;
    }],
    ["STO-070.09: a matches failure that the checker does not give fails the harness and names the case", () => {
      const recorded = path.join(harnessDir, "recorded-matches.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const dropped = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_MATCHES_DROP: "1" });
      const ok = dropped.code === 1 && /DISAGREE parse\/constraint\/oscal-check-hash-length-SHA2-3-224 expected \["oscal-check-hash-length-SHA2-3-224\\t.*"\] got \[\]/.test(dropped.out) && !dropped.out.includes("$['moved']");
      return ok || `code ${dropped.code}: ${dropped.out.slice(-300)}`;
    }],
    ["STO-077.01: a checker that rejects the pattern of a hash entry fails the check and names the entry", () => {
      const out = checkOnStub("reject-hash", { STUB_MATCHES_REJECT_HASH: "1" });
      if (typeof out === "string") return out;
      const ok = out.code === 1 && text(out).includes(`the checker rejects the pattern of the matches entry oscal-check-hash-length-SHA2-3-224, and ${EVALUATOR_DOC} does not name it`);
      return ok || text(out).slice(-400);
    }],
    ["STO-077.02: a checker that rejects no pattern fails the check and names an entry of the list", () => {
      const out = checkOnStub("accept-all", { STUB_MATCHES_ACCEPT_ALL: "1" });
      if (typeof out === "string") return out;
      const ok = out.code === 1 && UNSUPPORTED_MATCHES.every((id) => text(out).includes(`${EVALUATOR_DOC} names the matches entry ${id}, and the checker accepts its pattern`));
      return ok || text(out).slice(-400);
    }],
    ["STO-077.02: a document that lacks one of the five identifiers fails the check and names the entry", () => {
      const id = UNSUPPORTED_MATCHES[3];
      const doc = evaluatorDoc.split("\n").filter((l) => !l.includes(`\`${id}\``)).join("\n");
      if (doc === evaluatorDoc) return `${EVALUATOR_DOC} does not name ${id}`;
      const { host, calls } = fakeHost({ doc });
      const out = formalCheck(host);
      const ok = out.code === 1 && text(out).includes(`does not name the matches entry ${id}`) && calls.length === 0;
      return ok || text(out);
    }],
    ["a document that names another matches entry fails the check and names the entry", () => {
      const doc = evaluatorDoc.replace(UNSUPPORTED_HEADING, `${UNSUPPORTED_HEADING}\n\n1. \`oscal-risk-priority-datatype\``);
      const out = formalCheck(fakeHost({ doc }).host);
      return (out.code === 1 && text(out).includes("names the matches entry oscal-risk-priority-datatype")) || text(out);
    }],
    ["a document without the section fails the check", () => {
      const out = formalCheck(fakeHost({ doc: evaluatorDoc.replace(UNSUPPORTED_HEADING, "## Another heading") }).host);
      return (out.code === 1 && text(out).includes("has no section")) || text(out);
    }],
    ["the identifiers of the section end at the next heading", () => {
      const named = documentedUnsupported(`# T\n\n${UNSUPPORTED_HEADING}\n\n1. \`oscal-a\` and \`other\`\n2. \`oscal-b\`\n\n## Next\n\n\`oscal-c\`\n`);
      return JSON.stringify(named) === JSON.stringify(["oscal-a", "oscal-b"]) || JSON.stringify(named);
    }],
    ["a harness that reports no rejected entries fails the check", () => {
      const out = formalCheck(fakeHost({ readText: (file) => (file === EVALUATOR_DOC ? evaluatorDoc : undefined) }).host);
      return (out.code === 1 && text(out).includes("did not report the matches entries")) || text(out);
    }],
    ["a parser that gives a negated match() target of a matches entry no ! fails the harness and names the entry", () => {
      const recorded = path.join(harnessDir, "recorded-not-negated.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const wrong = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_MATCH_NOT_NEGATED: "1" });
      const ok = wrong.code === 1 && /PARSED-FILTER entry oscal-diagram-datatype-uri: query .*match\(.* holds LExists\("href", StartsWith\("#"\)\), expected !LExists\("href", StartsWith\("#"\)\)/.test(wrong.out) && !/PARSED-FILTER entry (?!oscal-diagram-datatype-uri:)/.test(wrong.out);
      return ok || `code ${wrong.code}: ${wrong.out.slice(-300)}`;
    }],
    ["a parser that gives the member-child filters a wrong grouping fails the harness and names the entry", () => {
      const recorded = path.join(harnessDir, "recorded-haschild.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const wrong = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_HASCHILD_FLAT: "1" });
      const ok = wrong.code === 1 && /PARSED-FILTER entry oscal-catalog-control-require-statement-when-appropriate: test .* parses to LOr\(LExists\("props", HasChild\(LOr\(LOr\(LOr\(LOr\(LEq.*expected LOr\(LExists/.test(wrong.out);
      return ok || `code ${wrong.code}: ${wrong.out.slice(-300)}`;
    }],
    ["a parser that reads match() as the plain test fails the harness and names the entry", () => {
      const recorded = path.join(harnessDir, "recorded-match.json");
      runHarness(harnessDir, {}, recorded);
      const exact = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1" });
      if (exact.code !== 0) return `the control run did not pass: ${exact.out.slice(-300)}`;
      const wrong = runHarness(harnessDir, { STUB_RECORDED: recorded, STUB_EXACT: "1", STUB_MATCH_PRESENT: "1" });
      const ok = wrong.code === 1 && /PARSED-FILTER entry oscal-metadata-link-reference-index-back-matter-resource: query .*match\(.* holds .*expected LExists\("href", StartsWith\("#"\)\)/.test(wrong.out);
      return ok || `code ${wrong.code}: ${wrong.out.slice(-300)}`;
    }],
    ["STO-070.03: a failing harness fails the check", () => {
      const { host } = fakeHost({ run: (command) => (command !== "bash" ? 1 : 0) });
      const out = formalCheck(host);
      return (out.code === 1 && text(out).includes("run.js failed")) || text(out);
    }],
    ["a machine without dafny fails and names the tool", () => {
      const { host, calls } = fakeHost({ hasCommand: () => false });
      const out = formalCheck(host);
      return (out.code === 1 && /dafny command is not on the PATH/.test(text(out)) && calls.length === 0) || text(out);
    }],
    ["the steps run in order, build.sh with Z3 and then the harness", () => {
      const seen: Array<{ cmd: string; z3?: string }> = [];
      const { host } = fakeHost({ run: (command, args, env) => (seen.push({ cmd: `${path.basename(command)} ${args[0]}`, z3: env.Z3 }), 0) });
      const out = formalCheck(host);
      const ok = out.code === 0 && seen.length === 2 && seen[0].cmd === `bash ${BUILD_SCRIPT}` && seen[0].z3 === `/opt/dafny/z3/bin/${Z3_BUILD}` && seen[1].cmd === `node ${HARNESS}`;
      return ok || JSON.stringify(seen);
    }],
    ["a missing Z3 file fails and names the file", () => {
      const { host, calls } = fakeHost({ exists: () => false });
      const out = formalCheck(host);
      return (out.code === 1 && text(out).includes(`/opt/dafny/z3/bin/${Z3_BUILD}`) && calls.length === 0) || text(out);
    }],
    ["a Dafny install that cannot be found fails", () => {
      const { host } = fakeHost({ dafnyHome: () => undefined });
      const out = formalCheck(host);
      return (out.code === 1 && text(out).includes(Z3_BUILD)) || text(out);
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
    fs.rmSync(harnessDir, { recursive: true, force: true });
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

// scripts/evaluator.ts imports Z3_BUILD and realDafnyHome, so the run starts only when this file is the entry point.
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.includes("--self-test")) {
    process.exit(selfTest());
  } else {
    const outcome = formalCheck(realHost);
    for (const line of outcome.lines) (outcome.code === 0 ? console.log : console.error)(line);
    process.exit(outcome.code);
  }
}
