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
 * Checks that each shipped evaluator gives the planted failures of a large document within a time limit (STO-075). The
 * document is the one of scripts/evaluator-large-document.ts. The check builds it at 5 MB and at 10 MB, runs the test
 * program of each language on each size, and reports the two times. The time is the time of `Api.Check`,
 * `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` together
 * (six calls). The test programs are in scripts/evaluator-corpus/. They are store tooling and are not in the archive.
 *
 * The check fails when the time of a run is more than 60 seconds, when the failures differ from the planted ones, or
 * when a program does not run. The failure names the language and the size. The ratio of the two times is for the
 * reader and is not a limit.
 *
 *   npm run evaluator:large:check        run the three languages on evaluator/ at 5 MB and at 10 MB
 *   npm run evaluator:large:self-test    run the scenarios of STO-075
 *
 * `--root DIR` reads the directories `DIR/javascript`, `DIR/python` and `DIR/go` instead of `evaluator/`.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { EVALUATOR_DIR, LANGUAGES, type Language, type Runner } from "./evaluator.js";
import { compare, realLanguageRunner, type Answer, type Input, type LanguageRunner } from "./check-evaluator-corpus.js";
import { largeDocument } from "./evaluator-large-document.js";

/** The limit of STO-075, in milliseconds. */
export const LIMIT_MS = 60_000;
const MB = 1024 * 1024;
export const SIZES = [5, 10] as const;

export interface Sized {
  /** The size in MB. */
  mb: number;
  /** The input for the test programs. `expected` holds the planted failures. */
  input: Input;
}

export interface Timing {
  language: string;
  mb: number;
  ms: number;
}

/**
 * The failures of one language: its answers on the sized documents, against the planted failures and the limit. It
 * gives the times of the runs that finished.
 */
export function checkLanguage(language: string, sized: Sized[], run: LanguageRunner, limitMs = LIMIT_MS): { failures: string[]; times: Timing[] } {
  const failures: string[] = [];
  const times: Timing[] = [];
  for (const { mb, input } of sized) {
    const label = `${language}: ${mb} MB`;
    let answers;
    try {
      answers = run([input]).answers;
    } catch (error) {
      failures.push(`${label}: ${(error as Error).message}`);
      continue;
    }
    for (const line of compare(language, [input], answers)) failures.push(`${label}: ${line.slice(language.length + 2)}`);
    const ms = answers.length === 1 ? answers[0].ms : undefined;
    if (ms === undefined || !Number.isFinite(ms)) {
      failures.push(`${label}: the program gave no time`);
      continue;
    }
    times.push({ language, mb, ms });
    if (ms > limitMs) failures.push(`${label}: the time ${(ms / 1000).toFixed(1)} s is more than the limit of ${limitMs / 1000} s`);
  }
  return { failures, times };
}

/** A runner that stops a process at the limit of the check. A program that does not stop is a failure. */
const limitedRunner =
  (limitMs: number): Runner =>
  (command, args, cwd, env) => {
    const r = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, ...env }, timeout: limitMs * 3 });
    if (r.error) return { status: 127, out: `${command}: ${r.error.message}` };
    return { status: r.status ?? 1, out: `${r.stdout}${r.stderr}` };
  };

/** The documents at the sizes, written to `dir`. */
export function buildSized(dir: string, sizes: readonly number[] = SIZES): Sized[] {
  return sizes.map((mb) => {
    const doc = largeDocument(mb * MB);
    const file = path.join(dir, `large-${mb}mb.json`);
    fs.writeFileSync(file, JSON.stringify(doc.document));
    const expected = doc.failures.map((f) => `${f.id}\t${f.location}`).sort();
    return { mb, input: { id: `large-${mb}mb`, input: file, expected } };
  });
}

