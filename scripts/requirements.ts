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
 * Generates and checks the requirement index openspec/requirements.json (openspec/specs/binding-surface, STO-053).
 * The index lists each requirement of the main specs with its identifier, capability, and title, and `conditional`
 * for each requirement that openspec/conditional-requirements.yaml lists (STO-087), and `departures` for each
 * requirement that an open entry of the departure ledger openspec/oscal-departures.yaml names (STO-110). A binding
 * checks the contract identifiers of its traceability record against the index of the spec artifact version that it
 * pins, and reads the departures of a failure from the index.
 *
 *   npm run requirements:write       regenerate openspec/requirements.json
 *   npm run requirements:check       regenerate in memory and compare with the committed file
 *   npm run requirements:self-test   run the generator scenarios on in-memory specs, and check the traceability
 *                                    record JSON Schema openspec/traceability.schema.json (STO-054) on sample records
 */
import fs from "node:fs";
import path from "node:path";

import { Ajv } from "ajv";
import YAML from "yaml";

import { type Files, readRepository, SPEC_PATH } from "./spec-markdown.js";
import { ID, LEDGER, parseLedger, parseSpec, render } from "./spec-ids.js";

export const INDEX = "openspec/requirements.json";
export const RECORD_SCHEMA = "openspec/traceability.schema.json";
/** The list of the identifiers of the conditional requirements of SRF-016 (STO-087). A hand-edited YAML sequence. */
export const CONDITIONAL = "openspec/conditional-requirements.yaml";
/** The departure ledger of the contract store (STO-092). `buildIndex` reads only the members that STO-110 needs. */
export const DEPARTURE_LEDGER = "openspec/oscal-departures.yaml";
export const FORMAT = 1;
/** The format of the traceability record (SRF-015). The format of the index is FORMAT. */
export const RECORD_FORMAT = 2;

export interface IndexEntry {
  id: string;
  capability: string;
  title: string;
  /** `true` for each requirement that CONDITIONAL lists, and absent for each other requirement (STO-087). */
  conditional?: true;
  /** The `id` of each ledger entry with the status `open` that names the requirement, in `id` order (STO-110). */
  departures?: string[];
}

/** Prefix in code-point order, then number. */
function compareIds(a: string, b: string): number {
  const [, pa, na] = ID.exec(a)!;
  const [, pb, nb] = ID.exec(b)!;
  if (pa !== pb) return pa < pb ? -1 : 1;
  return Number(na) - Number(nb);
}

/** True when `value` is an array of strings. */
const isStringList = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === "string");

/**
 * The identifiers that CONDITIONAL holds in `text`, with a failure for each fault of the list: no file, no YAML
 * sequence of strings, an identifier that `known` does not hold, or an identifier that the list repeats.
 */
function readConditional(text: string | undefined, known: Set<string>, failures: string[]): Set<string> {
  const listed = new Set<string>();
  if (text === undefined) {
    failures.push(`[conditional] ${CONDITIONAL} does not exist.`);
    return listed;
  }
  let data: unknown;
  try {
    data = YAML.parse(text);
  } catch (error) {
    data = error;
  }
  if (!isStringList(data)) {
    const detail = data instanceof Error ? data.message : "the top level is not a sequence of strings";
    failures.push(`[conditional] ${CONDITIONAL} is not a YAML sequence of requirement identifiers: ${detail}.`);
    return listed;
  }
  for (const id of data) {
    if (!known.has(id)) failures.push(`[conditional] ${id} is not in the requirement index.`);
    else if (listed.has(id)) failures.push(`[conditional] ${id} is in the list more than once.`);
    listed.add(id);
  }
  return listed;
}

/**
 * The open ledger entries of the departure ledger in `text`, as the `id` of each entry by the requirement that it
 * names (STO-110). An entry with another status names no requirement here. Each fault of the file adds a failure with
 * the prefix `[departures]`, and the `id` of the entry when it has one: no file, text that is not YAML, no sequence
 * `entries`, or an entry without a string `id`, a string `status` or a list of strings `requirements`. The function
 * does not apply the JSON Schema of the ledger, because the check of the ledger does (scripts/departures.ts).
 */
