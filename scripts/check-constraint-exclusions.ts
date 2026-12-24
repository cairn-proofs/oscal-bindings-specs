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
 * 3. Each item of the list `corrected` (STO-090) identifies at least one constraint, by its `id` and by its `kind` when
 *    it has one. An item without an `id` identifies exactly one constraint, as an item of `excluded` does. Each
 *    constraint that it identifies is one that the contract corrects (`Row.corrected`), and no item of `excluded`
 *    identifies it. A constraint that the contract corrects has the level ERROR or CRITICAL, and is an `index-has-key`
 *    constraint of STO-089, or a `matches` constraint whose datatype pattern the manifest generator changes (STO-107),
 *    or an `allowed-values` constraint whose closed list the generator extends (STO-126).
 * 4. Each `matches` constraint and each `allowed-values` constraint that the contract corrects is identified by an
 *    item of `corrected`, unless an item of `excluded` identifies it (the manifest then has no entry for it) or an
 *    item of `cannot-fail` identifies it.
 * 5. No two items of the three lists identify the same constraint (STO-098).
 *
 *   npm run exclusions:check
 *   npm run exclusions:self-test
 */
import fs from "node:fs";
import path from "node:path";
import { Ajv } from "ajv";
import { LEDGER_FILE, constraintExclusions } from "./departures.js";
import { allowedValuesAdditions, datatypePattern, datatypePatternAsWritten, loadModel, type Constraint } from "./metaschema.js";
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
  /** The `id` of the ledger entry of the item (STO-111). The items of the exclusion list have none. */
  departure?: string;
}
export type Row = Pick<Constraint, "id" | "module" | "kind" | "level"> & {
  definition: string;
  /** True when a key field of the constraint has no pattern, so the key keeps the whole value of its target. */
  hasOpenKeyField: boolean;
  /**
   * True for a constraint that the contract corrects (STO-090), when no item of `excluded` names it: an `index-has-key`
   * constraint of STO-089, whose entry gets the key field prefix `#` when an item of `corrected` names it (STO-091), a
   * `matches` constraint whose datatype pattern the generator changes (STO-107), or an `allowed-values` constraint
   * whose closed list the generator extends (STO-126). Each has the level ERROR or CRITICAL.
   */
  corrected: boolean;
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

/**
 * One row for each constraint, in the order of `constraints`. `constraints` holds the `index` constraints that an
 * `index-has-key` constraint reads. `corrected` is true for a constraint of the level ERROR or CRITICAL, the levels that
 * the manifest holds, that is:
 *
 * 1. An `index-has-key` constraint of STO-089: each `index` constraint with the name of its index has the one key field
 *    `@uuid` without a pattern, so the index holds bare UUIDs, and a key field without a pattern has the target `@href`.
 * 2. A `matches` constraint whose datatype has a pattern that `datatypePattern` changes (STO-107).
 * 3. An `allowed-values` constraint with an `id` and a declaring definition in `ALLOWED_VALUE_ADDITIONS` (STO-126).
 *
 * `release` names the vendored metaschema that holds the datatype patterns. It throws what `datatypePattern` throws.
 */
export function rows(constraints: Constraint[], release: string): Row[] {
  // A datatype is read once for a call: each read parses `metaschema-datatypes.xsd`.
  const changed = new Map<string, boolean>();
  const patternChanged = (datatype: string): boolean => {
    let value = changed.get(datatype);
    if (value === undefined) {
      value = datatypePattern(release, datatype) !== datatypePatternAsWritten(release, datatype);
      changed.set(datatype, value);
    }
    return value;
  };
  /** STO-089 item 1: the index of the name has at least one `index` constraint, and each holds bare UUIDs. */
  const bareUuids = (name: string | undefined): boolean => {
    const indexes = constraints.filter((x) => x.kind === "index" && x.indexName === name);
    return indexes.length > 0 && indexes.every((x) => x.keyFields?.length === 1 && x.keyFields[0].target === "@uuid" && x.keyFields[0].pattern === undefined);
  };
  return constraints.map((c) => {
    const hasOpenKeyField = (c.keyFields ?? []).some((k) => k.pattern === undefined);
    const inManifest = c.level === "ERROR" || c.level === "CRITICAL";
    // STO-089 item 2: a key field without a pattern that targets the `@href` of a link.
    const openHref = (c.keyFields ?? []).some((k) => k.pattern === undefined && k.target === "@href");
    const keyPrefixed = c.kind === "index-has-key" && inManifest && openHref && bareUuids(c.indexName);
    const patternCorrected = c.kind === "matches" && inManifest && c.datatype !== undefined && patternChanged(c.datatype);
    const valuesCorrected = c.kind === "allowed-values" && inManifest && allowedValuesAdditions(c) !== undefined;
    return {
      id: c.id,
      module: c.module,
      kind: c.kind,
      level: c.level,
      definition: `${c.def.kind}:${c.def.name}`,
      hasOpenKeyField,
      corrected: keyPrefixed || patternCorrected || valuesCorrected,
    };
  });
}

/** The constraints that an item identifies. */
export function identify(item: Identity, all: Row[]): Row[] {
  if (item.id !== undefined) return all.filter((c) => c.id === item.id);
  return all.filter((c) => c.id === null && c.module === item.module && c.definition === item.definition && c.kind === item.kind);
}

/**
 * The constraints that an item of the list `corrected` identifies: those with its `id`, and with its `kind` when it
 * has one. An item without a `kind` identifies each constraint with its `id`, also one that is not corrected.
 */
export function identifyCorrected(item: Identity, all: Row[]): Row[] {
  const found = identify(item, all);
  return item.kind === undefined ? found : found.filter((c) => c.kind === item.kind);
}
const describe = (item: Identity) => (item.id !== undefined ? `id ${item.id}` : `${item.module} ${item.definition} ${item.kind}`);
/** A constraint for a message: its kind, its module and its declaring definition. */
const describeRow = (c: Row) => `${c.kind} constraint of ${c.module} ${c.definition}`;

/**
 * The failures of one item of the list `corrected` (STO-090): it identifies no constraint, it has no `id` and
 * identifies more than one constraint (STO-008), it identifies a constraint that the contract does not correct, or an
 * item of `excluded` identifies the same constraint. For an `index-has-key` constraint that is not corrected, the
 * failure states which condition of STO-089 is false: the level is not ERROR or CRITICAL, no key field is without a
 * pattern, or no such key field targets `@href` of an index of bare UUIDs. The message names the list and the item, and
 * has no file prefix. A message that two identified constraints would repeat is given once.
 */
export function checkCorrectedItem(item: Identity, excluded: Identity[], all: Row[]): string[] {
  const description = describe(item);
  const matches = identifyCorrected(item, all);
  if (matches.length === 0) return [`[corrected] ${description} identifies no constraint`];
  if (item.id === undefined && matches.length > 1) return [`[corrected] ${description} identifies ${matches.length} constraints, not 1`];
  const failures: string[] = [];
  for (const match of matches) {
    if (!match.corrected) {
      if (match.kind !== "index-has-key") {
        failures.push(`[corrected] ${description} identifies the ${describeRow(match)}, which the contract does not correct`);
        continue;
      }
      const before = failures.length;
      if (match.level !== "ERROR" && match.level !== "CRITICAL") failures.push(`[corrected] ${description} has the level ${match.level}, not ERROR or CRITICAL`);
      if (!match.hasOpenKeyField) failures.push(`[corrected] ${description} has no key field without a pattern`);
      if (failures.length === before)
        failures.push(`[corrected] ${description} identifies the ${describeRow(match)}, whose key field without a pattern does not target @href of an index of bare UUIDs (STO-089)`);
    }
    if (excluded.some((e) => identify(e, all).includes(match))) failures.push(`[corrected] ${description} is also in excluded`);
  }
  return [...new Set(failures)];
}

/**
 * The failures of the three lists: an item of `excluded` or `cannot-fail` that does not identify one constraint, a
 * failure of `checkCorrectedItem`, a `matches` constraint that the contract corrects and that no item of `corrected`
 * or `excluded` identifies, and two items that identify the same constraint (STO-098). The duplicate message names the
 * item and the two lists, and a message that two constraints would repeat is given once.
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
  // An excluded constraint has no manifest entry, so the generator corrects nothing of it (STO-010). A constraint that
  // an item of cannot-fail names needs no item of corrected (STO-090).
  const covered = new Set([
    ...data.corrected.flatMap((item) => identifyCorrected(item, all)),
    ...data.excluded.flatMap((item) => identify(item, all)),
    ...data["cannot-fail"].flatMap((item) => identify(item, all)),
  ]);
  for (const c of all) {
    if ((c.kind !== "matches" && c.kind !== "allowed-values") || !c.corrected || covered.has(c)) continue;
    const message = `[corrected] the ${describeRow(c)} with ${c.id === null ? "no id" : `the id ${c.id}`} is corrected by the generator, and no item of corrected names it`;
    if (!failures.includes(message)) failures.push(message);
  }
  const named = new Map<Row, string>();
  for (const list of ["excluded", "corrected", "cannot-fail"] as const) {
    for (const item of data[list]) {
      for (const c of list === "corrected" ? identifyCorrected(item, all) : identify(item, all)) {
        const earlier = named.get(c);
        if (earlier === undefined) {
          named.set(c, list);
          continue;
        }
        const message = `[duplicate] ${describe(item)} is named by an item of ${earlier} and an item of ${list}`;
        if (!failures.includes(message)) failures.push(message);
      }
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
      failures = failures.concat(checkItems(constraintExclusions(release), rows(loadModel(release).constraints, release)).map((f) => `${LEDGER_FILE} or ${file}: ${f}`));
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
    { id: "a", module: "m", kind: "matches", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false, corrected: false },
    { id: "a", module: "m", kind: "matches", level: "ERROR", definition: "assembly:y", hasOpenKeyField: false, corrected: false },
    { id: "b", module: "m", kind: "expect", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false, corrected: false },
    { id: null, module: "m", kind: "allowed-values", level: "ERROR", definition: "field:f", hasOpenKeyField: false, corrected: false },
    { id: null, module: "m", kind: "allowed-values", level: "ERROR", definition: "flag:g", hasOpenKeyField: false, corrected: false },
    { id: null, module: "m", kind: "allowed-values", level: "ERROR", definition: "flag:g", hasOpenKeyField: false, corrected: false },
    { id: "k", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:x", hasOpenKeyField: true, corrected: true },
    { id: "k", module: "m", kind: "index", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false, corrected: false },
    { id: "p", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:x", hasOpenKeyField: false, corrected: false },
    { id: "d", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:x", hasOpenKeyField: true, corrected: true },
    { id: "d", module: "m", kind: "index-has-key", level: "ERROR", definition: "assembly:y", hasOpenKeyField: true, corrected: true },
    { id: "w", module: "m", kind: "index-has-key", level: "WARNING", definition: "assembly:x", hasOpenKeyField: true, corrected: false },
  ];
  /** Two `matches` constraints of two modules that share an `id` and that the generator corrects, and one that it keeps. */
  const dated: Row[] = [
    { id: "dt", module: "m1", kind: "matches", level: "ERROR", definition: "field:f", hasOpenKeyField: false, corrected: true },
    { id: "dt", module: "m2", kind: "matches", level: "ERROR", definition: "field:f", hasOpenKeyField: false, corrected: true },
    { id: "plain", module: "m1", kind: "matches", level: "ERROR", definition: "field:g", hasOpenKeyField: false, corrected: false },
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
  test("STO-021.06: a constraint exclusions file without format fails the schema", () =>
    checkSchema(schema, { "oscal-release": "1.2.3", "cannot-fail": [] }).length > 0);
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
  test("STO-090: an item with the kind index-has-key passes for an id that an index and an index-has-key constraint share", () => {
    const failures = checkItems(doc([], [], [{ id: "k", kind: "index-has-key", issue }]), all);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-090: an item without a kind fails for an id that an index and an index-has-key constraint share", () => {
    const failures = checkItems(doc([], [], [{ id: "k", issue }]), all);
    const expected = "[corrected] id k identifies the index constraint of m assembly:x, which the contract does not correct";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: an item identifies no constraint when no constraint has the kind of the item", () => {
    const failures = checkItems(doc([], [], [{ id: "k", kind: "expect", issue }, { id: "zz", issue }]), all);
    return (
      (failures.length === 2 && failures.includes("[corrected] id k identifies no constraint") && failures.includes("[corrected] id zz identifies no constraint")) ||
      JSON.stringify(failures)
    );
  });
  test("STO-090: an item of a constraint that the contract does not correct fails and names the constraint", () => {
    const failures = checkItems(doc([], [], [{ id: "b", issue }]), all);
    const expected = "[corrected] id b identifies the expect constraint of m assembly:x, which the contract does not correct";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: an item that identifies two corrected constraints passes", () => {
    const failures = checkItems(doc([], [], [{ id: "d", issue }]), all);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-090.03: a corrected matches constraint that no item names fails and names the constraint", () => {
    const none = checkItems(doc([]), dated);
    return (
      (none.length === 2 && none.every((f) => f.startsWith("[corrected] the matches constraint of m") && f.includes("the id dt") && f.endsWith("no item of corrected names it"))) ||
      JSON.stringify(none)
    );
  });
  test("STO-090.04: an item for a matches constraint that the contract does not correct fails and names the constraint", () => {
    const failures = checkItems(doc([], [], [{ id: "dt", issue }, { id: "plain", kind: "matches", issue }]), dated);
    const expected = "[corrected] id plain identifies the matches constraint of m1 field:g, which the contract does not correct";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: rows marks the date matches constraints whose pattern the generator corrects", () => {
    const all = rows(loadModel("1.2.3").constraints, "1.2.3");
    const dated = all
      .filter((r) => r.kind === "matches" && r.corrected)
      .map((r) => r.id)
      .sort();
    const expected = [
      "oscal-back-matter-resource-prop-published-datatype",
      "oscal-component-prop-isa-date-value-datatype",
      "oscal-component-release-date-value-datatype",
      "oscal-component-release-date-value-datatype",
    ];
    const plain = all.find((r) => r.id === "oscal-check-hash-length-SHA2-3-256");
    return (
      (JSON.stringify(dated) === JSON.stringify(expected) &&
        plain?.corrected === false &&
        datatypePattern("1.2.3", "date") !== datatypePatternAsWritten("1.2.3", "date") &&
        datatypePattern("1.2.3", "string") === datatypePatternAsWritten("1.2.3", "string")) ||
      JSON.stringify({ dated, plain })
    );
  });
  test("STO-090: rows marks the two prop-name lists whose closed lists the generator extends", () => {
    const all = rows(loadModel("1.2.3").constraints, "1.2.3");
    const added = all
      .filter((r) => r.kind === "allowed-values" && r.corrected)
      .map((r) => `${r.id} ${r.definition}`)
      .sort();
    const expected = [
      "oscal-component-prop-name assembly:defined-component",
      "oscal-component-prop-name-values assembly:system-component",
    ];
    return JSON.stringify(added) === JSON.stringify(expected) || JSON.stringify(added);
  });
  test("STO-090: a corrected item for oscal-component-prop-name passes", () => {
    const real = rows(loadModel("1.2.3").constraints, "1.2.3");
    const failures = checkCorrectedItem({ id: "oscal-component-prop-name", issue }, [], real);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-090: a corrected allowed-values constraint that no item names fails and names the constraint", () => {
    const single: Row[] = [
      {
        id: "oscal-component-prop-name-values",
        module: "oscal-component",
        kind: "allowed-values",
        level: "ERROR",
        definition: "assembly:system-component",
        hasOpenKeyField: false,
        corrected: true,
      },
    ];
    const failures = checkItems(doc([]), single);
    const expected =
      "[corrected] the allowed-values constraint of oscal-component assembly:system-component with the id oscal-component-prop-name-values is corrected by the generator, and no item of corrected names it";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("STO-090: rows marks only an index-has-key constraint of STO-089, a corrected matches constraint and a corrected allowed-values constraint, of an error level", () => {
    const constraints = loadModel("1.2.3").constraints;
    const template = constraints.find((c) => c.id === "oscal-system-implementation-component-depends-on-link-index" && c.kind === "index-has-key")!;
    // The index of bare UUIDs that the template reads, and an index `x` whose key field is `@href`.
    const realIndex = constraints.find((c) => c.kind === "index" && c.indexName === template.indexName)!;
    const index = { ...template, kind: "index" as const, indexName: "x" };
    const withPattern = { ...template, keyFields: template.keyFields!.map((k) => ({ ...k, pattern: "pre(.*)" })) };
    const warning = { ...template, level: "WARNING" };
    const critical = { ...template, level: "CRITICAL" };
    const notHref = { ...template, keyFields: [{ target: "@uuid" }] };
    const otherIndex = { ...template, indexName: "x" };
    const date = constraints.find((c) => c.id === "oscal-component-prop-isa-date-value-datatype")!;
    const marked = rows([withPattern, warning, index, template, critical, notHref, otherIndex, realIndex, date, { ...date, level: "WARNING" }], "1.2.3").map((r) => r.corrected);
    const alone = rows([template], "1.2.3")[0].corrected;
    const expected = [false, false, false, true, true, false, false, false, true, false];
    return (JSON.stringify(marked) === JSON.stringify(expected) && alone === false) || JSON.stringify({ marked, alone });
  });
  test("extra: STO-090: an item for an index-has-key constraint that is not of STO-089 fails and names the condition", () => {
    const real = rows(loadModel("1.2.3").constraints, "1.2.3");
    const failures = checkCorrectedItem({ id: "oscal-index-metadata-party-uuid", kind: "index-has-key", issue }, [], real);
    const marked = real
      .filter((r) => r.kind === "index-has-key" && r.corrected)
      .map((r) => r.id)
      .sort();
    const expected = ["oscal-index-system-implementation-component-uuid-service", "oscal-system-implementation-component-depends-on-link-index", "oscal-system-implementation-validation-index"];
    return (
      (failures.length === 1 && failures[0].endsWith("does not target @href of an index of bare UUIDs (STO-089)") && JSON.stringify(marked) === JSON.stringify(expected)) ||
      JSON.stringify({ failures, marked })
    );
  });
  test("extra: STO-090: a corrected matches constraint that an excluded item names needs no corrected item", () => {
    const single: Row[] = [{ id: "dx", module: "m1", kind: "matches", level: "ERROR", definition: "field:h", hasOpenKeyField: false, corrected: true }];
    const excludedOnly = checkItems(doc([{ id: "dx", issue }]), single);
    const both = checkItems(doc([{ id: "dx", issue }], [], [{ id: "dx", issue }]), single);
    return (excludedOnly.length === 0 && both.includes("[corrected] id dx is also in excluded")) || JSON.stringify({ excludedOnly, both });
  });
  test("STO-090.06: a corrected matches constraint that a cannot-fail item names needs no corrected item", () => {
    const single: Row[] = [{ id: "dc", module: "m1", kind: "matches", level: "ERROR", definition: "field:h", hasOpenKeyField: false, corrected: true }];
    const failures = checkItems(doc([], [{ id: "dc", reason: "r" }]), single);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("extra: STO-090: a corrected item and a cannot-fail item for one constraint fail", () => {
    const single: Row[] = [{ id: "dc", module: "m1", kind: "matches", level: "ERROR", definition: "field:h", hasOpenKeyField: false, corrected: true }];
    const failures = checkItems(doc([], [{ id: "dc", reason: "r" }], [{ id: "dc", issue }]), single);
    return (failures.length === 1 && failures[0] === "[duplicate] id dc is named by an item of corrected and an item of cannot-fail") || JSON.stringify(failures);
  });
  test("extra: STO-090: a message that two identified constraints would repeat is given once", () => {
    const failures = checkItems(doc([{ id: "dt", issue }], [], [{ id: "dt", issue }]), dated);
    return failures.filter((f) => f === "[corrected] id dt is also in excluded").length === 1 || JSON.stringify(failures);
  });
  test("extra: STO-090: an item without an id that identifies two constraints fails", () => {
    const failures = checkItems(doc([], [], [{ module: "m", definition: "flag:g", kind: "allowed-values", issue }]), all);
    return (failures.length === 1 && failures[0] === "[corrected] m flag:g allowed-values identifies 2 constraints, not 1") || JSON.stringify(failures);
  });
  test("extra: STO-090: an item without a kind names each matches constraint that shares its id", () => {
    const failures = checkItems(doc([], [], [{ id: "dt", issue }]), dated);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("extra: STO-098: two corrected items for an id that two constraints share fail with [duplicate]", () => {
    const failures = checkItems(doc([], [], [{ id: "dt", issue }, { id: "dt", issue }]), dated);
    const expected = "[duplicate] id dt is named by an item of corrected and an item of corrected";
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });
  test("extra: STO-098: two items without a kind over an index and an index-has-key constraint fail", () => {
    const failures = checkItems(doc([], [], [{ id: "k", issue }, { id: "k", issue }]), all);
    return (failures.some((f) => f.startsWith("[corrected] id k identifies the index constraint")) && failures.some((f) => f.startsWith("[duplicate] id k "))) || JSON.stringify(failures);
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
