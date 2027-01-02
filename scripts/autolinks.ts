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
 * Creates the GitHub autolinks that turn an identifier of the ledger in an issue, a pull request or a commit message
 * into a link to the identifier URL of the published site (openspec/specs/spec-site). A text such as `BMB-001` then
 * links to `https://cairn-proofs.github.io/oscal-bindings-specs/?id=BMB-001`.
 *
 * 1. The script reads the prefixes of openspec/spec-ids.yaml. Each prefix `P` gets one autolink with the key prefix
 *    `P-`, the URL template `https://cairn-proofs.github.io/oscal-bindings-specs/?id=P-<num>` and `is_alphanumeric`
 *    `false`. A numeric autolink matches digits only, so `CLI-only` gets no link, and `BMB-001.02` links `BMB-001`.
 *    The identifier URL accepts the leading zeros of the number (spec-site SITE-002).
 * 2. Without `--apply`, the script prints the autolinks and makes no network call. The GitHub API lists the autolinks
 *    of a repository for an administrator only.
 * 3. With `--apply`, the script reads the autolinks of the repository with `gh`. An autolink with the same key prefix,
 *    the same template and `is_alphanumeric` `false` is in place. One with the same key prefix and another template or
 *    kind is a conflict. The script reports each conflict and exits with 1 before it creates any autolink. It never
 *    changes or deletes an autolink. It creates each missing autolink, and prints each one as it is created.
 * 4. A failure of `gh`, for example HTTP 403 without administrator permission, stops the script with exit code 1 and the
 *    message of `gh`. The autolinks that exist stay. A second run creates only the missing ones.
 * 5. `--repo <owner/name>` names the repository. The default is cairn-proofs/oscal-bindings-specs. An unknown option or
 *    a repository name that does not match `^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$` is an error with exit code 2.
 *
 *   npm run autolinks                      print the autolinks
 *   npm run autolinks -- --apply           create the missing autolinks of the default repository
 *   npm run autolinks -- --repo o/r --apply
 *   npm run autolinks:self-test            run the self-test on in-memory inputs and a fake `gh`
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { LEDGER, parseLedger } from "@cairn-proofs/spec-ids";

/** The repository of the contract store. */
export const DEFAULT_REPO = "cairn-proofs/oscal-bindings-specs";

/** The identifier URL of the published site. A key `P-` followed by a number links to this URL with the key. */
export const SITE_URL = "https://cairn-proofs.github.io/oscal-bindings-specs/";

const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** An autolink in the form of the GitHub API. */
export interface Autolink {
  key_prefix: string;
  url_template: string;
  is_alphanumeric: boolean;
}

/** Runs `gh` with the arguments `args` and returns its standard output. It throws when `gh` fails. */
export type Gh = (args: string[]) => string;

/** The autolink that the ledger prefix `prefix` needs. */
export const autolinkFor = (prefix: string): Autolink => ({
  key_prefix: `${prefix}-`,
  url_template: `${SITE_URL}?id=${prefix}-<num>`,
  is_alphanumeric: false,
});

/**
 * What to create, and what conflicts, for the prefixes `prefixes` given the autolinks `existing`. An existing autolink
 * with the same key prefix, the same template and the same kind is in place. One with the same key prefix and another
 * template or kind is a conflict, and the script changes no autolink.
 */
export function plan(prefixes: readonly string[], existing: readonly Autolink[]): { create: Autolink[]; conflicts: string[] } {
  const create: Autolink[] = [];
  const conflicts: string[] = [];
  for (const prefix of prefixes) {
    const wanted = autolinkFor(prefix);
    const found = existing.filter((a) => a.key_prefix === wanted.key_prefix);
    if (found.length === 0) create.push(wanted);
    else if (!found.some((a) => a.url_template === wanted.url_template && a.is_alphanumeric === wanted.is_alphanumeric)) {
      const have = found.map((a) => `${a.url_template} (is_alphanumeric ${a.is_alphanumeric})`).join(", ");
      conflicts.push(`the autolink ${wanted.key_prefix} exists with ${have}, and this script wants ${wanted.url_template} (is_alphanumeric false).`);
    }
  }
  return { create, conflicts };
}

/** The ledger prefixes of `text`, in the order of the file, or the failures that stop the script. */
export function readPrefixes(text: string | undefined): { prefixes: string[]; failures: string[] } {
  const failures: string[] = [];
  const ledger = parseLedger(text, failures);
  return { prefixes: ledger ? [...ledger.prefixes.keys()] : [], failures };
}

