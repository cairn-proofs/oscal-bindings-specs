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
 * Runs the steps of `npm run check` at the same time. The steps are the `npm run <script>` commands that the
 * `check:serial` script of package.json joins with `&&`, so the list exists in one place. Each step reads the
 * repository and writes no tracked or unignored file, so the order of the steps does not matter. Only the formal check
 * writes: it fills the ignored directories formal/build/ and formal/node_modules/. `npm run check` and
 * `npm run check:parallel` run this script. `npm run check:serial` runs the same steps one after another in a fixed
 * order, for a person who wants that.
 *
 * 0. Without `--group`, the run leaves out `formal:check` (the Dafny proofs) when no file under `formal/` differs from
 *    the merge base with `origin/main`, in the working tree or as an untracked file. `--formal` includes the step. When
 *    git cannot name the merge base, the step runs. A run with `--group`, or with `CI` set (GitHub Actions sets it), never leaves out a step. The workflow build.yml skips the whole proofs job on a pull request that leaves `formal/` unchanged.
 * 1. A worker pool runs at most `--jobs` steps at a time. The default is the number of CPUs.
 * 2. The steps in `EXCLUSIVE` run alone, one at a time, after all other steps pass. They need an idle machine: the
 *    large-document check measures time against a limit, and other steps that share the CPUs slow it.
 * 3. A step that fails stops the start of new steps. The steps that run already finish. The script prints the output
 *    of each failed step, then a table of the steps with their times.
 * 4. A step passes when its process exits with 0. The script prints one line for each step as the step ends, then, after
 *    the last step, the output of a passing step only with `--verbose`.
 *
 *   npm run check                           run each step of the check:serial script (`check:parallel` does the same)
 *   npm run check -- --jobs 4               limit the steps that run at once
 *   npm run check -- --verbose              print the output of the steps that pass
 *   npm run check -- --formal               run formal:check even when nothing under formal/ changed
 *   npm run check:parallel -- --group dafny-proofs  run one group of steps: `contract-checks` (all other steps), `dafny-proofs` or `evaluator-time-limit`
 *   npm run check:parallel:self-test        run the self-test
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";

export interface StepResult {
  step: string;
  code: number;
  output: string;
  ms: number;
}

/** Runs one step and gives its result. The default runs `npm run <step>` and keeps the output of the process. */
export type Exec = (step: string) => Promise<StepResult>;

/** The steps that run alone after the other steps. Each one is a time measurement that load can fail. */
export const EXCLUSIVE = ["evaluator:large:check"];

/** The groups that CI runs as separate jobs. `contract-checks` is every other step of the check:serial script. */
export const GROUPS: Record<string, string[]> = {
  "dafny-proofs": ["formal:check"],
  "evaluator-time-limit": EXCLUSIVE,
};

/** The steps of a group, in the order of the check:serial script. The group `contract-checks` holds the steps that no other group holds. */
export function groupSteps(steps: string[], group: string): string[] {
  if (group !== "contract-checks" && GROUPS[group] === undefined) throw new Error(`The group "${group}" is not contract-checks, ${Object.keys(GROUPS).join(" or ")}.`);
  const named = Object.values(GROUPS).flat();
  return steps.filter((step) => (group === "contract-checks" ? !named.includes(step) : GROUPS[group].includes(step)));
}

/** The step that proves the Dafny source. It takes the longest, so a run without `--group` skips it when `formal/` is unchanged. */
export const FORMAL = "formal:check";

/** Whether a changed file is under `formal/`. */
export const inFormal = (file: string): boolean => file.startsWith("formal/");

/**
 * The steps that a run without `--group` starts. `formal:check` runs when `forceFormal` is set, when a changed file is
 * under `formal/`, or when `changed` is `undefined` (git could not say what changed).
 */
export function selectSteps(steps: string[], changed: string[] | undefined, forceFormal: boolean): string[] {
  return forceFormal || changed === undefined || changed.some(inFormal) ? steps : steps.filter((step) => step !== FORMAL);
}

