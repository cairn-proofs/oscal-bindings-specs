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
 * The binding checker (openspec/specs/binding-surface, STO-056 and STO-057). It checks the specs, the identifier
 * ledger and the traceability record of the binding in the current directory against a contract store: the root directory of
 * the extracted spec artifact that the binding pins. `npm run templates:write` bundles this file into
 * templates/binding/bin/check-binding.mjs, which runs with Node.js and git, and no installed package.
 *
 *   node check-binding.mjs --contract-store <dir> [--record <path>] [--write [--results <file>]]
 *
 * `--write` rewrites `badge` from the other members of the record, and it writes the conformance report to the path of
 * the member `report` (default docs/conformance.md), relative to the current directory (STO-063, STO-108, STO-109).
 * With `--results <file>`, a JSON object with the arrays `failed` and `expected` of case identifiers, it also rewrites
 * `corpus`. It changes no other member of the record. The checker fails when the report is missing or differs from the
 * record, other than in line endings (STO-064). It writes no file when the report path leads out of the repository.
 * It also checks each sticker in `README.md` at the root and fails when the sticker does not read the record or does not
 * link to the report path (STO-131, SRF-018).
 *
 * SPEC_IDS_BASE names the git ref whose scenario identifiers must not vanish (default HEAD). Each failure starts with
 * the name of the rule that failed. The exit code is 1 on a failure, 2 on a usage error, and 0 otherwise.
 *
 * A binding that has no identifier ledger `openspec/spec-ids.yaml` does not use OpenSpec for its specs, so the checker
 * applies no identifier check to it (STO-056). It still checks the record, the evaluator copy or module and the report.
 */
import fs from "node:fs";
import path from "node:path";

import YAML from "yaml";

import { checkSpecIds, readBase, storeSpecs } from "./check-spec-ids.js";
import { LEDGER } from "./spec-ids.js";
import { readRepository } from "./spec-markdown.js";
import {
  type BadgeRecord,
  badgeText,
  checkRecord,
  DEFAULT_REPORT,
  INDEX,
  RECORD,
  RECORD_SCHEMA,
  reportText,
  type ReportRecord,
  type RequirementIndex,
  stickerFailures,
} from "./traceability.js";

const USAGE = "usage: node check-binding.mjs --contract-store <dir> [--record <path>] [--write [--results <file>]]";

/** The order of the members of a record that the checker writes. Other members follow in their own order. */
const MEMBERS = ["format", "pin", "operations", "requirements", "corpus", "badge"];

/** The spec artifact version of the pinned store: the text of `VERSION`. The badge shows it (SRF-017). */
function storeVersion(store: string): string {
  return fs.existsSync(path.join(store, "VERSION")) ? fs.readFileSync(path.join(store, "VERSION"), "utf8").trim() : "";
}

/** The case identifiers of the corpus of the pinned store: `corpus/<release>/cases.json`, the release of `version`. */
function corpusCases(store: string, version: string): string[] | undefined {
  const release = /\+oscal\.(.+)$/.exec(version)?.[1];
  const file = release === undefined ? undefined : path.join(store, "corpus", release, "cases.json");
  if (file === undefined || !fs.existsSync(file)) return undefined;
  try {
    const ids = (JSON.parse(fs.readFileSync(file, "utf8")) as { cases: Array<{ id: unknown }> }).cases.map((c) => c.id);
    return ids.every((id) => typeof id === "string") ? (ids as string[]) : undefined;
  } catch {
    // A cases.json that is not JSON, or has no array of cases, is not the corpus of a spec artifact: a usage error.
    return undefined;
  }
}

/** The paths of the files under `dir`, at any depth, relative to `dir` and with `/` as separator, in sorted order. */
function listFiles(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) out.push(...listFiles(dir, rel));
    else out.push(rel);
  }
  return out.sort();
}