/** The options of the command line, or the text of the error that names the problem. */
export function parseOptions(args: string[]): { repo: string; apply: boolean } | string {
  let repo = DEFAULT_REPO;
  let apply = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--apply") apply = true;
    else if (args[i] === "--repo") {
      const value = args[++i];
      if (value === undefined || !REPO.test(value)) return `--repo needs a value of the form owner/name, not ${JSON.stringify(value)}`;
      repo = value;
    } else return `unknown option ${args[i]}`;
  }
  return { repo, apply };
}

/** One line for an autolink. */
const line = (a: Autolink) => `${a.key_prefix.padEnd(6)} ${a.url_template}`;

/**
 * Runs the script for the prefixes `prefixes`. Returns the exit code. `out` and `err` take a line each. `gh` is called
 * only with `apply`.
 */
export function run(
  options: { repo: string; apply: boolean },
  prefixes: readonly string[],
  gh: Gh,
  out: (text: string) => void,
  err: (text: string) => void,
): number {
  if (!options.apply) {
    for (const prefix of prefixes) out(line(autolinkFor(prefix)));
    out(`${prefixes.length} autolink(s). Add --apply to create the missing ones in ${options.repo}.`);
    return 0;
  }
  try {
    const listing = gh(["api", "--paginate", `repos/${options.repo}/autolinks`, "--jq", ".[] | {key_prefix, url_template, is_alphanumeric}"]);
    const existing = listing
      .split("\n")
      .filter((l) => l.trim() !== "")
      .map((l) => JSON.parse(l) as Autolink);
    const { create, conflicts } = plan(prefixes, existing);
    if (conflicts.length > 0) {
      for (const conflict of conflicts) err(conflict);
      err("No autolink was created.");
      return 1;
    }
    for (const autolink of create) {
      gh([
        "api",
        "--method",
        "POST",
        `repos/${options.repo}/autolinks`,
        "-f",
        `key_prefix=${autolink.key_prefix}`,
        "-f",
        `url_template=${autolink.url_template}`,
        "-F",
        "is_alphanumeric=false",
      ]);
      out(`created ${line(autolink)}`);
    }
    out(`${create.length} created, ${prefixes.length - create.length} in place.`);
    return 0;
  } catch (error) {
    const failure = error as { stderr?: Buffer | string; message?: string };
    err(`gh failed: ${(failure.stderr ? failure.stderr.toString().trim() : "") || failure.message}`);
    return 1;
  }
}

/** The real `gh`. It passes the arguments without a shell. */
const realGh: Gh = (args) => execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

