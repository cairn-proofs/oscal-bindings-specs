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
  anchors,
  type Files,
  LINK,
  proseLines,
  readRepository,
  REQUIREMENT,
  SPEC_PATH,
  withoutCode,
} from "./spec-markdown.js";
import {
  canonical,
  CITATION,
  type Heading,
  isRetired,
  type Ledger,
  LEDGER,
  parseLedger,
  parseSpec,
  render,
  REQUIREMENT_ID,
} from "./spec-ids.js";

/** The identifiers of a contract store, for a check of the specs of a binding. */
export interface StoreSpecs {
  ledger: Ledger;
  /** Canonical identifiers of every requirement and scenario heading in the main specs of the contract store. */
  live: Set<string>;
}

/** The ledger and the live identifiers of a contract store, from its openspec/spec-ids.yaml and openspec/specs/. */
export function storeSpecs(files: Files, failures: string[]): StoreSpecs | undefined {
  const ledgerFailures: string[] = [];
  const ledger = parseLedger(files[LEDGER], ledgerFailures, true);
  failures.push(...ledgerFailures.map((f) => f.replace(/^\[ledger\] /, "[store] ")));
  if (!ledger) return undefined;
  const live = new Set<string>();
  for (const [file, text] of Object.entries(files)) {
    if (!SPEC_PATH.test(file)) continue;
    for (const heading of parseSpec(file, text).headings) if (heading.id) live.add(heading.id);
  }
  return { ledger, live };
}

/**
 * Runs every spec-ids check. `files` holds openspec/ and docs/; `base` the main specs at the base ref. `store`, when
 * present, holds the contract store of a binding: then `files` are the files of the binding.
 */