function readDepartures(text: string | undefined, failures: string[]): Map<string, string[]> {
  const byRequirement = new Map<string, string[]>();
  if (text === undefined) {
    failures.push(`[departures] ${DEPARTURE_LEDGER} does not exist.`);
    return byRequirement;
  }
  let data: unknown;
  try {
    data = YAML.parse(text);
  } catch (error) {
    failures.push(`[departures] ${DEPARTURE_LEDGER} is not valid YAML: ${(error as Error).message}.`);
    return byRequirement;
  }
  const entries = typeof data === "object" && data !== null ? (data as { entries?: unknown }).entries : undefined;
  if (!Array.isArray(entries)) {
    failures.push(`[departures] ${DEPARTURE_LEDGER} has no sequence \`entries\`.`);
    return byRequirement;
  }
  entries.forEach((entry: unknown, position) => {
    const record = typeof entry === "object" && entry !== null && !Array.isArray(entry) ? (entry as Record<string, unknown>) : {};
    const { id, status, requirements } = record;
    const name = typeof id === "string" ? id : `entries[${position}]`;
    const faults = [
      typeof id === "string" ? undefined : "the entry has no string `id`",
      typeof status === "string" ? undefined : "the entry has no string `status`",
      isStringList(requirements) ? undefined : "the entry has no list of strings `requirements`",
    ].filter((fault): fault is string => fault !== undefined);
    for (const fault of faults) failures.push(`[departures] ${name}: ${fault}.`);
    if (faults.length > 0 || status !== "open") return;
    for (const requirement of requirements as string[]) byRequirement.set(requirement, [...(byRequirement.get(requirement) ?? []), id as string]);
  });
  return byRequirement;
}

/**
 * The index of the main specs in `files`: the requirements of each capability that the ledger gives `implemented-by`
 * `binding` (STO-053). The entry of each requirement that `files[CONDITIONAL]` lists holds `conditional: true` after
 * `title` (STO-087). The entry of each requirement that an open entry of `files[DEPARTURE_LEDGER]` names holds
 * `departures` after that (STO-110). A ledger entry that names a requirement that the index does not hold has no
 * effect. No output when a requirement heading has no well-formed identifier, the ledger is not valid, the list is
 * missing or faulty, or the departure ledger is missing or faulty.
 */
export function buildIndex(files: Files): { output?: string; failures: string[] } {
  const failures: string[] = [];
  const entries: IndexEntry[] = [];
  const ledger = parseLedger(files[LEDGER], failures, true);
  if (!ledger) return { failures };
  const implemented = new Map([...ledger.prefixes.values()].map((p) => [p.capability, p.implementedBy]));
  if (failures.length) return { failures };
  for (const file of Object.keys(files).filter((f) => SPEC_PATH.test(f)).sort()) {
    const capability = SPEC_PATH.exec(file)![1];
    if (implemented.get(capability) !== "binding") continue;
    const parsed = parseSpec(file, files[file]);
    failures.push(...parsed.bad.filter((line) => line.startsWith("[requirement-id]")));
    for (const heading of parsed.headings) {
      if (heading.kind !== "requirement" || heading.id === undefined) continue;
      entries.push({ id: render(heading.id), capability, title: heading.text.replace(/^\S+\s+/, "").trim() });
    }
  }
  if (failures.length) return { failures };
  const listed = readConditional(files[CONDITIONAL], new Set(entries.map((e) => e.id)), failures);
  const departing = readDepartures(files[DEPARTURE_LEDGER], failures);
  if (failures.length) return { failures };
  entries.sort((a, b) => compareIds(a.id, b.id));
  for (const entry of entries) {
    if (listed.has(entry.id)) entry.conditional = true;
    const open = departing.get(entry.id);
    if (open !== undefined) entry.departures = [...new Set(open)].sort();
  }
  return { output: `${JSON.stringify({ format: FORMAT, requirements: entries }, null, 2)}\n`, failures };
}

/** Failures when the committed index is missing or differs from the generator output. */
export function compareIndex(committed: string | undefined, output: string): string[] {
  if (committed === undefined) return [`[index] ${INDEX} does not exist. Run \`npm run requirements:write\`.`];
  if (committed !== output) {
    return [`[index] ${INDEX} differs from the generator output. Run \`npm run requirements:write\` and commit it.`];
  }
  return [];
}

