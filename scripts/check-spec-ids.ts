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
 * Checks the requirement and scenario identifiers in the main specs against the rules in
 * openspec/config.yaml and the ledger openspec/spec-ids.yaml. Each failure starts with the name of
 * the rule that failed, such as [prefix] or [vanished-scenario]. Exits 1 when any check fails.
 *
 *   npm run spec-ids             check the repository
 *   npm run spec-ids:self-test   run the rule scenarios on in-memory corpora
 *
 * SPEC_IDS_BASE names the git ref whose scenario identifiers must not vanish (default HEAD). CI sets
 * it to the pull request's target branch.
 *
 * scripts/binding-check.ts imports checkSpecIds() and passes the specs of the pinned store, so that the same rules
 * check the specs of a binding (openspec/specs/binding-surface, STO-056).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  checkSpecIds as checkIdentifierRules,
  citations,
  type Files,
  isRetired,
  LEDGER,
  parseLedger,
  parseSpecs,
  readBase,
  readRepository,
  SPEC_PATH,
} from "@cairn-proofs/spec-ids";

import { parseStoreLedger, type StoreLedger } from "./spec-ids.js";

/** The identifiers of a contract store, for a check of the specs of a binding. */
export interface StoreSpecs {
  ledger: StoreLedger;
  /** Canonical identifiers of every requirement and scenario heading in the main specs of the contract store. */
  live: Set<string>;
}

/** The ledger and the live identifiers of a contract store, from its openspec/spec-ids.yaml and openspec/specs/. */
export function storeSpecs(files: Files, failures: string[]): StoreSpecs | undefined {
  const ledgerFailures: string[] = [];
  const ledger = parseStoreLedger(files[LEDGER], ledgerFailures);
  failures.push(...ledgerFailures.map((f) => f.replace(/^\[ledger\] /, "[store] ")));
  if (!ledger) return undefined;
  return { ledger, live: new Set(parseSpecs(files).flatMap((heading) => heading.id ?? [])) };
}

/**
 * Runs the identifier rules of the library and the rules of the contract store. `files` holds openspec/ and docs/;
 * `base` the main specs at the base ref. `store`, when present, holds the contract store of a binding: then `files`
 * are the files of the binding.
 */
export function checkSpecIds(files: Files, base: Files | Error, store?: StoreSpecs): string[] {
  const failures = checkIdentifierRules(files, base);

  // The ledger of the contract store needs `implemented-by` in each prefix entry (STO-061).
  if (!store) {
    const ledgerFailures: string[] = [];
    parseStoreLedger(files[LEDGER], ledgerFailures);
    failures.push(...ledgerFailures.filter((failure) => !failures.includes(failure)));
    return failures;
  }

  // contract-store-prefix: a prefix of a binding is never a prefix of its contract store (SRF-010).
  const ledger = parseLedger(files[LEDGER], []);
  for (const prefix of ledger?.prefixes.keys() ?? []) {
    if (store.ledger.prefixes.has(prefix)) {
      failures.push(`[contract-store-prefix] prefix ${prefix} of ${LEDGER} is a prefix of the contract store.`);
    }
  }

  // A citation with a contract store prefix resolves in the pinned store, and names a requirement that a binding
  // implements (STO-056). A prefix of the binding itself is the job of the library.
  for (const { file, line, id, cited } of citations(files)) {
    const prefix = id.split("-")[0];
    const entry = store.ledger.prefixes.get(prefix);
    if (!entry || ledger?.prefixes.has(prefix)) continue;
    if (entry.implementedBy !== "binding") {
      failures.push(`[citation] ${file}:${line}: citation [${cited}] names a requirement that the contract store implements.`);
    } else if (!store.live.has(id) && !isRetired(store.ledger, id)) {
      failures.push(`[citation] ${file}:${line}: citation [${cited}] is neither live nor retired in the contract store.`);
    }
  }

  return failures;
}