export function checkSpecIds(files: Files, base: Files | Error, store?: StoreSpecs): string[] {
  const failures: string[] = [];

  // Main specs only: openspec/specs/<capability>/spec.md (scope).
  const specs = Object.keys(files)
    .filter((file) => SPEC_PATH.test(file))
    .sort();
  const headings: Heading[] = [];
  for (const file of specs) {
    const parsed = parseSpec(file, files[file]);
    headings.push(...parsed.headings);
    failures.push(...parsed.bad);
  }
  const identified = headings.filter((heading) => heading.id !== undefined);
  const live = new Map<string, Heading[]>();
  for (const heading of identified) live.set(heading.id!, [...(live.get(heading.id!) ?? []), heading]);

  // duplicate-id: one heading per identifier.
  for (const [id, owners] of live) {
    if (owners.length > 1) {
      failures.push(
        `[duplicate-id] ${render(id)} is on ${owners.length} headings: ${owners.map((h) => `${h.file} "${h.text}"`).join(", ")}.`,
      );
    }
  }

  // The ledger of the contract store needs `implemented-by` in each prefix entry (STO-061).
  const ledger = parseLedger(files[LEDGER], failures, store === undefined);

  // contract-store-prefix: a prefix of a binding is never a prefix of its contract store (SRF-010).
  if (ledger && store) {
    for (const prefix of ledger.prefixes.keys()) {
      if (store.ledger.prefixes.has(prefix)) {
        failures.push(`[contract-store-prefix] prefix ${prefix} of ${LEDGER} is a prefix of the contract store.`);
      }
    }
  }

  if (ledger) {
    // prefix: one prefix per capability, one capability per prefix, and matching headings.
    const prefixOf = new Map<string, string[]>();
    for (const [prefix, { capability }] of ledger.prefixes) {
      prefixOf.set(capability, [...(prefixOf.get(capability) ?? []), prefix]);
    }
    for (const [capability, prefixes] of prefixOf) {
      if (prefixes.length > 1) {
        failures.push(`[prefix] capability ${capability} has ${prefixes.length} prefixes: ${prefixes.join(", ")}.`);
      }
    }
    for (const file of specs) {
      const capability = SPEC_PATH.exec(file)![1];
      const prefixes = prefixOf.get(capability) ?? [];
      if (prefixes.length === 0) {
        failures.push(`[prefix] capability ${capability} has no prefix in ${LEDGER}.`);
        continue;
      }
      for (const heading of identified.filter((h) => h.file === file && !prefixes.includes(h.prefix!))) {
        failures.push(
          `[prefix] ${file}: heading "${heading.text}" uses ${heading.prefix}, not the prefix ${prefixes[0]} of ${capability}.`,
        );
      }
    }

    // next and missing-id: requirement numbers are allocated forward and never vanish.
    for (const heading of identified.filter((h) => h.kind === "requirement")) {
      const entry = ledger.prefixes.get(heading.prefix!);
      const number = Number(heading.id!.split("-")[1]);
      if (entry && number >= entry.next) {
        failures.push(
          `[next] ${heading.file}: heading "${heading.text}" is at or above next (${entry.next}) for ${heading.prefix}.`,
        );
      }
    }
    for (const [prefix, { next }] of ledger.prefixes) {
      for (let number = 1; number < next; number++) {
        const id = `${prefix}-${number}`;
        if (!live.has(id) && !ledger.retired.has(id)) {
          failures.push(`[missing-id] ${render(id)} is neither live nor retired.`);
        }
      }
    }

    // vanished-scenario: scenario identifiers at the base ref never vanish.
    if (base instanceof Error) {
      failures.push(`[vanished-scenario] cannot read the main specs at the base ref: ${base.message}`);
    } else {
      const before = new Set<string>();
      for (const [file, text] of Object.entries(base)) {
        if (!SPEC_PATH.test(file)) continue;
        for (const heading of parseSpec(file, text).headings) {
          if (heading.kind === "scenario" && heading.id) before.add(heading.id);
        }
      }
      for (const id of [...before].sort()) {
        if (!live.has(id) && !isRetired(ledger, id)) {
          failures.push(`[vanished-scenario] ${render(id)} is in the base specs and is neither live nor retired.`);
        }
      }
    }

    // retired-reuse and replaced-by: retired identifiers stay retired, and relocations point to live ones.
    for (const [id, { replacedBy }] of ledger.retired) {
      for (const heading of live.get(id) ?? []) {
        failures.push(`[retired-reuse] ${heading.file}: heading "${heading.text}" uses the retired identifier ${render(id)}.`);
      }
      if (replacedBy !== undefined && !live.has(replacedBy)) {
        failures.push(`[replaced-by] retired ${render(id)} has replaced_by ${render(replacedBy)}, which is not live.`);
      }
    }
  }

  // citation and link: citations and spec links in openspec/specs/ and docs/ resolve.
  const sources = Object.keys(files)
    .filter((file) => file.endsWith(".md") && (file.startsWith("openspec/specs/") || file.startsWith("docs/")))
    .sort();
  const anchorCache = new Map<string, Set<string>>();
  for (const file of sources) {
    for (const [lineNo, raw] of proseLines(files[file])) {
      const line = withoutCode(raw);
      for (const [, cited] of line.matchAll(CITATION)) {
        const key = canonical(cited)!;
        const prefix = key.split("-")[0];
        // Only ledger prefixes make a citation. [CM-8] is a NIST control, not a spec identifier.
        if (ledger?.prefixes.has(prefix)) {
          if (!live.has(key) && !isRetired(ledger, key)) {
            failures.push(`[citation] ${file}:${lineNo}: citation [${cited}] is neither live nor retired.`);
          }
        } else if (store?.ledger.prefixes.has(prefix)) {
          // A citation with a contract store prefix resolves in the pinned store, and names a requirement that a binding
          // implements (STO-056).
          if (store.ledger.prefixes.get(prefix)!.implementedBy !== "binding") {
            failures.push(`[citation] ${file}:${lineNo}: citation [${cited}] names a requirement that the contract store implements.`);
          } else if (!store.live.has(key) && !isRetired(store.ledger, key)) {
            failures.push(`[citation] ${file}:${lineNo}: citation [${cited}] is neither live nor retired in the contract store.`);
          }
        }
      }
      for (const [, target] of line.matchAll(LINK)) {
        if (/^[a-z]+:/i.test(target) || target.startsWith("#") || !target.includes("#")) continue;
        const [href, anchor] = target.split("#", 2);
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), href));
        if (!SPEC_PATH.test(resolved)) continue;
        if (!anchorCache.has(resolved)) {
          anchorCache.set(resolved, files[resolved] === undefined ? new Set() : anchors(files[resolved]));
        }
        if (!anchorCache.get(resolved)!.has(anchor)) {
          failures.push(`[link] ${file}:${lineNo}: link ${target} names no heading in ${resolved}.`);
        }
      }
    }
  }

  // forward-citation: a requirement block, with its scenarios, cites only requirements above it in its file.
  for (const file of specs) {
    const position = new Map<string, number>();
    for (const heading of identified.filter((h) => h.file === file && h.kind === "requirement")) {
      if (!position.has(heading.id!)) position.set(heading.id!, position.size);
    }
    let citing: string | undefined;
    for (const [lineNo, raw] of proseLines(files[file])) {
      const req = REQUIREMENT.exec(raw);
      if (req) {
        const m = REQUIREMENT_ID.exec(req[1]);
        citing = m ? `${m[1]}-${Number(m[2])}` : undefined;
        continue;
      }
      if (citing === undefined || !position.has(citing)) continue;
      for (const [, cited] of withoutCode(raw).matchAll(CITATION)) {
        const requirement = canonical(cited)!.split(".")[0];
        if (requirement === citing || !position.has(requirement)) continue;
        if (position.get(requirement)! > position.get(citing)!) {
          failures.push(
            `[forward-citation] ${file}:${lineNo}: ${render(citing)} cites ${cited}, which is below it.`,
          );
        }
      }
    }
  }

  return failures;
}

