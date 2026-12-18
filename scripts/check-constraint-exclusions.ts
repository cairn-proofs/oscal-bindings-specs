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
 * Checks the constraint items of each OSCAL release in the contract store (openspec/specs/contract-store, STO-008,
 * STO-090, STO-097 and STO-098). The items are the merged value of `constraintExclusions` of scripts/departures.ts:
 * the constraint items of the ledger openspec/oscal-departures.yaml, and the list `cannot-fail` of
 * manifest/<release>/constraint-exclusions.json.
 *
 * 1. manifest/<release>/constraint-exclusions.json conforms to manifest/constraint-exclusions.schema.json (format 2:
 *    only the list `cannot-fail`).
 * 2. Each item of the lists `excluded` and `cannot-fail` identifies exactly one constraint of metaschema/<release>/.
 *    An item identifies a constraint by its `id`, or, for a constraint without an `id`, by its module, its declaring
 *    definition (`kind:name`) and its kind.
 * 3. Each item of the list `corrected` (STO-090) identifies exactly one `index-has-key` constraint, that constraint has
 *    the level ERROR or CRITICAL (STO-089) and a key field without a pattern, and no item of `excluded` identifies it.
 * 4. No two items of the three lists identify the same constraint (STO-098).
 *
 *   npm run exclusions:check
 *   npm run exclusions:self-test
 */
import fs from "node:fs";
import path from "node:path";
import { Ajv } from "ajv";
import { LEDGER_FILE, constraintExclusions } from "./departures.js";
import { loadModel, type Constraint } from "./metaschema.js";
import { storeReleases } from "./names-lib.js";

/** The members that identify a constraint, and the issue or reason that the ledger gives the item. */
export interface Identity {
  id?: string;
  module?: string;
  definition?: string;
  kind?: string;
  /** The upstream issue of the ledger entry of an `excluded` or `corrected` item. */
  issue?: string;
  /** The reason of a `cannot-fail` item. */
  reason?: string;
}
export type Row = Pick<Constraint, "id" | "module" | "kind" | "level"> & {
  definition: string;
  /** True when a key field of the constraint has no pattern, so the key keeps the whole value of its target. */
  hasOpenKeyField: boolean;
};
/** The constraint items of one release, as `constraintExclusions` merges them (STO-097). */
export interface Exclusions {
  excluded: Identity[];
  /** The constraints that the manifest corrects instead of excluding (STO-090). */
  corrected: Identity[];
  "cannot-fail": Identity[];
}

const SCHEMA_FILE = "manifest/constraint-exclusions.schema.json";
const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(file, "utf8"));

export const rows = (constraints: Constraint[]): Row[] =>
  constraints.map((c) => ({
    id: c.id,
    module: c.module,
    kind: c.kind,
    level: c.level,
    definition: `${c.def.kind}:${c.def.name}`,
    hasOpenKeyField: (c.keyFields ?? []).some((k) => k.pattern === undefined),
  }));

/** The constraints that an item identifies. */
export function identify(item: Identity, all: Row[]): Row[] {
  if (item.id !== undefined) return all.filter((c) => c.id === item.id);
  return all.filter((c) => c.id === null && c.module === item.module && c.definition === item.definition && c.kind === item.kind);
}

/**
 * The `index-has-key` constraints that an item of the list `corrected` identifies. A constraint of another kind that
 * shares the `id` of the item is not counted, because an `index` and an `index-has-key` constraint can share an `id`.
 */
export const identifyCorrected = (item: Identity, all: Row[]): Row[] => identify(item, all).filter((c) => c.kind === "index-has-key");
const describe = (item: Identity) => (item.id !== undefined ? `id ${item.id}` : `${item.module} ${item.definition} ${item.kind}`);

/**
 * The failures of one item of the list `corrected` (STO-090): it does not identify one `index-has-key` constraint,
 * the level of the constraint is not ERROR or CRITICAL, the constraint has no key field without a pattern, or an item
 * of `excluded` identifies the same constraint.
 * The message names the list and the item, and has no file prefix.
 */
export function checkCorrectedItem(item: Identity, excluded: Identity[], all: Row[]): string[] {
  const description = describe(item);
  const matches = identifyCorrected(item, all);
  if (matches.length !== 1) return [`[corrected] ${description} identifies ${matches.length} index-has-key constraints, not 1`];
  const [match] = matches;
  const failures: string[] = [];
  if (match.level !== "ERROR" && match.level !== "CRITICAL") failures.push(`[corrected] ${description} has the level ${match.level}, not ERROR or CRITICAL`);
  if (!match.hasOpenKeyField) failures.push(`[corrected] ${description} has no key field without a pattern`);
  if (excluded.some((e) => identify(e, all).includes(match))) failures.push(`[corrected] ${description} is also in excluded`);
  return failures;
}