/** The files that differ from the merge base with `origin/main` (or `main`), plus untracked files. `undefined` when git cannot say. */
export function changedFiles(): string[] | undefined {
  const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter((line) => line !== "");
  for (const ref of ["origin/main", "main"]) {
    try {
      const [base] = git("merge-base", "HEAD", ref);
      if (base === undefined) continue;
      return [...git("diff", "--name-only", base), ...git("ls-files", "--others", "--exclude-standard")];
    } catch {
      /* try the next ref */
    }
  }
  return undefined;
}

const STEP = /^npm run ([\w:-]+)$/;

/** The script names of the steps in the `check:serial` script of a package.json text. Throws when a step is not `npm run <name>`. */
export function parseSteps(packageJson: string): string[] {
  const check = (JSON.parse(packageJson) as { scripts?: Record<string, string> }).scripts?.["check:serial"];
  if (check === undefined) throw new Error("package.json has no check:serial script.");
  return check.split("&&").map((part) => {
    const match = STEP.exec(part.trim());
    if (match === null) throw new Error(`The check:serial script has the step "${part.trim()}". Each step is "npm run <script>".`);
    return match[1];
  });
}

/** Runs the steps with at most `jobs` at a time, in the order given. A failure stops the start of new steps. */
export async function runSteps(steps: string[], jobs: number, exec: Exec): Promise<{ results: StepResult[]; skipped: string[] }> {
  const results: StepResult[] = [];
  let next = 0;
  let stopped = false;
  const worker = async () => {
    while (!stopped && next < steps.length) {
      const result = await exec(steps[next++]);
      results.push(result);
      if (result.code !== 0) stopped = true;
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(jobs, steps.length)) }, worker));
  return { results, skipped: steps.slice(next) };
}

/** Runs the steps that are not exclusive with `jobs` at a time, then the exclusive steps one at a time. */
export async function runPhases(steps: string[], jobs: number, exec: Exec, exclusive: string[] = EXCLUSIVE): Promise<{ results: StepResult[]; skipped: string[] }> {
  const first = await runSteps(steps.filter((s) => !exclusive.includes(s)), jobs, exec);
  const alone = steps.filter((s) => exclusive.includes(s));
  if (first.results.some((r) => r.code !== 0)) return { results: first.results, skipped: [...first.skipped, ...alone] };
  const second = await runSteps(alone, 1, exec);
  return { results: [...first.results, ...second.results], skipped: second.skipped };
}