/** The main specs at a git ref. A repository with no commit has no base specs, so its first commit passes. */
export function readBase(root: string, ref: string): Files | Error {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  try {
    if (ref === "HEAD" && git("rev-list", "-n", "1", "--all").trim() === "") return {};
    const files: Files = {};
    for (const file of git("ls-tree", "-r", "--name-only", ref, "--", "openspec/specs").split("\n")) {
      if (SPEC_PATH.test(file)) files[file] = git("show", `${ref}:${file}`);
    }
    return files;
  } catch (error) {
    return new Error(`${ref}: ${(error as Error).message.split("\n")[0]}`);
  }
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
  const WID = "openspec/specs/widget-parsing/spec.md";
  const replace = (files: Files, file: string, from: string, to: string) => {
    if (!files[file].includes(from)) throw new Error(`fixture has no "${from}"`);
    files[file] = files[file].replace(from, to);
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

  console.log("## spec-ids");
  scenario("baseline has zero failures", () => {}, null);
  scenario("requirement-id: Well-formed identifier", () => {}, null);
  scenario(
    "requirement-id: No identifier",
    (f) => replace(f.files, WID, "Requirement: WID-002 Widget key form", "Requirement: Widget key form"),
    { rule: "requirement-id", needle: '"Widget key form"' },
  );
  scenario(
    "requirement-id: Under-padded number",
    (f) => replace(f.files, WID, "Requirement: WID-002 Widget", "Requirement: WID-2 Widget"),
    { rule: "requirement-id", needle: '"WID-2 Widget key form"' },
  );
  scenario("scenario-id: Well-formed identifier", () => {}, null);
  scenario(
    "scenario-id: Under-padded sub-number",
    (f) => replace(f.files, WID, "Scenario: WID-002.01 Valid key", "Scenario: WID-002.1 Valid key"),
    { rule: "scenario-id", needle: '"WID-002.1 Valid key"' },
  );
  scenario(
    "scenario-id: Surplus leading zero",
    (f) => replace(f.files, WID, "Scenario: WID-002.01 Valid key", "Scenario: WID-002.001 Valid key"),
    { rule: "scenario-id", needle: '"WID-002.001 Valid key"' },
  );
  scenario(
    "scenario-id: Wide sub-number",
    (f) =>
      replace(
        f.files,
        WID,
        "#### Scenario: WID-002.02",
        "#### Scenario: WID-002.100 Valid key\n\n- **WHEN** x\n- **THEN** y\n\n#### Scenario: WID-002.02",
      ),
    null,
  );
  scenario(
    "scenario-parent: Scenario under another requirement",
    (f) =>
      replace(
        f.files,
        WID,
        "#### Scenario: WID-002.02",
        "#### Scenario: WID-003.02 Misplaced\n\n- **WHEN** x\n- **THEN** y\n\n#### Scenario: WID-002.02",
      ),
    { rule: "scenario-parent", needle: '"WID-003.02 Misplaced" is under WID-002' },
  );
  scenario("ledger: Prefix entry", () => {}, null);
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
  scenario("ledger: Missing ledger", (f) => delete f.files[LEDGER], { rule: "ledger", needle: "does not exist" });
  scenario(
    "prefix: Wrong prefix",
    (f) => replace(f.files, WID, "### Requirement: WID-006", "### Requirement: OUT-012 One widget key\n\nText.\n\n### Requirement: WID-006"),
    { rule: "prefix", needle: '"OUT-012 One widget key" uses OUT' },
  );
  scenario(
    "prefix: Capability without a prefix",
    (f) => (f.files["openspec/specs/new-capability/spec.md"] = spec("new-capability", "")),
    { rule: "prefix", needle: "capability new-capability has no prefix" },
  );
  scenario(
    "duplicate-id: Duplicate requirement identifier",
    (f) => replace(f.files, WID, "Requirement: WID-005 One", "Requirement: WID-004 One"),
    { rule: "duplicate-id", needle: "WID-004 is on 2 headings" },
  );
  scenario(
    "next: Number at the high-water mark",
    (f) => (f.files[WID] += req("WID-007", "Too far", ["WID-007.01 Example"])),
    { rule: "next", needle: '"WID-007 Too far"' },
  );
  scenario(
    "missing-id: Requirement removed without a ledger entry",
    (f) => replace(f.files, WID, req("WID-004", "Widget size", ["WID-004.01 Zero size"]), ""),
    { rule: "missing-id", needle: "WID-004 is neither live nor retired" },
  );
  scenario(
    "vanished-scenario: Scenario removed without a ledger entry",
    (f) =>
      replace(
        f.base,
        WID,
        "#### Scenario: WID-002.02",
        "#### Scenario: WID-002.03 Removed\n\n- **WHEN** x\n- **THEN** y\n\n#### Scenario: WID-002.02",
      ),
    { rule: "vanished-scenario", needle: "WID-002.03 is in the base specs" },
  );
  scenario(
    "retired-reuse: Retired identifier on a heading",
    (f) => (f.files[LEDGER] = ledger("", "\n  - { id: WID-004, reason: test }")),
    { rule: "retired-reuse", needle: "retired identifier WID-004" },
  );
  const relocate = (f: { files: Files }, target: string) => {
    replace(f.files, WID, req("WID-004", "Widget size", ["WID-004.01 Zero size"]), "");
    f.files["openspec/specs/widget-rules/spec.md"] = spec(
      "widget-rules",
      req("RWD-001", "Analysis", ["RWD-001.01 Example"]) + req("RWD-002", "Key count", ["RWD-002.01 Example"]),
    );
    f.files[LEDGER] = ledger(
      "  RWD:\n    capability: widget-rules\n    next: 3\n    implemented-by: binding\n",
      `\n  - { id: WID-004, reason: moved, replaced_by: ${target} }`,
    );
  };
  scenario("replaced-by: Relocated requirement", (f) => relocate(f, "RWD-002"), null);
  scenario("replaced-by: Relocation to a missing identifier", (f) => relocate(f, "RWD-099"), {
    rule: "replaced-by",
    needle: "replaced_by RWD-099",
  });
  scenario("citation: Citation of a live requirement", () => {}, null);
  scenario(
    "citation: Citation of an unknown identifier",
    (f) => (f.files["docs/other.md"] = "Follows [WID-099].\n"),
    { rule: "citation", needle: "docs/other.md:1: citation [WID-099]" },
  );
  scenario(
    "citation: NIST control in brackets",
    (f) => (f.files["docs/other.md"] = "Follows [CM-8](#cm-8-system-component-inventory) and [AC-2].\n"),
    null,
  );
  scenario("link: Link to a live heading", () => {}, null);
  scenario(
    "link: Link to a missing heading",
    (f) => (f.files["docs/other.md"] = "[Gone](../openspec/specs/widget-parsing/spec.md#requirement-wid-099-gone)\n"),
    { rule: "link", needle: "#requirement-wid-099-gone" },
  );
  scenario("scope: Clean corpus", () => {}, null);
  scenario(
    "scope: Failure message",
    (f) => replace(f.files, WID, "Requirement: WID-002 Widget key form", "Requirement: Widget key form"),
    { rule: "requirement-id", needle: '"Widget key form"' },
  );
  scenario(
    "scope: Change specs are out of scope",
    (f) => (f.files["openspec/changes/x/specs/y/spec.md"] = spec("y", "### Requirement: No id\n\n")),
    null,
  );
  scenario(
    "retired-scenarios: Requirement and its scenarios removed",
    (f) => {
      replace(f.files, WID, req("WID-004", "Widget size", ["WID-004.01 Zero size"]), "");
      f.files[LEDGER] = ledger("", "\n  - { id: WID-004, reason: test }");
      f.files["docs/other.md"] = "Follows [WID-004.01].\n";
    },
    null,
  );
  scenario(
    "retired-scenarios: Scenario removed from a live requirement",
    (f) =>
      replace(
        f.base,
        WID,
        "#### Scenario: WID-002.02",
        "#### Scenario: WID-002.03 Removed\n\n- **WHEN** x\n- **THEN** y\n\n#### Scenario: WID-002.02",
      ),
    { rule: "vanished-scenario", needle: "WID-002.03 is in the base specs" },
  );
  scenario(
    "code spans and fences are not citations",
    (f) => (f.files["docs/other.md"] = "Write `[WID-099]` like this.\n\n```\n[WID-098]\n```\n"),
    null,
  );

  // forward-citation: a requirement cites only requirements above it in its spec file.
  const cite = (id: string, text: string) => (f: { files: Files }) => {
    const heading = new RegExp(`(### Requirement: ${id} [^\\n]*\\n\\n)Text\\.`);
    if (!heading.test(f.files[WID])) throw new Error(`fixture has no requirement ${id}`);
    f.files[WID] = f.files[WID].replace(heading, `$1${text}`);
  };
  scenario("forward-citation: Backward citation", cite("WID-003", "See [WID-001]."), null);
  scenario("forward-citation: Forward citation in the text", cite("WID-001", "See [WID-004]."), {
    rule: "forward-citation",
    needle: "WID-001 cites WID-004, which is below it",
  });
  scenario(
    "forward-citation: Forward citation in a scenario",
    (f) => replace(f.files, WID, "#### Scenario: WID-001.01 Missing key\n\n- **WHEN** x", "#### Scenario: WID-001.01 Missing key\n\n- **WHEN** x per [WID-004]"),
    { rule: "forward-citation", needle: "WID-001 cites WID-004, which is below it" },
  );
  scenario("forward-citation: Forward citation of a scenario", cite("WID-001", "See [WID-004.01]."), {
    rule: "forward-citation",
    needle: "WID-001 cites WID-004.01, which is below it",
  });
  scenario("forward-citation: Own scenario", cite("WID-002", "See [WID-002.01]."), null);
  scenario(
    "forward-citation: Another spec",
    (f) => replace(f.files, "openspec/specs/widget-output/spec.md", "[WID-002]", "[WID-002] and [WID-006]"),
    null,
  );
  scenario("forward-citation: Code span", cite("WID-001", "See `[WID-004]`."), null);
  scenario(
    "forward-citation: Backward citation of a higher identifier",
    (f) => {
      const blocks = f.files[WID].split("### Requirement: ");
      // blocks[0] is the preamble. Put WID-001 below WID-002, and let WID-001 cite WID-002.
      [blocks[1], blocks[2]] = [blocks[2], blocks[1]];
      f.files[WID] = blocks.join("### Requirement: ");
      cite("WID-001", "See [WID-002].")(f);
    },
    null,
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