/**
 * The failures of the three lists: an item of `excluded` or `cannot-fail` that does not identify one constraint, a
 * failure of `checkCorrectedItem`, and two items that identify the same constraint (STO-098). The duplicate message
 * names the constraint and the two lists. An item that does not identify one constraint is not compared.
 */
export function checkItems(data: Exclusions, all: Row[]): string[] {
  const failures: string[] = [];
  for (const item of data.corrected) failures.push(...checkCorrectedItem(item, data.excluded, all));
  for (const list of ["excluded", "cannot-fail"] as const) {
    for (const item of data[list]) {
      const n = identify(item, all).length;
      if (n !== 1) failures.push(`[${list}] ${describe(item)} identifies ${n} constraints, not 1`);
    }
  }
  const named = new Map<Row, string>();
  for (const list of ["excluded", "corrected", "cannot-fail"] as const) {
    for (const item of data[list]) {
      const found = list === "corrected" ? identifyCorrected(item, all) : identify(item, all);
      if (found.length !== 1) continue;
      const earlier = named.get(found[0]);
      if (earlier !== undefined) failures.push(`[duplicate] ${describe(item)} is named by an item of ${earlier} and an item of ${list}`);
      else named.set(found[0], list);
    }
  }
  return failures;
}

/** The failures of `data` against the JSON Schema of the exclusion list. */
export function checkSchema(schema: object, data: unknown): string[] {
  const ajv = new Ajv({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);
  return validate(data) ? [] : (validate.errors ?? []).map((e) => `[schema] ${e.instancePath || "/"} ${e.message}`);
}

function main(): number {
  const schema = readJson(SCHEMA_FILE) as object;
  let failures: string[] = [];
  for (const release of storeReleases()) {
    const file = `manifest/${release}/constraint-exclusions.json`;
    if (!fs.existsSync(file)) {
      if (fs.existsSync(`metaschema/${release}`)) failures.push(`${file} is missing`);
      continue;
    }
    const data = readJson(file);
    const schemaFailures = checkSchema(schema, data);
    failures = failures.concat(schemaFailures.map((f) => `${file}: ${f}`));
    if (schemaFailures.length) continue;
    try {
      // The items are merged, so a failure can be in the ledger or in the file.
      failures = failures.concat(checkItems(constraintExclusions(release), rows(loadModel(release).constraints)).map((f) => `${LEDGER_FILE} or ${file}: ${f}`));
    } catch (error) {
      failures.push((error as Error).message);
    }
  }
  for (const f of failures) console.error(f);
  console.log(failures.length ? `\n${failures.length} exclusion list failure(s)` : "constraint exclusions: ok");
  return failures.length ? 1 : 0;
}

function selfTest(): number {
  const all: Row[] = [
    { id: "a", module: "m", kind: "matches", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false },
    { id: "a", module: "m", kind: "matches", level: "ERROR", definition: "assembly:y", hasOpenKeyField: false },
    { id: "b", module: "m", kind: "expect", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false },
    { id: null, module: "m", kind: "allowed-values", level: "ERROR", definition: "field:f", hasOpenKeyField: false },
    { id: null, module: "m", kind: "allowed-values", level: "ERROR", definition: "flag:g", hasOpenKeyField: false },
    { id: null, module: "m", kind: "allowed-values", level: "ERROR", definition: "flag:g", hasOpenKeyField: false },
    { id: "k", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:x", hasOpenKeyField: true },
    { id: "k", module: "m", kind: "index", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false },
    { id: "p", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false },
    { id: "d", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:x", hasOpenKeyField: true },
    { id: "d", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:y", hasOpenKeyField: true },
    { id: "w", module: "m", kind: "index-has-key", level: "WARNING", definition: "assembly:x", hasOpenKeyField: true },
  ];
  const schema = readJson(SCHEMA_FILE) as object;
  const issue = "https://github.com/usnistgov/OSCAL/issues/1";
  /** The merged value of the constraint items, as `constraintExclusions` gives it. */
  const doc = (excluded: object[], cannotFail: object[] = [], corrected: object[] = []) =>
    ({ excluded, corrected, "cannot-fail": cannotFail }) as Exclusions;
  /** A file of format 2. */
  const file = (cannotFail: object[]) => ({ format: 2, "oscal-release": "1.2.3", "cannot-fail": cannotFail });
  const cases: Array<[string, () => boolean | string]> = [];
  const test = (name: string, fn: () => boolean | string) => cases.push([name, fn]);
  test("STO-008: items that identify one constraint each pass", () => {
    const d = doc([{ id: "b", issue }, { module: "m", definition: "field:f", kind: "allowed-values", issue }], [{ id: "p", reason: "r" }]);
    const failures = checkItems(d, all);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-008.01: an unknown id fails", () => checkItems(doc([{ id: "zz", issue }]), all).some((f) => f.includes("identifies 0")));
  test("STO-008: an unknown id in cannot-fail fails", () => checkItems(doc([], [{ id: "zz", reason: "r" }]), all).some((f) => f.includes("[cannot-fail]")));
  test("STO-008: an id that two constraints share fails", () => checkItems(doc([{ id: "a", issue }]), all).some((f) => f.includes("identifies 2")));
  test("STO-008: a module, definition and kind that two constraints share fails", () =>
    checkItems(doc([{ module: "m", definition: "flag:g", kind: "allowed-values", issue }]), all).some((f) => f.includes("identifies 2")));
  test("STO-008: a module, definition and kind never identify a constraint that has an id", () =>
    checkItems(doc([{ module: "m", definition: "assembly:x", kind: "expect", issue }]), all).some((f) => f.includes("identifies 0")));
  test("STO-011: a cannot-fail item without a reason fails the schema", () => checkSchema(schema, file([{ id: "b" }])).length > 0);
  test("STO-097.02: a file of format 2 with a cannot-fail item passes the schema", () => checkSchema(schema, file([{ id: "b", reason: "r" }])).length === 0);
  test("STO-097: a file of format 2 with the list excluded fails the schema", () =>
    checkSchema(schema, { ...file([]), excluded: [] }).length > 0);
  test("STO-097: a file of format 2 with the list corrected fails the schema", () =>
    checkSchema(schema, { ...file([]), corrected: [] }).length > 0);
  test("STO-097: a file of format 1 fails the schema", () => checkSchema(schema, { ...file([]), format: 1 }).length > 0);
  test("an item with an id and a module fails the schema", () =>
    checkSchema(schema, file([{ id: "b", module: "m", definition: "flag:g", kind: "expect", reason: "r" }])).length > 0);
  test("STO-098.01: a constraint in the ledger and in the exclusion list fails and is named", () => {
    const failures = checkItems(doc([], [{ id: "b", reason: "ledger" }, { id: "b", reason: "list" }]), all);
    return (failures.length === 1 && failures[0].startsWith("[duplicate] id b ")) || JSON.stringify(failures);
  });
  test("STO-098.02: a constraint in two ledger entries fails and is named", () => {
    const failures = checkItems(doc([{ id: "b", issue }, { id: "b", issue }]), all);
    return (failures.length === 1 && failures[0].startsWith("[duplicate] id b ")) || JSON.stringify(failures);
  });
  test("STO-098: two items of different lists that identify one constraint fail", () => {
    const failures = checkItems(doc([{ id: "b", issue }], [{ id: "b", reason: "r" }]), all);
    return (failures.length === 1 && failures[0] === "[duplicate] id b is named by an item of excluded and an item of cannot-fail") || JSON.stringify(failures);
  });
  test("STO-098: items that identify different constraints pass", () => checkItems(doc([{ id: "b", issue }], [{ id: "p", reason: "r" }]), all).length === 0);
  test("STO-090.01: an item that excluded also names fails", () => {
    const d = doc([{ id: "k", issue }], [], [{ id: "k", issue }]);
    return checkItems(d, all).some((f) => f === "[corrected] id k is also in excluded");
  });
  test("STO-090.02: an item whose key fields all have a pattern fails", () => {
    const d = doc([], [], [{ id: "p", issue }]);
    return checkItems(d, all).some((f) => f === "[corrected] id p has no key field without a pattern");
  });
  test("STO-090: an item that an index and an index-has-key constraint share passes", () => {
    const failures = checkItems(doc([], [], [{ id: "k", issue }]), all);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-090: an item that identifies no index-has-key constraint fails", () => {
    const failures = checkItems(doc([], [], [{ id: "b", issue }, { id: "zz", issue }]), all);
    return failures.includes("[corrected] id b identifies 0 index-has-key constraints, not 1") && failures.includes("[corrected] id zz identifies 0 index-has-key constraints, not 1");
  });
  test("STO-090: an item that identifies two index-has-key constraints fails", () => {
    const failures = checkItems(doc([], [], [{ id: "d", issue }]), all);
    const expected = "[corrected] id d identifies 2 index-has-key constraints, not 1";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: an item of a constraint with the level WARNING fails", () => {
    const failures = checkItems(doc([], [], [{ id: "w", issue }]), all);
    const expected = "[corrected] id w has the level WARNING, not ERROR or CRITICAL";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("extra: STO-097: a format 2 item with an id and one module-form member fails the schema", () => {
    const extras = [{ module: "m" }, { definition: "flag:g" }, { kind: "expect" }];
    const outcomes = extras.map((extra) => checkSchema(schema, file([{ id: "b", reason: "r", ...extra }])));
    return outcomes.every((failures) => failures.length > 0) || JSON.stringify(outcomes);
  });
  let failed = 0;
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
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "check-constraint-exclusions.ts") {
  process.exit(process.argv.includes("--self-test") ? selfTest() : main());
}