/** Whether `dir` is a directory below `root`, from the two paths alone. */
function below(root: string, dir: string): boolean {
  const rel = path.relative(root, dir);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

/** The `require` and `replace` entries of a `go.mod`: the module path of each, and the version of a `require`. */
interface GoMod {
  requires: Array<{ path: string; version: string }>;
  replaces: string[];
}

/**
 * The `require` and `replace` entries of the text of a `go.mod`. A `//` comment and the quotes around a quoted path are
 * removed. An entry is a line `require <path> <version>` or `replace <path> [<version>] => ...`, or a line without the
 * verb inside a `require (` or `replace (` block. Only the path on the left of `=>` counts for a `replace`. Other
 * directives and their blocks are skipped.
 */
function parseGoMod(text: string): GoMod {
  const unquote = (field: string) => field.replace(/^(["`])(.*)\1$/, "$2");
  const mod: GoMod = { requires: [], replaces: [] };
  const entry = (verb: string, rest: string) => {
    const fields = rest.split(/\s+/).filter((f) => f !== "").map(unquote);
    if (verb === "require" && fields.length >= 2) mod.requires.push({ path: fields[0], version: fields[1] });
    else if (verb === "replace" && fields.length >= 1 && fields[0] !== "=>") mod.replaces.push(fields[0]);
  };
  let block: string | undefined;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    if (line === "") continue;
    if (block !== undefined) {
      if (line === ")") block = undefined;
      else entry(block, line);
      continue;
    }
    const open = /^(\w+)\s*\(\s*$/.exec(line);
    if (open !== null) {
      block = open[1];
      continue;
    }
    const single = /^(\w+)\s+(.*)$/.exec(line);
    if (single !== null) entry(single[1], single[2]);
  }
  return mod;
}

/**
 * The failures of a member `evaluator` with the language `go` (STO-115, SRF-023). The module path comes from the `module`
 * line of `evaluator/go/go.mod` of the pinned archive, and the module version is `v` and the `MAJOR.MINOR.PATCH` of its
 * `VERSION`. The binding must record that version, require the module at it in the `go.mod` at the root of the
 * repository with no `replace` of the module, and hold the two hash lines of the module in the `go.sum` there. It must
 * hold no `go.work` and no `vendor/` copy of the module at that root (STO-116, SRF-024). The function compares no hash. It reads no file outside `store` and `cwd`, and it starts no tool.
 */
function checkGoEvaluator(version: string, store: string, cwd: string): string[] {
  const pinnedMod = path.join(store, "evaluator", "go", "go.mod");
  if (!fs.existsSync(pinnedMod)) return ["[evaluator] the pinned spec artifact has no evaluator/go/go.mod (SRF-023)"];
  const modulePath = /^module\s+(\S+)\s*$/m.exec(fs.readFileSync(pinnedMod, "utf8"))?.[1]?.replace(/^(["`])(.*)\1$/, "$2");
  const numbers = /^(\d+)\.(\d+)\.(\d+)/.exec(storeVersion(store));
  if (modulePath === undefined) return ["[evaluator] evaluator/go/go.mod of the pinned spec artifact has no module line (SRF-023)"];
  if (numbers === null) return ["[evaluator] VERSION of the pinned spec artifact gives no module version (SRF-023)"];
  const wanted = `v${numbers[1]}.${numbers[2]}.${numbers[3]}`;
  const failures: string[] = [];
  if (version !== wanted) failures.push(`[evaluator] version ${version} is not ${wanted}, the module version of the pinned spec artifact (SRF-023)`);

  const goMod = path.join(cwd, "go.mod");
  if (!fs.existsSync(goMod)) failures.push(`[evaluator] go.mod does not exist at the root of the repository of the binding (SRF-023)`);
  else {
    const mod = parseGoMod(fs.readFileSync(goMod, "utf8"));
    const required = mod.requires.filter((r) => r.path === modulePath);
    if (required.length === 0 || required.some((r) => r.version !== wanted)) {
      failures.push(`[evaluator] go.mod has no require of ${modulePath} at ${wanted} only (SRF-023)`);
    }
    if (mod.replaces.includes(modulePath)) failures.push(`[evaluator] go.mod has a replace directive for ${modulePath} (SRF-023)`);
  }
  // Go takes the code of a required module from a workspace or from `vendor/`, and compares neither with `go.sum`.
  if (fs.existsSync(path.join(cwd, "go.work"))) failures.push("[evaluator] go.work exists at the root of the repository of the binding (SRF-024)");
  if (fs.existsSync(path.join(cwd, "vendor", modulePath))) failures.push(`[evaluator] vendor/${modulePath} exists at the root of the repository of the binding (SRF-024)`);

  const goSum = path.join(cwd, "go.sum");
  if (!fs.existsSync(goSum)) failures.push(`[evaluator] go.sum does not exist at the root of the repository of the binding (SRF-023)`);
  else {
    const lines = fs.readFileSync(goSum, "utf8").split("\n").map((line) => line.trim().split(/\s+/));
    const has = (suffix: string) => lines.some((f) => f.length === 3 && f[0] === modulePath && f[1] === `${wanted}${suffix}` && f[2].startsWith("h1:"));
    if (!has("")) failures.push(`[evaluator] go.sum has no line of ${modulePath} ${wanted} with an h1: hash (SRF-023)`);
    if (!has("/go.mod")) failures.push(`[evaluator] go.sum has no line of ${modulePath} ${wanted}/go.mod with an h1: hash (SRF-023)`);
  }
  return failures;
}

/**
 * The failures of the member `evaluator` of `record`. For `javascript` and `python` it compares the copy at `path` with
 * the pinned directory (STO-076, SRF-020). For `go` it checks the module that the binding requires (STO-115, SRF-023).
 * A record with no such member, or with a member of the wrong shape, gets none here: the record schema names a wrong
 * shape.
 */
function checkEvaluator(record: unknown, store: string, cwd: string): string[] {
  const member = (record as { evaluator?: { language?: unknown; path?: unknown; version?: unknown } } | null)?.evaluator;
  if (member === null || typeof member !== "object" || typeof member.language !== "string") return [];
  if (member.language === "go") return typeof member.version === "string" && member.path === undefined ? checkGoEvaluator(member.version, store, cwd) : [];
  if (typeof member.path !== "string" || !["javascript", "python"].includes(member.language)) return [];
  const root = path.resolve(cwd);
  const copy = path.resolve(root, member.path);
  const outside = [`[evaluator] ${member.path} is not a directory inside the repository of the binding (SRF-020)`];
  if (member.path === "" || !below(root, copy)) return outside;
  if (!fs.existsSync(copy) || !fs.statSync(copy).isDirectory()) return [`[evaluator] ${member.path} does not exist or is not a directory (SRF-020)`];
  // A symbolic link on the path can lead out of the repository.
  if (!below(fs.realpathSync(root), fs.realpathSync(copy))) return outside;
  const pinnedDir = path.join(store, "evaluator", member.language);
  if (!fs.existsSync(pinnedDir)) return [`[evaluator] the pinned spec artifact has no evaluator/${member.language}/ (SRF-020)`];
  const own = listFiles(copy);
  const pinned = listFiles(pinnedDir);
  const failures: string[] = [];
  for (const file of pinned) {
    if (!own.includes(file)) failures.push(`[evaluator] ${member.path}/${file} is missing. The pinned evaluator/${member.language}/ has it (SRF-020)`);
    else if (!fs.readFileSync(path.join(copy, file)).equals(fs.readFileSync(path.join(pinnedDir, file)))) {
      failures.push(`[evaluator] ${member.path}/${file} differs from evaluator/${member.language}/${file} of the pinned spec artifact (SRF-020)`);
    }
  }
  for (const file of own) {
    if (!pinned.includes(file)) failures.push(`[evaluator] ${member.path}/${file} is not in the pinned evaluator/${member.language}/ (SRF-020)`);
  }
  return failures;
}

/** The failures of the schema or the format of a record. A record with one of them has no shape that the other checks read. */
const SHAPE_FAILURE = /^\[record-(schema|format)\]/;

/** The report path of `record` from the root of the repository: its member `report`, or the default (STO-108). The record must conform to the record schema. */
function reportPath(record: unknown): string {
  const report = (record as { report?: unknown }).report;
  return typeof report === "string" ? report : DEFAULT_REPORT;
}

/**
 * The absolute path of the report `name` in the repository at `cwd`, or `undefined` when `name` is not the path of a file
 * inside the repository (STO-108). The checker reads and writes only a path that this function returns.
 *
 * The path fails when it leaves the repository by `..` or by an absolute path, when an existing component is a symbolic
 * link whose target does not resolve or lies outside the repository, when an existing component above the file is
 * not a directory, and when the file exists and is not a regular file. The file itself and its parent directories need not exist. The nearest existing parent must then lie
 * inside the repository or be its root: with no `docs/` directory, that parent is the root.
 */
function resolveReport(name: string, cwd: string): string | undefined {
  const root = path.resolve(cwd);
  const file = path.resolve(root, name);
  if (name === "" || !below(root, file)) return undefined;
  const realRoot = fs.realpathSync(root);
  const inside = (real: string) => real === realRoot || below(realRoot, real);
  const parts = path.relative(root, file).split(path.sep);
  let existing = root;
  for (const [i, part] of parts.entries()) {
    const next = path.join(existing, part);
    // lstat, not exists: exists follows a symbolic link, and it counts a dangling link as absent.
    if (fs.lstatSync(next, { throwIfNoEntry: false }) === undefined) break;
    let real: string;
    try {
      real = fs.realpathSync(next);
    } catch {
      // A dangling symbolic link, or a loop of links.
      return undefined;
    }
    if (!inside(real) || (i < parts.length - 1 && !fs.statSync(real).isDirectory())) return undefined;
    existing = next;
  }
  // A directory, or another entry that is not a file, at the report path: the write would fail after it changed the record.
  const entry = fs.statSync(file, { throwIfNoEntry: false });
  if (entry !== undefined && !entry.isFile()) return undefined;
  return inside(fs.realpathSync(existing)) ? file : undefined;
}

/**
 * The failures of the conformance report of `record` (STO-064, STO-108, STO-109). The record must conform to the record
 * schema. The report must be a file at the report path inside the repository, and its text must equal `reportText()`
 * after each `\r\n` becomes `\n`: a checkout can write the line endings of the platform (STO-064.08).
 */
function checkReport(record: unknown, index: RequirementIndex, version: string, cwd: string): string[] {
  const name = reportPath(record);
  const file = resolveReport(name, cwd);
  if (file === undefined || (fs.existsSync(file) && !fs.statSync(file).isFile())) {
    return [`[report] ${name} is not a file inside the repository of the binding (STO-108)`];
  }
  if (!fs.existsSync(file)) return [`[report] ${name} does not exist. Run the binding checker with --write.`];
  const committed = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  if (committed !== reportText(record as ReportRecord, index, version)) {
    return [`[report] ${name} differs from the report that the record gives. Run the binding checker with --write.`];
  }
  return [];
}

/**
 * The failures of the README sticker of `record` (STO-131, SRF-018). `recordPath` is the path of the record as the
 * checker receives it, and `cwd` is the root of the binding repository. A missing README, a dangling symbolic link, or
 * an entry that is not a regular file gives no failure. A README that exists but cannot be read gives one failure.
 */
function checkSticker(record: unknown, recordPath: string, cwd: string): string[] {
  const file = path.join(cwd, "README.md");
  let readme: string;
  try {
    const entry = fs.statSync(file, { throwIfNoEntry: false });
    if (entry === undefined || !entry.isFile()) return [];
    readme = fs.readFileSync(file, "utf8");
  } catch (error) {
    return [`[sticker] cannot read README.md: ${(error as Error).message}`];
  }

  // The sticker rules compare URL paths. Normalize the record path as D4 states: relative to the repository and
  // slash-separated, with no `./` segment.
  const root = path.resolve(cwd);
  const relative = path.relative(root, path.resolve(root, recordPath)).split(path.sep).join("/");
  return stickerFailures(readme, relative, reportPath(record));
}

/** `record` with `badge`, and with `corpus` when `results` is given, rewritten (STO-063). */
function derive(record: Record<string, unknown>, cases: string[], version: string, results?: { failed: string[]; expected: string[] }) {
  const next: Record<string, unknown> = { ...record };
  if (results) next.corpus = { cases: cases.length, failed: results.failed, expected: results.expected };
  next.badge = badgeText(next as unknown as BadgeRecord, version);
  const known = MEMBERS.filter((m) => m in next);
  const other = Object.keys(next).filter((m) => !MEMBERS.includes(m));
  return Object.fromEntries([...known, ...other].map((m) => [m, next[m]]));
}

/**
 * The store id of each element of the top-level `references` array in the OpenSpec config text `text` (STO-085). As
 * OpenSpec reads it, an element is an id string or a map with `id`. A comment line, an `id` key elsewhere, and a text
 * that is not valid YAML give no identifier. The install script of the spec artifact imports this function from the
 * bundle, because a shell script has no YAML parser.
 */
export function referenceIds(text: string): string[] {
  try {
    const references = (YAML.parse(text) as { references?: unknown } | null)?.references;
    if (!Array.isArray(references)) return [];
    const ids: string[] = [];
    for (const entry of references) {
      const id = typeof entry === "string" ? entry : (entry as { id?: unknown } | null)?.id;
      if (typeof id === "string") ids.push(id);
    }
    return ids;
  } catch {
    return [];
  }
}

/** Runs the binding checker with the arguments `argv` in the directory `cwd`. Gives the exit code. */
export function main(argv: string[], cwd: string): number {
  const option = (name: string) => {
    const at = argv.indexOf(name);
    return at === -1 ? undefined : argv[at + 1];
  };
  // `--store` is the former name of the option. A hook that an earlier release installed still passes it.
  const storeDir = option("--contract-store") ?? option("--store");
  if (storeDir === undefined) {
    console.error(USAGE);
    return 2;
  }
  const write = argv.includes("--write");
  const resultsPath = option("--results");
  if (argv.includes("--results") && (resultsPath === undefined || !write)) {
    console.error(USAGE);
    return 2;
  }
  const store = path.resolve(cwd, storeDir);
  const missing = [LEDGER, "openspec/specs", INDEX, RECORD_SCHEMA, "VERSION"].filter((p) => !fs.existsSync(path.join(store, p)));
  const version = storeVersion(store);
  const cases = missing.length === 0 ? corpusCases(store, version) : undefined;
  if (missing.length || cases === undefined) {
    console.error(`${store} is not an extracted spec artifact. It has no ${missing.length ? missing.join(", ") : "corpus of the version in VERSION"}.`);
    return 2;
  }
  let results: { failed: string[]; expected: string[] } | undefined;
  if (resultsPath !== undefined) {
    try {
      const data = JSON.parse(fs.readFileSync(path.resolve(cwd, resultsPath), "utf8"));
      const strings = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");
      if (!strings(data?.failed) || !strings(data?.expected)) throw new Error("it needs the arrays failed and expected of case identifiers");
      // The record schema requires unique, non-empty identifiers in each array. A result that breaks that would make
      // the written record invalid.
      for (const member of ["failed", "expected"] as const) {
        const ids: string[] = data[member];
        if (ids.some((id) => id === "")) throw new Error(`${member} holds an empty identifier`);
        const twice = ids.find((id, i) => ids.indexOf(id) !== i);
        if (twice !== undefined) throw new Error(`${member} holds ${twice} more than once`);
        // The record must name only cases of the pinned corpus (SRF-019), so a result of another corpus is refused.
        const known = new Set(cases);
        const unknown = ids.find((id) => !known.has(id));
        if (unknown !== undefined) throw new Error(`${member} holds ${unknown}, which is not a case of the pinned corpus`);
      }
      const both = (data.failed as string[]).find((id) => (data.expected as string[]).includes(id));
      if (both !== undefined) throw new Error(`${both} is in failed and in expected`);
      results = { failed: data.failed, expected: data.expected };
    } catch (error) {
      console.error(`${resultsPath} is not a corpus result: ${(error as Error).message}`);
      return 2;
    }
  }

  const failures: string[] = [];
  const storeFiles = readRepository(store, [LEDGER]);
  const pinned = storeSpecs(storeFiles, failures);
  if (pinned) {
    const files = readRepository(cwd, [LEDGER]);
    if (fs.existsSync(path.join(cwd, LEDGER))) failures.push(...checkSpecIds(files, readBase(cwd, process.env.SPEC_IDS_BASE || "HEAD"), pinned));

    const recordPath = option("--record") ?? RECORD;
    const recordFile = path.resolve(cwd, recordPath);
    if (!fs.existsSync(recordFile)) {
      failures.push(`[record] ${recordPath} does not exist. A binding keeps one traceability record (SRF-003).`);
    } else {
      let record: unknown;
      try {
        record = JSON.parse(fs.readFileSync(recordFile, "utf8"));
      } catch (error) {
        failures.push(`[record] ${recordPath} is not valid JSON: ${(error as Error).message}`);
      }
      if (record !== undefined) {
        const schema = JSON.parse(fs.readFileSync(path.join(store, RECORD_SCHEMA), "utf8"));
        const index = JSON.parse(fs.readFileSync(path.join(store, INDEX), "utf8"));
        const prefixes = new Set(pinned.ledger.prefixes.keys());
        // False after a failed write of the report. That failure is the only one to report for the file.
        let reportWriteOk = true;
        if (write && record !== null && typeof record === "object" && !Array.isArray(record)) {
          // Check the shape of the record as the write would leave it: a new corpus result replaces the old one, and
          // the badge is a placeholder. Derive only from a record of the right shape, because the badge reads its
          // members. Without that shape, the check below names the failure, and the file stays as it was.
          const shaped: Record<string, unknown> = { ...(record as Record<string, unknown>), badge: "x" };
          if (results) shaped.corpus = { cases: cases.length, failed: results.failed, expected: results.expected };
          const shape = checkRecord(shaped, schema, index, files, prefixes, cases, version).filter((f) => SHAPE_FAILURE.test(f));
          // The report path resolves before the first write: a path that leads out of the repository stops the whole
          // write, so the record stays as it was (STO-108.05). checkReport() then names the path.
          const reportFile = shape.length === 0 ? resolveReport(reportPath(shaped), cwd) : undefined;
          if (reportFile !== undefined) {
            record = derive(record as Record<string, unknown>, cases, version, results);
            fs.writeFileSync(recordFile, `${JSON.stringify(record, null, 2)}\n`);
            console.log(`wrote ${recordPath}`);
            // The report restates the record after `--results` rewrote `corpus`, so it follows the record.
            const name = reportPath(record);
            try {
              fs.mkdirSync(path.dirname(reportFile), { recursive: true });
              fs.writeFileSync(reportFile, reportText(record as ReportRecord, index, version));
              console.log(`wrote ${name}`);
            } catch (error) {
              failures.push(`[report] cannot write ${name}: ${(error as Error).message}`);
              reportWriteOk = false;
            }
          }
        }
        const recordFailures = checkRecord(record, schema, index, files, prefixes, cases, version);
        failures.push(...recordFailures, ...checkEvaluator(record, store, cwd));
        if (reportWriteOk && !recordFailures.some((failure) => SHAPE_FAILURE.test(failure))) {
          failures.push(...checkReport(record, index, version, cwd));
          failures.push(...checkSticker(record, recordPath, cwd));
        }
      }
    }
  }

  for (const failure of failures) console.error(failure);
  console.log(failures.length ? `\n${failures.length} binding check failure(s)` : "binding check: ok");
  return failures.length ? 1 : 0;
}

const script = process.argv[1] === undefined ? "" : path.basename(process.argv[1]);
if (script === "binding-check.ts" || script === "check-binding.mjs") {
  process.exit(main(process.argv.slice(2), process.cwd()));
}