function selfTest(): number {
  const spec = (cap: string, body: string) => `# ${cap} Specification\n\n## Purpose\nTest.\n\n## Requirements\n\n${body}`;
  const req = (id: string, title: string, scenarios: string[]) =>
    `### Requirement: ${id} ${title}\n\nText.\n\n` +
    scenarios.map((s) => `#### Scenario: ${s}\n\n- **WHEN** x\n- **THEN** y\n\n`).join("");
  const sidBody = [
    req("WID-001", "One widget key", ["WID-001.01 Missing key"]),
    req("WID-002", "Widget key form", ["WID-002.01 Valid key", "WID-002.02 Uppercase letters"]),
    req("WID-003", "Unique widget keys", ["WID-003.01 Duplicate key"]),
    req("WID-004", "Widget size", ["WID-004.01 Zero size"]),
    req("WID-005", "One widget per type", ["WID-005.01 Shared type"]),
    req("WID-006", "Widget key of a part", ["WID-006.01 Key on a part"]),
  ].join("");
  const ledger = (extra = "", retired = "[]") =>
    `prefixes:\n  WID:\n    capability: widget-parsing\n    next: 7\n    implemented-by: binding\n  OUT:\n    capability: widget-output\n    next: 2\n    implemented-by: binding\n${extra}retired: ${retired}\n`;
  const fixture = () => {
    const files: Files = {
      [LEDGER]: ledger(),
      "openspec/specs/widget-parsing/spec.md": spec("widget-parsing", sidBody),
      "openspec/specs/widget-output/spec.md": spec(
        "widget-output",
        req("OUT-001", "Widget output resolves", ["OUT-001.01 Same widget"]).replace(
          "Text.",
          "The widget key follows [WID-002].",
        ),
      ),
      "docs/guide.md":
        "See [the key form](../openspec/specs/widget-parsing/spec.md#requirement-wid-002-widget-key-form).\n",
    };
    const base: Files = Object.fromEntries(Object.entries(files).filter(([file]) => SPEC_PATH.test(file)));
    return { files, base };
  };
  let failed = 0;
  /** `expect` null: zero failures. Otherwise some failure starts with `[rule]` and contains `needle`. */
  const scenario = (
    name: string,
    mutate: (f: { files: Files; base: Files }) => void,
    expect: { rule: string; needle: string } | null,
  ) => {
    const f = fixture();
    mutate(f);
    const out = checkSpecIds(f.files, f.base);
    const ok =
      expect === null
        ? out.length === 0
        : out.some((line) => line.startsWith(`[${expect.rule}]`) && line.includes(expect.needle));
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(out)}`}`);
  };

  console.log("## spec-ids of the contract store");
  scenario("baseline has zero failures", () => {}, null);
  scenario(
    "STO-061.01 a prefix entry without implemented-by fails and names the prefix",
    (f) => (f.files[LEDGER] = f.files[LEDGER].replace("    next: 2\n    implemented-by: binding\n", "    next: 2\n")),
    { rule: "ledger", needle: 'prefix entry "OUT" needs implemented-by' },
  );
  scenario(
    "STO-061.02 a new capability without implemented-by fails",
    (f) => {
      f.files["openspec/specs/widget-rules/spec.md"] = spec("widget-rules", req("RWD-001", "Rule", ["RWD-001.01 Example"]));
      f.files[LEDGER] = ledger("  RWD:\n    capability: widget-rules\n    next: 2\n");
    },
    { rule: "ledger", needle: 'prefix entry "RWD" needs implemented-by' },
  );
  scenario(
    "STO-061: a value other than binding or contract-store fails",
    (f) => (f.files[LEDGER] = f.files[LEDGER].replace("implemented-by: binding", "implemented-by: both")),
    { rule: "ledger", needle: 'prefix entry "WID" needs implemented-by' },
  );

  // Binding specs checked against a contract store (SRF-010, STO-056). The contract store is this repository.
  console.log("\n## spec-ids of a binding");
  const store = storeSpecs(readRepository(process.cwd(), [LEDGER]), []);
  if (!store) throw new Error("cannot read the contract store specs of this repository");
  const API = "openspec/specs/python-api/spec.md";
  const bindingLedger = (extra = "") =>
    `prefixes:\n  PYB:\n    capability: python-api\n    next: 2\n${extra}retired: []\n`;
  const bindingFixture = (): Files => ({
    [LEDGER]: bindingLedger(),
    [API]: spec("python-api", req("PYB-001", "Parse with a callback", ["PYB-001.01 Callback gets the result"])),
  });
  const bindingScenario = (
    name: string,
    mutate: (files: Files) => void,
    expect: { rule: string; needle: string } | null,
  ) => {
    const files = bindingFixture();
    mutate(files);
    const out = checkSpecIds(files, {}, store);
    const ok =
      expect === null
        ? out.length === 0
        : out.some((line) => line.startsWith(`[${expect.rule}]`) && line.includes(expect.needle));
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(out)}`}`);
  };
  const storePrefix = (files: Files) =>
    (files[LEDGER] = bindingLedger("  PRS:\n    capability: python-parse\n    next: 1\n"));
  bindingScenario("SRF-010.01 a binding ledger with the contract store prefix PRS fails", storePrefix, {
    rule: "contract-store-prefix",
    needle: "prefix PRS",
  });
  bindingScenario("SRF-010.02 the binding prefix PYB, which the contract store does not hold, passes", () => {}, null);
  bindingScenario("STO-056.01 the binding checker fails and names the contract store prefix PRS", storePrefix, {
    rule: "contract-store-prefix",
    needle: "prefix PRS of openspec/spec-ids.yaml is a prefix of the contract store",
  });
  bindingScenario(
    "STO-056.02 citations of the contract store identifiers PRS-001 and PRS-001.01 resolve",
    (files) => (files[API] = files[API].replace("Text.", "Wraps [PRS-001] and meets [PRS-001.01].")),
    null,
  );
  bindingScenario(
    "STO-056.03 a citation of the unknown contract store identifier PRS-999 fails",
    (files) => (files[API] = files[API].replace("Text.", "Wraps [PRS-999].")),
    { rule: "citation", needle: "citation [PRS-999] is neither live nor retired in the contract store" },
  );
  bindingScenario(
    "STO-056.04 a binding heading at or above next of its ledger fails",
    (files) => (files[API] += req("PYB-002", "Too far", ["PYB-002.01 Example"])),
    { rule: "next", needle: '"PYB-002 Too far"' },
  );
  bindingScenario(
    "STO-056.05 a citation of the requirement STO-053, which the contract store implements, fails",
    (files) => (files[API] = files[API].replace("Text.", "Wraps [STO-053].")),
    { rule: "citation", needle: "citation [STO-053] names a requirement that the contract store implements" },
  );
  bindingScenario(
    "STO-056: a citation of a retired identifier of a contract store capability fails",
    (files) => (files[API] = files[API].replace("Text.", "Wraps [MDL-004].")),
    { rule: "citation", needle: "citation [MDL-004] names a requirement that the contract store implements" },
  );
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "spec-ids-"));
    try {
      execFileSync("git", ["init", "-q", dir]);
      const base = readBase(dir, "HEAD");
      const ok = !(base instanceof Error) && Object.keys(base).length === 0 && checkSpecIds(bindingFixture(), base, store).length === 0;
      if (!ok) failed++;
      console.log(`${ok ? "PASS" : "FAIL"}  vanished-scenario: a repository with no commit has no base specs${ok ? "" : `\n      ${JSON.stringify(base)}`}`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  console.log(failed ? `\n${failed} FAILED` : "\nall spec-ids scenarios pass");
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "check-spec-ids.ts") {
  if (process.argv.includes("--self-test")) {
    process.exit(selfTest());
  } else {
    const root = process.cwd();
    const ref = process.env.SPEC_IDS_BASE || "HEAD";
    const failures = checkSpecIds(readRepository(root, [LEDGER]), readBase(root, ref));
    for (const failure of failures) console.error(failure);
    console.log(failures.length ? `\n${failures.length} spec identifier failure(s)` : "spec identifiers: ok");
    process.exit(failures.length ? 1 : 0);
  }
}