/** The failures and times of all languages. An empty list of failures means that the check passes. */
export function checkAll(root: string, languages: readonly Language[] = LANGUAGES): { failures: string[]; times: Timing[] } {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-large-"));
  try {
    const sized = buildSized(scratch);
    const run = limitedRunner(LIMIT_MS);
    const out = { failures: [] as string[], times: [] as Timing[] };
    for (const language of languages) {
      const work = path.join(scratch, language);
      fs.mkdirSync(work);
      const r = checkLanguage(language, sized, realLanguageRunner(language, root, work, run));
      out.failures.push(...r.failures);
      out.times.push(...r.times);
    }
    return out;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

// ---- the self-test ----------------------------------------------------------------------------------------

const toAnswer = (i: Input) => ({ id: i.id, failures: i.expected.map((p) => ({ id: p.split("\t")[0], location: p.split("\t")[1] })) });
/** The output of a fixture evaluator. This check does not read the rejected entries. */
const output = (answers: Answer[]) => ({ answers, rejected: [] });

/** A fixture evaluator that gives the planted failures after a sleep. It reports the time that it slept. */
const sleeper =
  (sleepMs: number): LanguageRunner =>
  (inputs) => {
    const start = process.hrtime.bigint();
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, sleepMs);
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    return output(inputs.map((i) => ({ ...toAnswer(i), ms })));
  };

/** A fixture evaluator that misses the first planted failure. */
const misser: LanguageRunner = (inputs) => output(inputs.map((i) => ({ ...toAnswer(i), failures: toAnswer(i).failures.slice(1), ms: 1 })));

function selfTest(): number {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "evaluator-large-test-"));
  // A small document keeps the self-test fast. The scenarios do not depend on the size.
  const sized = buildSized(tmp, [1, 2]);
  const text = (lines: string[]) => lines.join("\n      ");
  const cases: Array<[string, () => boolean | string]> = [
    ["STO-075.01: an evaluator that takes more than the limit fails and names the language and the size", () => {
      const r = checkLanguage("python", sized, sleeper(300), 100);
      return (r.failures.length === 2 && r.failures.every((l) => /^python: [12] MB: the time .* is more than the limit of 0\.1 s$/.test(l))) || text(r.failures);
    }],
    ["STO-075.01: an evaluator that takes less than the limit passes and reports its times", () => {
      const r = checkLanguage("python", sized, sleeper(20), 2000);
      return (r.failures.length === 0 && r.times.length === 2 && r.times.every((t) => t.ms >= 20)) || text(r.failures);
    }],
    ["STO-075.01: an evaluator that gives no time fails", () => {
      const r = checkLanguage("go", sized, (inputs) => output(inputs.map(toAnswer)));
      return (r.failures.length === 2 && r.failures.every((l) => l.startsWith("go: ") && l.endsWith("the program gave no time"))) || text(r.failures);
    }],
    ["STO-075.02: an evaluator that misses a planted failure fails and names the language and the size", () => {
      const r = checkLanguage("javascript", sized, misser);
      return (r.failures.length === 2 && r.failures.every((l) => /^javascript: [12] MB: large-[12]mb: expected /.test(l))) || text(r.failures);
    }],
    ["STO-075.02: an evaluator that gives a failure that is not planted fails", () => {
      const extra: LanguageRunner = (inputs) => output(inputs.map((i) => ({ ...toAnswer(i), failures: [...toAnswer(i).failures, { id: "x", location: "$" }], ms: 1 })));
      const r = checkLanguage("go", sized, extra);
      return (r.failures.length === 2 && r.failures.every((l) => l.startsWith("go: "))) || text(r.failures);
    }],
    ["STO-075.02: the document plants failures", () => sized.every((s) => s.input.expected.length > 0) || "no planted failure"],
    ["a program that does not run fails and names the language and the size", () => {
      const r = checkLanguage("go", sized, () => {
        throw new Error("go: spawn go ENOENT");
      });
      return (r.failures.length === 2 && r.failures[0] === "go: 1 MB: go: spawn go ENOENT") || text(r.failures);
    }],
    ["the JavaScript copy of evaluator/ gives the planted failures within the limit", () => {
      fs.mkdirSync(path.join(tmp, "js"));
      const r = checkLanguage("javascript", sized, realLanguageRunner("javascript", EVALUATOR_DIR, path.join(tmp, "js"), limitedRunner(LIMIT_MS)));
      return (r.failures.length === 0 && r.times.length === 2) || text(r.failures.slice(0, 5));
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

// ---- the command ------------------------------------------------------------------------------------------

function main(argv: string[]): number {
  if (argv.includes("--self-test")) return selfTest();
  const rootIndex = argv.indexOf("--root");
  const root = rootIndex >= 0 ? argv[rootIndex + 1] : EVALUATOR_DIR;
  if (root === undefined) {
    console.error("Usage: tsx scripts/check-evaluator-large.ts [--root DIR] | --self-test");
    return 2;
  }
  const { failures, times } = checkAll(root);
  for (const language of LANGUAGES) {
    const t = times.filter((x) => x.language === language);
    const small = t.find((x) => x.mb === SIZES[0]);
    const large = t.find((x) => x.mb === SIZES[1]);
    const ratio = small && large ? `, ratio ${(large.ms / small.ms).toFixed(2)}` : "";
    console.log(`${language}: ${t.map((x) => `${x.mb} MB ${(x.ms / 1000).toFixed(1)} s`).join(", ")}${ratio}`);
  }
  if (failures.length > 0) {
    for (const f of failures) console.error(f);
    console.error(`evaluator large: ${failures.length} failures`);
    return 1;
  }
  console.log(`evaluator large: ${LANGUAGES.join(", ")} give the planted failures within ${LIMIT_MS / 1000} s`);
  return 0;
}

if (path.basename(process.argv[1] ?? "") === "check-evaluator-large.ts") {
  process.exit(main(process.argv.slice(2)));
}