const execNpm: Exec = (step) =>
  new Promise((resolve) => {
    const start = Date.now();
    const child = spawn("npm", ["run", "--silent", step], { stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.stderr.on("data", (chunk: Buffer) => (output += chunk.toString()));
    child.on("error", (error) => resolve({ step, code: 1, output: `${output}${error.message}\n`, ms: Date.now() - start }));
    child.on("close", (code) => resolve({ step, code: code ?? 1, output, ms: Date.now() - start }));
  });

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/** The line for one step that ended: its time, whether it passed, and its name. */
export const resultLine = (r: StepResult): string => `${seconds(r.ms).padStart(7)}  ${r.code === 0 ? "ok  " : "FAIL"}  ${r.step}`;

/** The text of the summary: one line for each step that ran, slowest first, and the steps that did not start. */
export function summary(results: StepResult[], skipped: string[], wallMs: number): string {
  const lines = [...results].sort((a, b) => b.ms - a.ms).map(resultLine);
  for (const step of skipped) lines.push(`${"".padStart(7)}  skip  ${step}`);
  const failed = results.filter((r) => r.code !== 0).length;
  const sum = results.reduce((total, r) => total + r.ms, 0);
  lines.push(
    "",
    `${results.length - failed} passed, ${failed} failed, ${skipped.length} not started. Wall time ${seconds(wallMs)}, the steps add up to ${seconds(sum)}.`,
  );
  return lines.join("\n");
}

async function selfTest(): Promise<number> {
  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  /** An exec that records how many steps run at once, and fails the steps in `failing`. */
  const fake = (failing: string[] = [], ms = 5) => {
    const state = { running: 0, peak: 0, started: [] as string[] };
    const exec: Exec = async (step) => {
      state.started.push(step);
      state.peak = Math.max(state.peak, ++state.running);
      await delay(ms);
      state.running--;
      return { step, code: failing.includes(step) ? 1 : 0, output: `output of ${step}`, ms };
    };
    return { state, exec };
  };
  const steps = ["a", "b", "c", "d", "e", "f"];
  const cases: Array<[string, () => Promise<boolean | string>]> = [
    ["the steps are the commands of the check:serial script, in order", async () =>
      JSON.stringify(parseSteps('{"scripts":{"check:serial":"npm run typecheck && npm run spec-ids:self-test && npm run a-b"}}')) === '["typecheck","spec-ids:self-test","a-b"]'],
    ["a step that is not npm run <script> is an error", async () => {
      for (const check of ["tsc --noEmit && npm run a", "npm run a; npm run b", "npm run a --flag"]) {
        try {
          parseSteps(JSON.stringify({ scripts: { "check:serial": check } }));
          return `no error for ${check}`;
        } catch {
          /* expected */
        }
      }
      return true;
    }],
    ["a package.json without a check:serial script is an error", async () => {
      try {
        parseSteps('{"scripts":{}}');
        return false;
      } catch {
        return true;
      }
    }],
    ["each step runs once, and the steps overlap", async () => {
      const { state, exec } = fake();
      const { results, skipped } = await runSteps(steps, 3, exec);
      return (results.length === 6 && skipped.length === 0 && new Set(state.started).size === 6 && state.peak > 1) || JSON.stringify({ results: results.length, skipped, peak: state.peak });
    }],
    ["no more than the given number of steps run at once", async () => {
      const { state, exec } = fake();
      await runSteps(steps, 2, exec);
      return state.peak === 2 || `peak ${state.peak}`;
    }],
    ["one job runs the steps one at a time, in order", async () => {
      const { state, exec } = fake();
      await runSteps(steps, 1, exec);
      return (state.peak === 1 && state.started.join("") === "abcdef") || JSON.stringify(state);
    }],
    ["a failure stops the start of new steps, and the running steps finish", async () => {
      const { state, exec } = fake(["b"]);
      const { results, skipped } = await runSteps(steps, 2, exec);
      const finished = results.map((r) => r.step);
      return (finished.includes("a") && finished.includes("b") && skipped.length > 0 && state.started.length === finished.length && results.some((r) => r.code !== 0)) || JSON.stringify({ finished, skipped });
    }],
    ["a failed step keeps its output and the summary names it", async () => {
      const { exec } = fake(["c"]);
      const { results, skipped } = await runSteps(steps, 1, exec);
      const text = summary(results, skipped, 10);
      const failed = results.find((r) => r.code !== 0);
      return (failed?.output === "output of c" && /FAIL\s+c/.test(text) && /skip\s+d/.test(text) && text.includes("2 passed, 1 failed, 3 not started")) || text;
    }],
    ["more jobs than steps is allowed, and zero jobs runs one at a time", async () => {
      const wide = fake();
      const one = fake();
      const a = await runSteps(steps, 99, wide.exec);
      const b = await runSteps(steps, 0, one.exec);
      return (a.results.length === 6 && b.results.length === 6 && one.state.peak === 1) || JSON.stringify([a.results.length, b.results.length, one.state.peak]);
    }],
    ["an exclusive step starts after the other steps finish and runs alone", async () => {
      const { state, exec } = fake();
      const { results } = await runPhases(steps, 4, exec, ["a", "c"]);
      const order = state.started.join("");
      return (results.length === 6 && order.endsWith("ac") && state.peak > 1 && !order.slice(0, 4).includes("a")) || JSON.stringify({ order, peak: state.peak });
    }],
    ["a failure before the exclusive steps skips them", async () => {
      const { exec } = fake(["b"]);
      const { results, skipped } = await runPhases(steps, 4, exec, ["e", "f"]);
      return (!results.some((r) => ["e", "f"].includes(r.step)) && skipped.includes("e") && skipped.includes("f")) || JSON.stringify({ skipped });
    }],
    ["each step of the check:serial script is in exactly one group", async () => {
      const list = parseSteps(fs.readFileSync("package.json", "utf8"));
      const groups = ["contract-checks", ...Object.keys(GROUPS)];
      const counts = list.map((step) => groups.filter((g) => groupSteps(list, g).includes(step)).length);
      const empty = groups.filter((g) => groupSteps(list, g).length === 0);
      return (counts.every((n) => n === 1) && empty.length === 0) || JSON.stringify({ counts, empty });
    }],
    ["a group keeps the order of the check:serial script, and an unknown group is an error", async () => {
      const ordered = groupSteps(["x", "formal:check", "y", "evaluator:large:check"], "contract-checks").join("") === "xy";
      try {
        groupSteps(["x"], "other");
        return false;
      } catch {
        return ordered;
      }
    }],
    ["formal:check is left out only when git names changed files and none is under formal/", async () => {
      const all = ["a", FORMAL, "b"];
      const left = (changed: string[] | undefined, force = false) => selectSteps(all, changed, force).join("");
      const out = [
        left(["scripts/x.ts", "docs/formal/y.md", "evaluator/go/z.go"]) === "ab",
        left([]) === "ab",
        left(["formal/dafny/Impl.dfy"]) === `a${FORMAL}b`,
        left(["scripts/x.ts"], true) === `a${FORMAL}b`,
        left(undefined) === `a${FORMAL}b`,
      ];
      return out.every(Boolean) || JSON.stringify(out);
    }],
    ["the line of a step that ended names the step, its result and its time", async () => {
      const ok = resultLine({ step: "a:b", code: 0, output: "", ms: 12345 });
      const bad = resultLine({ step: "c", code: 2, output: "", ms: 400 });
      return (ok.trim() === "12.3s  ok    a:b" && bad.trim() === "0.4s  FAIL  c") || JSON.stringify({ ok, bad });
    }],
    ["each exclusive step is a step of the check:serial script", async () => {
      const list = parseSteps(fs.readFileSync("package.json", "utf8"));
      const missing = EXCLUSIVE.filter((s) => !list.includes(s));
      return missing.length === 0 || JSON.stringify(missing);
    }],
    ["the check:serial script of this repository is a list of npm run steps that names no step twice and neither check nor check:parallel", async () => {
      const list = parseSteps(fs.readFileSync("package.json", "utf8"));
      const scripts = (JSON.parse(fs.readFileSync("package.json", "utf8")) as { scripts: Record<string, string> }).scripts;
      const missing = list.filter((s) => scripts[s] === undefined);
      const repeated = list.filter((s, i) => list.indexOf(s) !== i);
      return (list.length > 0 && missing.length === 0 && repeated.length === 0 && !list.includes("check") && !list.includes("check:parallel")) || JSON.stringify({ missing, repeated });
    }],
  ];
  let failed = 0;
  for (const [name, fn] of cases) {
    let out: boolean | string;
    try {
      out = await fn();
    } catch (error) {
      out = `threw ${(error as Error).message}`;
    }
    const ok = out === true;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

async function main(args: string[]): Promise<number> {
  const at = args.indexOf("--jobs");
  const jobs = at >= 0 ? Number(args[at + 1]) : os.availableParallelism();
  if (!Number.isInteger(jobs) || jobs < 1) {
    console.error("--jobs needs a whole number of 1 or more.");
    return 1;
  }
  let steps = parseSteps(fs.readFileSync("package.json", "utf8"));
  const group = args.indexOf("--group");
  if (group >= 0) {
    try {
      steps = groupSteps(steps, args[group + 1] ?? "");
    } catch (error) {
      console.error((error as Error).message);
      return 1;
    }
  } else {
    const selected = selectSteps(steps, changedFiles(), args.includes("--formal") || process.env.CI !== undefined);
    if (selected.length < steps.length) console.log(`${FORMAL} not run: no file under formal/ differs from main. Add --formal to run it.`);
    steps = selected;
  }
  const start = Date.now();
  const { results, skipped } = await runPhases(steps, jobs, async (step) => {
    const result = await execNpm(step);
    console.log(resultLine(result));
    return result;
  });
  const verbose = args.includes("--verbose");
  for (const r of results) {
    if (r.code !== 0 || verbose) console.log(`\n===== ${r.code === 0 ? "ok" : "FAIL"}: npm run ${r.step} =====\n${r.output.trimEnd()}`);
  }
  console.log(`\n${summary(results, skipped, Date.now() - start)}`);
  return results.some((r) => r.code !== 0) ? 1 : 0;
}

process.exit(process.argv.includes("--self-test") ? await selfTest() : await main(process.argv.slice(2)));