/** Runs the self-test cases and prints one line for each. Returns the process exit code. */
function selfTest(): number {
  let failed = 0;
  const check = (name: string, run: () => true | string) => {
    let outcome: true | string;
    try {
      outcome = run();
    } catch (error) {
      outcome = `threw ${(error as Error).message}`;
    }
    if (outcome !== true) failed++;
    console.log(`${outcome === true ? "PASS" : "FAIL"}  ${name}${outcome === true ? "" : `\n      ${outcome}`}`);
  };
  const same = (actual: unknown, expected: unknown): true | string =>
    JSON.stringify(actual) === JSON.stringify(expected) || `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`;

  const prefixes = ["BMB", "SITE"];
  const bmb = autolinkFor("BMB");
  const site = autolinkFor("SITE");
  // A fake `gh` that holds a list of autolinks, and fails on the call number `failAt` (counted from 0), if given.
  const fake = (existing: Autolink[], failAt?: number) => {
    const calls: string[][] = [];
    const gh: Gh = (args) => {
      if (failAt !== undefined && calls.length === failAt) {
        calls.push(args);
        throw Object.assign(new Error("Command failed"), { stderr: "gh: Must have admin rights to Repository. (HTTP 403)" });
      }
      calls.push(args);
      return args.includes("POST") ? "{}" : existing.map((a) => JSON.stringify(a)).join("\n");
    };
    return { gh, calls };
  };
  const capture = () => {
    const out: string[] = [];
    const err: string[] = [];
    return { out, err, o: (t: string) => out.push(t), e: (t: string) => err.push(t) };
  };

  console.log("## the plan");
  check("an autolink is numeric, with the key prefix and the identifier URL", () =>
    same(bmb, { key_prefix: "BMB-", url_template: `${SITE_URL}?id=BMB-<num>`, is_alphanumeric: false }));
  check("a repository with no autolinks gets one for each prefix", () => same(plan(prefixes, []), { create: [bmb, site], conflicts: [] }));
  check("autolinks that are in place are not created again", () => same(plan(prefixes, [bmb, site]), { create: [], conflicts: [] }));
  check("only the missing autolinks are created", () => same(plan(prefixes, [bmb]), { create: [site], conflicts: [] }));
  check("a different template is a conflict, and so is a different kind", () => {
    const other = plan(prefixes, [{ ...bmb, url_template: "https://example.test/?id=BMB-<num>" }, { ...site, is_alphanumeric: true }]);
    return same([other.create, other.conflicts.length, other.conflicts[0].includes("BMB-"), other.conflicts[1].includes("SITE-")], [[], 2, true, true]);
  });
  check("an unrelated autolink is left alone", () =>
    same(plan(["BMB"], [{ key_prefix: "JIRA-", url_template: "https://example.test/<num>", is_alphanumeric: false }]), { create: [bmb], conflicts: [] }));

  console.log("\n## the ledger and the options");
  check("the prefixes are the keys of the ledger, in the order of the file", () =>
    same(
      readPrefixes("prefixes:\n  BMB:\n    capability: backmatter-builders\n    next: 6\n  SITE:\n    capability: spec-site\n    next: 6\n").prefixes,
      ["BMB", "SITE"],
    ));
  check("a missing ledger fails", () => same(readPrefixes(undefined).failures.length, 1));
  check("the repository ledger gives one autolink for each prefix", () => {
    const { prefixes: own, failures } = readPrefixes(fs.readFileSync(path.join(process.cwd(), LEDGER), "utf8"));
    return same([failures, own.length > 0 && new Set(own).size === own.length], [[], true]);
  });
  check("the options are read, and a bad option is an error", () =>
    same(
      [
        parseOptions([]),
        parseOptions(["--apply", "--repo", "o/r.x-y_z"]),
        typeof parseOptions(["--repo"]),
        typeof parseOptions(["--repo", "o/r/s"]),
        typeof parseOptions(["--repo", "o r"]),
        typeof parseOptions(["--force"]),
      ],
      [{ repo: DEFAULT_REPO, apply: false }, { repo: "o/r.x-y_z", apply: true }, "string", "string", "string", "string"],
    ));

  console.log("\n## the run");
  check("without --apply the script prints each autolink and makes no call of gh", () => {
    const f = fake([]);
    const c = capture();
    const code = run({ repo: DEFAULT_REPO, apply: false }, prefixes, f.gh, c.o, c.e);
    return same([code, f.calls.length, c.out.length, c.out[0].includes("BMB-")], [0, 0, 3, true]);
  });
  check("with --apply the script creates the missing autolinks and says so", () => {
    const f = fake([bmb]);
    const c = capture();
    const code = run({ repo: "o/r", apply: true }, prefixes, f.gh, c.o, c.e);
    const post = f.calls[1];
    return same(
      [code, f.calls.length, post.includes("repos/o/r/autolinks"), post.includes("key_prefix=SITE-"), post.includes("is_alphanumeric=false"), c.out.length],
      [0, 2, true, true, true, 2],
    );
  });
  check("with all autolinks in place the script creates nothing", () => {
    const f = fake([bmb, site]);
    const c = capture();
    return same([run({ repo: "o/r", apply: true }, prefixes, f.gh, c.o, c.e), f.calls.length], [0, 1]);
  });
  check("a conflict is reported before any autolink is created", () => {
    const f = fake([{ ...site, url_template: "https://example.test/?id=SITE-<num>" }]);
    const c = capture();
    const code = run({ repo: "o/r", apply: true }, prefixes, f.gh, c.o, c.e);
    return same([code, f.calls.length, c.err.length, f.calls.some((a) => a.includes("POST"))], [1, 1, 2, false]);
  });
  check("a failure of gh stops the script with the message of gh and keeps the report of the autolinks created", () => {
    const f = fake([], 2);
    const c = capture();
    const code = run({ repo: "o/r", apply: true }, ["BMB", "FAC", "SITE"], f.gh, c.o, c.e);
    return same([code, c.out.length, c.out[0].includes("BMB-"), c.err[0].includes("HTTP 403"), f.calls.length], [1, 1, true, true, 3]);
  });

  console.log(failed ? `\n${failed} FAILED` : "\nall autolinks scenarios pass");
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "autolinks.ts") {
  if (process.argv.includes("--self-test")) {
    process.exit(selfTest());
  }
  const options = parseOptions(process.argv.slice(2));
  if (typeof options === "string") {
    console.error(`autolinks: ${options}`);
    process.exit(2);
  }
  const ledger = path.join(process.cwd(), LEDGER);
  const { prefixes, failures } = readPrefixes(fs.existsSync(ledger) ? fs.readFileSync(ledger, "utf8") : undefined);
  if (failures.length > 0) {
    for (const failure of failures) console.error(`autolinks: ${failure}`);
    process.exit(1);
  }
  process.exit(run(options, prefixes, realGh, (t) => console.log(t), (t) => console.error(t)));
}