function main(mode: "write" | "check"): number {
  const root = process.cwd();
  const { output, failures } = buildIndex(readRepository(root, [LEDGER, CONDITIONAL, DEPARTURE_LEDGER]));
  if (output === undefined) {
    for (const failure of failures) console.error(failure);
    console.error(`${failures.length} failure(s); ${INDEX} was not ${mode === "write" ? "written" : "checked"}`);
    return 1;
  }
  const file = path.join(root, INDEX);
  const count = (JSON.parse(output) as { requirements: unknown[] }).requirements.length;
  if (mode === "write") {
    fs.writeFileSync(file, output);
    console.log(`wrote ${INDEX} (${count} requirements)`);
    return 0;
  }
  const problems = compareIndex(fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined, output);
  for (const problem of problems) console.error(problem);
  console.log(problems.length ? `\n${problems.length} requirement index failure(s)` : `requirement index: ok (${count} requirements)`);
  return problems.length ? 1 : 0;
}

function selfTest(): number {
  const spec = (cap: string, body: string) => `# ${cap} Specification\n\n## Purpose\nTest.\n\n## Requirements\n\n${body}`;
  const req = (id: string, title: string) =>
    `### Requirement: ${id} ${title}\n\nText.\n\n#### Scenario: ${id}.01 Example\n\n- **WHEN** x\n- **THEN** y\n\n`;
  const ledger = (store = "") =>
    "prefixes:\n" +
    ["WID:widget-parsing", "BWD:backmatter-widgets", "EWD:element-widgets"]
      .map((p) => `  ${p.split(":")[0]}:\n    capability: ${p.split(":")[1]}\n    next: 99\n    implemented-by: binding\n`)
      .join("") +
    "  CST:\n    capability: widget-store\n    next: 99\n    implemented-by: contract-store\n" +
    store +
    "retired: []\n";
  /** A departure ledger of the fixture: one entry for each `[id, status, requirements]`. The other members are not read. */
  const departureLedger = (...entries: Array<[string, string, string[]]>) =>
    `format: 1\nentries:\n${entries.map(([id, status, names]) => `  - id: ${id}\n    status: ${status}\n    requirements: [${names.join(", ")}]\n`).join("")}${entries.length === 0 ? "  []\n" : ""}`;
  const fixture = (): Files => ({
    [LEDGER]: ledger(),
    [CONDITIONAL]: "# Fixture list.\n- BWD-002\n- WID-010\n",
    [DEPARTURE_LEDGER]: departureLedger(),
    "openspec/specs/widget-store/spec.md": spec("widget-store", req("CST-001", "Store widgets")),
    "openspec/specs/widget-parsing/spec.md": spec(
      "widget-parsing",
      req("WID-010", "Widget size") + req("WID-002", "Widget key form") + req("WID-005", "One widget per type"),
    ),
    "openspec/specs/backmatter-widgets/spec.md": spec("backmatter-widgets", req("BWD-002", "Build a widget hash")),
    "openspec/specs/element-widgets/spec.md": spec("element-widgets", req("EWD-001", "Validate a widget")),
    "openspec/changes/x/specs/widget-parsing/spec.md": spec("widget-parsing", req("WID-099", "Change delta")),
    "docs/guide.md": "### Requirement: DOC-001 Not a spec\n",
  });
  const requirements = (output: string | undefined): IndexEntry[] =>
    output === undefined ? [] : (JSON.parse(output) as { requirements: IndexEntry[] }).requirements;
  const ids = (output: string | undefined) => requirements(output).map((e) => e.id);

  let failed = 0;
  const scenario = (name: string, ok: boolean, detail: unknown) => {
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(detail)}`}`);
  };

  console.log("## requirement index");
  {
    const { output, failures } = buildIndex(fixture());
    const data = output === undefined ? undefined : JSON.parse(output);
    const entry = data?.requirements.find((e: IndexEntry) => e.id === "WID-002");
    scenario(
      "STO-053.01: Index entry of a requirement",
      failures.length === 0 &&
        data?.format === FORMAT &&
        JSON.stringify(entry) === JSON.stringify({ id: "WID-002", capability: "widget-parsing", title: "Widget key form" }),
      { failures, entry },
    );
    scenario(
      "identifier order: prefix in code-point order, then number",
      JSON.stringify(ids(output)) === JSON.stringify(["BWD-002", "EWD-001", "WID-002", "WID-005", "WID-010"]),
      ids(output),
    );
    scenario(
      "STO-053.05: Requirement that a binding implements has an entry",
      ids(output).includes("WID-002") && ids(output).includes("EWD-001"),
      ids(output),
    );
    scenario("STO-053.06: Requirement that the contract store implements has no entry", !ids(output).includes("CST-001"), ids(output));
    scenario("scope: change deltas and docs are out of scope", !ids(output).includes("WID-099") && !ids(output).includes("DOC-001"), ids(output));
    scenario("format: two-space indentation and a final newline", !!output?.startsWith('{\n  "format": 1,') && output.endsWith("}\n"), output);
    {
      const files = fixture();
      delete files[LEDGER];
      const out = buildIndex(files);
      scenario("ledger: no output without a ledger", out.output === undefined && out.failures.some((f) => f.startsWith("[ledger]")), out);
    }
    scenario("reproducible: two runs give the same bytes", buildIndex(fixture()).output === output, null);
  }
  {
    const committed = buildIndex(fixture()).output;
    const files = fixture();
    files["openspec/specs/element-widgets/spec.md"] += req("EWD-002", "Report an unknown widget");
    const stale = compareIndex(committed, buildIndex(files).output!);
    scenario("STO-053.02: Stale index fails the check", stale.some((f) => f.includes("requirements:write")), stale);
    const missing = compareIndex(undefined, committed!);
    scenario("STO-053.02: Missing index fails the check", missing.some((f) => f.includes("does not exist")), missing);
    scenario("STO-053.02: Current index passes the check", compareIndex(committed, committed!).length === 0, null);
  }
  {
    const files = fixture();
    files["openspec/specs/widget-parsing/spec.md"] = files["openspec/specs/widget-parsing/spec.md"].replace(
      req("WID-005", "One widget per type"),
      "",
    );
    const out = ids(buildIndex(files).output);
    scenario("STO-053.03: Retired requirement has no entry", !out.includes("WID-005") && out.includes("WID-010"), out);
  }
  {
    const files = fixture();
    files["openspec/specs/widget-parsing/spec.md"] += "### Requirement: Widget without an identifier\n\nText.\n";
    const { output, failures } = buildIndex(files);
    scenario(
      "malformed heading: no output and a named failure",
      output === undefined && failures.some((f) => f.startsWith("[requirement-id]") && f.includes("Widget without")),
      failures,
    );
  }

  console.log("\n## conditional requirements");
  {
    const withList = (list: string | undefined) => {
      const files = fixture();
      if (list === undefined) delete files[CONDITIONAL];
      else files[CONDITIONAL] = list;
      return buildIndex(files);
    };
    const { output, failures } = buildIndex(fixture());
    const marked = requirements(output).find((e) => e.id === "BWD-002");
    scenario(
      "STO-087.01: a listed requirement has the marker",
      failures.length === 0 &&
        marked?.conditional === true &&
        JSON.stringify(Object.keys(marked)) === JSON.stringify(["id", "capability", "title", "conditional"]),
      { failures, marked },
    );
    const unlisted = requirements(output).filter((e) => e.conditional === undefined);
    const empty = requirements(withList("[]\n").output);
    scenario(
      "STO-087.02: a requirement that is not listed has no marker, and its entry is the same as without the list",
      unlisted.length === 3 &&
        unlisted.every((e) => !("conditional" in e) && JSON.stringify(e) === JSON.stringify(empty.find((o) => o.id === e.id))),
      unlisted,
    );
    const generated = buildIndex(fixture()).output!;
    const committed = JSON.parse(generated) as { requirements: IndexEntry[] };
    delete committed.requirements.find((e) => e.id === "BWD-002")!.conditional;
    const stale = compareIndex(`${JSON.stringify(committed, null, 2)}\n`, generated);
    scenario(
      "conditional: a committed index with no marker for a listed requirement fails the check",
      stale.length === 1 && stale[0].includes("differs from the generator output") && stale[0].includes("requirements:write"),
      stale,
    );
    const store = withList("- CST-001\n");
    scenario(
      "STO-087.03: a listed identifier that the index does not hold fails",
      store.output === undefined && store.failures.length === 1 && store.failures[0] === "[conditional] CST-001 is not in the requirement index.",
      store,
    );
    const scenarioId = withList("- WID-002.01\n");
    scenario(
      "a scenario identifier in the list fails",
      scenarioId.output === undefined && scenarioId.failures.some((f) => f.includes("WID-002.01 is not in the requirement index")),
      scenarioId,
    );
    const missing = withList(undefined);
    scenario(
      "conditional: a missing file fails",
      missing.output === undefined && missing.failures.join() === `[conditional] ${CONDITIONAL} does not exist.`,
      missing,
    );
    for (const [name, text] of [
      ["a mapping", "WID-002: x\n"],
      ["an element that is not a string", "- 12\n"],
      ["an empty file", ""],
      ["text that is not YAML", "- [unclosed\n"],
    ]) {
      const bad = withList(text);
      scenario(
        `conditional: ${name} is not a sequence of identifiers`,
        bad.output === undefined && bad.failures.length === 1 && bad.failures[0].startsWith(`[conditional] ${CONDITIONAL} is not a YAML sequence of requirement identifiers: `),
        bad,
      );
    }
    const repeated = withList("- WID-002\n- WID-002\n");
    scenario(
      "conditional: a repeated identifier fails",
      repeated.output === undefined && repeated.failures.join() === "[conditional] WID-002 is in the list more than once.",
      repeated,
    );
  }

  console.log("\n## departures");
  {
    const withLedger = (text: string | undefined) => {
      const files = fixture();
      if (text === undefined) delete files[DEPARTURE_LEDGER];
      else files[DEPARTURE_LEDGER] = text;
      return buildIndex(files);
    };
    const entryOf = (output: string | undefined, id: string) => requirements(output).find((e) => e.id === id);
    const one = withLedger(departureLedger(["D-901", "open", ["WID-002"]]));
    scenario(
      "STO-110.01: a requirement that one open entry names holds its id, and no other entry holds departures",
      one.failures.length === 0 &&
        JSON.stringify(entryOf(one.output, "WID-002")) === JSON.stringify({ id: "WID-002", capability: "widget-parsing", title: "Widget key form", departures: ["D-901"] }) &&
        requirements(one.output).filter((e) => e.departures !== undefined).length === 1,
      one,
    );
    const two = withLedger(departureLedger(["D-902", "open", ["WID-002"]], ["D-901", "open", ["WID-002", "WID-010"]]));
    scenario(
      "STO-110.02: a requirement that two open entries name holds both ids, in id order",
      JSON.stringify(entryOf(two.output, "WID-002")?.departures) === JSON.stringify(["D-901", "D-902"]) &&
        JSON.stringify(entryOf(two.output, "WID-010")?.departures) === JSON.stringify(["D-901"]),
      two,
    );
    const ended = withLedger(departureLedger(["D-901", "retired", ["WID-005"]], ["D-902", "resolved-upstream", ["WID-005"]]));
    scenario(
      "STO-110.03: a requirement that only an ended entry names has no departures member",
      ended.failures.length === 0 && !("departures" in entryOf(ended.output, "WID-005")!) && requirements(ended.output).every((e) => e.departures === undefined),
      ended,
    );
    const committed = withLedger(departureLedger(["D-901", "open", ["WID-002"]])).output;
    const edited = withLedger(departureLedger(["D-901", "open", ["WID-002", "WID-005"]])).output!;
    const stale = compareIndex(committed, edited);
    scenario("STO-110.04: a ledger edit without a new index fails the check", stale.length === 1 && stale[0].includes("requirements:write"), stale);
    const added = withLedger(departureLedger(["D-901", "open", ["WID-005"]])).output!;
    scenario(
      "STO-110.05: an entry that a later change adds gives departures in the regenerated index, and the check passes for it",
      JSON.stringify(entryOf(added, "WID-005")?.departures) === JSON.stringify(["D-901"]) &&
        compareIndex(added, added).length === 0 &&
        compareIndex(buildIndex(fixture()).output, added).length === 1,
      added,
    );
    scenario(
      "departures: an open entry that names an identifier that the index does not hold has no effect",
      JSON.stringify(withLedger(departureLedger(["D-901", "open", ["WID-999"]])).output) === JSON.stringify(buildIndex(fixture()).output),
      null,
    );
    scenario(
      "departures: an entry that names a requirement twice gives its id once",
      JSON.stringify(entryOf(withLedger(departureLedger(["D-901", "open", ["WID-002", "WID-002"]])).output, "WID-002")?.departures) === JSON.stringify(["D-901"]),
      null,
    );
    scenario(
      "departures: a conditional requirement holds the members in the order conditional, departures",
      JSON.stringify(Object.keys(entryOf(withLedger(departureLedger(["D-901", "open", ["WID-010"]])).output, "WID-010")!)) === JSON.stringify(["id", "capability", "title", "conditional", "departures"]),
      null,
    );
    const missing = withLedger(undefined);
    scenario(
      "departures: a missing ledger gives no output and a failure",
      missing.output === undefined && missing.failures.join() === `[departures] ${DEPARTURE_LEDGER} does not exist.`,
      missing,
    );
    const notYaml = withLedger("entries: [unclosed\n");
    scenario(
      "departures: text that is not YAML gives no output and a failure",
      notYaml.output === undefined && notYaml.failures.length === 1 && notYaml.failures[0].startsWith(`[departures] ${DEPARTURE_LEDGER} is not valid YAML: `),
      notYaml,
    );
    for (const text of ["", "[]\n", "entries: x\n", "entries: {}\n"]) {
      const bad = withLedger(text);
      scenario(
        `departures: the text ${JSON.stringify(text)} has no sequence entries`,
        bad.output === undefined && bad.failures.join() === `[departures] ${DEPARTURE_LEDGER} has no sequence \`entries\`.`,
        bad,
      );
    }
    const faulty = withLedger("entries:\n  - id: D-901\n    status: 3\n    requirements: [WID-002]\n  - status: open\n    requirements: [WID-002]\n  - id: D-903\n    status: open\n    requirements: [WID-002, 4]\n  - 5\n  - id: D-904\n    status: 3\n    requirements: [WID-002, 4]\n");
    scenario(
      "departures: each faulty entry gives a failure that names its id, or its position when it has none",
      faulty.output === undefined &&
        faulty.failures.join("\n") ===
          [
            "[departures] D-901: the entry has no string `status`.",
            "[departures] entries[1]: the entry has no string `id`.",
            "[departures] D-903: the entry has no list of strings `requirements`.",
            "[departures] entries[3]: the entry has no string `id`.",
            "[departures] entries[3]: the entry has no string `status`.",
            "[departures] entries[3]: the entry has no list of strings `requirements`.",
            "[departures] D-904: the entry has no string `status`.",
            "[departures] D-904: the entry has no list of strings `requirements`.",
          ].join("\n"),
      faulty,
    );
  }

  console.log("\n## command-line validator");
  {
    const text = fs.readFileSync("openspec/specs/command-line-validator/spec.md", "utf8");
    const ids = [...text.matchAll(/^### Requirement: (CLI-\d{3}) /gm)].map((m) => m[1]);
    const listed = new Set(YAML.parse(fs.readFileSync(CONDITIONAL, "utf8")) as string[]);
    const unlisted = ids.filter((id) => !listed.has(id));
    scenario(
      "extra: STO-087: every command-line-validator requirement is conditional",
      ids.length > 0 && unlisted.length === 0,
      { ids, unlisted },
    );
    // The text of a requirement is its body: no heading and no scenario. A line break can split the feature name.
    const requirementText = (source: string, id: string) => {
      const heading = source.indexOf(`### Requirement: ${id} `);
      const start = source.indexOf("\n", heading) + 1;
      const ends = [source.indexOf("\n#### ", start), source.indexOf("\n### ", start)].filter((i) => i >= 0);
      return source.slice(start, ends.length > 0 ? Math.min(...ends) : source.length).replace(/\s+/g, " ");
    };
    const unnamedIn = (source: string) =>
      [...source.matchAll(/^### Requirement: (CLI-\d{3}) /gm)]
        .map((m) => m[1])
        .filter((id) => !requirementText(source, id).includes("command-line validator"));
    const unnamed = unnamedIn(text);
    scenario(
      "extra: SRF-016: each CLI requirement names the command-line validator in its text",
      unnamed.length === 0,
      { unnamed },
    );
    const withoutFeatureName = text.replace(
      "Each file object that the command-line validator writes",
      "Each file object of the report",
    );
    const found = unnamedIn(withoutFeatureName);
    scenario(
      "extra: SRF-016: the feature-name check finds an unnamed CLI requirement",
      found.join() === "CLI-007",
      { found },
    );
    const headingOnly = unnamedIn(
      text.replace("When the command-line validator receives", "When the validator receives"),
    );
    scenario(
      "extra: SRF-016: the heading of a requirement does not name the feature",
      headingOnly.join() === "CLI-006",
      { headingOnly },
    );
  }

  console.log(failed ? `\n${failed} FAILED` : "\nall requirement index scenarios pass");
  return failed + recordSchemaSelfTest() ? 1 : 0;
}

/** Checks openspec/traceability.schema.json (STO-054) against valid and invalid records. */
function recordSchemaSelfTest(): number {
  const validate = new Ajv({ allErrors: true, strict: true }).compile(JSON.parse(fs.readFileSync(RECORD_SCHEMA, "utf8")));
  const sha = "a".repeat(64);
  const base = {
    format: RECORD_FORMAT,
    pin: { archive: "https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz", sha256: sha },
    requirements: { "PRS-001": "implemented", "PRS-003": "not-implemented" },
    badge: "0.11.0+oscal.1.2.3 | 50% implemented",
  };
  const record = (...operations: unknown[]) => ({ ...base, operations });
  const example = record(
    { name: "parse_oscal", requirements: ["PRS-001", "PRS-003"] },
    { name: "OscalDoc", requirements: ["FAC-001", "FAC-002", "FAC-003", "FAC-004"] },
    { name: "parse_directory", "binding-local": "PYB-001" },
  );
  const without = (member: string) => {
    const { [member]: _removed, ...rest } = example as Record<string, unknown>;
    return rest;
  };
  const cases: Array<[string, unknown, boolean]> = [
    ["design D3 example conforms", example, true],
    ["empty record conforms", record(), true],
    ["SRF-015.01: Record without a pin is invalid", without("pin"), false],
    ["SRF-015.02: Record without a corpus result is valid", example, true],
    ["a corpus result conforms", { ...example, corpus: { cases: 370, failed: ["a"], expected: ["b"] } }, true],
    ["a corpus result without expected is invalid", { ...example, corpus: { cases: 370, failed: [] } }, false],
    ["record without requirements is invalid", without("requirements"), false],
    ["record without a badge is invalid", without("badge"), false],
    ["SRF-021.01: Record with an https URL is valid", example, true],
    ["SRF-021.02: Record with a file path is invalid", { ...example, pin: { ...base.pin, archive: "vendor/specs.tar.gz" } }, false],
    ["pin without a sha256 is invalid", { ...example, pin: { archive: base.pin.archive } }, false],
    ["pin with a version is invalid, because VERSION of the pinned archive holds it", { ...example, pin: { ...base.pin, version: "0.11.0+oscal.1.2.3" } }, false],
    ["pin with a short sha256 is invalid", { ...example, pin: { ...base.pin, sha256: "abc" } }, false],
    ["the status not-offered is valid", { ...example, requirements: { "PRS-001": "implemented", "REF-012": "not-offered" } }, true],
    ["status other than the three is invalid", { ...example, requirements: { "PRS-001": "partial" } }, false],
    ["status of a scenario identifier is invalid", { ...example, requirements: { "PRS-001.01": "implemented" } }, false],
    ["STO-054.01: Entry with both kinds of identifier is invalid", record({ name: "f", requirements: ["PRS-001"], "binding-local": "PYB-001" }), false],
    ["STO-054.02: Scenario identifier is invalid", record({ name: "f", requirements: ["PRS-001.01"] }), false],
    ["STO-054.02: Scenario identifier as binding-local is invalid", record({ name: "f", "binding-local": "PYB-001.01" }), false],
    ["unknown member in an entry is invalid", record({ name: "f", requirements: ["PRS-001"], deprecated: true }), false],
    ["unknown member at the top is invalid", { ...example, version: "0.4.0" }, false],
    ["empty requirements list is invalid", record({ name: "f", requirements: [] }), false],
    ["repeated requirement identifier is invalid", record({ name: "f", requirements: ["PRS-001", "PRS-001"] }), false],
    ["entry with no identifier is invalid", record({ name: "f" }), false],
    ["name with a space is invalid", record({ name: "parse oscal", requirements: ["PRS-001"] }), false],
    ["empty name is invalid", record({ name: "", requirements: ["PRS-001"] }), false],
    ["under-padded identifier is invalid", record({ name: "f", requirements: ["PRS-1"] }), false],
    ["format 1 is invalid", { ...example, format: 1 }, false],
  ];
  let failed = 0;
  console.log("\n## traceability record schema");
  for (const [name, data, expected] of cases) {
    const ok = validate(data) === expected;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(validate.errors)}`}`);
  }
  console.log(failed ? `\n${failed} FAILED` : "\nall traceability record schema scenarios pass");
  return failed;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "requirements.ts") {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  else process.exit(main(process.argv.includes("--write") ? "write" : "check"));
}
