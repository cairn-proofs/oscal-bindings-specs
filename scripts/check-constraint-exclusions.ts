/**
 * Checks the exclusion list of each OSCAL release in the contract store (openspec/specs/contract-store, STO-008):
 *
 * 1. manifest/<release>/constraint-exclusions.json conforms to manifest/constraint-exclusions.schema.json.
 * 2. Each item of the lists `excluded` and `cannot-fail` identifies exactly one constraint of metaschema/<release>/.
 *    An item identifies a constraint by its `id`, or, for a constraint without an `id`, by its module, its declaring
 *    definition (`kind:name`) and its kind.
 * 3. Each item of the list `corrected` (STO-090) identifies exactly one `index-has-key` constraint, that constraint has
 *    the level ERROR or CRITICAL (STO-089) and a key field without a pattern, and no item of `excluded` identifies it.
 *
 *   npm run exclusions:check
 *   npm run exclusions:self-test
 */
import fs from "node:fs";
import path from "node:path";
import { Ajv } from "ajv";
import { loadModel, type Constraint } from "./metaschema.js";
import { storeReleases } from "./names-lib.js";

export interface Identity {
  id?: string;
  module?: string;
  definition?: string;
  kind?: string;
}
export type Row = Pick<Constraint, "id" | "module" | "kind" | "level"> & {
  definition: string;
  /** True when a key field of the constraint has no pattern, so the key keeps the whole value of its target. */
  hasOpenKeyField: boolean;
};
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

export function checkItems(data: Exclusions, all: Row[]): string[] {
  const failures: string[] = [];
  for (const item of data.corrected) failures.push(...checkCorrectedItem(item, data.excluded, all));
  for (const list of ["excluded", "cannot-fail"] as const) {
    for (const item of data[list]) {
      const n = identify(item, all).length;
      if (n !== 1) failures.push(`[${list}] ${describe(item)} identifies ${n} constraints, not 1`);
    }
  }
  return failures;
}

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
    failures = failures.concat(checkItems(data as Exclusions, rows(loadModel(release).constraints)).map((f) => `${file}: ${f}`));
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
  const doc = (excluded: object[], cannotFail: object[] = [], corrected: object[] = []) => ({
    format: 1,
    "oscal-release": "1.2.3",
    excluded,
    corrected,
    "cannot-fail": cannotFail,
  });
  const cases: Array<[string, () => boolean | string]> = [];
  const test = (name: string, fn: () => boolean | string) => cases.push([name, fn]);
  test("STO-008: items that identify one constraint each pass", () => {
    const d = doc([{ id: "b", issue }, { module: "m", definition: "field:f", kind: "allowed-values", issue }], [{ id: "b", reason: "r" }]);
    return (checkSchema(schema, d).length === 0 && checkItems(d, all).length === 0) || JSON.stringify([checkSchema(schema, d), checkItems(d, all)]);
  });
  test("STO-008.01: an unknown id fails", () => checkItems(doc([{ id: "zz", issue }]) as Exclusions, all).some((f) => f.includes("identifies 0")));
  test("STO-008: an unknown id in cannot-fail fails", () => checkItems(doc([], [{ id: "zz", reason: "r" }]) as Exclusions, all).some((f) => f.includes("[cannot-fail]")));
  test("STO-008: an id that two constraints share fails", () => checkItems(doc([{ id: "a", issue }]) as Exclusions, all).some((f) => f.includes("identifies 2")));
  test("STO-008: a module, definition and kind that two constraints share fails", () =>
    checkItems(doc([{ module: "m", definition: "flag:g", kind: "allowed-values", issue }]) as Exclusions, all).some((f) => f.includes("identifies 2")));
  test("STO-008: a module, definition and kind never identify a constraint that has an id", () =>
    checkItems(doc([{ module: "m", definition: "assembly:x", kind: "expect", issue }]) as Exclusions, all).some((f) => f.includes("identifies 0")));
  test("STO-008.02: an item without an issue fails the schema", () => checkSchema(schema, doc([{ id: "b" }])).length > 0);
  test("STO-008.02: an issue outside usnistgov/OSCAL fails the schema", () =>
    checkSchema(schema, doc([{ id: "b", issue: "https://github.com/other/repo/issues/1" }])).length > 0);
  test("STO-011: a cannot-fail item without a reason fails the schema", () => checkSchema(schema, doc([], [{ id: "b" }])).length > 0);
  test("an item with an id and a module fails the schema", () => checkSchema(schema, doc([{ id: "b", module: "m", definition: "flag:g", kind: "expect", issue }])).length > 0);
  test("STO-090.01: an item that excluded also names fails", () => {
    const d = doc([{ id: "k", issue }], [], [{ id: "k", issue }]) as Exclusions;
    return checkItems(d, all).some((f) => f === "[corrected] id k is also in excluded");
  });
  test("STO-090.02: an item whose key fields all have a pattern fails", () => {
    const d = doc([], [], [{ id: "p", issue }]) as Exclusions;
    return checkItems(d, all).some((f) => f === "[corrected] id p has no key field without a pattern");
  });
  test("STO-090: an item that an index and an index-has-key constraint share passes", () => {
    const d = doc([], [], [{ id: "k", issue }]);
    return (checkSchema(schema, d).length === 0 && checkItems(d as Exclusions, all).length === 0) || JSON.stringify([checkSchema(schema, d), checkItems(d as Exclusions, all)]);
  });
  test("STO-090: an item that identifies no index-has-key constraint fails", () => {
    const d = doc([], [], [{ id: "b", issue }, { id: "zz", issue }]) as Exclusions;
    const failures = checkItems(d, all);
    return failures.includes("[corrected] id b identifies 0 index-has-key constraints, not 1") && failures.includes("[corrected] id zz identifies 0 index-has-key constraints, not 1");
  });
  test("STO-090: an item that identifies two index-has-key constraints fails", () => {
    const d = doc([], [], [{ id: "d", issue }]) as Exclusions;
    const failures = checkItems(d, all);
    const expected = "[corrected] id d identifies 2 index-has-key constraints, not 1";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: an item of a constraint with the level WARNING fails", () => {
    const failures = checkItems(doc([], [], [{ id: "w", issue }]) as Exclusions, all);
    const expected = "[corrected] id w has the level WARNING, not ERROR or CRITICAL";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: an item of corrected without an issue fails the schema", () => checkSchema(schema, doc([], [], [{ id: "k" }])).length > 0);
  test("STO-090: a corrected item with an issue outside usnistgov/OSCAL fails the schema", () =>
    checkSchema(schema, doc([], [], [{ id: "k", issue: "https://github.com/other/repo/issues/1" }])).length > 0);
  test("STO-090: a corrected item with an unknown member fails the schema", () =>
    checkSchema(schema, doc([], [], [{ id: "k", issue, prefix: "#" }])).length > 0);
  test("STO-090: an item of corrected with a module form and another kind fails the schema", () =>
    checkSchema(schema, doc([], [], [{ module: "m", definition: "flag:g", kind: "allowed-values", issue }])).length > 0);
  test("STO-090: a list without corrected fails the schema", () => checkSchema(schema, { format: 1, "oscal-release": "1.2.3", excluded: [], "cannot-fail": [] }).length > 0);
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
